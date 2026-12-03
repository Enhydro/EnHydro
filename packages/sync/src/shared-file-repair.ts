import {
  SharedFileDelivery,
  type SharedFileDeliveryAdapter,
} from "./shared-file-sync";
import {
  SharedFilePeerSelector,
  type SharedFileForwardingMessage,
} from "./shared-file-forwarding";
import type { SharedFileDescriptor } from "./transfer/shared-file";
import { asRecord, isUuid } from "./transfer/validation";

export const SHARED_FILE_REPAIR_CHANNEL = "shared-file-repair-v1";
export const SHARED_FILE_REPAIR_VERSION = 1;

export type SharedFileRepairStatus =
  "requested" | "delivering" | "delivered" | "unavailable" | "failed";

export type SharedFileRepairNeed = "control" | "bytes";

export interface SharedFileRepairSnapshot {
  deviceId: string;
  syncId: string;
  need: SharedFileRepairNeed;
  status: SharedFileRepairStatus;
  error?: string;
}

type SharedFileRepairMessage =
  | {
      type: "request";
      version: 1;
      syncId: string;
      need: SharedFileRepairNeed;
    }
  | {
      type: "result";
      version: 1;
      syncId: string;
      status: "delivered" | "unavailable" | "failed";
      error?: string;
    };

type MaybePromise<T> = T | Promise<T>;

const DEFAULT_REPAIR_RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 30_000] as const;

type RepairTimer = ReturnType<typeof setTimeout>;

interface PendingSharedFileRepair {
  deviceId: string;
  syncId: string;
  need: SharedFileRepairNeed;
  attempt: number;
  running: boolean;
  timer?: RepairTimer;
}

export interface SharedFileRepairSchedulerAdapter {
  request(
    deviceId: string,
    syncId: string,
    need: SharedFileRepairNeed,
  ): MaybePromise<boolean>;
  retryDelayMs?(attempt: number): number;
  schedule?(task: () => void, delayMs: number): RepairTimer;
  cancel?(timer: RepairTimer): void;
}

/**
 * Keep asking for one missing half of a shared file until local reconciliation settles it.
 *
 * A control can arrive before its source finishes starting, and a peer connection can become live
 * before the host has replayed that control. One request at either edge is therefore not recovery.
 * This scheduler owns that timing once for Mobile and Desktop. Hosts only report a missing half,
 * nudge the matching source after reconnect, and resolve the work when local state settles.
 */
export class SharedFileRepairScheduler {
  private readonly pending = new Map<string, PendingSharedFileRepair>();

  constructor(private readonly adapter: SharedFileRepairSchedulerAdapter) {}

  need(deviceId: string, syncId: string, need: SharedFileRepairNeed): void {
    if (!deviceId || !isUuid(syncId)) return;
    const existing = this.pending.get(syncId);
    if (existing && existing.deviceId === deviceId && existing.need === need) {
      return;
    }
    if (existing) this.clear(existing);
    const repair: PendingSharedFileRepair = {
      deviceId,
      syncId,
      need,
      attempt: 0,
      running: false,
    };
    this.pending.set(syncId, repair);
    void this.run(repair);
  }

  peerConnected(deviceId: string): void {
    for (const repair of this.pending.values()) {
      if (repair.deviceId !== deviceId) continue;
      repair.attempt = 0;
      this.clearTimer(repair);
      void this.run(repair);
    }
  }

  resolved(syncId: string): void {
    const repair = this.pending.get(syncId);
    if (!repair) return;
    this.pending.delete(syncId);
    this.clear(repair);
  }

  dispose(): void {
    for (const repair of this.pending.values()) this.clear(repair);
    this.pending.clear();
  }

  private async run(repair: PendingSharedFileRepair): Promise<void> {
    if (this.pending.get(repair.syncId) !== repair || repair.running) return;
    this.clearTimer(repair);
    repair.running = true;
    try {
      await this.adapter.request(repair.deviceId, repair.syncId, repair.need);
    } catch {
      // A repair request is best effort. The same pending fact schedules the next attempt.
    } finally {
      repair.running = false;
      if (this.pending.get(repair.syncId) === repair) this.schedule(repair);
    }
  }

