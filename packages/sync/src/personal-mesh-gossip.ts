import { generateMessageId } from "./crypto";
import type {
  PersonalMeshReconciliationReason,
  PersonalMeshReconciliationSnapshot,
} from "./personal-mesh-entitlement";
import {
  PAIRING_QR_FUTURE_CLOCK_SKEW_MS,
  PAIRING_QR_MAX_ROUTES,
  PAIRING_QR_VALIDITY_MS,
  validatePairingQrRoute,
  type PairingQrRoute,
} from "./pairing-qr";

export const PERSONAL_MESH_GOSSIP_CHANNEL = "personal-mesh-registry-v1";
export const PERSONAL_MESH_GOSSIP_VERSION = 1;
export const PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT = 256;
export const PERSONAL_MESH_GOSSIP_DEDUPE_MS = 24 * 60 * 60 * 1000;

export interface PersonalMeshRegistryChangedMessage {
  type: "registry_changed";
  version: 1;
  id: string;
  originDeviceId: string;
  createdAt: number;
}

export interface PersonalMeshRoutesAnnouncedMessage {
  type: "routes_announced";
  version: 1;
  id: string;
  originDeviceId: string;
  createdAt: number;
  routes: PairingQrRoute[];
}

export type PersonalMeshGossipMessage =
  | PersonalMeshRegistryChangedMessage
  | PersonalMeshRoutesAnnouncedMessage;

export interface PersonalMeshAdmittedRouteAnnouncement {
  originDeviceId: string;
  routes: readonly PairingQrRoute[];
}

export interface PersonalMeshGossipSnapshot {
  eventId: string;
  originDeviceId: string;
  sourceDeviceId?: string;
  stage: "publishing" | "received" | "reconciling" | "relayed" | "settled";
  deliveredTo: string[];
  reconciliation?: Pick<
    PersonalMeshReconciliationSnapshot,
    "state" | "issue" | "installations"
  >;
}

interface PersonalMeshGossipProgress {
  sourceDeviceId?: string;
  deliveredTo: string[];
  reconciliation?: PersonalMeshReconciliationSnapshot;
}

export interface PersonalMeshGossipAdapter {
  localDeviceId: string;
  connectedDeviceIds(): readonly string[];
  sendMessage(
    deviceId: string,
    channel: string,
    data: unknown,
  ): boolean | Promise<boolean>;
  reconcile(
    reason: Extract<
      PersonalMeshReconciliationReason,
      "peer_connected" | "registry_changed"
    >,
  ): Promise<PersonalMeshReconciliationSnapshot | undefined>;
  now?: () => number;
  createEventId?: () => string;
  onAdmittedRoutes?(
    announcement: PersonalMeshAdmittedRouteAnnouncement,
  ): void | Promise<void>;
  onChanged?(snapshot: PersonalMeshGossipSnapshot): void;
}

/**
 * Fast, authenticated invalidation for the authoritative personal-mesh registry.
 *
 * This never carries an eviction command or an entitlement credential. A receiving peer verifies
 * the authoritative registry through its private provider adapter before retiring local trust.
 * Offline peers converge through `peerConnected`, while online peers relay each admitted event
 * once to the rest of the connected mesh.
 */
export class PersonalMeshGossipCoordinator {
  private readonly seen = new Map<string, number>();

  constructor(private readonly adapter: PersonalMeshGossipAdapter) {}

  async publishRegistryChanged(): Promise<PersonalMeshRegistryChangedMessage> {
    const message: PersonalMeshRegistryChangedMessage = {
      type: "registry_changed",
      version: PERSONAL_MESH_GOSSIP_VERSION,
      id: this.adapter.createEventId?.() ?? generateMessageId(),
      originDeviceId: this.adapter.localDeviceId,
      createdAt: this.now(),
    };
    this.remember(message.id, message.createdAt);
    this.publish(message, "publishing", { deliveredTo: [] });
    const deliveredTo = await this.relay(message);
    this.publish(message, "settled", { deliveredTo });
    return message;
  }

  async publishRoutes(
    values: readonly PairingQrRoute[],
  ): Promise<PersonalMeshRoutesAnnouncedMessage> {
    const routes = canonicalRoutes(values);
    if (routes.length === 0) {
      throw new Error("A route announcement needs a safe LAN or Tailscale route.");
    }
    const message: PersonalMeshRoutesAnnouncedMessage = {
      type: "routes_announced",
      version: PERSONAL_MESH_GOSSIP_VERSION,
      id: this.adapter.createEventId?.() ?? generateMessageId(),
      originDeviceId: this.adapter.localDeviceId,
      createdAt: this.now(),
      routes,
    };
    this.remember(message.id, message.createdAt);
    this.publish(message, "publishing", { deliveredTo: [] });
    const deliveredTo = await this.relay(message);
    this.publish(message, "settled", { deliveredTo });
    return message;
  }

