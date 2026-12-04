// Node mDNS discovery for @offgrid/sync (desktop). Implements DiscoveryService
// over bonjour-service (pure-JS multicast DNS, no native build) so devices find
// each other on the LAN without manual host/port. React Native uses a native
// NSD/Bonjour module instead, at @offgrid/sync/rn-discovery.
//
// THE Node adapter, singular. This file used to hold a plain 108-line version that nothing in the
// product ever constructed, while Off Grid AI Desktop ran a 306-line fork of it inside the app. The
// fork had already drifted twice - it alone carried the `.local` SRV target that lets an iPhone find
// a Windows peer, and a stale-address bug had to be fixed in both copies on the same afternoon
// before anyone noticed the package's copy was dead code. One adapter, injected boundaries.

import { connectableHost } from '../discovery/connectable-host';
import { Bonjour } from 'bonjour-service';
import os from 'node:os';
import type { DeviceInfo, DiscoveredDevice } from '../types';
import type { DiscoveryService } from '../discovery';
import type { SyncDiscoveryHealthSnapshot } from '../discoverability-health';
import {
  createTxtRecord,
  parseTxtRecord,
  createDiscoveredDevice,
  sightingTxt,
  watchLocalAddress,
  MDNS_BARE_SERVICE_TYPE,
} from '../discovery';

export type DiscoveryErrorHandler = (error: Error) => void;

export interface BonjourServiceRecord {
  name: string;
  host?: string;
  addresses?: string[];
  port: number;
  txt?: Record<string, string>;
}

export interface BonjourBrowserBoundary {
  on(
    event: 'up' | 'down',
    callback: (service: BonjourServiceRecord) => void,
  ): void;
  /**
   * A peer whose service name mDNS ALREADY knows. `up` fires once per name and never again, so a
   * device that comes back on a new port or address is reported through these instead - and an
   * adapter deaf to them keeps dialling wherever that device used to be.
   */
  on(
    event: 'srv-update' | 'txt-update',
    callback: (
      service: BonjourServiceRecord,
      previous: BonjourServiceRecord,
    ) => void,
  ): void;
  stop(): void;
}

export interface PublishedServiceBoundary {
  stop?(callback?: () => void): void;
}

export interface BonjourBoundary {
  find(options: { type: string }): BonjourBrowserBoundary;
  publish(options: {
    name: string;
    type: string;
    port: number;
    /** The SRV target. Must be a `.local.` name for mDNS resolvers to find it. */
    host?: string;
    txt: Record<string, string>;
  }): PublishedServiceBoundary;
  destroy(): void;
}

interface BonjourRuntimeBoundary extends BonjourBoundary {
  server?: {
    mdns?: {
      on(event: 'error' | 'warning', callback: DiscoveryErrorHandler): void;
    };
  };
}

export type BonjourFactory = (
  onError: DiscoveryErrorHandler,
  interfaceAddress?: string,
) => BonjourBoundary;

/**
 * Bound to ONE interface: the address this machine advertises.
 *
 * `new Bonjour({}, …)` binds every interface it can see, and one that cannot route takes the whole
 * thing down. A dock with link but no DHCP lease sits on a self-assigned `169.254.x`, and the multicast
 * send to 224.0.0.251 then fails EHOSTUNREACH - so the app published nothing at all while
 * `sync.discoverable` still read true. A phone already paired kept working, because it dials the saved
 * address, which is why only a fresh install could see the fault.
 *
 * The address is not chosen here. The host injects `readInterfaceAddress`, which answers it through
 * the shared `advertisableAddress` predicate - the same answer that goes into the advertisement, so
 * the socket and the record cannot disagree.
 */
const createBonjour: BonjourFactory = (onError, interfaceAddress) => {
  const bonjour = new Bonjour(
    // Cast because `bonjour-service`'s published options type is narrower than what it does: it hands
    // the object straight to `multicast-dns` (`this.mdns = multicastDns(opts)`), which reads
    // `opts.interface` to restrict the sockets and to call `setMulticastInterface`. Verified in the
    // installed package rather than assumed - the option is honoured and only the .d.ts omits it.
    interfaceAddress
      ? ({ interface: interfaceAddress } as unknown as ConstructorParameters<
          typeof Bonjour
        >[0])
      : undefined,
    onError,
  ) as unknown as BonjourRuntimeBoundary;

  // bonjour-service uses the callback above only for response-send failures. Socket bind failures
  // such as EADDRINUSE are emitted directly by multicast-dns. Without this listener, Node treats the
  // `error` event as uncaught and Electron opens a blocking native dialog. Discovery is optional, so
  // route both native event paths through the same health boundary and keep the app interactive.
  bonjour.server?.mdns?.on('error', onError);
  return bonjour;
};

