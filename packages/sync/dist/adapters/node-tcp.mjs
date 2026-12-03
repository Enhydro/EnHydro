// src/adapters/node-tcp.ts
import net from "net";
var LAN_ROUTE_ID = "lan";
function wrap(socket) {
  const id = `${socket.remoteAddress ?? "?"}:${socket.remotePort ?? "?"}`;
  socket.on("error", () => socket.destroy());
  return {
    id,
    remoteHost: socket.remoteAddress ?? void 0,
    send: (data) => socket.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength)),
    onData: (cb) => socket.on("data", (d) => cb(new Uint8Array(d.buffer, d.byteOffset, d.byteLength))),
    onClose: (cb) => socket.on("close", () => cb()),
    close: () => socket.destroy()
  };
}
var NodeTcpTransport = class {
  server;
  /** The port actually bound after listen() (useful when listening on 0). */
  boundPort;
  health = { state: "idle" };
  listen(port, onConnection) {
    this.health = { state: "starting", updatedAt: Date.now() };
    return new Promise((resolve, reject) => {
      const server = net.createServer((socket) => onConnection(wrap(socket)));
      server.once("error", (error) => {
        this.health = { state: "failed", error: error.message, updatedAt: Date.now() };
        reject(error);
      });
      server.listen(port, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") this.boundPort = addr.port;
        this.server = server;
        this.health = { state: "ready", updatedAt: Date.now() };
        resolve();
      });
    });
  }
  /**
   * Report the listener, so a host using this adapter DIRECTLY is not reported as unreachable.
   *
   * Without this the method is absent, `input.transport` is undefined, and the health projection reads
   * the listener as idle - so Windows showed a red "Not discoverable" and `LAN: idle/ready/ready` while
   * its socket was bound and accepting connections. macOS never hit it because it wraps this adapter in
   * MultiTransportBridge, which does report health; every non-darwin desktop used the bare adapter.
   */
  getTransportHealthSnapshot() {
    return {
      listener: { ...this.health },
      routes: [{ id: LAN_ROUTE_ID, ...this.health }]
    };
  }
  connect(host, port) {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host, port }, () => resolve(wrap(socket)));
      socket.once("error", reject);
    });
  }
  stop() {
    return new Promise((resolve) => {
      this.health = { state: "stopped", updatedAt: Date.now() };
      this.boundPort = void 0;
      if (!this.server) return resolve();
      this.server.close(() => resolve());
      this.server = void 0;
    });
  }
};
export {
  NodeTcpTransport
};
//# sourceMappingURL=node-tcp.mjs.map