  async onMessage(sourceDeviceId: string, value: unknown): Promise<boolean> {
    const message = admitPersonalMeshRegistryChangedMessage(value);
    if (!message) return this.onRoutesMessage(sourceDeviceId, value);
    if (this.hasSeen(message.id)) return true;
    this.remember(message.id, message.createdAt);
    this.publish(message, "received", { sourceDeviceId, deliveredTo: [] });

    const deliveredTo = await this.relay(message, sourceDeviceId);
    this.publish(message, "relayed", { sourceDeviceId, deliveredTo });
    this.publish(message, "reconciling", { sourceDeviceId, deliveredTo });
    const reconciliation = await this.adapter.reconcile("registry_changed");
    this.publish(message, "settled", {
      sourceDeviceId,
      deliveredTo,
      reconciliation,
    });
    return true;
  }

  private async onRoutesMessage(
    sourceDeviceId: string,
    value: unknown,
  ): Promise<boolean> {
    const message = admitPersonalMeshRoutesAnnouncedMessage(value, this.now());
    if (!message) return false;
    if (message.originDeviceId === this.adapter.localDeviceId) return true;
    if (this.hasSeen(message.id)) return true;
    this.remember(message.id, message.createdAt);
    this.publish(message, "received", { sourceDeviceId, deliveredTo: [] });

    this.publish(message, "reconciling", {
      sourceDeviceId,
      deliveredTo: [],
    });
    const reconciliation = await this.adapter.reconcile("registry_changed");
    if (!rosterAdmits(reconciliation, message.originDeviceId)) {
      this.publish(message, "settled", {
        sourceDeviceId,
        deliveredTo: [],
        reconciliation,
      });
      return true;
    }

    const deliveredTo = await this.relay(message, sourceDeviceId);
    this.publish(message, "relayed", { sourceDeviceId, deliveredTo });
    // Propagation must not depend on this host reaching the announced origin. A dead first route can
    // take a full transport timeout, while another connected peer may already have a working path.
    // Relay the admitted fact first; host reconnect remains a local best-effort consequence.
    await this.adapter.onAdmittedRoutes?.({
      originDeviceId: message.originDeviceId,
      routes: message.routes.map((route) => ({ ...route })),
    });
    this.publish(message, "settled", {
      sourceDeviceId,
      deliveredTo,
      reconciliation,
    });
    return true;
  }

  async peerConnected(
    _deviceId: string,
  ): Promise<PersonalMeshReconciliationSnapshot | undefined> {
    return this.adapter.reconcile("peer_connected");
  }

  private async relay(
    message: PersonalMeshGossipMessage,
    sourceDeviceId?: string,
  ): Promise<string[]> {
    const peers = [...new Set(this.adapter.connectedDeviceIds())].filter(
      (deviceId) =>
        deviceId !== this.adapter.localDeviceId && deviceId !== sourceDeviceId,
    );
    const results = await Promise.all(
      peers.map(async (deviceId) => ({
        deviceId,
        delivered: await this.adapter.sendMessage(
          deviceId,
          PERSONAL_MESH_GOSSIP_CHANNEL,
          message,
        ),
      })),
    );
    return results
      .filter((result) => result.delivered)
      .map((result) => result.deviceId);
  }

  private hasSeen(id: string): boolean {
    this.prune();
    return this.seen.has(id);
  }

  private remember(id: string, createdAt: number): void {
    this.prune();
    this.seen.set(id, createdAt);
    while (this.seen.size > PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT) {
      const oldest = this.seen.keys().next().value;
      if (typeof oldest !== "string") break;
      this.seen.delete(oldest);
    }
  }

  private prune(): void {
    const cutoff = this.now() - PERSONAL_MESH_GOSSIP_DEDUPE_MS;
    for (const [id, createdAt] of this.seen) {
      if (createdAt >= cutoff) continue;
      this.seen.delete(id);
    }
  }

  private publish(
    message: PersonalMeshGossipMessage,
    stage: PersonalMeshGossipSnapshot["stage"],
    progress: PersonalMeshGossipProgress,
  ): void {
    const { sourceDeviceId, deliveredTo, reconciliation } = progress;
    this.adapter.onChanged?.({
      eventId: message.id,
      originDeviceId: message.originDeviceId,
      sourceDeviceId,
      stage,
      deliveredTo: [...deliveredTo],
      reconciliation: reconciliation
        ? {
            state: reconciliation.state,
            issue: reconciliation.issue,
            installations: reconciliation.installations,
          }
        : undefined,
    });
  }