/**
 * Node Bonjour adapter with an explicit native-error boundary. `bonjour-service` throws from
 * its default error callback, which Electron turns into a blocking "JavaScript error occurred"
 * dialog when macOS denies multicast. Discovery is optional infrastructure, so report the failure
 * and keep the app alive while setup directs the user to Local Network settings.
 */
export class NodeDiscovery implements DiscoveryService {
  /** The current instance. Replaced when this machine's address moves, so it cannot be readonly. */
  private get bonjour(): BonjourBoundary {
    return this.bonjourInstance;
  }

  private browser?: BonjourBrowserBoundary;
  private published?: PublishedServiceBoundary;
  private foundCallback?: (device: DiscoveredDevice) => void;
  private lostCallback?: (deviceId: string) => void;
  private browserGeneration = 0;
  private readonly peers = new Set<string>();
  private browseState: 'idle' | 'ready' | 'failed' | 'stopped' = 'idle';
  private advertiseState: 'idle' | 'ready' | 'failed' | 'stopped' = 'idle';
  private lastError?: string;
  private healthUpdatedAt = Date.now();

  private bonjourInstance: BonjourBoundary;
  private readonly onError: DiscoveryErrorHandler;
  private readonly factory: BonjourFactory;
  private interfaceAddress?: string;
  private advertised?: DeviceInfo;
  private stopAddressWatch?: () => void;

  constructor(
    // Optional, because the health snapshot below already RECORDS every failure - the handler is for
    // a host that also wants to tell the user (Electron shows a Local Network prompt). A host that
    // passes nothing still gets the boundary; it just does not get the notification.
    onError: DiscoveryErrorHandler = () => undefined,
    factory: BonjourFactory = createBonjour,
    // Which of THIS machine's addresses to bind and publish is the host's question - Node lists them
    // one way, and a future host may list them another. Left unbound when the host does not answer.
    readInterfaceAddress: () => string | undefined = () => undefined,
    // The OS clock is an external boundary. Injecting the shared watcher lets the adapter contract
    // exercise a network move immediately while production still uses the one canonical watcher.
    startAddressWatch: typeof watchLocalAddress = watchLocalAddress,
  ) {
    this.onError = onError;
    this.factory = factory;
    this.interfaceAddress = readInterfaceAddress();
    this.bonjourInstance = this.createBoundBonjour();
    // A socket pinned to an address must be rebuilt when the machine no longer holds it, or binding to
    // one interface trades a loud failure for a silent one. The watch itself is shared with mobile.
    this.stopAddressWatch = startAddressWatch({
      read: readInterfaceAddress,
      onChanged: (address) => {
        void this.rebind(address);
      },
    });
  }

  private createBoundBonjour(): BonjourBoundary {
    return this.factory((error) => {
      this.lastError = error.message;
      this.browseState = 'failed';
      this.advertiseState = 'failed';
      this.healthUpdatedAt = Date.now();
      this.onError(error);
    }, this.interfaceAddress);
  }

  /**
   * Move to the interface this machine now holds, and restore what was running on the old one.
   *
   * Browsing and advertising are both re-established, because a peer that cannot see us is the same
   * outage as us not seeing them - and the advertisement carries the address, so a stale one is worse
   * than none.
   */
  private async rebind(address: string | undefined): Promise<void> {
    if (address === this.interfaceAddress) return;
    this.interfaceAddress = address;
    const wasBrowsing = this.browser !== undefined;
    const advertised = this.advertised;
    await this.stopAdvertising().catch(() => undefined);
    this.browser?.stop();
    this.browser = undefined;
    this.bonjourInstance.destroy();
    this.bonjourInstance = this.createBoundBonjour();
    if (wasBrowsing) await this.start();
    if (advertised) await this.advertise(advertised);
  }

