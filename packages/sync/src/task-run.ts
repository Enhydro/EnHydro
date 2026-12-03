/**
 * Portable, chat-owned Web Use and Computer Use contracts.
 *
 * The execution device is the only writer of `task_run`. Other devices render that projection and
 * send immutable `task_control` intents. This avoids a second task state machine on a remote device.
 */
import type { Op } from "./oplog";
import type { RecordProvenance } from "./record-provenance";
import {
  AUTOMATION_TASK_CONTROL_INTENTS,
  AUTOMATION_TASK_KINDS,
  AUTOMATION_TASK_READ_STATUSES,
  allowedAutomationTaskControls,
  automationTaskControlLabel,
  automationTaskKindBadgeLabel,
  automationTaskKindLabel,
  automationTaskStatusLabel,
  isAutomationTaskTerminal,
  type AutomationTaskControlIntent,
  type AutomationTaskKind,
  type AutomationTaskReadStatus,
} from "@offgrid/automation";

export {
  allowedAutomationTaskControls,
  automationTaskControlLabel,
  automationTaskKindBadgeLabel,
  automationTaskKindLabel,
  automationTaskStatusLabel,
  isAutomationTaskTerminal,
};

export const TASK_RUN_ENTITY = "task_run" as const;
export const TASK_LAUNCH_ENTITY = "task_launch" as const;
export const TASK_CONTROL_ENTITY = "task_control" as const;
export const TASK_VISUAL_STEP_ENTITY = "task_visual_step" as const;

/** MCP request metadata that binds a remote tool call to its originating chat. */
export const TASK_ORIGIN_META_KEY = "ai.offgrid/taskOrigin" as const;

export const TASK_RUN_KINDS = AUTOMATION_TASK_KINDS;
export type SyncedTaskRunKind = AutomationTaskKind;

/** Canonical MCP wire name for each portable task kind. */
export const TASK_TOOL_NAME_BY_KIND = {
  web_use: "web_use",
  computer_use: "computer_use",
} as const satisfies Record<SyncedTaskRunKind, string>;

export type SyncedTaskToolName =
  (typeof TASK_TOOL_NAME_BY_KIND)[SyncedTaskRunKind];

export function isSyncedTaskToolName(name: string): name is SyncedTaskToolName {
  return (
    name === TASK_TOOL_NAME_BY_KIND.web_use ||
    name === TASK_TOOL_NAME_BY_KIND.computer_use
  );
}

/** Read a task tool through its canonical wire identity. */
export function taskRunKindForToolName(
  name: string,
): SyncedTaskRunKind | undefined {
  if (name === TASK_TOOL_NAME_BY_KIND.web_use) return "web_use";
  if (name === TASK_TOOL_NAME_BY_KIND.computer_use) return "computer_use";
  return undefined;
}

export const TASK_RUN_STATUSES = AUTOMATION_TASK_READ_STATUSES;
export type SyncedTaskRunStatus = AutomationTaskReadStatus;

export const TASK_RUN_PHASES = [
  "preparing",
  "observing",
  "thinking",
  "acting",
  "checking",
  "waiting",
  "paused",
  "complete",
  "failed",
  "stopped",
] as const;
export type SyncedTaskRunPhase = (typeof TASK_RUN_PHASES)[number];

export const TASK_CONTROL_KINDS = AUTOMATION_TASK_CONTROL_INTENTS;
export type SyncedTaskControlKind = AutomationTaskControlIntent;

export const TASK_FRAME_MIME_TYPES = ["image/jpeg", "image/webp"] as const;
export type SyncedTaskFrameMimeType = (typeof TASK_FRAME_MIME_TYPES)[number];

/** A complete audit trail remains on its execution device. The portable chat projection is bounded. */
export const MAX_SYNCED_TASK_PROGRESS_ENTRIES = 50;
export const MAX_SYNCED_TASK_VISUAL_STEPS = 250;
export const MAX_SYNCED_TASK_FRAME_BYTES = 512 * 1024;
export const MAX_SYNCED_TASK_FRAME_DIMENSION = 2_048;

export interface TaskOriginMetadata {
  conversationId: string;
  /** Immutable launch identity created by the requesting device before MCP execution. */
  launchId: string;
  deviceId?: string;
  deviceName?: string;
  /** Canonical execution target selected by the originating device. */
  executionDeviceId?: string;
}

