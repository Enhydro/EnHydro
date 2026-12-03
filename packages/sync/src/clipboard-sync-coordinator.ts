import {
  CLIPBOARD_CHANNEL,
  clipboardTextByteLength,
  DEFAULT_CLIPBOARD_ECHO_WINDOW_MS,
  isClipboardAckMessage,
  isClipboardTextMessage,
  isClipboardUnixTimestamp,
  MAX_CLIPBOARD_TEXT_BYTES,
  type ClipboardNativeTextEvent,
  type ClipboardSyncMessage,
  type ClipboardTextMessage,
  type PortableClipboardTextMessage,
} from "./clipboard";
import {
  admitClipboardHistoryRecord,
  copyClipboardHistoryRecord,
  DEFAULT_CLIPBOARD_HISTORY_LIMIT,
  isClipboardHistoryRecord,
  MAX_CLIPBOARD_HISTORY_BYTES,
  projectClipboardHistory,
  stableClipboardTextHash,
  isClipboardPendingDelivery,
  type ClipboardDeliveryPersistence,
  type ClipboardHistoryItem,
  type ClipboardHistoryPersistence,
  type ClipboardPendingDelivery,
  type ClipboardHistoryRecord,
} from "./clipboard-history";
import { generateMessageId } from "./crypto";
import { createRecordProvenance } from "./record-provenance";
import type { DeviceInfo } from "./types";

export interface ClipboardSyncCoordinatorOptions {
  localDevice: () => Pick<DeviceInfo, "id" | "name">;
  resolveRemoteDevice: (
    deviceId: string,
  ) => Pick<DeviceInfo, "id" | "name"> | undefined;
  enabled: () => boolean;
  pairedDeviceIds: () => readonly string[];
  connectedDeviceIds: () => readonly string[];
  send: (
    deviceId: string,
    channel: string,
    message: ClipboardSyncMessage,
  ) => boolean;
  writeNativeText: (text: string) => Promise<void> | void;
  persistence: ClipboardHistoryPersistence;
  deliveryPersistence: ClipboardDeliveryPersistence;
  now?: () => number;
  generateId?: () => string;
  echoWindowMs?: number;
  historyLimit?: number;
  historyBytes?: number;
  onHistoryChanged?: (records: readonly ClipboardHistoryRecord[]) => void;
}

/**
 * One platform-neutral owner for copied-text identity, admission, provenance, routing, echo
 * suppression, and retained history. Hosts provide only native clipboard and persistence ports.
 */
export class ClipboardSyncCoordinator {
  private readonly records = new Map<string, ClipboardHistoryRecord>();
  private readonly pendingDeliveries = new Map<
    string,
    ClipboardPendingDelivery
  >();
  private readonly echoUntilByText = new Map<string, number>();
  private mutationTail: Promise<void> = Promise.resolve();
  private initialized = false;

  constructor(private readonly opts: ClipboardSyncCoordinatorOptions) {}

  async initialize(): Promise<void> {
    await this.enqueue(async () => {
      if (this.initialized) return;
      await this.loadPersistedHistory();
      await this.loadPendingDeliveries();
      this.initialized = true;
      await this.prune();
      this.notify();
    });
  }

  listHistory(): ClipboardHistoryRecord[] {
    return this.projectHistory().map(({ isLocal: _, ...record }) => record);
  }

  projectHistory(): ClipboardHistoryItem[] {
    return projectClipboardHistory(
      [...this.records.values()],
      this.opts.localDevice().id,
    );
  }

