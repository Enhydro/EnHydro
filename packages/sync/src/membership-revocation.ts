import {
  deriveLegacyMembershipId,
  deriveMembershipRevocationSecret,
  generateMessageId,
} from "./crypto";
import type {
  DeviceInfo,
  MembershipAckMessage,
  MembershipRevokeMessage,
  PairedDevice,
} from "./types";

export const DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS = 10_000;

export type MembershipRevocationOutcome = "applied" | "duplicate" | "stale";

export interface PendingMembershipRevocation {
  device: DeviceInfo;
  membershipId: string;
  revocationId: string;
  revocationSecret: string;
  requestedAt: number;
  dismissedAt?: number;
}

export interface MembershipRevocationTombstone {
  deviceId: string;
  membershipId: string;
  revocationId: string;
  revocationSecret: string;
  revokedAt: number;
}

/**
 * Last-mile durable storage. Each mutation must be atomic for one device. The shared coordinator
 * decides every state transition; hosts only map these records to SQLite, Keychain, or AsyncStorage.
 */
export interface MembershipRevocationPersistence {
  getActive(
    deviceId: string,
  ): Promise<PairedDevice | undefined> | PairedDevice | undefined;
  beginLocal(
    active: PairedDevice,
    pending: PendingMembershipRevocation,
  ): Promise<boolean> | boolean;
  listPending():
    Promise<PendingMembershipRevocation[]> | PendingMembershipRevocation[];
  getPending(
    deviceId: string,
  ):
    | Promise<PendingMembershipRevocation | undefined>
    | PendingMembershipRevocation
    | undefined;
  getTombstone(
    deviceId: string,
    membershipId: string,
  ):
    | Promise<MembershipRevocationTombstone | undefined>
    | MembershipRevocationTombstone
    | undefined;
  applyRemote(
    expectedActive: PairedDevice,
    tombstone: MembershipRevocationTombstone,
  ): Promise<boolean> | boolean;
  completeLocal(
    pending: PendingMembershipRevocation,
    tombstone: MembershipRevocationTombstone,
  ): Promise<boolean> | boolean;
  setPendingDismissed(
    deviceId: string,
    revocationId: string,
    dismissedAt?: number,
  ): Promise<boolean> | boolean;
  getRevocationSecret(
    deviceId: string,
    membershipId: string,
  ): Promise<string | undefined> | string | undefined;
}

export interface MembershipRevocationSnapshot {
  device: DeviceInfo;
  membershipId: string;
  revocationId: string;
  stage: "pending" | "delivering" | "completed" | "failed";
  requestedAt: number;
  updatedAt: number;
  dismissedAt?: number;
  error?: string;
  copy: {
    title: string;
    description: string;
  };
  actions: {
    retry: {
      visible: boolean;
      enabled: boolean;
      label: string;
    };
    dismiss: {
      visible: boolean;
      enabled: boolean;
      label: string;
    };
  };
}

export interface MembershipRevocationChannel {
  blockApplicationTraffic(deviceId: string, membershipId: string): void;
  sendOnActiveSession(
    deviceId: string,
    message: MembershipRevokeMessage,
  ): boolean;
  connectRestricted(pending: PendingMembershipRevocation): Promise<void>;
  sendOnRestrictedSession(
    deviceId: string,
    membershipId: string,
    message: MembershipRevokeMessage,
  ): boolean;
  sendAcknowledgement(
    deviceId: string,
    membershipId: string,
    message: MembershipAckMessage,
  ): boolean;
  closeMembershipSession(deviceId: string, membershipId: string): void;
}

export interface MembershipRevocationCoordinatorOptions {
  localDeviceId: string;
  persistence: MembershipRevocationPersistence;
  channel: MembershipRevocationChannel;
  onChanged?: (snapshot: MembershipRevocationSnapshot) => void;
  onRevoked?: (
    deviceId: string,
    membershipId: string,
    direction: "local" | "remote",
  ) => void;
}

function revokeMessage(
  pending: PendingMembershipRevocation,
): MembershipRevokeMessage {
  return {
    type: "membership_revoke",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      membershipId: pending.membershipId,
      revocationId: pending.revocationId,
      requestedAt: pending.requestedAt,
    },
  };
}

function acknowledgement(
  message: MembershipRevokeMessage,
  outcome: MembershipRevocationOutcome,
): MembershipAckMessage {
  return {
    type: "membership_ack",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      membershipId: message.payload.membershipId,
      revocationId: message.payload.revocationId,
      outcome,
    },
  };
}

function tombstoneFor(
  pending: PendingMembershipRevocation,
  revokedAt = Date.now(),
): MembershipRevocationTombstone {
  return {
    deviceId: pending.device.id,
    membershipId: pending.membershipId,
    revocationId: pending.revocationId,
    revocationSecret: pending.revocationSecret,
    revokedAt,
  };
}

export class MembershipRevocationCoordinator {
  private snapshots = new Map<string, MembershipRevocationSnapshot>();
  private deliveries = new Map<string, Promise<void>>();