/** Authenticated intent written by the device that starts a task from chat. */
export interface SyncedTaskLaunch {
  version: 1;
  launchId: string;
  conversationId: string;
  kind: SyncedTaskRunKind;
  requestingDeviceId: string;
  executionDeviceId: string;
  requestedAt: number;
}

export interface SyncedTaskExecutionDevice {
  id: string;
  name: string;
}

export interface SyncedTaskProgressEntry {
  /** Monotonic within one task. */
  sequence: number;
  label: string;
  at: number;
}

export interface SyncedTaskPlanPhase {
  id: string;
  title: string;
}

/** Bounded, user-visible execution plan from the device that owns the task. */
export interface SyncedTaskPlan {
  phases: SyncedTaskPlanPhase[];
  activePhaseIndex: number;
}

/** A small latest-frame projection. The execution device must resize, compress and throttle it. */
export interface SyncedTaskFrame {
  /** Monotonic within one task. */
  sequence: number;
  mimeType: SyncedTaskFrameMimeType;
  /** Raw standard Base64. Data-URL prefixes are not allowed. */
  payloadBase64: string;
  width: number;
  height: number;
  capturedAt: number;
}

/** Cursor coordinates use the portable frame's pixel coordinate space. */
export interface SyncedTaskCursor {
  x: number;
  y: number;
}

export const TASK_VISUAL_STEP_RESULT_STATUSES = ["complete", "failed"] as const;
export type SyncedTaskVisualStepResultStatus =
  (typeof TASK_VISUAL_STEP_RESULT_STATUSES)[number];

export interface SyncedTaskVisualStepResult {
  status: SyncedTaskVisualStepResultStatus;
  message?: string;
}

/**
 * One immutable visual decision from the execution owner's existing task audit.
 *
 * Hosts project the saved step image once. Peers render this read-only record; they never recapture
 * the screen or append their own history. `task_run.frame` remains the mutable latest live view.
 */
export interface SyncedTaskVisualStep {
  version: 1;
  /** Stable entity identity assigned once by the execution owner. */
  visualStepId: string;
  taskId: string;
  conversationId: string;
  /** Stable, monotonic order within one task. */
  sequence: number;
  executionDevice: SyncedTaskExecutionDevice;
  frame: SyncedTaskFrame;
  phase?: SyncedTaskRunPhase;
  actionLabel?: string;
  cursor?: SyncedTaskCursor;
  result?: SyncedTaskVisualStepResult;
}

export const TASK_FAILURE_RECOVERY_ACTIONS = [
  "retry",
  "reconnect",
  "takeover",
  "open_execution_device",
] as const;
export type SyncedTaskFailureRecoveryAction =
  (typeof TASK_FAILURE_RECOVERY_ACTIONS)[number];

export interface SyncedTaskFailure {
  code: string;
  message: string;
  recoverable: boolean;
  recoveryAction?: SyncedTaskFailureRecoveryAction;
}

export const TASK_CONTROL_OUTCOMES = ["applied", "rejected"] as const;
export type SyncedTaskControlOutcome = (typeof TASK_CONTROL_OUTCOMES)[number];

/** Latest execution-owner answer to one immutable task control intent. */
export interface SyncedTaskControlResult {
  controlId: string;
  kind: SyncedTaskControlKind;
  outcome: SyncedTaskControlOutcome;
  message?: string;
  respondedAt: number;
}

/** Read-only task state written by the device that owns execution. */
export interface SyncedTaskRun {
  version: 1;
  taskId: string;
  /** Links this execution projection to the authenticated chat intent. */
  launchId: string;
  requestingDeviceId: string;
  conversationId: string;
  kind: SyncedTaskRunKind;
  executionDevice: SyncedTaskExecutionDevice;
  /** The user-visible task goal. */
  title: string;
  status: SyncedTaskRunStatus;
  progress: SyncedTaskProgressEntry[];
  startedAt: number;
  updatedAt: number;
  finishedAt?: number;
  phase?: SyncedTaskRunPhase;
  plan?: SyncedTaskPlan;
  currentStep?: number;
  currentAction?: string;
  summary?: string;
  frame?: SyncedTaskFrame;
  cursor?: SyncedTaskCursor;
  failure?: SyncedTaskFailure;
  latestControlResult?: SyncedTaskControlResult;
}