  async start(): Promise<void> {
    if (this.browser) return;
    const generation = ++this.browserGeneration;
    this.browser = this.bonjour.find({ type: MDNS_BARE_SERVICE_TYPE });
    this.browseState = 'ready';
    this.lastError = undefined;
    this.healthUpdatedAt = Date.now();
    // WHERE a peer lives has ONE source: the newest record mDNS holds for it. bonjour-service splits
    // that fact across three events - `up` the first time it sees a service name, `srv-update` and
    // `txt-update` every time after - so listening only to `up` learns an address once and never
    // again. A phone that restarts keeps its name and takes a NEW ephemeral port; a Mac held
    // 192.168.1.10:36843 while the phone listened on 38367, and every dial refused on the dead port
    // while the SAME reconnect from the phone succeeded at once. Nothing expired it either:
    // bonjour-service defines `expire()` and never calls it, and its browser queries PTR once at
    // construction, so a stale address is pinned until someone rescans by hand. One path, three
    // events, so a re-sighting updates what a first sighting established.
    const sighting = (
      service: BonjourServiceRecord,
      previous?: BonjourServiceRecord,
    ): void => {
      if (generation !== this.browserGeneration) return;
      const txt = sightingTxt(service.txt, previous?.txt);
      const host = connectableHost(service, true) ?? '';
      const device = parseTxtRecord(txt, host, service.port);
      if (device) {
        this.peers.add(device.id);
        this.foundCallback?.(createDiscoveredDevice(device));
      }
    };
    this.browser.on('up', (service) => sighting(service));
    this.browser.on('srv-update', (service, previous) =>
      sighting(service, previous),
    );
    this.browser.on('txt-update', (service, previous) =>
      sighting(service, previous),
    );
    this.browser.on('down', (service) => {
      if (generation !== this.browserGeneration) return;
      const txt = (service.txt ?? {}) as Record<string, string>;
      const deviceId = txt.id || service.name;
      this.peers.delete(deviceId);
      this.lostCallback?.(deviceId);
    });
  }

  startBrowsing(): Promise<void> {
    return this.start();
  }

  async stopBrowsing(): Promise<void> {
    this.browserGeneration += 1;
    this.browser?.stop();
    this.browser = undefined;
    for (const deviceId of this.peers) this.lostCallback?.(deviceId);
    this.peers.clear();
    this.browseState = 'stopped';
    this.healthUpdatedAt = Date.now();
  }

  async advertise(device: DeviceInfo): Promise<void> {
    // Remembered so a rebind can restore it. The alternative is asking the caller to advertise again on
    // a network change, which is the sort of thing exactly one of the two callers would remember to do.
    this.advertised = device;
    this.published = this.bonjour.publish({
      name: `OffGrid-${device.id}`,
      type: MDNS_BARE_SERVICE_TYPE,
      port: device.port,
      // An mDNS SRV target must be a `.local.` name. Without this, bonjour-service falls back to a bare
      // os.hostname() - `mac.`, `offgrid-g8.` - which is not a name any resolver is obliged to find.
      // Apple's resolver happens to locate the Mac anyway; it never resolves the Windows box, so the
      // iPhone could not see that node at all while Android (which ignores hostnames entirely and dials
      // the TXT address) saw it fine.
      host: `${os.hostname().replace(/\.local\.?$/, '')}.local`,
      // Identity/configuration may be remembered, but this adapter's watched interface is the SSOT
      // for where the device lives now. Republishing the original host after a network move made the
      // socket use the home address while TXT kept announcing the old office address.
      txt: createTxtRecord({
        ...device,
        ...(this.interfaceAddress ? { host: this.interfaceAddress } : {}),
      }),
    });
    this.advertiseState = 'ready';
    this.lastError = undefined;
    this.healthUpdatedAt = Date.now();
  }

  async stopAdvertising(): Promise<void> {
    await new Promise<void>((resolve) => {
      if (!this.published) {
        resolve();
        return;
      }
      this.published.stop?.(() => resolve());
      this.published = undefined;
      this.advertiseState = 'stopped';
      this.healthUpdatedAt = Date.now();
      setTimeout(resolve, 50).unref?.();
    });
  }

  onDeviceFound(callback: (device: DiscoveredDevice) => void): void {
    this.foundCallback = callback;
  }

  onDeviceLost(callback: (deviceId: string) => void): void {
    this.lostCallback = callback;
  }

  async rescan(): Promise<void> {
    const previous = this.browser;
    this.browser = undefined;
    await this.start();
    previous?.stop();
  }

  getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot {
    return {
      routes: [
        {
          id: 'lan',
          browse: {
            state: this.browseState,
            ...(this.lastError ? { error: this.lastError } : {}),
            updatedAt: this.healthUpdatedAt,
          },
          advertise: {
            state: this.advertiseState,
            ...(this.lastError ? { error: this.lastError } : {}),
            updatedAt: this.healthUpdatedAt,
          },
          peerCount: this.peers.size,
        },
      ],
    };
  }

  async stop(): Promise<void> {
    this.browserGeneration += 1;
    // Before anything else: a poll that outlives the service would rebind a destroyed instance, and an
    // interval left armed is what keeps a Node process alive after the app asked it to stop.
    this.stopAddressWatch?.();
    this.stopAddressWatch = undefined;
    this.advertised = undefined;
    await this.stopBrowsing();
    await this.stopAdvertising();
    this.bonjour.destroy();
  }
}
