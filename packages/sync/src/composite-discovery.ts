import type { DiscoveryService } from './discovery';
import type { DeviceInfo, DiscoveredDevice } from './types';
import type {
  SyncDiscoveryHealthSnapshot,
  SyncDiscoveryRouteHealth,
  SyncHealthFact,
} from './discoverability-health';

export interface DiscoverySource {
  id: string;
  service: DiscoveryService;
  /** A failed optional source does not prevent the remaining discovery paths from starting. */
  required?: boolean;
}

export interface CompositeDiscoveryServiceOptions {
  /** Earlier sources have priority while they still report a device present. */
  sources: DiscoverySource[];
  onSourceError?(sourceId: string, error: Error): void;
}

const errorFrom = (cause: unknown): Error =>
  cause instanceof Error ? cause : new Error(String(cause));

/**
 * Combines LAN and proximity discovery without reporting a device lost while either source remains.
 */
export class CompositeDiscoveryService implements DiscoveryService {
  private readonly activeSourceIds = new Set<string>();
  private readonly presence = new Map<string, Map<string, DiscoveredDevice>>();
  private readonly selectedSourceByDevice = new Map<string, string>();
  private found?: (device: DiscoveredDevice) => void;
  private lost?: (deviceId: string) => void;
  private started = false;
  private readonly browseHealth = new Map<string, SyncHealthFact>();
  private readonly advertiseHealth = new Map<string, SyncHealthFact>();

  constructor(private readonly options: CompositeDiscoveryServiceOptions) {
    if (options.sources.length === 0)
      throw new Error('at least one discovery source is required');
    const ids = new Set(options.sources.map(({ id }) => id));
    if (
      ids.size !== options.sources.length ||
      [...ids].some((id) => id.length === 0)
    ) {
      throw new Error('discovery source ids must be non-empty and unique');
    }
  }

