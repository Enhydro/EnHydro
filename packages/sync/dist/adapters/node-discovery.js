"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/adapters/node-discovery.ts
var node_discovery_exports = {};
__export(node_discovery_exports, {
  NodeDiscovery: () => NodeDiscovery
});
module.exports = __toCommonJS(node_discovery_exports);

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

// src/adapters/node-discovery.ts
var import_bonjour_service = require("bonjour-service");
var import_node_os = __toESM(require("os"));

// src/discovery/local-address-watch.ts
var DEFAULT_LOCAL_ADDRESS_POLL_MS = 5e3;
function watchLocalAddress(options) {
  const intervalMs = options.intervalMs ?? DEFAULT_LOCAL_ADDRESS_POLL_MS;
  const start = options.setInterval ?? ((handler, ms) => setInterval(handler, ms));
  const stop = options.clearInterval ?? ((handle2) => clearInterval(handle2));
  let previous = options.read();
  const handle = start(() => {
    const next = options.read();
    if (next === previous) return;
    previous = next;
    options.onChanged(next);
  }, intervalMs);
  return () => stop(handle);
}

// src/discovery/index.ts
var MDNS_BARE_SERVICE_TYPE = "offgrid";
var MDNS_SERVICE_TYPE = `_${MDNS_BARE_SERVICE_TYPE}._tcp`;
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
function sightingTxt(txt, previousTxt) {
  const current = txt ?? {};
  if (!previousTxt || current[TXT_DEVICE_ID]) return current;
  return {
    [TXT_DEVICE_ID]: previousTxt[TXT_DEVICE_ID] ?? "",
    [TXT_DEVICE_NAME]: previousTxt[TXT_DEVICE_NAME] ?? "",
    [TXT_PLATFORM]: previousTxt[TXT_PLATFORM] ?? "",
    [TXT_VERSION]: previousTxt[TXT_VERSION] ?? "",
    ...previousTxt[TXT_CAPABILITIES] ? { [TXT_CAPABILITIES]: previousTxt[TXT_CAPABILITIES] } : {},
    ...current
  };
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

// src/adapters/node-discovery.ts
var createBonjour = (onError, interfaceAddress) => {
  const bonjour = new import_bonjour_service.Bonjour(
    // Cast because `bonjour-service`'s published options type is narrower than what it does: it hands
    // the object straight to `multicast-dns` (`this.mdns = multicastDns(opts)`), which reads
    // `opts.interface` to restrict the sockets and to call `setMulticastInterface`. Verified in the
    // installed package rather than assumed - the option is honoured and only the .d.ts omits it.
    interfaceAddress ? { interface: interfaceAddress } : void 0,
    onError
  );
  bonjour.server?.mdns?.on("error", onError);
  return bonjour;
};
var NodeDiscovery = class {
  /** The current instance. Replaced when this machine's address moves, so it cannot be readonly. */
  get bonjour() {
    return this.bonjourInstance;
  }
  browser;
  published;
  foundCallback;
  lostCallback;
  browserGeneration = 0;
  peers = /* @__PURE__ */ new Set();
  browseState = "idle";
  advertiseState = "idle";
  lastError;
  healthUpdatedAt = Date.now();
  bonjourInstance;
  onError;
  factory;
  interfaceAddress;
  advertised;
  stopAddressWatch;
  constructor(onError = () => void 0, factory = createBonjour, readInterfaceAddress = () => void 0, startAddressWatch = watchLocalAddress) {
    this.onError = onError;
    this.factory = factory;
    this.interfaceAddress = readInterfaceAddress();
    this.bonjourInstance = this.createBoundBonjour();
    this.stopAddressWatch = startAddressWatch({
      read: readInterfaceAddress,
      onChanged: (address) => {
        void this.rebind(address);
      }
    });
  }
  createBoundBonjour() {
    return this.factory((error) => {
      this.lastError = error.message;
      this.browseState = "failed";
      this.advertiseState = "failed";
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
  async rebind(address) {
    if (address === this.interfaceAddress) return;
    this.interfaceAddress = address;
    const wasBrowsing = this.browser !== void 0;
    const advertised = this.advertised;
    await this.stopAdvertising().catch(() => void 0);
    this.browser?.stop();
    this.browser = void 0;
    this.bonjourInstance.destroy();
    this.bonjourInstance = this.createBoundBonjour();
    if (wasBrowsing) await this.start();
    if (advertised) await this.advertise(advertised);
  }
  async start() {
    if (this.browser) return;
    const generation = ++this.browserGeneration;
    this.browser = this.bonjour.find({ type: MDNS_BARE_SERVICE_TYPE });
    this.browseState = "ready";
    this.lastError = void 0;
    this.healthUpdatedAt = Date.now();
    const sighting = (service, previous) => {
      if (generation !== this.browserGeneration) return;
      const txt = sightingTxt(service.txt, previous?.txt);
      const host = connectableHost(service, true) ?? "";
      const device = parseTxtRecord(txt, host, service.port);
      if (device) {
        this.peers.add(device.id);
        this.foundCallback?.(createDiscoveredDevice(device));
      }
    };
    this.browser.on("up", (service) => sighting(service));
    this.browser.on(
      "srv-update",
      (service, previous) => sighting(service, previous)
    );
    this.browser.on(
      "txt-update",
      (service, previous) => sighting(service, previous)
    );
    this.browser.on("down", (service) => {
      if (generation !== this.browserGeneration) return;
      const txt = service.txt ?? {};
      const deviceId = txt.id || service.name;
      this.peers.delete(deviceId);
      this.lostCallback?.(deviceId);
    });
  }
  startBrowsing() {
    return this.start();
  }
  async stopBrowsing() {
    this.browserGeneration += 1;
    this.browser?.stop();
    this.browser = void 0;
    for (const deviceId of this.peers) this.lostCallback?.(deviceId);
    this.peers.clear();
    this.browseState = "stopped";
    this.healthUpdatedAt = Date.now();
  }
  async advertise(device) {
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
      host: `${import_node_os.default.hostname().replace(/\.local\.?$/, "")}.local`,
      // Identity/configuration may be remembered, but this adapter's watched interface is the SSOT
      // for where the device lives now. Republishing the original host after a network move made the
      // socket use the home address while TXT kept announcing the old office address.
      txt: createTxtRecord({
        ...device,
        ...this.interfaceAddress ? { host: this.interfaceAddress } : {}
      })
    });
    this.advertiseState = "ready";
    this.lastError = void 0;
    this.healthUpdatedAt = Date.now();
  }
  async stopAdvertising() {
    await new Promise((resolve) => {
      if (!this.published) {
        resolve();
        return;
      }
      this.published.stop?.(() => resolve());
      this.published = void 0;
      this.advertiseState = "stopped";
      this.healthUpdatedAt = Date.now();
      setTimeout(resolve, 50).unref?.();
    });
  }
  onDeviceFound(callback) {
    this.foundCallback = callback;
  }
  onDeviceLost(callback) {
    this.lostCallback = callback;
  }
  async rescan() {
    const previous = this.browser;
    this.browser = void 0;
    await this.start();
    previous?.stop();
  }
  getDiscoveryHealthSnapshot() {
    return {
      routes: [
        {
          id: "lan",
          browse: {
            state: this.browseState,
            ...this.lastError ? { error: this.lastError } : {},
            updatedAt: this.healthUpdatedAt
          },
          advertise: {
            state: this.advertiseState,
            ...this.lastError ? { error: this.lastError } : {},
            updatedAt: this.healthUpdatedAt
          },
          peerCount: this.peers.size
        }
      ]
    };
  }
  async stop() {
    this.browserGeneration += 1;
    this.stopAddressWatch?.();
    this.stopAddressWatch = void 0;
    this.advertised = void 0;
    await this.stopBrowsing();
    await this.stopAdvertising();
    this.bonjour.destroy();
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  NodeDiscovery
});
//# sourceMappingURL=node-discovery.js.map