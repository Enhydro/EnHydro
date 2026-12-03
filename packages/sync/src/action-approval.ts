/**
 * Durable Action approval state shared by every paired Off Grid AI device.
 *
 * The origin device owns execution. Any paired device may write one decision into the same
 * StateSync record. The origin claims that decision through its canonical approval row, executes
 * once, and writes the resulting status back to this record. Whole-record LWW is safe here because
 * every later origin update is recorded after it ingests the decision and therefore has a higher
 * Lamport clock.
 */
export const ACTION_APPROVAL_ENTITY = "action_approval";

export const ACTION_APPROVAL_STATUSES = [
  "pending",
  "approved",
  "running",
  "executed",
  "failed",
  "rejected",
] as const;

export type SyncedActionApprovalStatus =
  (typeof ACTION_APPROVAL_STATUSES)[number];

export type SyncedActionApprovalDecision = "approve" | "reject";

export interface SyncedActionApproval {
  version: 1;
  actionId: string;
  executionChatId: string;
  title: string;
  detail?: string;
  args: Record<string, unknown>;
  risk: string;
  status: SyncedActionApprovalStatus;
  result?: string;
  createdAt: number;
  updatedAt: number;
  decision?: {
    kind: SyncedActionApprovalDecision;
    deviceId: string;
    decidedAt: number;
  };
}

const MAX_ID_LENGTH = 256;
const MAX_TITLE_LENGTH = 2_000;
const MAX_DETAIL_LENGTH = 64_000;
const MAX_RISK_LENGTH = 64;
const MAX_RESULT_LENGTH = 64_000;
const MAX_ARGS_BYTES = 256 * 1024;

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const text = (value: unknown, max: number): string | undefined =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max
    ? value
    : undefined;

const timestamp = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;

const status = (value: unknown): SyncedActionApprovalStatus | undefined =>
  typeof value === "string" &&
  ACTION_APPROVAL_STATUSES.includes(value as SyncedActionApprovalStatus)
    ? (value as SyncedActionApprovalStatus)
    : undefined;

function portableArgs(value: unknown): Record<string, unknown> | undefined {
  const args = record(value);
  if (!args) return undefined;
  try {
    return new TextEncoder().encode(JSON.stringify(args)).byteLength <=
      MAX_ARGS_BYTES
      ? args
      : undefined;
  } catch {
    return undefined;
  }
}

/** Admit a peer-controlled approval projection fail-closed. */
export function parseSyncedActionApproval(
  value: unknown,
): SyncedActionApproval | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const actionId = text(fields.actionId, MAX_ID_LENGTH);
  const executionChatId = text(fields.executionChatId, MAX_ID_LENGTH);
  const title = text(fields.title, MAX_TITLE_LENGTH);
  const args = portableArgs(fields.args);
  const risk = text(fields.risk, MAX_RISK_LENGTH);
  const approvalStatus = status(fields.status);
  const createdAt = timestamp(fields.createdAt);
  const updatedAt = timestamp(fields.updatedAt);
  if (
    !actionId ||
    !executionChatId ||
    !title ||
    !args ||
    !risk ||
    !approvalStatus ||
    createdAt === undefined ||
    updatedAt === undefined
  ) {
    return null;
  }

  const detail = text(fields.detail, MAX_DETAIL_LENGTH);
  const result = text(fields.result, MAX_RESULT_LENGTH);
  const rawDecision = record(fields.decision);
  const decisionKind = rawDecision?.kind;
  const decisionDeviceId = text(rawDecision?.deviceId, MAX_ID_LENGTH);
  const decidedAt = timestamp(rawDecision?.decidedAt);
  const decision: SyncedActionApproval["decision"] =
    (decisionKind === "approve" || decisionKind === "reject") &&
    decisionDeviceId &&
    decidedAt !== undefined
      ? { kind: decisionKind, deviceId: decisionDeviceId, decidedAt }
      : undefined;

  return {
    version: 1,
    actionId,
    executionChatId,
    title,
    ...(detail ? { detail } : {}),
    args,
    risk,
    status: approvalStatus,
    ...(result ? { result } : {}),
    createdAt,
    updatedAt,
    ...(decision ? { decision } : {}),
  };
}

/** One paired device answers a still-pending request. Repeated answers keep the first decision. */
export function decideSyncedActionApproval(
  approval: SyncedActionApproval,
  kind: SyncedActionApprovalDecision,
  deviceId: string,
  decidedAt: number,
): SyncedActionApproval {
  if (approval.status !== "pending" || approval.decision) return approval;
  return {
    ...approval,
    decision: { kind, deviceId, decidedAt },
    updatedAt: decidedAt,
  };
}

/** The origin advances status after it has claimed or completed the canonical Action. */
export function advanceSyncedActionApproval(
  approval: SyncedActionApproval,
  nextStatus: Exclude<SyncedActionApprovalStatus, "pending">,
  updatedAt: number,
  result?: string,
): SyncedActionApproval {
  return {
    ...approval,
    status: nextStatus,
    updatedAt,
    ...(result?.trim() ? { result } : {}),
  };
}