  constructor(
    private readonly options: MembershipRevocationCoordinatorOptions,
  ) {}

  async start(): Promise<void> {
    const pending = await this.options.persistence.listPending();
    for (const record of pending) {
      this.project(record, "pending");
      void this.deliver(record);
    }
  }

  list(): MembershipRevocationSnapshot[] {
    return [...this.snapshots.values()]
      .filter(({ dismissedAt }) => dismissedAt === undefined)
      .sort((left, right) => left.requestedAt - right.requestedAt);
  }

  /** An explicit new membership generation supersedes every older revocation for the device. */
  supersede(deviceId: string): void {
    for (const [revocationId, snapshot] of this.snapshots) {
      if (snapshot.device.id === deviceId) this.snapshots.delete(revocationId);
    }
  }

  async forget(
    deviceId: string,
    expectedMembershipId?: string,
  ): Promise<MembershipRevocationSnapshot | undefined> {
    const existing = await this.options.persistence.getPending(deviceId);
    if (existing) {
      if (
        expectedMembershipId !== undefined &&
        existing.membershipId !== expectedMembershipId
      ) {
        return undefined;
      }
      if (existing.dismissedAt !== undefined) {
        if (
          await this.options.persistence.setPendingDismissed(
            existing.device.id,
            existing.revocationId,
            undefined,
          )
        ) {
          delete existing.dismissedAt;
          this.project(existing, "pending");
        }
      }
      await this.deliver(existing);
      return (
        this.snapshots.get(existing.revocationId) ??
        this.project(existing, "pending")
      );
    }
    const active = await this.options.persistence.getActive(deviceId);
    if (!active) return undefined;
    const membershipId =
      active.membershipId ??
      deriveLegacyMembershipId(
        active.sharedSecret,
        this.options.localDeviceId,
        active.id,
      );
    if (
      expectedMembershipId !== undefined &&
      membershipId !== expectedMembershipId
    ) {
      return undefined;
    }
    const pending: PendingMembershipRevocation = {
      device: {
        id: active.id,
        name: active.name,
        platform: active.platform,
        version: active.version,
        host: active.host,
        port: active.port,
      },
      membershipId,
      revocationId: generateMessageId(),
      revocationSecret: deriveMembershipRevocationSecret(
        active.sharedSecret,
        membershipId,
      ),
      requestedAt: Date.now(),
    };
    if (!(await this.options.persistence.beginLocal(active, pending))) {
      const raced = await this.options.persistence.getPending(deviceId);
      return raced
        ? (this.snapshots.get(raced.revocationId) ??
            this.project(raced, "pending"))
        : undefined;
    }
    this.options.channel.blockApplicationTraffic(deviceId, membershipId);
    this.options.onRevoked?.(deviceId, membershipId, "local");
    const snapshot = this.project(pending, "pending");
    await this.deliver(pending);
    return snapshot;
  }

  async retry(device: DeviceInfo): Promise<boolean> {
    let pending = await this.options.persistence.getPending(device.id);
    if (!pending) return false;
    const inFlight = this.deliveries.get(pending.revocationId);
    if (inFlight) {
      await inFlight;
      pending = await this.options.persistence.getPending(device.id);
      if (!pending) return true;
    }
    pending.device = { ...device };
    await this.deliver(pending);
    return true;
  }

  async dismiss(revocationId: string): Promise<boolean> {
    const snapshot = this.snapshots.get(revocationId);
    if (
      !snapshot ||
      snapshot.stage !== "failed" ||
      snapshot.dismissedAt !== undefined
    ) {
      return false;
    }
    const pending = await this.options.persistence.getPending(
      snapshot.device.id,
    );
    if (!pending || pending.revocationId !== revocationId) return false;
    const dismissedAt = Date.now();
    if (
      !(await this.options.persistence.setPendingDismissed(
        pending.device.id,
        revocationId,
        dismissedAt,
      ))
    ) {
      return false;
    }
    pending.dismissedAt = dismissedAt;
    this.project(pending, "failed", snapshot.error);
    return true;
  }

  async receive(
    deviceId: string,
    message: MembershipRevokeMessage | MembershipAckMessage,
  ): Promise<void> {
    if (message.type === "membership_ack") {
      await this.receiveAcknowledgement(deviceId, message);
      return;
    }
    await this.receiveRevocation(deviceId, message);
  }

  private async deliver(pending: PendingMembershipRevocation): Promise<void> {
    const existing = this.deliveries.get(pending.revocationId);
    if (existing) return existing;
    const delivery = this.deliverOnce(pending).finally(() => {
      this.deliveries.delete(pending.revocationId);
    });
    this.deliveries.set(pending.revocationId, delivery);
    return delivery;
  }

