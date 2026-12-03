import type { DeviceInfo } from "./types";
import type { SyncConnection, TransportBridge } from "./transport";
import type {
  SyncHealthFact,
  SyncTransportHealthSnapshot,
  SyncTransportRouteHealth,
} from "./discoverability-health";

export interface TransportRoute {
  id: string;
  bridge: TransportBridge;
  canConnect(remote: DeviceInfo): boolean;
  /** A failed optional listener does not prevent the other routes from starting. */
  required?: boolean;
  /** Bounds one dial. Defaults to 5 seconds. */
  connectTimeoutMs?: number;
}

export interface MultiTransportBridgeOptions {
  /** First route supplies boundPort when the host advertises a TCP endpoint. */
  routes: TransportRoute[];
  /** Head start for each preferred route before the next fallback starts. Defaults to 300 ms. */
  fallbackDelayMs?: number;
  onRouteError?(routeId: string, error: Error): void;
}

/** Apple MultipeerConnectivity can route only between Apple hosts. */
export const supportsAppleProximity = (remote: DeviceInfo): boolean =>
  remote.platform === "ios" || remote.platform === "macos";

const errorFrom = (cause: unknown): Error =>
  cause instanceof Error ? cause : new Error(String(cause));

class RouteSupersededError extends Error {}

class RoutedSyncConnection implements SyncConnection {
  readonly id: string;
  readonly remoteHost?: string;

  constructor(
    private readonly connection: SyncConnection,
    readonly routeId: string,
  ) {
    this.id = connection.id;
    this.remoteHost = connection.remoteHost;
  }

  send(data: Uint8Array): void {
    this.connection.send(data);
  }

  onData(callback: (data: Uint8Array) => void): void {
    this.connection.onData(callback);
  }

  onClose(callback: () => void): void {
    this.connection.onClose(callback);
  }

  close(): void {
    this.connection.close();
  }
}

const routedConnection = (
  connection: SyncConnection,
  routeId: string,
): SyncConnection =>
  connection.routeId === routeId
    ? connection
    : new RoutedSyncConnection(connection, routeId);

/**
 * Presents several reliable byte transports as one TransportBridge.
 *
 * Eligible routes are ordered by preference. Each fallback receives a short delayed start so a
 * healthy preferred route wins without making a dead LAN block a live proximity peer for its full
 * connection timeout. Late winners are closed. SyncEngine remains the single owner of pairing,
 * encryption, framing, and heartbeat above this selector.
 */
export class MultiTransportBridge implements TransportBridge {
  private readonly activeRouteIds = new Set<string>();
  private listener: SyncHealthFact = { state: "idle" };
  private readonly routeHealth = new Map<string, SyncTransportRouteHealth>();

