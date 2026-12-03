import { isUuid } from "./validation";

export type ControlledFileActivityKind =
  | "knowledge_document"
  | "shared_file"
  | "note_file";

const ACTIVITY_PREFIX: Record<ControlledFileActivityKind, string> = {
  knowledge_document: "kd",
  shared_file: "sf",
  note_file: "nf",
};
const ACTIVITY_PREFIXES = new Set(Object.values(ACTIVITY_PREFIX));

/**
 * One stable transfer identity for a portable record sent to one destination.
 *
 * Hosts must reuse this value for queue, retry, FileTransferManager, and completed history. Device
 * IDs are normally UUIDs; legacy IDs are reduced to a deterministic 64-bit token so the result
 * always satisfies the transfer protocol's 128-character ceiling.
 */
export function controlledFileActivityId(
  kind: ControlledFileActivityKind,
  deviceId: string,
  syncId: string,
): string {
  if (!validDeviceId(deviceId)) throw new Error("invalid activity device id");
  if (!isUuid(syncId)) throw new Error("invalid activity sync id");
  const prefix = ACTIVITY_PREFIX[kind];
  const deviceToken = isUuid(deviceId)
    ? deviceId.toLowerCase()
    : stableToken(deviceId);
  return `${prefix}:${deviceToken}:${syncId.toLowerCase()}`;
}

export const knowledgeDocumentActivityId = (
  deviceId: string,
  syncId: string,
): string =>
  controlledFileActivityId("knowledge_document", deviceId, syncId);

export const sharedFileActivityId = (
  deviceId: string,
  syncId: string,
): string => controlledFileActivityId("shared_file", deviceId, syncId);

export const noteFileActivityId = (deviceId: string, syncId: string): string =>
  controlledFileActivityId("note_file", deviceId, syncId);

/**
 * The syncId inside an activity id, or undefined when the id is not one of ours.
 *
 * Lives beside the builder on purpose: the format is `<kind>:<deviceToken>:<syncId>`, and a reader kept
 * anywhere else is a second place that has to be right about it. Callers need this because an activity
 * FACT carries no syncId of its own - the transfer identity is the id - so recovering the file's own
 * identity means reading it back out.
 */
export function fileActivitySyncId(activityId: string): string | undefined {
  const parts = activityId.split(":");
  if (parts.length !== 3) return undefined;
  const [prefix, , syncId] = parts;
  if (!prefix || !ACTIVITY_PREFIXES.has(prefix)) return undefined;
  return syncId && isUuid(syncId) ? syncId : undefined;
}

const validDeviceId = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= 256 &&
  value.trim() === value;

const stableToken = (value: string): string => {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (const byte of new TextEncoder().encode(value)) {
    first = Math.imul(first ^ byte, 0x01000193);
    second = Math.imul(second ^ byte, 0x85ebca6b);
  }
  return `${hex(first)}${hex(second)}`;
};

const hex = (value: number): string =>
  (value >>> 0).toString(16).padStart(8, "0");
