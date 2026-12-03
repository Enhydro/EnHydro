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

// src/adapters/rn-discovery.ts
var rn_discovery_exports = {};
__export(rn_discovery_exports, {
  RnDiscovery: () => RnDiscovery,
  connectableHost: () => connectableHost
});
module.exports = __toCommonJS(rn_discovery_exports);

// src/discovery/address-rules.ts
function isLinkLocal(address) {
  return address.startsWith("169.254.") || address.toLowerCase().startsWith("fe80:");
}
function isUnspecified(address) {
  return address === "0.0.0.0" || address === "::";
}
function isNumericAddress(address) {
  return /^[0-9.]+$/.test(address) || address.includes(":");
}
function isIpv4(address) {
  return address.includes(".") && !address.includes(":");
}

// src/discovery/connectable-host.ts
function connectableHost(svc, allowHostname = false) {
  const numeric = (svc.addresses ?? []).filter(
    (address) => isNumericAddress(address) && !isUnspecified(address)
  );
  const routable = numeric.filter((address) => !isLinkLocal(address));
  return routable.find(isIpv4) ?? routable[0] ?? // Only link-local left. Still worth a try - it is what an ad-hoc/AirDrop-style link looks like -
  // but only after every routable option has been ruled out.
  numeric.find(isIpv4) ?? numeric[0] ?? (svc.host && allowHostname ? svc.host : void 0);
}

// src/discovery/index.ts
var MDNS_BARE_SERVICE_TYPE = "offgrid";
var MDNS_SERVICE_TYPE = `_${MDNS_BARE_SERVICE_TYPE}._tcp`;
var MDNS_DOMAIN = "local";
var TXT_DEVICE_ID = "id";
var TXT_DEVICE_NAME = "name";
var TXT_PLATFORM = "platform";
var TXT_VERSION = "version";
var TXT_CAPABILITIES = "caps";
var TXT_ADDRESS = "addr";
function createTxtRecord(device) {
  return {
    [TXT_DEVICE_ID]: device.id,
    [TXT_DEVICE_NAME]: device.name,
    [TXT_PLATFORM]: device.platform,
    [TXT_VERSION]: device.version,
    ...device.capabilities?.modelTransfer ? { [TXT_CAPABILITIES]: "model-transfer" } : {},
    // Only a real address is worth publishing. A wildcard bind (0.0.0.0) or a name says nothing a
    // peer can dial, so it is left out rather than advertised as though it were an address.
    ...isDialableAddress(device.host) ? { [TXT_ADDRESS]: device.host } : {}
  };
}
function isDialableAddress(host) {
  if (!host) return false;
  if (host === "0.0.0.0" || host === "::" || host === "127.0.0.1") return false;
  return /^[0-9.]+$/.test(host) || host.includes(":");
}
function parseTxtRecord(txt, host, port) {
  const id = txt[TXT_DEVICE_ID];
  const name = txt[TXT_DEVICE_NAME];
  const platform = txt[TXT_PLATFORM];
  const version = txt[TXT_VERSION];
  const capabilities = new Set((txt[TXT_CAPABILITIES] ?? "").split(","));
  if (!id || !name || !platform || !version) {
    return null;
  }
  const advertised = txt[TXT_ADDRESS];
  const resolved = isDialableAddress(advertised) ? advertised : isDialableAddress(host) ? host : host;
  return {
    id,
    name,
    platform,
    version,
    host: resolved,
    port,
    ...capabilities.has("model-transfer") ? { capabilities: { modelTransfer: true } } : {}
  };
}
function createDiscoveredDevice(device) {
  return {
    ...device,
    lastSeen: Date.now()
  };
}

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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  RnDiscovery,
  connectableHost
});
//# sourceMappingURL=rn-discovery.js.map