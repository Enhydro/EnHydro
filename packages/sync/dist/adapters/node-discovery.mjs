import {
  MDNS_BARE_SERVICE_TYPE,
  connectableHost,
  createDiscoveredDevice,
  createTxtRecord,
  parseTxtRecord,
  sightingTxt,
  watchLocalAddress
} from "../chunk-KJ7SD3CG.mjs";

// src/adapters/node-discovery.ts
import { Bonjour } from "bonjour-service";
import os from "os";
var createBonjour = (onError, interfaceAddress) => {
  const bonjour = new Bonjour(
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
      host: `${os.hostname().replace(/\.local\.?$/, "")}.local`,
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
export {
  NodeDiscovery
};
//# sourceMappingURL=node-discovery.mjs.map