  async start(): Promise<void> {
    if (this.started) return;
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: 'starting',
        updatedAt: Date.now(),
      });
      source.service.onDeviceFound((device) =>
        this.sourceFound(source.id, device),
      );
      source.service.onDeviceLost((deviceId) =>
        this.sourceLost(source.id, deviceId),
      );
      this.activeSourceIds.add(source.id);
      try {
        await source.service.start();
        this.browseHealth.set(source.id, {
          state: 'ready',
          updatedAt: Date.now(),
        });
      } catch (cause) {
        this.activeSourceIds.delete(source.id);
        const error = errorFrom(cause);
        this.browseHealth.set(source.id, {
          state: 'failed',
          error: error.message,
          updatedAt: Date.now(),
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) {
          await this.stop();
          throw error;
        }
      }
    }
    if (this.activeSourceIds.size === 0)
      throw new Error('no discovery source could start');
    this.started = true;
  }

  async startBrowsing(): Promise<void> {
    for (const source of this.browsingSources()) {
      await source.service.startBrowsing!();
      this.browseHealth.set(source.id, {
        state: 'ready',
        updatedAt: Date.now(),
      });
    }
  }

  async stopBrowsing(): Promise<void> {
    const sources = this.browsingSources();
    await Promise.all(sources.map(({ service }) => service.stopBrowsing!()));
    for (const deviceId of this.selectedSourceByDevice.keys())
      this.lost?.(deviceId);
    this.presence.clear();
    this.selectedSourceByDevice.clear();
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: 'stopped',
        updatedAt: Date.now(),
      });
    }
  }

  async advertise(device: DeviceInfo): Promise<void> {
    for (const source of this.activeSources()) {
      this.advertiseHealth.set(source.id, {
        state: 'starting',
        updatedAt: Date.now(),
      });
      try {
        await source.service.advertise(device);
        this.advertiseHealth.set(source.id, {
          state: 'ready',
          updatedAt: Date.now(),
        });
      } catch (cause) {
        const error = errorFrom(cause);
        this.advertiseHealth.set(source.id, {
          state: 'failed',
          error: error.message,
          updatedAt: Date.now(),
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) throw error;
      }
    }
  }

  async stopAdvertising(): Promise<void> {
    const outcomes = await Promise.all(
      this.activeSources().map(async (source) => {
        try {
          await source.service.stopAdvertising();
          this.advertiseHealth.set(source.id, {
            state: 'stopped',
            updatedAt: Date.now(),
          });
          return undefined;
        } catch (cause) {
          const error = errorFrom(cause);
          this.advertiseHealth.set(source.id, {
            state: 'failed',
            error: error.message,
            updatedAt: Date.now(),
          });
          this.options.onSourceError?.(source.id, error);
          return { sourceId: source.id, error };
        }
      }),
    );
    const failures = outcomes.filter(
      (outcome): outcome is { sourceId: string; error: Error } =>
        outcome !== undefined,
    );
    if (failures.length > 0) {
      const summary = failures
        .map(({ sourceId, error }) => `"${sourceId}": ${error.message}`)
        .join('; ');
      throw new AggregateError(
        failures.map(({ error }) => error),
        `Could not stop advertising on discovery sources: ${summary}`,
      );
    }
  }

  async rescan(): Promise<void> {
    for (const source of this.activeSources()) {
      this.browseHealth.set(source.id, {
        state: 'starting',
        updatedAt: Date.now(),
      });
      try {
        await source.service.rescan();
        this.browseHealth.set(source.id, {
          state: 'ready',
          updatedAt: Date.now(),
        });
      } catch (cause) {
        const error = errorFrom(cause);
        this.browseHealth.set(source.id, {
          state: 'failed',
          error: error.message,
          updatedAt: Date.now(),
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) throw error;
      }
    }
  }

  onDeviceFound(callback: (device: DiscoveredDevice) => void): void {
    this.found = callback;
  }

  onDeviceLost(callback: (deviceId: string) => void): void {
    this.lost = callback;
  }

  async stop(): Promise<void> {
    const sources = this.activeSources();
    this.started = false;
    this.activeSourceIds.clear();
    this.presence.clear();
    this.selectedSourceByDevice.clear();
    await Promise.allSettled(sources.map(({ service }) => service.stop()));
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: 'stopped',
        updatedAt: Date.now(),
      });
      this.advertiseHealth.set(source.id, {
        state: 'stopped',
        updatedAt: Date.now(),
      });
    }
  }

  getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot {
    return {
      routes: this.options.sources.map(({ id, service }): SyncDiscoveryRouteHealth => {
        const child = service
          .getDiscoveryHealthSnapshot?.()
          .routes.find((route) => route.id === id);
        return {
          id,
          browse: child?.browse ?? this.browseHealth.get(id) ?? { state: 'idle' },
          advertise: this.advertiseRouteHealth(id, child?.advertise),
          peerCount: this.peerCount(id),
        };
      }),
    };
  }

  private sourceFound(sourceId: string, device: DiscoveredDevice): void {
    if (!this.activeSourceIds.has(sourceId)) return;
    const bySource =
      this.presence.get(device.id) ?? new Map<string, DiscoveredDevice>();
    bySource.set(sourceId, device);
    this.browseHealth.set(sourceId, {
      state: 'ready',
      updatedAt: Date.now(),
    });
    this.presence.set(device.id, bySource);
    const preferred = this.preferred(bySource);
    if (!preferred) return;
    this.selectedSourceByDevice.set(device.id, preferred.sourceId);
    this.found?.(this.withRoutes(preferred.device, bySource));
  }

  private peerCount(sourceId: string): number {
    let count = 0;
    for (const bySource of this.presence.values()) {
      if (bySource.has(sourceId)) count += 1;
    }
    return count;
  }

  private sourceLost(sourceId: string, deviceId: string): void {
    const bySource = this.presence.get(deviceId);
    if (!bySource?.delete(sourceId)) return;
    const preferred = this.preferred(bySource);
    if (preferred) {
      this.selectedSourceByDevice.set(deviceId, preferred.sourceId);
      this.found?.(this.withRoutes(preferred.device, bySource));
      return;
    }
    this.presence.delete(deviceId);
    this.selectedSourceByDevice.delete(deviceId);
    this.lost?.(deviceId);
  }

  private preferred(
    bySource: Map<string, DiscoveredDevice>,
  ): { sourceId: string; device: DiscoveredDevice } | undefined {
    for (const { id } of this.options.sources) {
      const device = bySource.get(id);
      if (device && this.activeSourceIds.has(id))
        return { sourceId: id, device };
    }
    return undefined;
  }

  private activeSources(): DiscoverySource[] {
    return this.options.sources.filter(({ id }) =>
      this.activeSourceIds.has(id),
    );
  }

  /** A rejected composite operation outranks a child that still reports its last ready state. */
  private advertiseRouteHealth(
    sourceId: string,
    child: SyncHealthFact | undefined,
  ): SyncHealthFact {
    const operation = this.advertiseHealth.get(sourceId);
    return operation && operation.state !== 'ready'
      ? operation
      : (child ?? operation ?? { state: 'idle' });
  }

  /** A composite must not report browsing off while one native route still browses. */
  private browsingSources(): DiscoverySource[] {
    const sources = this.activeSources();
    const unsupported = sources.find(
      ({ service }) => !service.startBrowsing || !service.stopBrowsing,
    );
    if (unsupported) {
      throw new Error(`Discovery source "${unsupported.id}" cannot pause and resume browsing.`);
    }
    return sources;
  }

  private withRoutes(
    device: DiscoveredDevice,
    bySource: Map<string, DiscoveredDevice>,
  ): DiscoveredDevice {
    return {
      ...device,
      routeIds: this.options.sources
        .map(({ id }) => id)
        .filter((id) => this.activeSourceIds.has(id) && bySource.has(id)),
    };
  }
}
