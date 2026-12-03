import {
  clipboardTextByteLength,
  isClipboardRecordId,
  MAX_CLIPBOARD_TEXT_BYTES,
  MIN_CLIPBOARD_UNIX_TIMESTAMP_MS,
} from "./clipboard";
import {
  createRecordProvenance,
  isRecordProvenance,
  type RecordProvenance,
} from "./record-provenance";
import type { DeviceInfo } from "./types";

export const DEFAULT_CLIPBOARD_HISTORY_LIMIT = 100;
export const MAX_CLIPBOARD_HISTORY_BYTES = 1024 * 1024;

export interface ClipboardHistoryRecord {
  id: string;
  text: string;
  copiedAt: number;
  provenance: RecordProvenance;
}

export interface ClipboardHistoryItem extends ClipboardHistoryRecord {
  isLocal: boolean;
}

/** Storage-neutral shape used by both hosts before immutable provenance was introduced. */
export interface LegacyClipboardHistoryRecord {
  id: string;
  text: string;
  copiedAt: number;
  source: "local" | "remote";
  sourceDeviceId?: string;
  sourceDeviceName?: string;
}

export interface ClipboardHistoryPersistence {
  load(): Promise<readonly unknown[]> | readonly unknown[];
  upsert(record: ClipboardHistoryRecord): Promise<void> | void;
  remove(id: string): Promise<void> | void;
}

export interface ClipboardPendingDelivery {
  recordId: string;
  deviceId: string;
}

export interface ClipboardDeliveryPersistence {
  load(): Promise<readonly unknown[]> | readonly unknown[];
  upsert(delivery: ClipboardPendingDelivery): Promise<void> | void;
  remove(recordId: string, deviceId: string): Promise<void> | void;
  removeRecord(recordId: string): Promise<void> | void;
}

export const isClipboardPendingDelivery = (
  value: unknown,
): value is ClipboardPendingDelivery => {
  if (!value || typeof value !== "object") return false;
  const delivery = value as Partial<ClipboardPendingDelivery>;
  return (
    isClipboardRecordId(delivery.recordId) &&
    typeof delivery.deviceId === "string" &&
    delivery.deviceId.length > 0 &&
    delivery.deviceId.length <= 256
  );
};

export const copyClipboardHistoryRecord = (
  record: ClipboardHistoryRecord,
): ClipboardHistoryRecord => ({
  ...record,
  provenance: { ...record.provenance },
});

export const isClipboardHistoryRecord = (
  value: unknown,
): value is ClipboardHistoryRecord => {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<ClipboardHistoryRecord>;
  return (
    isClipboardRecordId(record.id) &&
    typeof record.text === "string" &&
    clipboardTextByteLength(record.text) <= MAX_CLIPBOARD_TEXT_BYTES &&
    typeof record.copiedAt === "number" &&
    Number.isSafeInteger(record.copiedAt) &&
    record.copiedAt >= MIN_CLIPBOARD_UNIX_TIMESTAMP_MS &&
    isRecordProvenance(record.provenance)
  );
};

export const admitClipboardHistoryRecord = (
  value: unknown,
  localDevice: Pick<DeviceInfo, "id" | "name">,
): ClipboardHistoryRecord | null => {
  if (isClipboardHistoryRecord(value)) {
    return copyClipboardHistoryRecord(value);
  }
  if (!value || typeof value !== "object") return null;
  const legacy = value as Partial<LegacyClipboardHistoryRecord>;
  if (
    !isClipboardRecordId(legacy.id) ||
    typeof legacy.text !== "string" ||
    clipboardTextByteLength(legacy.text) > MAX_CLIPBOARD_TEXT_BYTES ||
    typeof legacy.copiedAt !== "number" ||
    !Number.isSafeInteger(legacy.copiedAt) ||
    legacy.copiedAt < MIN_CLIPBOARD_UNIX_TIMESTAMP_MS
  ) {
    return null;
  }
  if (legacy.source === "local") {
    return {
      id: legacy.id,
      text: legacy.text,
      copiedAt: legacy.copiedAt,
      provenance: createRecordProvenance(localDevice),
    };
  }
  const sourceName = normalizedIdentityPart(legacy.sourceDeviceName);
  if (legacy.source !== "remote" || !sourceName) return null;
  return {
    id: legacy.id,
    text: legacy.text,
    copiedAt: legacy.copiedAt,
    provenance: {
      originDeviceId:
        normalizedIdentityPart(legacy.sourceDeviceId) ??
        `legacy:${stableClipboardTextHash(sourceName)}`,
      originDeviceName: sourceName,
    },
  };
};

export const projectClipboardHistory = (
  records: readonly ClipboardHistoryRecord[],
  localDeviceId: string,
): ClipboardHistoryItem[] =>
  records
    .map(copyClipboardHistoryRecord)
    .sort(
      (left, right) =>
        right.copiedAt - left.copiedAt || left.id.localeCompare(right.id),
    )
    .map((record) => ({
      ...record,
      isLocal: record.provenance.originDeviceId === localDeviceId,
    }));

export const stableClipboardTextHash = (text: string): string => {
  let hash = 2_166_136_261;
  for (const character of text) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16);
};

const normalizedIdentityPart = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().slice(0, 256);
  return normalized.length > 0 ? normalized : null;
};