  constructor(private readonly options: MultiTransportBridgeOptions) {
    if (options.routes.length === 0)
      throw new Error("at least one transport route is required");
    const ids = new Set(options.routes.map(({ id }) => id));
    if (
      ids.size !== options.routes.length ||
      [...ids].some((id) => id.length === 0)
    ) {
      throw new Error("transport route ids must be non-empty and unique");
    }
    for (const route of options.routes) {
      const timeoutMs = route.connectTimeoutMs ?? 5_000;
      if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
        throw new Error(
          `invalid connect timeout for transport route ${route.id}`,
        );
      }
    }
    const fallbackDelayMs = options.fallbackDelayMs ?? 300;
    if (!Number.isSafeInteger(fallbackDelayMs) || fallbackDelayMs < 0) {
      throw new Error(
        "transport fallback delay must be a non-negative integer",
      );
    }
  }

  get boundPort(): number | undefined {
    const port = (
      this.options.routes[0]?.bridge as { boundPort?: number } | undefined
    )?.boundPort;
    return typeof port === "number" ? port : undefined;
  }

  async listen(
    port: number,
    onConnection: (connection: SyncConnection) => void,
  ): Promise<void> {
    this.activeRouteIds.clear();
    this.listener = { state: "starting", updatedAt: Date.now() };
    for (const route of this.options.routes) {
      this.routeHealth.set(route.id, {
        id: route.id,
        state: "starting",
        updatedAt: Date.now(),
      });
      try {
        await route.bridge.listen(port, (connection) => {
          onConnection(routedConnection(connection, route.id));
        });
        this.activeRouteIds.add(route.id);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "ready",
          updatedAt: Date.now(),
        });
      } catch (cause) {
        const error = errorFrom(cause);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "failed",
          error: error.message,
          updatedAt: Date.now(),
        });
        this.options.onRouteError?.(route.id, error);
        if (route.required) {
          await this.stop();
          throw error;
        }
      }
    }
    if (this.activeRouteIds.size === 0) {
      this.listener = {
        state: "failed",
        error: "no transport route could start",
        updatedAt: Date.now(),
      };
      throw new Error("no transport route could start");
    }
    this.listener = { state: "ready", updatedAt: Date.now() };
  }

  async connect(
    host: string,
    port: number,
    remote?: DeviceInfo,
  ): Promise<SyncConnection> {
    const routes = this.options.routes.filter(
      (route) =>
        this.activeRouteIds.has(route.id) &&
        (remote ? route.canConnect(remote) : route === this.options.routes[0]),
    );
    if (routes.length === 0)
      throw new Error("no transport route can reach this device");

    let winner: SyncConnection | undefined;
    const fallbackDelayMs = this.options.fallbackDelayMs ?? 300;
    const attempts = routes.map(async (route, index) => {
      try {
        if (index > 0 && fallbackDelayMs > 0) {
          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, fallbackDelayMs * index);
            timer.unref?.();
          });
        }
        if (winner) throw new RouteSupersededError();
        const connection = routedConnection(
          await this.connectWithTimeout(route, host, port, remote),
          route.id,
        );
        if (winner) {
          connection.close();
          throw new RouteSupersededError();
        }
        winner = connection;
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "ready",
          updatedAt: Date.now(),
        });
        return connection;
      } catch (cause) {
        if (cause instanceof RouteSupersededError) {
          throw cause;
        }
        const error = errorFrom(cause);
        const current = this.routeHealth.get(route.id);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: current?.state ?? "failed",
          error: error.message,
          updatedAt: Date.now(),
        });
        this.options.onRouteError?.(route.id, error);
        throw new Error(`${route.id}: ${error.message}`);
      }
    });
    try {
      return await Promise.any(attempts);
    } catch (cause) {
      const detail =
        cause instanceof AggregateError
          ? cause.errors.map((error) => errorFrom(error).message).join("; ")
          : errorFrom(cause).message;
      throw new Error(`no transport route could connect (${detail})`);
    }
  }

  async stop(): Promise<void> {
    this.activeRouteIds.clear();
    await Promise.allSettled(
      this.options.routes.map(({ bridge }) => bridge.stop()),
    );
    this.listener = { state: "stopped", updatedAt: Date.now() };
    for (const route of this.options.routes) {
      this.routeHealth.set(route.id, {
        id: route.id,
        state: "stopped",
        updatedAt: Date.now(),
      });
    }
  }

  getTransportHealthSnapshot(): SyncTransportHealthSnapshot {
    const routes = this.options.routes.map(({ id, bridge }) => {
      const child = bridge.getTransportHealthSnapshot?.();
      const childRoute =
        child?.routes.find((route) => route.id === id) ?? child?.routes[0];
      return childRoute
        ? { ...childRoute, id }
        : {
            ...(this.routeHealth.get(id) ?? {
              id,
              state: "idle" as const,
            }),
          };
    });
    const ready = routes.some(({ state }) => state === "ready");
    return {
      listener:
        this.listener.state === "ready" && !ready
          ? {
              state: "failed",
              error: "no transport listener is active",
              updatedAt: Date.now(),
            }
          : { ...this.listener },
      routes,
    };
  }

  private connectWithTimeout(
    route: TransportRoute,
    host: string,
    port: number,
    remote?: DeviceInfo,
  ): Promise<SyncConnection> {
    const timeoutMs = route.connectTimeoutMs ?? 5_000;
    let expired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const connection = route.bridge
      .connect(host, port, remote)
      .then((opened) => {
        if (expired) {
          opened.close();
          throw new Error(`connection timed out after ${timeoutMs} ms`);
        }
        return opened;
      });
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        expired = true;
        reject(new Error(`connection timed out after ${timeoutMs} ms`));
      }, timeoutMs);
      timer.unref?.();
    });
    return Promise.race([connection, timeout]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }
}