  private schedule(repair: PendingSharedFileRepair): void {
    const delay =
      this.adapter.retryDelayMs?.(repair.attempt) ??
      DEFAULT_REPAIR_RETRY_DELAYS_MS[
        Math.min(repair.attempt, DEFAULT_REPAIR_RETRY_DELAYS_MS.length - 1)
      ];
    repair.attempt += 1;
    const schedule =
      this.adapter.schedule ??
      ((task: () => void, delayMs: number) => setTimeout(task, delayMs));
    repair.timer = schedule(
      () => {
        repair.timer = undefined;
        void this.run(repair);
      },
      Math.max(0, delay),
    );
    repair.timer.unref?.();
  }

  private clear(repair: PendingSharedFileRepair): void {
    this.clearTimer(repair);
    repair.running = false;
  }

  private clearTimer(repair: PendingSharedFileRepair): void {
    if (repair.timer === undefined) return;
    (this.adapter.cancel ?? clearTimeout)(repair.timer);
    repair.timer = undefined;
  }
}

export interface SharedFileRepairAdapter extends SharedFileDeliveryAdapter {
  /**
   * Return a source only when this destination was already authorized to receive the record.
   * The host supplies persisted consent/source facts; shared owns repair ordering and delivery.
   */
  getRepairableFile(
    deviceId: string,
    syncId: string,
  ): MaybePromise<SharedFileDescriptor | undefined>;
  sendMessage(
    deviceId: string,
    channel: typeof SHARED_FILE_REPAIR_CHANNEL,
    message: SharedFileRepairMessage | SharedFileForwardingMessage,
  ): MaybePromise<boolean>;
  /** Override only for deterministic tests or a host-specific foreground wait budget. */
  availabilityWaitMs?: number;
  createProbeId?(): string;
  onChanged?(snapshot: SharedFileRepairSnapshot): void;
}

const parseMessage = (value: unknown): SharedFileRepairMessage | null => {
  const record = asRecord(value);
  if (!record || record.version !== SHARED_FILE_REPAIR_VERSION) return null;
  if (!isUuid(record.syncId) || typeof record.type !== "string") return null;
  if (record.type === "request") {
    if (record.need !== "control" && record.need !== "bytes") return null;
    return {
      type: "request",
      version: SHARED_FILE_REPAIR_VERSION,
      syncId: record.syncId,
      need: record.need,
    };
  }
  if (
    record.type !== "result" ||
    (record.status !== "delivered" &&
      record.status !== "unavailable" &&
      record.status !== "failed")
  ) {
    return null;
  }
  const error =
    typeof record.error === "string" && record.error.length <= 500
      ? record.error
      : undefined;
  return {
    type: "result",
    version: SHARED_FILE_REPAIR_VERSION,
    syncId: record.syncId,
    status: record.status,
    ...(error ? { error } : {}),
  };
};

/**
 * Authenticated missing-file repair shared by every host.
 *
 * A receiver requests an exact stable record after factual local-byte loss. The prior sender
 * rechecks its durable authorization/source facts, republishes the StateSync control, then streams
 * the bytes through the existing resumable transfer manager. Duplicate requests for one
 * destination + record share one in-flight delivery.
 */
export class SharedFileRepairCoordinator {
  private readonly delivery: SharedFileDelivery;
  private readonly peerSelector: SharedFilePeerSelector;
  /** Repeated repair requests share one operation; transfer ordering stays in FileTransferManager. */
  private readonly inFlight = new Map<string, Promise<void>>();
  private readonly snapshots = new Map<string, SharedFileRepairSnapshot>();
  /** Concurrent local repair triggers for one exact item share the same holder selection. */
  private readonly peerRequests = new Map<string, Promise<boolean>>();

  constructor(private readonly adapter: SharedFileRepairAdapter) {
    this.delivery = new SharedFileDelivery(adapter);
    this.peerSelector = new SharedFilePeerSelector({
      isAvailable: async (deviceId, syncId) =>
        (await adapter.getRepairableFile(deviceId, syncId)) !== undefined,
      sendMessage: (deviceId, message) =>
        adapter.sendMessage(deviceId, SHARED_FILE_REPAIR_CHANNEL, message),
      ...(adapter.availabilityWaitMs === undefined
        ? {}
        : { availabilityWaitMs: adapter.availabilityWaitMs }),
      ...(adapter.createProbeId
        ? { createProbeId: adapter.createProbeId }
        : {}),
    });
  }

  list(): SharedFileRepairSnapshot[] {
    return [...this.snapshots.values()].map((snapshot) => ({ ...snapshot }));
  }

