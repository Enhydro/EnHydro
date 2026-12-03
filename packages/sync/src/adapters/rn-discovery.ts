// React Native mDNS discovery for @offgrid/sync (mobile). Implements
// DiscoveryService over react-native-zeroconf (Android NSD / iOS Bonjour).
// Mirrors node-discovery.ts. The Zeroconf instance is INJECTED by the host so
// this package never imports react-native-zeroconf directly.
//
// Service type 'offgrid' resolves to _offgrid._tcp.local — identical to the
// desktop Node adapter, so phone and laptop find each other.

import { connectableHost } from "../discovery/connectable-host";
import type { DeviceInfo, DiscoveredDevice } from "../types";
import type { DiscoveryService } from "../discovery";
import type {
  SyncDiscoveryHealthSnapshot,
  SyncHealthFact,
} from "../discoverability-health";
import {
  createTxtRecord,
  parseTxtRecord,
  createDiscoveredDevice,
  isDialableAddress,
  MDNS_BARE_SERVICE_TYPE,
  MDNS_DOMAIN,
} from "../discovery";

const PROTOCOL = "tcp";
const DOMAIN = `${MDNS_DOMAIN}.`;

/** Minimal shape of a react-native-zeroconf resolved service. */
export interface RnZeroconfService {
  txt?: Record<string, string>;
  addresses?: string[];
  host?: string;
  port: number;
  name: string;
}

/** Minimal shape of the react-native-zeroconf instance we use. Publish methods
 *  are optional — not every RN zeroconf build can advertise; discovery still
 *  works one-way (we browse; a peer that can advertise gets found and dialed). */
export interface RnZeroconf {
  on(event: "resolved", cb: (service: RnZeroconfService) => void): void;
  on(event: "remove", cb: (name: string) => void): void;
  on(event: "error", cb: (err: unknown) => void): void;
  scan(type: string, protocol: string, domain: string): void;
  stop(): void;
  removeDeviceListeners?(): void;
  publishService?(
    type: string,
    protocol: string,
    domain: string,
    name: string,
    port: number,
    txt?: Record<string, string>,
  ): void;
  unpublishService?(name: string): void;
}

export class RnDiscovery implements DiscoveryService {
  private foundCb?: (device: DiscoveredDevice) => void;
  private lostCb?: (deviceId: string) => void;
  private publishedName?: string;
  private listenersRegistered = false;
  private readonly peers = new Set<string>();
  private browseHealth: SyncHealthFact = { state: "idle" };
  private advertiseHealth: SyncHealthFact = { state: "idle" };

  constructor(
    private readonly zeroconf: RnZeroconf,
    private readonly options: {
      /** True only where the OS resolves `.local` names for TCP connects (Apple platforms). */
      allowHostname?: boolean;
      log?: (message: string) => void;
    } = {},
  ) {}

  private get allowHostname(): boolean {
    return this.options.allowHostname ?? false;
  }

  private get log(): ((message: string) => void) | undefined {
    return this.options.log;
  }

  async start(): Promise<void> {
    if (!this.listenersRegistered) {
      this.zeroconf.on("resolved", (svc) => {
        const txt = svc.txt ?? {};
        // An address the ADVERTISER published (txt addr) beats anything resolved locally, so the
        // hostname question only arises when the peer published none.
        const host = connectableHost(svc, this.allowHostname);
        const info = parseTxtRecord(txt, host ?? "", svc.port);
        const dialable = info && isDialableAddress(info.host);
        if (info && dialable) {
          this.peers.add(info.id);
          this.browseHealth = { state: "ready", updatedAt: Date.now() };
          this.foundCb?.(createDiscoveredDevice(info));
        } else {
          // A peer we can see but cannot dial. Named, because the symptom on the device is a route
          // that reports itself available and then fails with "host unreachable".
          this.log?.(
            `[Discovery] resolved a peer with no dialable address (addresses=${svc.addresses?.length ?? 0} host=${svc.host ? "name" : "none"})`,
          );
        }
      });
      this.zeroconf.on("remove", (name) => {
        // name like "OffGrid-<id>._offgrid._tcp.local." — recover our device id.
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
          updatedAt: Date.now(),
        };
      });
      this.listenersRegistered = true;
    }
    await this.rescan();
  }

  startBrowsing(): Promise<void> {
    return this.start();
  }

  async stopBrowsing(): Promise<void> {
    this.zeroconf.stop();
    for (const deviceId of this.peers) this.lostCb?.(deviceId);
    this.peers.clear();
    this.browseHealth = { state: "stopped", updatedAt: Date.now() };
  }

  async rescan(): Promise<void> {
    this.browseHealth = { state: "starting", updatedAt: Date.now() };
    try {
      this.zeroconf.scan(MDNS_BARE_SERVICE_TYPE, PROTOCOL, DOMAIN);
      this.browseHealth = { state: "ready", updatedAt: Date.now() };
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.browseHealth = {
        state: "failed",
        error: error.message,
        updatedAt: Date.now(),
      };
      throw error;
    }
  }

  async advertise(device: DeviceInfo): Promise<void> {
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
          createTxtRecord(device),
        );
        this.advertiseHealth = { state: "ready", updatedAt: Date.now() };
      } catch (cause) {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        this.advertiseHealth = {
          state: "failed",
          error: error.message,
          updatedAt: Date.now(),
        };
        throw error;
      }
    } else {
      this.advertiseHealth = {
        state: "failed",
        error: "zeroconf publishing is unavailable",
        updatedAt: Date.now(),
      };
      console.warn(
        "[sync] zeroconf.publishService unavailable — browse-only on this device",
      );
    }
  }

  async stopAdvertising(): Promise<void> {
    if (
      this.publishedName &&
      typeof this.zeroconf.unpublishService === "function"
    ) {
      this.zeroconf.unpublishService(this.publishedName);
    }
    this.publishedName = undefined;
    this.advertiseHealth = { state: "stopped", updatedAt: Date.now() };
  }

  onDeviceFound(callback: (device: DiscoveredDevice) => void): void {
    this.foundCb = callback;
  }

  onDeviceLost(callback: (deviceId: string) => void): void {
    this.lostCb = callback;
  }

  async stop(): Promise<void> {
    await this.stopAdvertising();
    this.zeroconf.stop();
    this.zeroconf.removeDeviceListeners?.();
    this.listenersRegistered = false;
    this.peers.clear();
    this.browseHealth = { state: "stopped", updatedAt: Date.now() };
    this.advertiseHealth = { state: "stopped", updatedAt: Date.now() };
  }

  getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot {
    return {
      routes: [
        {
          id: "lan",
          browse: { ...this.browseHealth },
          advertise: { ...this.advertiseHealth },
          peerCount: this.peers.size,
        },
      ],
    };
  }
}

// Re-exported: this adapter was its published home before the rule moved out of it.
export { connectableHost };
