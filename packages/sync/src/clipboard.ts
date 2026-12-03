import { isRecordProvenance, type RecordProvenance } from "./record-provenance";

export const CLIPBOARD_CHANNEL = "clipboard";
export const MAX_CLIPBOARD_TEXT_BYTES = 256 * 1024;
export const DEFAULT_CLIPBOARD_ECHO_WINDOW_MS = 10_000;
export const MIN_CLIPBOARD_UNIX_TIMESTAMP_MS = Date.UTC(2000, 0, 1);
export const MAX_CLIPBOARD_FUTURE_SKEW_MS = 24 * 60 * 60 * 1000;

export interface LegacyClipboardTextMessage {
  t: "text";
  text: string;
  ts: number;
}

export interface PortableClipboardTextMessage extends LegacyClipboardTextMessage {
  v: 2;
  id: string;
  provenance: RecordProvenance;
}

export interface ClipboardAckMessage {
  t: "ack";
  v: 1;
  id: string;
}

export type ClipboardTextMessage =
  LegacyClipboardTextMessage | PortableClipboardTextMessage;
export type ClipboardSyncMessage = ClipboardTextMessage | ClipboardAckMessage;

export interface ClipboardNativeTextEvent {
  text: string;
  timestamp: number;
}

export const clipboardTextByteLength = (text: string): number =>
  new TextEncoder().encode(text).byteLength;

export const isClipboardRecordId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 128;

export const createClipboardTextMessage = (
  text: string,
  timestamp = Date.now(),
): ClipboardTextMessage | null => {
  if (
    clipboardTextByteLength(text) > MAX_CLIPBOARD_TEXT_BYTES ||
    !Number.isSafeInteger(timestamp) ||
    timestamp < 0
  ) {
    return null;
  }
  return { t: "text", text, ts: timestamp };
};

export const isClipboardTextMessage = (
  value: unknown,
): value is ClipboardTextMessage => {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<ClipboardTextMessage>;
  if (
    message.t !== "text" ||
    typeof message.text !== "string" ||
    clipboardTextByteLength(message.text) > MAX_CLIPBOARD_TEXT_BYTES ||
    typeof message.ts !== "number" ||
    !Number.isSafeInteger(message.ts) ||
    message.ts < 0
  ) {
    return false;
  }
  if (!("v" in message)) return true;
  const portable = message as Partial<PortableClipboardTextMessage>;
  return (
    portable.v === 2 &&
    isClipboardRecordId(portable.id) &&
    isRecordProvenance(portable.provenance)
  );
};

export const isClipboardAckMessage = (
  value: unknown,
): value is ClipboardAckMessage => {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<ClipboardAckMessage>;
  return (
    message.t === "ack" && message.v === 1 && isClipboardRecordId(message.id)
  );
};

export const isClipboardSyncMessage = (
  value: unknown,
): value is ClipboardSyncMessage =>
  isClipboardTextMessage(value) || isClipboardAckMessage(value);

export const isClipboardUnixTimestamp = (
  timestamp: unknown,
  now = Date.now(),
): timestamp is number =>
  typeof timestamp === "number" &&
  Number.isSafeInteger(timestamp) &&
  timestamp >= MIN_CLIPBOARD_UNIX_TIMESTAMP_MS &&
  timestamp <= now + MAX_CLIPBOARD_FUTURE_SKEW_MS;
