import type { Op } from "./oplog";
import { MAX_MESSAGE_SIZE } from "./protocol";
import { isRecordProvenance } from "./record-provenance";

/** One state message may carry at most this many ops, on both send and receive. */
export const MAX_STATE_OPS_PER_MESSAGE = 10_000;

/**
 * Space kept for the encrypted app message around the state payload.
 *
 * StateSync is carried as `sendApp(deviceId, "state", message)`. The protocol's 10 MiB limit applies
 * to that complete app message, not only to `message`. Four KiB is more than the app envelope needs
 * and leaves this contract safe if its small fixed metadata grows later.
 */
export const STATE_APP_ENVELOPE_RESERVE_BYTES = 4 * 1024;

/** Maximum UTF-8 JSON size of one StateSync message before the app envelope is added. */
export const MAX_STATE_MESSAGE_BYTES =
  MAX_MESSAGE_SIZE - STATE_APP_ENVELOPE_RESERVE_BYTES;

const encoder = new TextEncoder();
const OPS_MESSAGE_PREFIX_BYTES = encoder.encode('{"t":"ops","ops":[').byteLength;
const OPS_MESSAGE_SUFFIX_BYTES = encoder.encode("]}").byteLength;

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const validId = (value: unknown, maxLength: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= maxLength;

const encodedJsonBytes = (value: unknown): number => {
  let json: string | undefined;
  try {
    json = JSON.stringify(value);
  } catch {
    throw new TypeError("state op must be JSON serializable");
  }
  if (json === undefined) {
    throw new TypeError("state op must be JSON serializable");
  }
  return encoder.encode(json).byteLength;
};

const validPositiveClock = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

const validTimestamp = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const validStateOpIdentity = (op: Record<string, unknown>): boolean =>
  validId(op.opId, 128) &&
  validId(op.entity, 128) &&
  validId(op.entityId, 512) &&
  validId(op.deviceId, 256);

const validStateOpMetadata = (op: Record<string, unknown>): boolean =>
  validPositiveClock(op.lamport) &&
  validTimestamp(op.ts) &&
  (op.provenance === undefined || isRecordProvenance(op.provenance));

const validStateOpBody = (op: Record<string, unknown>): boolean => {
  if (op.kind === "delete") return op.fields === undefined;
  return op.kind === "put" && record(op.fields) !== null;
};

const stateOpHasPortableShape = (value: unknown): value is Op => {
  const op = record(value);
  return (
    op !== null &&
    validStateOpIdentity(op) &&
    validStateOpMetadata(op) &&
    validStateOpBody(op)
  );
};

const stateOpsMessageBytesFrom = (opBytes: readonly number[]): number =>
  OPS_MESSAGE_PREFIX_BYTES +
  OPS_MESSAGE_SUFFIX_BYTES +
  opBytes.reduce((total, bytes, index) => total + bytes + (index > 0 ? 1 : 0), 0);

/** Exact UTF-8 JSON size of one ops message, before its bounded app envelope is added. */
export function stateOpsMessageEncodedBytes(ops: readonly unknown[]): number {
  return stateOpsMessageBytesFrom(ops.map(encodedJsonBytes));
}

/** Whether one complete ops message fits both the state and protocol contracts. */
export function stateOpsMessageFits(ops: readonly unknown[]): boolean {
  try {
    return stateOpsMessageEncodedBytes(ops) <= MAX_STATE_MESSAGE_BYTES;
  } catch {
    return false;
  }
}

/** Admit one peer-controlled op under the same shape and byte limit used for local records. */
export function isStateSyncOp(value: unknown): value is Op {
  return stateOpHasPortableShape(value) && stateOpsMessageFits([value]);
}

/** Reject a local op before persistence when no peer could admit it. */
export function assertStateSyncOp(value: unknown): asserts value is Op {
  if (!stateOpHasPortableShape(value)) {
    throw new TypeError("state op is not portable");
  }
  const bytes = stateOpsMessageEncodedBytes([value]);
  if (bytes > MAX_STATE_MESSAGE_BYTES) {
    throw new RangeError(
      `state op needs ${bytes} bytes; maximum is ${MAX_STATE_MESSAGE_BYTES}`,
    );
  }
}

/**
 * Split a late-peer backfill under both admission limits.
 *
 * An individual op that cannot fit fails explicitly instead of being truncated or poisoning a batch
 * that also contains valid records.
 */
export function batchStateSyncOps(ops: readonly Op[]): Op[][] {
  const batches: Op[][] = [];
  let batch: Op[] = [];
  let batchBytes = OPS_MESSAGE_PREFIX_BYTES + OPS_MESSAGE_SUFFIX_BYTES;

  for (const op of ops) {
    assertStateSyncOp(op);
    const opBytes = encodedJsonBytes(op);
    const nextBytes = batchBytes + opBytes + (batch.length > 0 ? 1 : 0);
    if (
      batch.length >= MAX_STATE_OPS_PER_MESSAGE ||
      nextBytes > MAX_STATE_MESSAGE_BYTES
    ) {
      batches.push(batch);
      batch = [];
      batchBytes = OPS_MESSAGE_PREFIX_BYTES + OPS_MESSAGE_SUFFIX_BYTES;
    }
    batch.push(op);
    batchBytes += opBytes + (batch.length > 1 ? 1 : 0);
  }

  if (batch.length > 0) batches.push(batch);
  return batches;
}