/** Immutable intent sent to the execution owner. It does not copy or mutate task state. */
export interface SyncedTaskControl {
  version: 1;
  controlId: string;
  taskId: string;
  conversationId: string;
  executionDeviceId: string;
  requestingDeviceId: string;
  /** Monotonic for one requesting device and task. */
  sequence: number;
  kind: SyncedTaskControlKind;
  requestedAt: number;
}

const MAX_ID_LENGTH = 256;
const MAX_ENTITY_ID_LENGTH = 512;
const MAX_DEVICE_NAME_LENGTH = 256;
const MAX_TITLE_LENGTH = 2_000;
const MAX_PROGRESS_LABEL_LENGTH = 512;
const MAX_TASK_PLAN_PHASES = 7;
const MAX_TASK_PLAN_PHASE_TITLE_LENGTH = 100;
const MAX_ACTION_LENGTH = 2_000;
const MAX_SUMMARY_LENGTH = 8_000;
const MAX_FAILURE_CODE_LENGTH = 256;
const MAX_FAILURE_MESSAGE_LENGTH = 8_000;
const MAX_CONTROL_RESULT_MESSAGE_LENGTH = 2_000;
const MAX_VISUAL_STEP_RESULT_MESSAGE_LENGTH = 2_000;

/** One canonical entity identity for an immutable visual step. */
export function taskVisualStepId(taskId: string, sequence: number): string {
  return JSON.stringify([taskId, sequence]);
}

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

const positiveInteger = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined;

const nonNegativeInteger = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;

const optional = <T>(
  fields: Record<string, unknown>,
  key: string,
  parse: (value: unknown) => T | undefined,
): { valid: true; value?: T } | { valid: false } => {
  if (!(key in fields) || fields[key] === undefined) return { valid: true };
  const value = parse(fields[key]);
  return value === undefined ? { valid: false } : { valid: true, value };
};

const member = <T extends string>(
  value: unknown,
  values: readonly T[],
): T | undefined =>
  typeof value === "string" && values.includes(value as T)
    ? (value as T)
    : undefined;

function parseExecutionDevice(
  value: unknown,
): SyncedTaskExecutionDevice | undefined {
  const fields = record(value);
  if (!fields) return undefined;
  const id = text(fields.id, MAX_ID_LENGTH);
  const name = text(fields.name, MAX_DEVICE_NAME_LENGTH);
  return id && name ? { id, name } : undefined;
}

function parseProgress(value: unknown): SyncedTaskProgressEntry[] | undefined {
  if (
    !Array.isArray(value) ||
    value.length > MAX_SYNCED_TASK_PROGRESS_ENTRIES
  ) {
    return undefined;
  }
  const progress: SyncedTaskProgressEntry[] = [];
  let previousSequence = 0;
  let previousAt = 0;
  for (const item of value) {
    const fields = record(item);
    const sequence = positiveInteger(fields?.sequence);
    const label = text(fields?.label, MAX_PROGRESS_LABEL_LENGTH);
    const at = timestamp(fields?.at);
    if (
      !fields ||
      sequence === undefined ||
      !label ||
      at === undefined ||
      sequence <= previousSequence ||
      (progress.length > 0 && at < previousAt)
    ) {
      return undefined;
    }
    progress.push({ sequence, label, at });
    previousSequence = sequence;
    previousAt = at;
  }
  return progress;
}

function parsePlan(value: unknown): SyncedTaskPlan | undefined {
  const fields = record(value);
  if (!fields || !Array.isArray(fields.phases)) return undefined;
  if (
    fields.phases.length < 2 ||
    fields.phases.length > MAX_TASK_PLAN_PHASES
  ) {
    return undefined;
  }
  const phases: SyncedTaskPlanPhase[] = [];
  for (const item of fields.phases) {
    const phase = record(item);
    const id = text(phase?.id, MAX_ID_LENGTH);
    const title = text(phase?.title, MAX_TASK_PLAN_PHASE_TITLE_LENGTH);
    if (!id || !title || phases.some((candidate) => candidate.id === id)) {
      return undefined;
    }
    phases.push({ id, title });
  }
  const activePhaseIndex = nonNegativeInteger(fields.activePhaseIndex);
  if (
    activePhaseIndex === undefined ||
    activePhaseIndex >= phases.length
  ) {
    return undefined;
  }
  return { phases, activePhaseIndex };
}

