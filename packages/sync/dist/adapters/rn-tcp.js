"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/adapters/rn-tcp.ts
var rn_tcp_exports = {};
__export(rn_tcp_exports, {
  RnTcpTransport: () => RnTcpTransport
});
module.exports = __toCommonJS(rn_tcp_exports);
function ignoreDeadSocket(operation) {
  try {
    operation();
  } catch {
  }
}
function wrap(socket, codec) {
  socket.on("error", () => ignoreDeadSocket(() => socket.destroy()));
  return {
    id: socket.remoteAddress ?? "rn-peer",
    remoteHost: socket.remoteAddress,
    send: (data) => ignoreDeadSocket(() => socket.write(codec.fromBytes(data))),
    onData: (cb) => socket.on("data", (d) => cb(codec.toBytes(d))),
    onClose: (cb) => socket.on("close", cb),
    close: () => ignoreDeadSocket(() => socket.destroy())
  };
}
var RnTcpTransport = class {
  constructor(tcp, codec) {
    this.tcp = tcp;
    this.codec = codec;
  }
  tcp;
  codec;
  server;
  listenerHealth = { state: "idle" };
  onConnection;
  /** Port actually bound after listen() (we listen on 0 and advertise this). */
  boundPort;
  listen(port, onConnection) {
    this.listenerHealth = { state: "starting", updatedAt: Date.now() };
    this.onConnection = onConnection;
    return new Promise((resolve, reject) => {
      const server = this.tcp.createServer(
        (socket) => onConnection(wrap(socket, this.codec))
      );
      server.on("error", (cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        this.listenerHealth = {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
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
  connect(host, port) {
    return new Promise((resolve, reject) => {
      const socket = this.tcp.createConnection(
        { host, port },
        () => resolve(wrap(socket, this.codec))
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
  async ensureListening() {
    const port = this.boundPort;
    const onConnection = this.onConnection;
    if (!this.server || port === void 0 || !onConnection) return false;
    const alive = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(true), 2e3);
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
    }
    this.server = void 0;
    await this.listen(port, onConnection);
    return true;
  }
  stop() {
    return new Promise((resolve) => {
      this.onConnection = void 0;
      this.server?.close();
      this.server = void 0;
      this.boundPort = void 0;
      this.listenerHealth = { state: "stopped", updatedAt: Date.now() };
      resolve();
    });
  }
  getTransportHealthSnapshot() {
    return {
      listener: { ...this.listenerHealth },
      routes: [{ id: "lan", ...this.listenerHealth }]
    };
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  RnTcpTransport
});
//# sourceMappingURL=rn-tcp.js.map