  async restore(id: string): Promise<boolean> {
    let restored = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const record = this.records.get(id);
      if (!record) return;
      this.echoUntilByText.set(record.text, this.now() + this.echoWindowMs());
      try {
        await this.opts.writeNativeText(record.text);
        restored = true;
      } catch {
        this.echoUntilByText.delete(record.text);
      }
    });
    return restored;
  }

  async remove(id: string): Promise<boolean> {
    let removed = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      removed = this.records.delete(id);
      if (!removed) return;
      await this.opts.persistence.remove(id);
      await this.removePendingRecord(id);
      this.notify();
    });
    return removed;
  }

  async clear(): Promise<number> {
    let removed = 0;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const ids = [...this.records.keys()];
      for (const id of ids) {
        await this.opts.persistence.remove(id);
        await this.removePendingRecord(id);
      }
      this.records.clear();
      removed = ids.length;
      if (removed > 0) this.notify();
    });
    return removed;
  }

  async flush(): Promise<void> {
    await this.mutationTail;
  }

  async onNativeText(event: ClipboardNativeTextEvent): Promise<boolean> {
    let accepted = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const now = this.now();
      this.expireEchoTokens(now);
      if (!this.opts.enabled() || !this.isAdmittedText(event.text)) return;
      if (!isClipboardUnixTimestamp(event.timestamp, now)) return;
      const echoUntil = this.echoUntilByText.get(event.text);
      if (echoUntil !== undefined && now <= echoUntil) return;

      const local = this.opts.localDevice();
      const record: ClipboardHistoryRecord = {
        id: this.opts.generateId?.() ?? generateMessageId(),
        text: event.text,
        copiedAt: event.timestamp,
        provenance: createRecordProvenance(local),
      };
      const retained = await this.retain(record);
      if (retained.id !== record.id) return;
      const message: PortableClipboardTextMessage = {
        t: "text",
        v: 2,
        id: record.id,
        text: record.text,
        ts: record.copiedAt,
        provenance: { ...record.provenance },
      };
      for (const deviceId of this.opts.pairedDeviceIds()) {
        await this.addPendingDelivery(record.id, deviceId);
      }
      for (const deviceId of this.opts.connectedDeviceIds()) {
        this.sendPendingRecord(deviceId, record, message);
      }
      accepted = true;
    });
    return accepted;
  }

  async onRemoteMessage(
    data: unknown,
    sourceDeviceId: string,
  ): Promise<boolean> {
    let accepted = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      if (!this.opts.enabled()) return;
      if (isClipboardAckMessage(data)) {
        accepted = await this.acknowledge(data.id, sourceDeviceId);
        return;
      }
      if (!isClipboardTextMessage(data)) return;
      const now = this.now();
      if (!isClipboardUnixTimestamp(data.ts, now)) return;
      const source = this.opts.resolveRemoteDevice(sourceDeviceId);
      if (!source) return;
      const record = this.remoteRecord(data, source);
      if (!record) return;
      if (this.records.has(record.id)) {
        this.sendAck(sourceDeviceId, record.id);
        accepted = true;
        return;
      }

      const retained = this.selectRetained(record);
      if (retained.id !== record.id) {
        this.sendAck(sourceDeviceId, record.id);
        accepted = true;
        return;
      }
      this.echoUntilByText.set(record.text, now + this.echoWindowMs());
      try {
        await this.opts.writeNativeText(record.text);
      } catch {
        this.echoUntilByText.delete(record.text);
        return;
      }
      await this.retain(record);
      this.sendAck(sourceDeviceId, record.id);
      accepted = true;
    });
    return accepted;
  }

  async peerConnected(deviceId: string): Promise<number> {
    let sent = 0;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      if (!this.opts.enabled()) return;
      const pending = [...this.pendingDeliveries.values()]
        .filter((delivery) => delivery.deviceId === deviceId)
        .map((delivery) => this.records.get(delivery.recordId))
        .filter((record): record is ClipboardHistoryRecord => Boolean(record))
        .sort(
          (left, right) =>
            left.copiedAt - right.copiedAt || left.id.localeCompare(right.id),
        );
      for (const record of pending) {
        if (this.sendPendingRecord(deviceId, record)) sent += 1;
      }
    });
    return sent;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    await this.loadPersistedHistory();
    await this.loadPendingDeliveries();
    this.initialized = true;
    await this.prune();
  }

  private async loadPendingDeliveries(): Promise<void> {
    const loaded = await this.opts.deliveryPersistence.load();
    for (const candidate of loaded) {
      if (!isClipboardPendingDelivery(candidate)) continue;
      const record = this.records.get(candidate.recordId);
      if (
        !record ||
        record.provenance.originDeviceId !== this.opts.localDevice().id
      ) {
        await this.opts.deliveryPersistence.remove(
          candidate.recordId,
          candidate.deviceId,
        );
        continue;
      }
      this.pendingDeliveries.set(
        this.deliveryKey(candidate.recordId, candidate.deviceId),
        { ...candidate },
      );
    }
  }

  private async loadPersistedHistory(): Promise<void> {
    const loaded = await this.opts.persistence.load();
    for (const candidate of loaded) {
      const admitted = admitClipboardHistoryRecord(
        candidate,
        this.opts.localDevice(),
      );
      if (!admitted) continue;
      this.records.set(admitted.id, admitted);
      if (!isClipboardHistoryRecord(candidate)) {
        await this.opts.persistence.upsert(
          copyClipboardHistoryRecord(admitted),
        );
      }
    }
  }

  private remoteRecord(
    message: ClipboardTextMessage,
    source: Pick<DeviceInfo, "id" | "name">,
  ): ClipboardHistoryRecord | null {
    if ("v" in message) {
      if (message.provenance.originDeviceId !== source.id) return null;
      return {
        id: message.id,
        text: message.text,
        copiedAt: message.ts,
        provenance: { ...message.provenance },
      };
    }
    return {
      id: `legacy:${source.id}:${message.ts}:${stableClipboardTextHash(message.text)}`,
      text: message.text,
      copiedAt: message.ts,
      provenance: createRecordProvenance(source),
    };
  }

  private async retain(
    candidate: ClipboardHistoryRecord,
  ): Promise<ClipboardHistoryRecord> {
    const retained = this.selectRetained(candidate);
    if (retained.id !== candidate.id) return retained;
    for (const record of this.records.values()) {
      if (record.id !== candidate.id && record.text === candidate.text) {
        this.records.delete(record.id);
        await this.opts.persistence.remove(record.id);
      }
    }
    this.records.set(candidate.id, copyClipboardHistoryRecord(candidate));
    await this.opts.persistence.upsert(copyClipboardHistoryRecord(candidate));
    await this.prune();
    this.notify();
    return candidate;
  }

  private selectRetained(
    candidate: ClipboardHistoryRecord,
  ): ClipboardHistoryRecord {
    const duplicate = [...this.records.values()].find(
      (record) => record.text === candidate.text,
    );
    if (!duplicate) return candidate;
    if (!this.isSameClipboardEvent(duplicate, candidate)) return candidate;
    if (duplicate.copiedAt < candidate.copiedAt) return duplicate;
    if (duplicate.copiedAt > candidate.copiedAt) return candidate;
    return duplicate.id.localeCompare(candidate.id) <= 0
      ? duplicate
      : candidate;
  }

  private isSameClipboardEvent(
    left: ClipboardHistoryRecord,
    right: ClipboardHistoryRecord,
  ): boolean {
    return (
      left.text === right.text &&
      Math.abs(left.copiedAt - right.copiedAt) <= this.echoWindowMs()
    );
  }

  private async prune(): Promise<void> {
    const ordered = this.listHistory();
    const keep = new Set<string>();
    let retainedBytes = 0;
    for (const record of ordered) {
      const bytes = clipboardTextByteLength(record.text);
      if (
        keep.size >=
          (this.opts.historyLimit ?? DEFAULT_CLIPBOARD_HISTORY_LIMIT) ||
        retainedBytes + bytes >
          (this.opts.historyBytes ?? MAX_CLIPBOARD_HISTORY_BYTES)
      ) {
        continue;
      }
      keep.add(record.id);
      retainedBytes += bytes;
    }
    for (const id of [...this.records.keys()]) {
      if (keep.has(id)) continue;
      this.records.delete(id);
      await this.opts.persistence.remove(id);
      await this.removePendingRecord(id);
    }
  }

  private async addPendingDelivery(
    recordId: string,
    deviceId: string,
  ): Promise<void> {
    const delivery = { recordId, deviceId };
    const key = this.deliveryKey(recordId, deviceId);
    if (this.pendingDeliveries.has(key)) return;
    this.pendingDeliveries.set(key, delivery);
    await this.opts.deliveryPersistence.upsert(delivery);
  }

  private async acknowledge(
    recordId: string,
    deviceId: string,
  ): Promise<boolean> {
    const key = this.deliveryKey(recordId, deviceId);
    if (!this.pendingDeliveries.delete(key)) return false;
    await this.opts.deliveryPersistence.remove(recordId, deviceId);
    return true;
  }

  private async removePendingRecord(recordId: string): Promise<void> {
    for (const [key, delivery] of this.pendingDeliveries) {
      if (delivery.recordId === recordId) this.pendingDeliveries.delete(key);
    }
    await this.opts.deliveryPersistence.removeRecord(recordId);
  }

  private sendPendingRecord(
    deviceId: string,
    record: ClipboardHistoryRecord,
    message?: PortableClipboardTextMessage,
  ): boolean {
    if (!this.pendingDeliveries.has(this.deliveryKey(record.id, deviceId))) {
      return false;
    }
    return this.opts.send(
      deviceId,
      CLIPBOARD_CHANNEL,
      message ?? {
        t: "text",
        v: 2,
        id: record.id,
        text: record.text,
        ts: record.copiedAt,
        provenance: { ...record.provenance },
      },
    );
  }

  private sendAck(deviceId: string, recordId: string): boolean {
    return this.opts.send(deviceId, CLIPBOARD_CHANNEL, {
      t: "ack",
      v: 1,
      id: recordId,
    });
  }

  private deliveryKey(recordId: string, deviceId: string): string {
    return `${recordId}\u0000${deviceId}`;
  }

  private notify(): void {
    this.opts.onHistoryChanged?.(this.listHistory());
  }

  private expireEchoTokens(now: number): void {
    for (const [text, expiresAt] of this.echoUntilByText) {
      if (expiresAt < now) this.echoUntilByText.delete(text);
    }
  }

  private echoWindowMs(): number {
    return this.opts.echoWindowMs ?? DEFAULT_CLIPBOARD_ECHO_WINDOW_MS;
  }

  private isAdmittedText(text: string): boolean {
    return (
      typeof text === "string" &&
      clipboardTextByteLength(text) <= MAX_CLIPBOARD_TEXT_BYTES
    );
  }

  private now(): number {
    return this.opts.now?.() ?? Date.now();
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const result = this.mutationTail.then(task, task);
    this.mutationTail = result.catch(() => {});
    return result;
  }
}