  private now(): number {
    return this.adapter.now?.() ?? Date.now();
  }
}

export function admitPersonalMeshRoutesAnnouncedMessage(
  value: unknown,
  now = Date.now(),
): PersonalMeshRoutesAnnouncedMessage | undefined {
  if (!isRoutesMessageEnvelope(value)) return undefined;
  if (!admitRouteAnnouncementTime(value.createdAt, now)) return undefined;
  const routes = strictRoutes(value.routes);
  if (!routes) return undefined;
  return {
    type: "routes_announced",
    version: PERSONAL_MESH_GOSSIP_VERSION,
    id: value.id as string,
    originDeviceId: value.originDeviceId as string,
    createdAt: value.createdAt as number,
    routes,
  };
}

export function admitPersonalMeshRegistryChangedMessage(
  value: unknown,
): PersonalMeshRegistryChangedMessage | undefined {
  if (!isRecord(value)) return undefined;
  const keys = Object.keys(value).sort();
  if (
    keys.length !== 5 ||
    keys[0] !== "createdAt" ||
    keys[1] !== "id" ||
    keys[2] !== "originDeviceId" ||
    keys[3] !== "type" ||
    keys[4] !== "version" ||
    value.type !== "registry_changed" ||
    value.version !== PERSONAL_MESH_GOSSIP_VERSION ||
    !safeIdentity(value.id, 128) ||
    !safeIdentity(value.originDeviceId, 256) ||
    !Number.isSafeInteger(value.createdAt) ||
    (value.createdAt as number) < 0
  ) {
    return undefined;
  }
  return {
    type: "registry_changed",
    version: PERSONAL_MESH_GOSSIP_VERSION,
    id: value.id as string,
    originDeviceId: value.originDeviceId as string,
    createdAt: value.createdAt as number,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRoutesMessageEnvelope(value: unknown): value is {
  type: "routes_announced";
  version: 1;
  id: string;
  originDeviceId: string;
  createdAt: number;
  routes: unknown[];
} {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value).sort();
  return (
    keys.length === 6 &&
    keys[0] === "createdAt" &&
    keys[1] === "id" &&
    keys[2] === "originDeviceId" &&
    keys[3] === "routes" &&
    keys[4] === "type" &&
    keys[5] === "version" &&
    value.type === "routes_announced" &&
    value.version === PERSONAL_MESH_GOSSIP_VERSION &&
    safeIdentity(value.id, 128) &&
    safeIdentity(value.originDeviceId, 256) &&
    Array.isArray(value.routes) &&
    value.routes.length > 0 &&
    value.routes.length <= PAIRING_QR_MAX_ROUTES
  );
}

function admitRouteAnnouncementTime(createdAt: number, now: number): boolean {
  return (
    Number.isSafeInteger(createdAt) &&
    createdAt >= 0 &&
    Number.isSafeInteger(now) &&
    now >= 0 &&
    createdAt <= now + PAIRING_QR_FUTURE_CLOCK_SKEW_MS &&
    now - createdAt <= PAIRING_QR_VALIDITY_MS
  );
}

function safeIdentity(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength &&
    value.trim() === value
  );
}

function strictRoutes(values: readonly unknown[]): PairingQrRoute[] | undefined {
  const routes: PairingQrRoute[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (!isRecord(value)) return undefined;
    const keys = Object.keys(value).sort();
    if (
      keys.length !== 3 ||
      keys[0] !== "host" ||
      keys[1] !== "kind" ||
      keys[2] !== "port"
    ) {
      return undefined;
    }
    const route = validatePairingQrRoute(value);
    if (
      !route ||
      value.kind !== route.kind ||
      value.host !== route.host ||
      value.port !== route.port
    ) {
      return undefined;
    }
    const identity = routeIdentity(route);
    if (seen.has(identity)) return undefined;
    seen.add(identity);
    routes.push(route);
  }
  return routes;
}

function canonicalRoutes(values: readonly PairingQrRoute[]): PairingQrRoute[] {
  const routes: PairingQrRoute[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const route = validatePairingQrRoute(value);
    if (!route) continue;
    const identity = routeIdentity(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length === PAIRING_QR_MAX_ROUTES) break;
  }
  return routes;
}

function routeIdentity(route: PairingQrRoute): string {
  return `${route.kind}|${route.host}|${route.port}`;
}

function rosterAdmits(
  reconciliation: PersonalMeshReconciliationSnapshot | undefined,
  deviceId: string,
): boolean {
  return (
    reconciliation?.registry.freshness === "fresh" &&
    reconciliation.registry.installations.some(
      (installation) => installation.syncDeviceId === deviceId,
    )
  );
}