function decodedBase64Bytes(value: string): number | undefined {
  if (
    value.length === 0 ||
    value.length % 4 !== 0 ||
    value.length > Math.ceil(MAX_SYNCED_TASK_FRAME_BYTES / 3) * 4 + 4 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      value,
    )
  ) {
    return undefined;
  }
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return (value.length / 4) * 3 - padding;
}

function parseFrame(value: unknown): SyncedTaskFrame | undefined {
  const fields = record(value);
  if (!fields) return undefined;
  const sequence = positiveInteger(fields.sequence);
  const mimeType = member(fields.mimeType, TASK_FRAME_MIME_TYPES);
  const payloadBase64 =
    typeof fields.payloadBase64 === "string" ? fields.payloadBase64 : undefined;
  const bytes = payloadBase64 ? decodedBase64Bytes(payloadBase64) : undefined;
  const width = positiveInteger(fields.width);
  const height = positiveInteger(fields.height);
  const capturedAt = timestamp(fields.capturedAt);
  if (
    sequence === undefined ||
    !mimeType ||
    !payloadBase64 ||
    bytes === undefined ||
    bytes > MAX_SYNCED_TASK_FRAME_BYTES ||
    width === undefined ||
    width > MAX_SYNCED_TASK_FRAME_DIMENSION ||
    height === undefined ||
    height > MAX_SYNCED_TASK_FRAME_DIMENSION ||
    capturedAt === undefined
  ) {
    return undefined;
  }
  return {
    sequence,
    mimeType,
    payloadBase64,
    width,
    height,
    capturedAt,
  };
}

function parseCursor(
  value: unknown,
  frame: SyncedTaskFrame | undefined,
): SyncedTaskCursor | undefined {
  const fields = record(value);
  if (!fields || !frame) return undefined;
  const x = fields.x;
  const y = fields.y;
  return typeof x === "number" &&
    Number.isFinite(x) &&
    x >= 0 &&
    x <= frame.width &&
    typeof y === "number" &&
    Number.isFinite(y) &&
    y >= 0 &&
    y <= frame.height
    ? { x, y }
    : undefined;
}

function parseFailure(value: unknown): SyncedTaskFailure | undefined {
  const fields = record(value);
  if (!fields) return undefined;
  const code = text(fields.code, MAX_FAILURE_CODE_LENGTH);
  const message = text(fields.message, MAX_FAILURE_MESSAGE_LENGTH);
  const recoverable = fields.recoverable;
  const recovery = optional(fields, "recoveryAction", (item) =>
    member(item, TASK_FAILURE_RECOVERY_ACTIONS),
  );
  if (
    !code ||
    !message ||
    typeof recoverable !== "boolean" ||
    !recovery.valid
  ) {
    return undefined;
  }
  return {
    code,
    message,
    recoverable,
    ...(recovery.value ? { recoveryAction: recovery.value } : {}),
  };
}

function parseControlResult(
  value: unknown,
): SyncedTaskControlResult | undefined {
  const fields = record(value);
  if (!fields) return undefined;
  const controlId = text(fields.controlId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_CONTROL_KINDS);
  const outcome = member(fields.outcome, TASK_CONTROL_OUTCOMES);
  const message = optional(fields, "message", (item) =>
    text(item, MAX_CONTROL_RESULT_MESSAGE_LENGTH),
  );
  const respondedAt = timestamp(fields.respondedAt);
  if (
    !controlId ||
    !kind ||
    !outcome ||
    !message.valid ||
    respondedAt === undefined
  ) {
    return undefined;
  }
  return {
    controlId,
    kind,
    outcome,
    ...(message.value ? { message: message.value } : {}),
    respondedAt,
  };
}

function parseVisualStepResult(
  value: unknown,
): SyncedTaskVisualStepResult | undefined {
  const fields = record(value);
  if (!fields) return undefined;
  const status = member(fields.status, TASK_VISUAL_STEP_RESULT_STATUSES);
  const message = optional(fields, "message", (item) =>
    text(item, MAX_VISUAL_STEP_RESULT_MESSAGE_LENGTH),
  );
  if (!status || !message.valid) return undefined;
  return {
    status,
    ...(message.value ? { message: message.value } : {}),
  };
}

