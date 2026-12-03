// React Native TCP transport for @offgrid/sync (mobile). Implements
// TransportBridge over react-native-tcp-socket. Mirrors node-tcp.ts; the engine
// handles framing + encryption, this just moves bytes.
//
// The RN socket module and a byte codec are INJECTED by the host (the mobile app
// passes `TcpSocket` and a Buffer-backed codec), so this package never imports
// react-native-tcp-socket directly and stays installable/buildable without RN.

import type { SyncConnection, TransportBridge } from "../transport";
import type {
  SyncHealthFact,
  SyncTransportHealthSnapshot,
} from "../discoverability-health";

/** Minimal shape of a react-native-tcp-socket socket we use. */
export interface RnSocket {
  remoteAddress?: string;
  on(event: "data", cb: (data: unknown) => void): void;
  on(event: "close", cb: () => void): void;
  on(event: "error", cb: (err: unknown) => void): void;
  write(data: unknown): void;
  destroy(): void;
}

/** Minimal shape of a react-native-tcp-socket server we use. */
export interface RnTcpServer {
  listen(opts: { port: number; host?: string }, cb?: () => void): void;
  address(): { port: number } | string | null;
  on(event: "error", cb: (err: unknown) => void): void;
  close(): void;
}

/** Minimal shape of the react-native-tcp-socket module we use. */
export interface RnTcpModule {
  createServer(onConnection: (socket: RnSocket) => void): RnTcpServer;
  createConnection(
    opts: { host: string; port: number },
    cb?: () => void,
  ): RnSocket;
}

/** Bytes <-> wire conversion. Injected because RN needs its Buffer polyfill and
 *  react-native-tcp-socket may deliver 'data' as a (base64) string on Android. */
export interface ByteCodec {
  /** Normalize an inbound 'data' payload (Buffer or string) to raw bytes. */
  toBytes(data: unknown): Uint8Array;
  /** Convert raw bytes into what socket.write() expects (a Buffer). */
  fromBytes(bytes: Uint8Array): unknown;
}

/**
 * Writing to or destroying a socket the native module has already discarded THROWS, with
 * `no socket with id <n>`. That is not an error condition in this layer: a peer that hangs up first
 * is ordinary, and both sides then race to tear the same socket down. The throw escaped as an
 * unhandled rejection on the phone.
 *
 * Normalised here rather than at every call site, because "this platform's socket handle can vanish
 * underneath a synchronous call" is a property of the transport, and the sync engine above must not
 * have to know it. A gone socket behaves like a closed one, which is what it is.
 */
function ignoreDeadSocket(operation: () => void): void {
  try {
    operation();
  } catch {
    /* the socket is already gone; that IS the outcome this call wanted */
  }
}

function wrap(socket: RnSocket, codec: ByteCodec): SyncConnection {
  // surface errors as close, not crash
  socket.on("error", () => ignoreDeadSocket(() => socket.destroy()));
  return {
    id: socket.remoteAddress ?? "rn-peer",
    remoteHost: socket.remoteAddress,
    send: (data) => ignoreDeadSocket(() => socket.write(codec.fromBytes(data))),
    onData: (cb) => socket.on("data", (d) => cb(codec.toBytes(d))),
    onClose: (cb) => socket.on("close", cb),
    close: () => ignoreDeadSocket(() => socket.destroy()),
  };
}

export class RnTcpTransport implements TransportBridge {
  private server?: RnTcpServer;
  private listenerHealth: SyncHealthFact = { state: "idle" };
  private onConnection?: (conn: SyncConnection) => void;
  /** Port actually bound after listen() (we listen on 0 and advertise this). */
  boundPort?: number;

  constructor(
    private readonly tcp: RnTcpModule,
    private readonly codec: ByteCodec,
  ) {}

  listen(
    port: number,
    onConnection: (conn: SyncConnection) => void,
  ): Promise<void> {
    this.listenerHealth = { state: "starting", updatedAt: Date.now() };
    this.onConnection = onConnection;
    return new Promise<void>((resolve, reject) => {
      const server = this.tcp.createServer((socket) =>
        onConnection(wrap(socket, this.codec)),
      );
      server.on("error", (cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        this.listenerHealth = {
          state: "failed",
          error: error.message,
          updatedAt: Date.now(),
        };
        reject(error);
      });
      server.listen({ port, host: "0.0.0.0" }, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") this.boundPort = addr.port;
        this.server = server;
        this.listenerHealth = { state: "ready", updatedAt: Date.now() };
        resolve();
      });
    });
  }

  connect(host: string, port: number): Promise<SyncConnection> {
    return new Promise<SyncConnection>((resolve, reject) => {
      const socket = this.tcp.createConnection({ host, port }, () =>
        resolve(wrap(socket, this.codec)),
      );
      socket.on("error", reject);
    });
  }

  /**
   * Listen again when the listener no longer accepts connections. iOS takes a suspended app's
   * listening socket away without telling it: back in the foreground the app still shows Sync on,
   * while every other device is refused and pairing says "not on this network". A connection to
   * our own port is the one honest check. Returns true when it had to listen again.
   */
  async ensureListening(): Promise<boolean> {
    const port = this.boundPort;
    const onConnection = this.onConnection;
    if (!this.server || port === undefined || !onConnection) return false;
    const alive = await new Promise<boolean>((resolve) => {
      // A check that hangs is not a refusal: leave a listener alone unless it really says no.
      const timer = setTimeout(() => resolve(true), 2_000);
      const socket = this.tcp.createConnection({ host: "127.0.0.1", port }, () => {
        clearTimeout(timer);
        socket.destroy();
        resolve(true);
      });
      socket.on("error", () => {
        clearTimeout(timer);
        resolve(false);
      });
    });
    if (alive) return false;
    try {
      this.server.close();
    } catch {
      /* already gone */
    }
    this.server = undefined;
    await this.listen(port, onConnection);
    return true;
  }

  stop(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.onConnection = undefined;
      this.server?.close();
      this.server = undefined;
      this.boundPort = undefined;
      this.listenerHealth = { state: "stopped", updatedAt: Date.now() };
      resolve();
    });
  }

  getTransportHealthSnapshot(): SyncTransportHealthSnapshot {
    return {
      listener: { ...this.listenerHealth },
      routes: [{ id: "lan", ...this.listenerHealth }],
    };
  }
}
