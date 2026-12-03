/** Ephemeral, authenticated guidance for a live Web Use or Computer Use task. */
export const TASK_GUIDANCE_CHANNEL = "offgrid.task-guidance.v1" as const;

export const MAX_TASK_GUIDANCE_CHARS = 2_000;

export interface TaskGuidanceRequest {
  version: 1;
  type: "guidance_request";
  guidanceId: string;
  taskId: string;
  conversationId: string;
  executionDeviceId: string;
  requestingDeviceId: string;
  text: string;
  sentAt: number;
}

export interface TaskGuidanceResult {
  version: 1;
  type: "guidance_result";
  guidanceId: string;
  taskId: string;
  outcome: "accepted" | "rejected";
  message?: string;
  respondedAt: number;
}

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const text = (value: unknown, max = 256): string | undefined =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max
    ? value
    : undefined;

const timestamp = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;

export function parseTaskGuidanceRequest(value: unknown): TaskGuidanceRequest | null {
  const fields = record(value);
  if (!fields || fields.version !== 1 || fields.type !== "guidance_request") return null;
  const guidanceId = text(fields.guidanceId);
  const taskId = text(fields.taskId);
  const conversationId = text(fields.conversationId);
  const executionDeviceId = text(fields.executionDeviceId);
  const requestingDeviceId = text(fields.requestingDeviceId);
  const guidance = text(fields.text, MAX_TASK_GUIDANCE_CHARS);
  const sentAt = timestamp(fields.sentAt);
  if (
    !guidanceId || !taskId || !conversationId || !executionDeviceId ||
    !requestingDeviceId || !guidance || sentAt === undefined
  ) return null;
  return {
    version: 1,
    type: "guidance_request",
    guidanceId,
    taskId,
    conversationId,
    executionDeviceId,
    requestingDeviceId,
    text: guidance.trim(),
    sentAt,
  };
}

export function parseTaskGuidanceResult(value: unknown): TaskGuidanceResult | null {
  const fields = record(value);
  if (!fields || fields.version !== 1 || fields.type !== "guidance_result") return null;
  const guidanceId = text(fields.guidanceId);
  const taskId = text(fields.taskId);
  const outcome = fields.outcome === "accepted" || fields.outcome === "rejected"
    ? fields.outcome
    : undefined;
  const message = fields.message === undefined ? undefined : text(fields.message, 2_000);
  const respondedAt = timestamp(fields.respondedAt);
  if (!guidanceId || !taskId || !outcome || respondedAt === undefined) return null;
  if (fields.message !== undefined && !message) return null;
  return {
    version: 1,
    type: "guidance_result",
    guidanceId,
    taskId,
    outcome,
    ...(message ? { message } : {}),
    respondedAt,
  };
}