/** Admit an action-token-authenticated MCP task origin fail-closed. */
export function parseTaskOriginMetadata(
  value: unknown,
): TaskOriginMetadata | null {
  const fields = record(value);
  if (!fields) return null;
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const deviceId = optional(fields, "deviceId", (item) =>
    text(item, MAX_ID_LENGTH),
  );
  const deviceName = optional(fields, "deviceName", (item) =>
    text(item, MAX_DEVICE_NAME_LENGTH),
  );
  const executionDeviceId = optional(fields, "executionDeviceId", (item) =>
    text(item, MAX_ID_LENGTH),
  );
  if (
    !conversationId ||
    !launchId ||
    !deviceId.valid ||
    !deviceName.valid ||
    !executionDeviceId.valid
  ) {
    return null;
  }
  return {
    conversationId,
    launchId,
    ...(deviceId.value ? { deviceId: deviceId.value } : {}),
    ...(deviceName.value ? { deviceName: deviceName.value } : {}),
    ...(executionDeviceId.value
      ? { executionDeviceId: executionDeviceId.value }
      : {}),
  };
}

/** Admit one immutable task launch intent fail-closed. */
export function parseSyncedTaskLaunch(value: unknown): SyncedTaskLaunch | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_RUN_KINDS);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const executionDeviceId = text(fields.executionDeviceId, MAX_ID_LENGTH);
  const requestedAt = timestamp(fields.requestedAt);
  if (
    !launchId ||
    !conversationId ||
    !kind ||
    !requestingDeviceId ||
    !executionDeviceId ||
    requestedAt === undefined
  ) {
    return null;
  }
  return {
    version: 1,
    launchId,
    conversationId,
    kind,
    requestingDeviceId,
    executionDeviceId,
    requestedAt,
  };
}

/** Read the canonical Off Grid task origin from an MCP request `_meta` object. */
export function taskOriginFromRequestMeta(
  meta: unknown,
): TaskOriginMetadata | null {
  const fields = record(meta);
  return fields ? parseTaskOriginMetadata(fields[TASK_ORIGIN_META_KEY]) : null;
}

/** Admit an execution-owner task projection fail-closed. */
export function parseSyncedTaskRun(value: unknown): SyncedTaskRun | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_RUN_KINDS);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  const title = text(fields.title, MAX_TITLE_LENGTH);
  const status = member(fields.status, TASK_RUN_STATUSES);
  const progress = parseProgress(fields.progress);
  const startedAt = timestamp(fields.startedAt);
  const updatedAt = timestamp(fields.updatedAt);
  const finishedAt = optional(fields, "finishedAt", timestamp);
  const phase = optional(fields, "phase", (item) =>
    member(item, TASK_RUN_PHASES),
  );
  const plan = optional(fields, "plan", parsePlan);
  const currentStep = optional(fields, "currentStep", positiveInteger);
  const currentAction = optional(fields, "currentAction", (item) =>
    text(item, MAX_ACTION_LENGTH),
  );
  const summary = optional(fields, "summary", (item) =>
    text(item, MAX_SUMMARY_LENGTH),
  );
  const frame = optional(fields, "frame", parseFrame);
  const cursor = optional(fields, "cursor", (item) =>
    parseCursor(item, frame.valid ? frame.value : undefined),
  );
  const failure = optional(fields, "failure", parseFailure);
  const latestControlResult = optional(
    fields,
    "latestControlResult",
    parseControlResult,
  );
  if (
    !taskId ||
    !launchId ||
    !requestingDeviceId ||
    !conversationId ||
    !kind ||
    !executionDevice ||
    !title ||
    !status ||
    !progress ||
    startedAt === undefined ||
    updatedAt === undefined ||
    updatedAt < startedAt ||
    !finishedAt.valid ||
    (finishedAt.value !== undefined &&
      (finishedAt.value < startedAt || finishedAt.value > updatedAt)) ||
    !phase.valid ||
    !plan.valid ||
    !currentStep.valid ||
    !currentAction.valid ||
    !summary.valid ||
    !frame.valid ||
    !cursor.valid ||
    !failure.valid ||
    !latestControlResult.valid
  ) {
    return null;
  }

  return {
    version: 1,
    taskId,
    launchId,
    requestingDeviceId,
    conversationId,
    kind,
    executionDevice,
    title,
    status,
    progress,
    startedAt,
    updatedAt,
    ...(finishedAt.value !== undefined ? { finishedAt: finishedAt.value } : {}),
    ...(phase.value ? { phase: phase.value } : {}),
    ...(plan.value ? { plan: plan.value } : {}),
    ...(currentStep.value !== undefined
      ? { currentStep: currentStep.value }
      : {}),
    ...(currentAction.value ? { currentAction: currentAction.value } : {}),
    ...(summary.value ? { summary: summary.value } : {}),
    ...(frame.value ? { frame: frame.value } : {}),
    ...(cursor.value ? { cursor: cursor.value } : {}),
    ...(failure.value ? { failure: failure.value } : {}),
    ...(latestControlResult.value
      ? { latestControlResult: latestControlResult.value }
      : {}),
  };
}