  async request(
    deviceId: string,
    syncId: string,
    need: SharedFileRepairNeed,
  ): Promise<boolean> {
    if (!isUuid(syncId)) return false;
    const sent = await this.adapter.sendMessage(
      deviceId,
      SHARED_FILE_REPAIR_CHANNEL,
      {
        type: "request",
        version: SHARED_FILE_REPAIR_VERSION,
        syncId,
        need,
      },
    );
    this.set({
      deviceId,
      syncId,
      need,
      status: sent ? "requested" : "failed",
      ...(sent ? {} : { error: "The source device is unavailable." }),
    });
    return sent;
  }

  /**
   * Find one connected peer that is both allowed and able to resend this exact complete file.
   *
   * The probe carries no bytes and grants no access. Every peer rechecks the same durable policy and
   * local-byte facts used by an ordinary repair. Only one positive answer is selected, then the
   * existing repair request, control publication, resumable transfer and de-duplication path runs.
   */
  async requestFromPeers(
    deviceIds: readonly string[],
    syncId: string,
    need: SharedFileRepairNeed,
  ): Promise<boolean> {
    if (!isUuid(syncId)) return false;
    const peers = [...new Set(deviceIds.filter(Boolean))];
    if (peers.length === 0) return false;
    const key = `${syncId}:${need}`;
    const existing = this.peerRequests.get(key);
    if (existing) return existing;
    const request = this.requestSelectedPeer(peers, syncId, need).finally(
      () => {
        if (this.peerRequests.get(key) === request)
          this.peerRequests.delete(key);
      },
    );
    this.peerRequests.set(key, request);
    return request;
  }

  async onMessage(deviceId: string, value: unknown): Promise<boolean> {
    if (await this.peerSelector.onMessage(deviceId, value)) return true;
    const message = parseMessage(value);
    if (!message) return false;
    if (message.type === "result") {
      this.set({
        deviceId,
        syncId: message.syncId,
        need:
          this.snapshots.get(`${deviceId}:${message.syncId}`)?.need ?? "bytes",
        status: message.status,
        ...(message.error ? { error: message.error } : {}),
      });
      return true;
    }

    const key = `${deviceId}:${message.syncId}`;
    const existing = this.inFlight.get(key);
    if (existing) {
      await existing;
      return true;
    }
    const task = this.handleRequest(deviceId, message).finally(() => {
      if (this.inFlight.get(key) === task) this.inFlight.delete(key);
    });
    this.inFlight.set(key, task);
    await task;
    return true;
  }

  private async requestSelectedPeer(
    deviceIds: readonly string[],
    syncId: string,
    need: SharedFileRepairNeed,
  ): Promise<boolean> {
    const selected = await this.peerSelector.select(deviceIds, syncId, need);
    return selected ? this.request(selected, syncId, need) : false;
  }

  private async handleRequest(
    deviceId: string,
    message: Extract<SharedFileRepairMessage, { type: "request" }>,
  ): Promise<void> {
    const descriptor = await this.adapter.getRepairableFile(
      deviceId,
      message.syncId,
    );
    if (!descriptor) {
      await this.sendResult({
        deviceId,
        syncId: message.syncId,
        need: message.need,
        status: "unavailable",
      });
      return;
    }
    this.set({
      deviceId,
      syncId: message.syncId,
      need: message.need,
      status: "delivering",
    });
    try {
      if (message.need === "control") {
        await this.delivery.announce(deviceId, descriptor);
      } else {
        await this.delivery.deliver(deviceId, descriptor);
      }
      await this.sendResult({
        deviceId,
        syncId: message.syncId,
        need: message.need,
        status: "delivered",
      });
    } catch (error) {
      await this.sendResult({
        deviceId,
        syncId: message.syncId,
        need: message.need,
        status: "failed",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private async sendResult(input: {
    deviceId: string;
    syncId: string;
    need: SharedFileRepairNeed;
    status: "delivered" | "unavailable" | "failed";
    error?: string;
  }): Promise<void> {
    const { deviceId, syncId, need, status, error } = input;
    const safeError = error?.slice(0, 500);
    await this.adapter.sendMessage(deviceId, SHARED_FILE_REPAIR_CHANNEL, {
      type: "result",
      version: SHARED_FILE_REPAIR_VERSION,
      syncId,
      status,
      ...(safeError ? { error: safeError } : {}),
    });
    this.set({
      deviceId,
      syncId,
      need,
      status,
      ...(safeError ? { error: safeError } : {}),
    });
  }

  private set(snapshot: SharedFileRepairSnapshot): void {
    this.snapshots.set(`${snapshot.deviceId}:${snapshot.syncId}`, snapshot);
    this.adapter.onChanged?.({ ...snapshot });
  }
}
