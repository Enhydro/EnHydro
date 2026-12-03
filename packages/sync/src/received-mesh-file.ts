/**
 * The content identity of a file that came from ANOTHER device, or null when it did not.
 *
 * One rule, here, because both hosts ask it and a disagreement is silent in both directions. Too
 * narrow and a received file saved into a watched folder is shared straight back to the device that
 * sent it, with a fresh syncId, as something new. Too wide and the device stops sharing its OWN
 * files: a record this device wrote, echoed back through the mesh, would be read as "received".
 *
 * The question is therefore never "does this record have an origin" but "is that origin someone
 * else" - which is exactly the half the phone was missing.
 */
export interface ReceivedMeshFile {
  name: string;
  fileSize: number;
}

export interface KnownSharedFileContent {
  contentHash?: string | null;
  originDeviceId?: string | null;
  available: boolean;
}

/**
 * True when a watched local file is the byte-identical copy of content received from the mesh.
 *
 * A watcher must not give that copy a new sync id and local origin. Forwarding keeps the original
 * record and provenance; re-admission creates a device loop. Hash identity survives file renames,
 * platform timestamps, restarts, and a copy moving between Downloads and Screenshots.
 */
export function receivedMeshContentAlreadyKnown(input: {
  contentHash: string | undefined;
  localDeviceId: string | undefined;
  records: readonly KnownSharedFileContent[];
}): boolean {
  if (!input.contentHash) return false;
  return input.records.some(
    (record) =>
      record.available &&
      record.contentHash === input.contentHash &&
      typeof record.originDeviceId === "string" &&
      record.originDeviceId.length > 0 &&
      record.originDeviceId !== input.localDeviceId,
  );
}

export function receivedMeshFile(input: {
  /** The control fields as they travel: `name`, `file_size`, `origin_device_id`. */
  fields: Record<string, unknown>;
  /** This device. A record from here is not a received file, however it arrived. */
  localDeviceId: string | undefined;
  /**
   * The origin as the ARRIVING op reports it, when the host has provenance to hand.
   *
   * Preferred over the record's own field because it describes this delivery rather than the record's
   * history; the field is the fallback for an op that predates provenance.
   */
  originDeviceId?: string;
}): ReceivedMeshFile | null {
  const origin =
    input.originDeviceId ??
    (typeof input.fields.origin_device_id === "string"
      ? input.fields.origin_device_id
      : undefined);
  if (!origin) return null;
  if (input.localDeviceId && origin === input.localDeviceId) return null;
  const name = typeof input.fields.name === "string" ? input.fields.name : undefined;
  const fileSize =
    typeof input.fields.file_size === "number" ? input.fields.file_size : undefined;
  if (!name || fileSize === undefined) return null;
  return { name, fileSize };
}