/** A paired peer may write task state only for the execution device it names. */
export function acceptsSyncedTaskRunOrigin(
  entityId: string,
  fields: Record<string, unknown>,
  provenance?: RecordProvenance,
): boolean {
  const run = parseSyncedTaskRun(fields);
  return Boolean(
    run &&
      entityId === run.taskId &&
      provenance?.originDeviceId === run.executionDevice.id,
  );
}

/** Admit one immutable, execution-owned visual audit step fail-closed. */
/**
 * Which task a synced visual step belongs to and which device ran it, without reading its frame.
 * Retention only needs these two; parsing the whole step validates the base64 frame, which is the
 * costly part, and retention runs on every task update.
 */
export function syncedTaskVisualStepOwner(
  value: unknown,
): { taskId: string; executionDeviceId: string } | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  return taskId && executionDevice
    ? { taskId, executionDeviceId: executionDevice.id }
    : null;
}

export function parseSyncedTaskVisualStep(
  value: unknown,
): SyncedTaskVisualStep | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const visualStepId = text(fields.visualStepId, MAX_ENTITY_ID_LENGTH);
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const sequence = positiveInteger(fields.sequence);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  const frame = parseFrame(fields.frame);
  const phase = optional(fields, "phase", (item) =>
    member(item, TASK_RUN_PHASES),
  );
  const actionLabel = optional(fields, "actionLabel", (item) =>
    text(item, MAX_ACTION_LENGTH),
  );
  const cursor = optional(fields, "cursor", (item) => parseCursor(item, frame));
  const result = optional(fields, "result", parseVisualStepResult);
  if (
    !visualStepId ||
    !taskId ||
    !conversationId ||
    sequence === undefined ||
    !executionDevice ||
    !frame ||
    visualStepId !== taskVisualStepId(taskId, sequence) ||
    frame.sequence !== sequence ||
    !phase.valid ||
    !actionLabel.valid ||
    !cursor.valid ||
    !result.valid
  ) {
    return null;
  }
  return {
    version: 1,
    visualStepId,
    taskId,
    conversationId,
    sequence,
    executionDevice,
    frame,
    ...(phase.value ? { phase: phase.value } : {}),
    ...(actionLabel.value ? { actionLabel: actionLabel.value } : {}),
    ...(cursor.value ? { cursor: cursor.value } : {}),
    ...(result.value ? { result: result.value } : {}),
  };
}

/** A paired peer may write visual evidence only for the execution device it names. */
export function acceptsSyncedTaskVisualStepOrigin(
  entityId: string,
  fields: Record<string, unknown>,
  provenance?: RecordProvenance,
): boolean {
  const step = parseSyncedTaskVisualStep(fields);
  return Boolean(
    step &&
      entityId === step.visualStepId &&
      provenance?.originDeviceId === step.executionDevice.id,
  );
}

function taskExecutionOwner(
  entity: string,
  entityId: string,
  fields: Record<string, unknown> | undefined,
): string | undefined {
  if (!fields) return undefined;
  if (entity === TASK_LAUNCH_ENTITY) {
    const launch = parseSyncedTaskLaunch(fields);
    return launch?.launchId === entityId
      ? launch.requestingDeviceId
      : undefined;
  }
  if (entity === TASK_RUN_ENTITY) {
    const run = parseSyncedTaskRun(fields);
    return run?.taskId === entityId ? run.executionDevice.id : undefined;
  }
  if (entity === TASK_VISUAL_STEP_ENTITY) {
    const step = parseSyncedTaskVisualStep(fields);
    return step?.visualStepId === entityId
      ? step.executionDevice.id
      : undefined;
  }
  return undefined;
}