  private async deliverOnce(
    pending: PendingMembershipRevocation,
  ): Promise<void> {
    if (!(await this.isCurrent(pending))) return;
    this.project(pending, "delivering");
    const message = revokeMessage(pending);
    if (this.options.channel.sendOnActiveSession(pending.device.id, message))
      return;
    try {
      await this.options.channel.connectRestricted(pending);
      if (
        !this.options.channel.sendOnRestrictedSession(
          pending.device.id,
          pending.membershipId,
          message,
        )
      ) {
        throw new Error(
          "The peer did not accept the restricted revocation session.",
        );
      }
    } catch (cause) {
      if (!(await this.isCurrent(pending))) return;
      this.project(
        pending,
        "failed",
        cause instanceof Error ? cause.message : String(cause),
      );
    }
  }

  private async isCurrent(
    pending: PendingMembershipRevocation,
  ): Promise<boolean> {
    const current = await this.options.persistence.getPending(
      pending.device.id,
    );
    return (
      current?.membershipId === pending.membershipId &&
      current.revocationId === pending.revocationId
    );
  }

  private async receiveRevocation(
    deviceId: string,
    message: MembershipRevokeMessage,
  ): Promise<void> {
    const { membershipId, revocationId, requestedAt } = message.payload;
    const duplicate = await this.options.persistence.getTombstone(
      deviceId,
      membershipId,
    );
    let outcome: MembershipRevocationOutcome = duplicate
      ? "duplicate"
      : "stale";
    if (!duplicate) {
      const active = await this.options.persistence.getActive(deviceId);
      const activeMembershipId = active
        ? (active.membershipId ??
          deriveLegacyMembershipId(
            active.sharedSecret,
            this.options.localDeviceId,
            active.id,
          ))
        : undefined;
      if (active && activeMembershipId === membershipId) {
        const revocationSecret = deriveMembershipRevocationSecret(
          active.sharedSecret,
          membershipId,
        );
        const tombstone: MembershipRevocationTombstone = {
          deviceId,
          membershipId,
          revocationId,
          revocationSecret,
          revokedAt: Math.max(Date.now(), requestedAt),
        };
        if (await this.options.persistence.applyRemote(active, tombstone)) {
          outcome = "applied";
          this.options.channel.blockApplicationTraffic(deviceId, membershipId);
          this.options.onRevoked?.(deviceId, membershipId, "remote");
        } else {
          const raced = await this.options.persistence.getTombstone(
            deviceId,
            membershipId,
          );
          outcome = raced ? "duplicate" : "stale";
        }
      }
    }
    this.options.channel.sendAcknowledgement(
      deviceId,
      membershipId,
      acknowledgement(message, outcome),
    );
    queueMicrotask(() =>
      this.options.channel.closeMembershipSession(deviceId, membershipId),
    );
  }

  private async receiveAcknowledgement(
    deviceId: string,
    message: MembershipAckMessage,
  ): Promise<void> {
    const pending = await this.options.persistence.getPending(deviceId);
    if (
      !pending ||
      pending.membershipId !== message.payload.membershipId ||
      pending.revocationId !== message.payload.revocationId
    ) {
      return;
    }
    const tombstone = tombstoneFor(pending);
    if (await this.options.persistence.completeLocal(pending, tombstone)) {
      this.project(pending, "completed");
      this.options.channel.closeMembershipSession(
        deviceId,
        pending.membershipId,
      );
    }
  }

  private project(
    pending: PendingMembershipRevocation,
    stage: MembershipRevocationSnapshot["stage"],
    error?: string,
  ): MembershipRevocationSnapshot {
    const snapshot: MembershipRevocationSnapshot = {
      device: pending.device,
      membershipId: pending.membershipId,
      revocationId: pending.revocationId,
      stage,
      requestedAt: pending.requestedAt,
      updatedAt: Date.now(),
      ...(pending.dismissedAt !== undefined
        ? { dismissedAt: pending.dismissedAt }
        : {}),
      ...(error ? { error } : {}),
      copy: projectMembershipRevocationCopy(stage, pending.device.name, error),
      actions: {
        retry: {
          visible: stage === "failed" && pending.dismissedAt === undefined,
          enabled: stage === "failed" && pending.dismissedAt === undefined,
          label: "Retry eviction",
        },
        dismiss: {
          visible: stage === "failed" && pending.dismissedAt === undefined,
          enabled: stage === "failed" && pending.dismissedAt === undefined,
          label: "Dismiss",
        },
      },
    };
    this.snapshots.set(pending.revocationId, snapshot);
    this.options.onChanged?.(snapshot);
    return snapshot;
  }
}

export function projectMembershipRevocationCopy(
  stage: MembershipRevocationSnapshot["stage"],
  deviceName: string,
  error?: string,
): MembershipRevocationSnapshot["copy"] {
  if (stage === "completed") {
    return {
      title: `${deviceName} was evicted`,
      description:
        "The device was removed from both sides of the personal mesh.",
    };
  }
  if (stage === "failed") {
    return {
      title: `Could not reach ${deviceName}`,
      description: error ?? "The eviction remains queued and can be retried.",
    };
  }
  if (stage === "delivering") {
    return {
      title: `Evicting ${deviceName}`,
      description: "Waiting for the other device to confirm removal.",
    };
  }
  return {
    title: `Eviction queued for ${deviceName}`,
    description:
      "The local mesh slot is free. Removal will finish when the device is reachable.",
  };
}
