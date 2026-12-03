import {
  MDNS_BARE_SERVICE_TYPE,
  MDNS_DOMAIN,
  connectableHost,
  createDiscoveredDevice,
  createTxtRecord,
  isDialableAddress,
  parseTxtRecord
} from "../chunk-KJ7SD3CG.mjs";

// src/adapters/rn-discovery.ts
var PROTOCOL = "tcp";
var DOMAIN = `${MDNS_DOMAIN}.`;
var RnDiscovery = class {
  constructor(zeroconf, options = {}) {
    this.zeroconf = zeroconf;
    this.options = options;
  }
  zeroconf;
  options;
  foundCb;
  lostCb;
  publishedName;
  listenersRegistered = false;
  peers = /* @__PURE__ */ new Set();
  browseHealth = { state: "idle" };
  advertiseHealth = { state: "idle" };
  get allowHostname() {
    return this.options.allowHostname ?? false;
  }
  get log() {
    return this.options.log;
  }
  async start() {
    if (!this.listenersRegistered) {
      this.zeroconf.on("resolved", (svc) => {
        const txt = svc.txt ?? {};
        const host = connectableHost(svc, this.allowHostname);
        const info = parseTxtRecord(txt, host ?? "", svc.port);
        const dialable = info && isDialableAddress(info.host);
        if (info && dialable) {
          this.peers.add(info.id);
          this.browseHealth = { state: "ready", updatedAt: Date.now() };
          this.foundCb?.(createDiscoveredDevice(info));
        } else {
          this.log?.(
            `[Discovery] resolved a peer with no dialable address (addresses=${svc.addresses?.length ?? 0} host=${svc.host ? "name" : "none"})`
          );
        }
      });
      this.zeroconf.on("remove", (name) => {
        const m = /OffGrid-([^.]+)/.exec(name);
        const deviceId = m ? m[1] : name;
        this.peers.delete(deviceId);
        this.lostCb?.(deviceId);
      });
      this.zeroconf.on("error", (cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        this.browseHealth = {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        };
      });
      this.listenersRegistered = true;
    }
    await this.rescan();
  }
  startBrowsing() {
    return this.start();
  }
  async stopBrowsing() {
    this.zeroconf.stop();
    for (const deviceId of this.peers) this.lostCb?.(deviceId);
    this.peers.clear();
    this.browseHealth = { state: "stopped", updatedAt: Date.now() };
  }
  async rescan() {
    this.browseHealth = { state: "starting", updatedAt: Date.now() };
    try {
      this.zeroconf.scan(MDNS_BARE_SERVICE_TYPE, PROTOCOL, DOMAIN);
      this.browseHealth = { state: "ready", updatedAt: Date.now() };
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.browseHealth = {
        state: "failed",
        error: error.message,
        updatedAt: Date.now()
      };
      throw error;
    }
  }
  async advertise(device) {
    const name = `OffGrid-${device.id}`;
    this.publishedName = name;
    this.advertiseHealth = { state: "starting", updatedAt: Date.now() };
    if (typeof this.zeroconf.publishService === "function") {
      try {
        this.zeroconf.publishService(
          MDNS_BARE_SERVICE_TYPE,
          PROTOCOL,
          DOMAIN,
          name,
          device.port,
          createTxtRecord(device)
        );
        this.advertiseHealth = { state: "ready", updatedAt: Date.now() };
      } catch (cause) {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        this.advertiseHealth = {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        };
        throw error;
      }
    } else {
      this.advertiseHealth = {
        state: "failed",
        error: "zeroconf publishing is unavailable",
        updatedAt: Date.now()
      };
      console.warn(
        "[sync] zeroconf.publishService unavailable \u2014 browse-only on this device"
      );
    }
  }
  async stopAdvertising() {
    if (this.publishedName && typeof this.zeroconf.unpublishService === "function") {
      this.zeroconf.unpublishService(this.publishedName);
    }
    this.publishedName = void 0;
    this.advertiseHealth = { state: "stopped", updatedAt: Date.now() };
  }
  onDeviceFound(callback) {
    this.foundCb = callback;
  }
  onDeviceLost(callback) {
    this.lostCb = callback;
  }
  async stop() {
    await this.stopAdvertising();
    this.zeroconf.stop();
    this.zeroconf.removeDeviceListeners?.();
    this.listenersRegistered = false;
    this.peers.clear();
    this.browseHealth = { state: "stopped", updatedAt: Date.now() };
    this.advertiseHealth = { state: "stopped", updatedAt: Date.now() };
  }
  getDiscoveryHealthSnapshot() {
    return {
      routes: [
        {
          id: "lan",
          browse: { ...this.browseHealth },
          advertise: { ...this.advertiseHealth },
          peerCount: this.peers.size
        }
      ]
    };
  }
};
export {
  RnDiscovery,
  connectableHost
};
//# sourceMappingURL=rn-discovery.mjs.map