export type TaskStateWinner = (
  entity: string,
  entityId: string,
) => Op | undefined;

function launchForRun(
  run: SyncedTaskRun,
  winner: TaskStateWinner,
): SyncedTaskLaunch | null {
  const op = winner(TASK_LAUNCH_ENTITY, run.launchId);
  if (!op || op.kind !== "put" || !op.fields) return null;
  const launch = parseSyncedTaskLaunch(op.fields);
  return launch &&
    op.deviceId === launch.requestingDeviceId &&
    op.provenance?.originDeviceId === launch.requestingDeviceId &&
    launch.launchId === run.launchId &&
    launch.requestingDeviceId === run.requestingDeviceId &&
    launch.conversationId === run.conversationId &&
    launch.kind === run.kind &&
    launch.executionDeviceId === run.executionDevice.id
    ? launch
    : null;
}

function runForVisualStep(
  step: SyncedTaskVisualStep,
  winner: TaskStateWinner,
): SyncedTaskRun | null {
  const op = winner(TASK_RUN_ENTITY, step.taskId);
  if (!op || op.kind !== "put" || !op.fields) return null;
  const run = parseSyncedTaskRun(op.fields);
  return run &&
    run.taskId === step.taskId &&
    run.conversationId === step.conversationId &&
    run.executionDevice.id === step.executionDevice.id
    ? run
    : null;
}

/**
 * The single inbound ownership rule for execution-owned task state.
 *
 * Puts bind the payload, immutable creation provenance, and op author to the same execution device.
 * Tombstones are admitted only when that same owner already owns the local winning put. This keeps a
 * peer from deleting another device's task by inventing provenance on a new tombstone.
 */
export function acceptsSyncedTaskStateOp(
  op: Op,
  currentWinner?: Op,
  winner: TaskStateWinner = () => undefined,
): boolean {
  if (
    op.entity !== TASK_LAUNCH_ENTITY &&
    op.entity !== TASK_RUN_ENTITY &&
    op.entity !== TASK_VISUAL_STEP_ENTITY
  ) {
    return true;
  }
  const provenanceOwner = op.provenance?.originDeviceId;
  if (!provenanceOwner || op.deviceId !== provenanceOwner) return false;
  if (op.kind === "put") {
    if (taskExecutionOwner(op.entity, op.entityId, op.fields) !== provenanceOwner) {
      return false;
    }
    if (op.entity === TASK_RUN_ENTITY) {
      const run = parseSyncedTaskRun(op.fields);
      return Boolean(run && launchForRun(run, winner));
    }
    if (op.entity === TASK_VISUAL_STEP_ENTITY) {
      const step = parseSyncedTaskVisualStep(op.fields);
      return Boolean(step && runForVisualStep(step, winner));
    }
    return true;
  }
  if (!currentWinner || currentWinner.kind !== "put") return false;
  const currentOwner = taskExecutionOwner(
    currentWinner.entity,
    currentWinner.entityId,
    currentWinner.fields,
  );
  return (
    currentOwner === provenanceOwner &&
    currentWinner.provenance?.originDeviceId === provenanceOwner
  );
}

/** Admit one remote control intent fail-closed. */
export function parseSyncedTaskControl(
  value: unknown,
): SyncedTaskControl | null {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const controlId = text(fields.controlId, MAX_ID_LENGTH);
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const executionDeviceId = text(fields.executionDeviceId, MAX_ID_LENGTH);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const sequence = positiveInteger(fields.sequence);
  const kind = member(fields.kind, TASK_CONTROL_KINDS);
  const requestedAt = timestamp(fields.requestedAt);
  return controlId &&
    taskId &&
    conversationId &&
    executionDeviceId &&
    requestingDeviceId &&
    sequence !== undefined &&
    kind &&
    requestedAt !== undefined
    ? {
        version: 1,
        controlId,
        taskId,
        conversationId,
        executionDeviceId,
        requestingDeviceId,
        sequence,
        kind,
        requestedAt,
      }
    : null;
}
