import { isRecordProvenance, type RecordProvenance } from "./record-provenance";
import {
  parseChatModelOutput,
  type ParsedChatModelOutput,
} from "./chat-content";
import {
  parseSyncedActionApproval,
  type SyncedActionApproval,
} from "./action-approval";

export type SyncedMessageRole = "user" | "assistant" | "system" | "tool";

export type SyncedTurnStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface SyncedToolArtifact {
  id?: string;
  name: string;
  arguments?: string;
  result: string;
  status?: SyncedTurnStatus;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;
  error?: string;
}

/** Ordered reasoning and tool events within one completed assistant turn. */
export type SyncedAssistantTimelineEntry =
  | { kind: "thinking"; text: string }
  | { kind: "tool"; toolIndex: number };

/** Metadata for a standalone `role: "tool"` result message. */
export interface SyncedToolResultContext {
  callId?: string;
  name?: string;
  status?: SyncedTurnStatus;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;
  error?: string;
}

/** A retrieval result shown beneath the answer that used it. */
export interface SyncedRetrievalSource {
  name: string;
  score: number;
  position?: number;
}

export interface SyncedGenerationMetrics {
  computeBackend?: string;
  modelName?: string;
  timeToFirstTokenSeconds?: number;
  totalSeconds?: number;
  decodeTokensPerSecond?: number;
  prefillTokensPerSecond?: number;
  promptTokens?: number;
  completionTokens?: number;
  contextWindowTokens?: number;
  estimatedPromptTokens?: number;
}

export interface SyncedMessageContext {
  turnKind?: "text" | "image" | "video";
  /** Durable approval state for an Action execution chat. */
  actionApproval?: SyncedActionApproval;
  reasoning?: string;
  /** Retrieval evidence is durable display state, just like completed tool results. */
  sources?: SyncedRetrievalSource[];
  /**
   * The tools that were OFFERED to the model for this turn, which is not the same as the tools it
   * called (`toolCalls`). A turn where the model was given three tools and used none is a different
   * fact from a turn where it had none - and it is the origin device's fact, so it has to travel or
   * the same message reads differently on the device that received it.
   */
  toolsOffered?: string[];
  /** Measured generation details from the device that produced this reply. */
  metrics?: SyncedGenerationMetrics;
  toolCalls?: SyncedToolArtifact[];
  /** Preserves the order in which reasoning and tool calls occurred. */
  timeline?: SyncedAssistantTimelineEntry[];
  tool?: SyncedToolResultContext;
  /**
   * This turn is the app telling you something ("Model loaded: Qwen3.5 0.8B"), not the model
   * speaking. Hosts render a notice quietly - centred, muted, no bubble - because a runtime note
   * drawn as a reply reads as somebody talking.
   *
   * It has to travel for the same reason `toolsOffered` does: only the device that wrote the notice
   * knows it is one. Without it on the wire the receiving device sees a plain assistant turn and
   * draws a bubble, so the same conversation reads differently on each device.
   */
  notice?: boolean;
  status?: SyncedTurnStatus;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;
  /**
   * The message this one follows (its uuid). Messages that follow the same one are versions of
   * each other: a retried answer, an edited question. See chat-thread.ts. It travels so every device
   * draws the same thread and its versions, instead of a retry on one device deleting answers.
   */
  parent?: string;
  /** When this version was last chosen (epoch ms). The latest-chosen version is the one shown. */
  selectedAt?: number;
  /** A film this message stands for (a Video Studio story id). Hosts draw it as a film card. */
  videoStoryId?: string;
}

export interface SyncedMessageTurnInput {
  id: unknown;
  role: unknown;
  content: unknown;
  context?: unknown;
  createdAt: unknown;
  provenance?: unknown;
}

export interface RuntimeOnlyMessageInput {
  role: unknown;
  content: unknown;
  context?: unknown;
  /** Host-owned runtime classification before the message has a serialized context. */
  notice?: unknown;
}

export interface ProjectedSyncedTool {
  id?: string;
  name: string;
  arguments?: string;
  result: string;
  status: SyncedTurnStatus;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;
  error?: string;
}

/**
 * Canonical data consumed by both chat renderers.
 *
 * Hosts choose visual components, but do not reinterpret roles, ordering, completion state,
 * timing, or immutable origin attribution.
 */
export interface SyncedMessageTurnProjection {
  id: string;
  role: SyncedMessageRole;
  content: string;
  answer?: string;
  reasoning?: string;
  timeline?: SyncedAssistantTimelineEntry[];
  sources?: SyncedRetrievalSource[];
  tools: ProjectedSyncedTool[];
  /** Tools offered to the model for this turn, whether or not it called any. */
  toolsOffered?: string[];
  metrics?: SyncedGenerationMetrics;
  /** The app said this, not the model - render it as a quiet marker, never as a bubble. */
  notice?: boolean;
  /** What the reasoning block is called, when it named itself: "Enhanced prompt", not thinking. */
  reasoningLabel?: string;
  turnKind?: "text" | "image" | "video";
  status: SyncedTurnStatus;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;
  provenance?: RecordProvenance;
  actionApproval?: SyncedActionApproval;
}

const MAX_REASONING_LENGTH = 1024 * 1024;
const MAX_TOOL_CALLS = 32;
const MAX_TIMELINE_ENTRIES = MAX_TOOL_CALLS * 2 + 1;
const MAX_TOOL_ID_LENGTH = 256;
const MAX_TOOL_NAME_LENGTH = 128;
const MAX_TOOL_ARGUMENTS_LENGTH = 256 * 1024;
const MAX_TOOL_RESULT_LENGTH = 256 * 1024;
const MAX_TOOL_ERROR_LENGTH = 8 * 1024;
const MAX_MESSAGE_ID_LENGTH = 256;
const MAX_MESSAGE_CONTENT_LENGTH = 8 * 1024 * 1024;
const MAX_RETRIEVAL_SOURCES = 64;
const MAX_RETRIEVAL_SOURCE_NAME_LENGTH = 1024;
const GENERATION_METRIC_KEYS = [
  "timeToFirstTokenSeconds",
  "totalSeconds",
  "decodeTokensPerSecond",
  "prefillTokensPerSecond",
  "promptTokens",
  "completionTokens",
  "contextWindowTokens",
  "estimatedPromptTokens",
] as const;

const MESSAGE_ROLES = new Set<SyncedMessageRole>([
  "user",
  "assistant",
  "system",
  "tool",
]);
const TURN_STATUSES = new Set<SyncedTurnStatus>([
  "pending",
  "running",
  "completed",
  "failed",
  "cancelled",
]);

/** Portable names for the image-prompt enhancement lifecycle. */
export const PROMPT_ENHANCEMENT_STATUS = "Enhancing your prompt...";
export const PROMPT_ENHANCEMENT_REASONING_LABEL = "Enhanced prompt";

const PROMPT_ENHANCEMENT_STATUS_VALUES = new Set([
  "enhancing your prompt",
  PROMPT_ENHANCEMENT_STATUS.toLowerCase(),
  "enhancing your prompt…",
]);

/** True only for the temporary assistant row that prompt enhancement later replaces. */
export function isPromptEnhancementStatus(value: unknown): value is string {
  return (
    typeof value === "string" &&
    PROMPT_ENHANCEMENT_STATUS_VALUES.has(value.trim().toLowerCase())
  );
}

/** True only for the reasoning label on a completed enhanced prompt. */
export function isPromptEnhancementReasoningLabel(
  value: unknown,
): value is string {
  return (
    typeof value === "string" &&
    value.trim().toLowerCase() ===
      PROMPT_ENHANCEMENT_REASONING_LABEL.toLowerCase()
  );
}

/**
 * Runtime status belongs to the device that produced it, not to the shared conversation.
 *
 * `notice` is the current host-side classification. The portable context covers records already
 * serialized by a host. The content check admits old rows written before the classification was
 * carried, so an upgrade does not keep showing "Model loaded" as an assistant answer forever.
 */
export function isRuntimeOnlyMessage(input: RuntimeOnlyMessageInput): boolean {
  if (input.notice === true) return true;
  if (parseSyncedMessageContext(input.context)?.notice === true) return true;
  if (input.role !== "assistant" || typeof input.content !== "string") {
    return false;
  }
  const content = input.content
    .trim()
    .replace(/^_([\s\S]*)_$/, "$1")
    .trim();
  return (
    /^Model (?:loaded|unloaded):\s+\S/i.test(content) ||
    /^Model:\s+\S[\s\S]*\(\d+(?:\.\d+)?s\)$/i.test(content) ||
    // This is the temporary row shown while image-prompt enhancement starts. The same message id is
    // later rewritten as a labelled <think> block containing the actual enhanced prompt. Syncing this
    // placeholder first creates a normal assistant reply beside the live generation status.
    isPromptEnhancementStatus(content)
  );
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function decodedContext(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string") return record(value);
  try {
    return record(JSON.parse(value));
  } catch {
    return null;
  }
}

function admittedString(
  value: unknown,
  maxLength: number,
  allowEmpty = false,
): string | undefined {
  if (typeof value !== "string" || value.length > maxLength) return undefined;
  if (!allowEmpty && !value.trim()) return undefined;
  return value;
}

function admittedTimestamp(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return value;
}

function admittedDuration(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return value;
}

function parseGenerationMetrics(
  value: unknown,
): SyncedGenerationMetrics | undefined {
  const source = record(value);
  if (!source) return undefined;
  const metrics: SyncedGenerationMetrics = {};
  const computeBackend = admittedString(source.computeBackend, 64);
  if (computeBackend) metrics.computeBackend = computeBackend;
  const modelName = admittedString(source.modelName, 256);
  if (modelName) metrics.modelName = modelName;
  for (const key of GENERATION_METRIC_KEYS) {
    const number = source[key];
    if (typeof number === "number" && Number.isFinite(number) && number > 0) {
      metrics[key] = number;
    }
  }
  return Object.keys(metrics).length ? metrics : undefined;
}

function parseRetrievalSource(value: unknown): SyncedRetrievalSource | null {
  const source = record(value);
  if (!source) return null;
  const name = admittedString(source.name, MAX_RETRIEVAL_SOURCE_NAME_LENGTH);
  const score = source.score;
  if (
    !name ||
    typeof score !== "number" ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 1
  ) {
    return null;
  }
  const position = source.position;
  return {
    name,
    score,
    ...(typeof position === "number" &&
    Number.isInteger(position) &&
    position >= 0
      ? { position }
      : {}),
  };
}

function admittedStatus(value: unknown): SyncedTurnStatus | undefined {
  return typeof value === "string" &&
    TURN_STATUSES.has(value as SyncedTurnStatus)
    ? (value as SyncedTurnStatus)
    : undefined;
}

function parseToolArtifact(value: unknown): SyncedToolArtifact | null {
  const artifact = record(value);
  if (!artifact) return null;
  const name = admittedString(artifact.name, MAX_TOOL_NAME_LENGTH);
  const result = admittedString(artifact.result, MAX_TOOL_RESULT_LENGTH, true);
  if (!name || result === undefined) return null;
  const id = admittedString(artifact.id ?? artifact.callId, MAX_TOOL_ID_LENGTH);
  const argumentsText = admittedString(
    artifact.arguments,
    MAX_TOOL_ARGUMENTS_LENGTH,
    true,
  );
  const status = admittedStatus(artifact.status);
  const startedAt = admittedTimestamp(artifact.startedAt);
  const completedAt = admittedTimestamp(artifact.completedAt);
  const durationMs = admittedDuration(artifact.durationMs);
  const error = admittedString(artifact.error, MAX_TOOL_ERROR_LENGTH);
  return {
    ...(id ? { id } : {}),
    name,
    ...(argumentsText !== undefined ? { arguments: argumentsText } : {}),
    result,
    ...(status ? { status } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(completedAt !== undefined ? { completedAt } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(error ? { error } : {}),
  };
}

function parseToolResultContext(
  value: unknown,
): SyncedToolResultContext | null {
  const tool = record(value);
  if (!tool) return null;
  const callId = admittedString(tool.callId ?? tool.id, MAX_TOOL_ID_LENGTH);
  const name = admittedString(tool.name, MAX_TOOL_NAME_LENGTH);
  const status = admittedStatus(tool.status);
  const startedAt = admittedTimestamp(tool.startedAt);
  const completedAt = admittedTimestamp(tool.completedAt);
  const durationMs = admittedDuration(tool.durationMs);
  const error = admittedString(tool.error, MAX_TOOL_ERROR_LENGTH);
  if (
    !callId &&
    !name &&
    !status &&
    startedAt === undefined &&
    completedAt === undefined &&
    durationMs === undefined &&
    !error
  ) {
    return null;
  }
  return {
    ...(callId ? { callId } : {}),
    ...(name ? { name } : {}),
    ...(status ? { status } : {}),
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(completedAt !== undefined ? { completedAt } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(error ? { error } : {}),
  };
}

function parseAssistantTimeline(
  value: unknown,
  toolCount: number,
): SyncedAssistantTimelineEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries: SyncedAssistantTimelineEntry[] = [];
  const toolIndexes = new Set<number>();
  for (const item of value.slice(0, MAX_TIMELINE_ENTRIES)) {
    const entry = record(item);
    if (!entry) continue;
    if (entry.kind === "thinking") {
      const text = admittedString(entry.text, MAX_REASONING_LENGTH);
      if (text) entries.push({ kind: "thinking", text });
      continue;
    }
    if (
      entry.kind === "tool" &&
      typeof entry.toolIndex === "number" &&
      Number.isSafeInteger(entry.toolIndex) &&
      entry.toolIndex >= 0 &&
      entry.toolIndex < toolCount &&
      !toolIndexes.has(entry.toolIndex)
    ) {
      toolIndexes.add(entry.toolIndex);
      entries.push({ kind: "tool", toolIndex: entry.toolIndex });
    }
  }
  // A partial tool order is worse than the legacy fallback because it would hide valid results.
  if (toolCount > 0 && toolIndexes.size !== toolCount) return undefined;
  return entries.length > 0 ? entries : undefined;
}

/**
 * Admit the portable part of a persisted chat-message context.
 *
 * UI state, local file paths, images, and attachments stay host-owned. Reasoning, tool structure,
 * status, and timing are portable display data that both hosts render without re-running tools.
 */
export function parseSyncedMessageContext(
  value: unknown,
): SyncedMessageContext | null {
  const context = decodedContext(value);
  if (!context) return null;
  const portable: SyncedMessageContext = {};
  const actionApproval = parseSyncedActionApproval(context.actionApproval);
  if (actionApproval) portable.actionApproval = actionApproval;
  const reasoning = admittedString(context.reasoning, MAX_REASONING_LENGTH);
  if (reasoning) portable.reasoning = reasoning;
  if (Array.isArray(context.sources)) {
    const sources = context.sources
      .slice(0, MAX_RETRIEVAL_SOURCES)
      .map(parseRetrievalSource)
      .filter((source): source is SyncedRetrievalSource => source !== null);
    if (sources.length > 0) portable.sources = sources;
  }
  if (Array.isArray(context.toolsOffered)) {
    const offered = context.toolsOffered
      .slice(0, MAX_TOOL_CALLS)
      .map((name) => admittedString(name, MAX_TOOL_NAME_LENGTH))
      .filter((name): name is string => name !== undefined);
    if (offered.length > 0) portable.toolsOffered = offered;
  }
  const metrics = parseGenerationMetrics(context.metrics);
  if (metrics) portable.metrics = metrics;
  if (Array.isArray(context.toolCalls)) {
    const toolCalls = context.toolCalls
      .slice(0, MAX_TOOL_CALLS)
      .map(parseToolArtifact)
      .filter((artifact): artifact is SyncedToolArtifact => artifact !== null);
    if (toolCalls.length > 0) portable.toolCalls = toolCalls;
  }
  const timeline = parseAssistantTimeline(
    context.timeline,
    portable.toolCalls?.length ?? 0,
  );
  if (timeline) portable.timeline = timeline;
  const tool = parseToolResultContext(context.tool);
  if (tool) portable.tool = tool;
  // Only a literal true carries: absent and false mean the same thing (an ordinary turn), and
  // writing `notice: false` into every message would grow the wire for no fact.
  if (context.notice === true) portable.notice = true;
  if (
    context.turnKind === "text" ||
    context.turnKind === "image" ||
    context.turnKind === "video"
  )
    portable.turnKind = context.turnKind;
  const status = admittedStatus(context.status);
  if (status) portable.status = status;
  const startedAt = admittedTimestamp(context.startedAt);
  if (startedAt !== undefined) portable.startedAt = startedAt;
  const completedAt = admittedTimestamp(context.completedAt);
  if (completedAt !== undefined) portable.completedAt = completedAt;
  const durationMs = admittedDuration(context.durationMs);
  if (durationMs !== undefined) portable.durationMs = durationMs;
  const parent = admittedString(context.parent, MAX_MESSAGE_ID_LENGTH);
  if (parent) portable.parent = parent;
  const selectedAt = admittedTimestamp(context.selectedAt);
  if (selectedAt !== undefined) portable.selectedAt = selectedAt;
  if (typeof context.videoStoryId === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(context.videoStoryId))
    portable.videoStoryId = context.videoStoryId;
  return Object.keys(portable).length > 0 ? portable : null;
}

/**
 * A message's text, from either wire shape of `content`.
 *
 * Builds from September 2026 sent `content` as a list of parts: text parts beside image parts that
 * name a picture in the sender's own gallery. Their ops are still in peers' logs and are replayed on
 * every launch, so a host that stores only a string threw on each one and never wrote the message.
 * That form reads as its text parts in order; the picture stays on the device that made it.
 */
export function syncedMessageContentText(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return undefined;
  const texts: string[] = [];
  for (const part of value) {
    if (!part || typeof part !== "object") continue;
    const { type, text } = part as { type?: unknown; text?: unknown };
    if (type === "text" && typeof text === "string" && text.trim()) texts.push(text);
  }
  return texts.join("\n\n");
}

/** Serialize only the admitted cross-host message context, or null when there is none. */
export function serializeSyncedMessageContext(value: unknown): string | null {
  const context = parseSyncedMessageContext(value);
  return context ? JSON.stringify(context) : null;
}

/**
 * Every key the wire is allowed to carry, and therefore allowed to replace.
 *
 * Listed once, and a missing entry is a COMPILE error rather than a silently lost field: the check
 * below fails to typecheck if `SyncedMessageContext` gains a key this list does not name. A comment
 * saying "keep these in step" would have been a bug waiting for a witness.
 */
export const PORTABLE_MESSAGE_CONTEXT_KEYS = [
  "actionApproval",
  "reasoning",
  "sources",
  "toolsOffered",
  "metrics",
  "toolCalls",
  "timeline",
  "tool",
  "notice",
  "turnKind",
  "status",
  "startedAt",
  "completedAt",
  "durationMs",
  "parent",
  "selectedAt",
  "videoStoryId",
] as const satisfies readonly (keyof SyncedMessageContext)[];

type UnlistedPortableKey = Exclude<
  keyof SyncedMessageContext,
  (typeof PORTABLE_MESSAGE_CONTEXT_KEYS)[number]
>;
// If this line errors, a portable field was added above without being listed.
const _everyPortableKeyIsListed: UnlistedPortableKey extends never
  ? true
  : never = true;
void _everyPortableKeyIsListed;

const PORTABLE_KEY_SET: ReadonlySet<string> = new Set(
  PORTABLE_MESSAGE_CONTEXT_KEYS,
);

/**
 * Combine an incoming message context with the one this device already holds.
 *
 * The op log stores the WIRE form of a message, which is the portable subset and nothing else. That
 * same log is replayed into the local table on restart, so a plain column overwrite made this device
 * destroy its own data: an image path, its dimensions, the attachments, all dropped by the projection
 * and then erased by the replay of this device's own op. A generated picture disappeared from the chat
 * on the next launch while the file sat untouched in the gallery.
 *
 * So the wire owns what it carries, and only that. Keys it was never allowed to carry are kept.
 *
 * A null or absent incoming context means "nothing portable here", NOT "erase everything" - that is
 * the exact case that lost the images, because a context of only an image path projects to null.
 */
export function mergeSyncedMessageContext(
  local: unknown,
  incoming: unknown,
): string | null {
  const held = decodedContext(local) ?? {};
  const portable = parseSyncedMessageContext(incoming) ?? {};
  const merged: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(held)) {
    if (!PORTABLE_KEY_SET.has(key)) merged[key] = value;
  }
  // A message's place in its thread is kept when a build that does not know versions sends it
  // back without one: the parent never changes, and the choice of version is not that build's to drop.
  const heldPortable = parseSyncedMessageContext(held) ?? {};
  if (heldPortable.parent !== undefined) merged.parent = heldPortable.parent;
  if (heldPortable.selectedAt !== undefined) merged.selectedAt = heldPortable.selectedAt;
  if (heldPortable.videoStoryId !== undefined) merged.videoStoryId = heldPortable.videoStoryId;
  Object.assign(merged, portable);
  return Object.keys(merged).length > 0 ? JSON.stringify(merged) : null;
}

/**
 * A datetime with no timezone on it: `2026-08-03 10:59:07`, or with a T and no Z.
 *
 * SQLite's CURRENT_TIMESTAMP writes exactly this, and it is always UTC - but nothing in the STRING says
 * so, and `Date.parse` reads it as local time. A message the Mac wrote at 16:29 in Delhi is stored as
 * "10:59:07" and then read on a phone as 10:59 in the morning: five and a half hours adrift, shown with
 * the wrong clock time and sorted before messages that came long before it.
 */
const NAIVE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

function parseCreatedAt(value: unknown): number | null {
  const timestamp = admittedTimestamp(value);
  if (timestamp !== undefined) return timestamp;
  if (typeof value !== "string") return null;
  // No zone means UTC, because the only thing that writes this shape says UTC. Guessing "local"
  // guesses differently on every device the message reaches, which is the one thing sync cannot have.
  const text = NAIVE_DATETIME.test(value.trim())
    ? `${value.trim().replace(" ", "T")}Z`
    : value;
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** Project one persisted or received message into the common renderer data contract. */
export function projectSyncedMessageTurn(
  input: SyncedMessageTurnInput,
): SyncedMessageTurnProjection | null {
  const id = admittedString(input.id, MAX_MESSAGE_ID_LENGTH);
  const role =
    typeof input.role === "string" &&
    MESSAGE_ROLES.has(input.role as SyncedMessageRole)
      ? (input.role as SyncedMessageRole)
      : null;
  const content = admittedString(
    syncedMessageContentText(input.content),
    MAX_MESSAGE_CONTENT_LENGTH,
    true,
  );
  const createdAt = parseCreatedAt(input.createdAt);
  if (!id || !role || content === undefined || createdAt === null) return null;

  // A runtime notice is never a portable chat turn. Drop both current classified records and old
  // content-only rows at the shared projection so every host gets the same result.
  if (isRuntimeOnlyMessage({ role, content, context: input.context })) {
    return null;
  }

  const context = parseSyncedMessageContext(input.context);
  const tools: ProjectedSyncedTool[] =
    role === "tool"
      ? [
          {
            ...(context?.tool?.callId ? { id: context.tool.callId } : {}),
            name: context?.tool?.name ?? "tool",
            result: content,
            status:
              context?.tool?.status ??
              context?.status ??
              (context?.tool?.error ? "failed" : "completed"),
            ...(context?.tool?.startedAt !== undefined
              ? { startedAt: context.tool.startedAt }
              : {}),
            ...(context?.tool?.completedAt !== undefined
              ? { completedAt: context.tool.completedAt }
              : {}),
            ...(context?.tool?.durationMs !== undefined
              ? { durationMs: context.tool.durationMs }
              : {}),
            ...(context?.tool?.error ? { error: context.tool.error } : {}),
          },
        ]
      : (context?.toolCalls ?? []).map((artifact) => ({
          ...artifact,
          status: artifact.status ?? (artifact.error ? "failed" : "completed"),
        }));

  // The common content parser owns every supported reasoning and tool protocol. Hosts receive the
  // same clean answer and thought text, whether the model used an inline block or a separate channel.
  const split: ParsedChatModelOutput =
    role === "assistant"
      ? parseChatModelOutput(content, context?.reasoning)
      : { answer: content, reasoning: null, isReasoningComplete: true };

  return {
    id,
    role,
    // `content` stays exactly as the author wrote it. A host that stores this back into its own
    // message - the phone does - must not have the turn rewritten underneath it, and a reply that
    // is ALL reasoning would otherwise come back empty. `answer` is the cleaned view for a host
    // that wants one; `reasoning` and `reasoningLabel` carry the rest.
    content,
    ...(role === "assistant" ? { answer: split.answer } : {}),
    ...(split.reasoning ? { reasoning: split.reasoning } : {}),
    ...(split.reasoningLabel ? { reasoningLabel: split.reasoningLabel } : {}),
    ...(context?.timeline ? { timeline: context.timeline } : {}),
    ...(context?.sources ? { sources: context.sources } : {}),
    tools,
    ...(context?.toolsOffered ? { toolsOffered: context.toolsOffered } : {}),
    ...(context?.metrics ? { metrics: context.metrics } : {}),
    ...(context?.notice ? { notice: true } : {}),
    ...(context?.turnKind ? { turnKind: context.turnKind } : {}),
    status:
      context?.status ??
      (tools.some((tool) => tool.status === "failed") ? "failed" : "completed"),
    createdAt,
    ...(context?.startedAt !== undefined
      ? { startedAt: context.startedAt }
      : {}),
    ...(context?.completedAt !== undefined
      ? { completedAt: context.completedAt }
      : {}),
    ...(context?.durationMs !== undefined
      ? { durationMs: context.durationMs }
      : {}),
    ...(isRecordProvenance(input.provenance)
      ? { provenance: { ...input.provenance } }
      : {}),
    ...(context?.actionApproval
      ? { actionApproval: context.actionApproval }
      : {}),
  };
}

/**
 * Split a model's inline reasoning out of the answer it is buried in.
 *
 * Some models put their thinking in a separate channel, which arrives in the context as
 * `reasoning`. Others write it into the reply itself, wrapped in <think> tags, and then the tags
 * ride along inside `content` - across the wire and onto every other device.
 *
 * That has to be settled ONCE, here, for the same reason roles and ordering are: a host that
 * reinterprets a turn for itself will disagree with the host that wrote it. Off Grid Mobile shows
 * an enhanced image prompt as a message and splits it in its renderer, so its Mac showed the raw
 * "<think>LABEL:Enhanced prompt ... </think>" instead - not because the Mac lacks the feature (it
 * enhances prompts too) but because it strips them where it BUILDS a prompt, and so never had a
 * reader that expected one.
 *
 * Deliberately narrow: only a closed <think> block, and only when the turn carries no reasoning of
 * its own. An unclosed tag means the reply is still streaming, and the host that is streaming it
 * owns that frame.
 */
export function splitInlineReasoning(content: string): {
  answer: string;
  reasoning?: string;
  reasoningLabel?: string;
} {
  const parsed = parseChatModelOutput(content);
  return parsed.reasoning
    ? {
        answer: parsed.answer,
        reasoning: parsed.reasoning,
        ...(parsed.reasoningLabel
          ? { reasoningLabel: parsed.reasoningLabel }
          : {}),
      }
    : { answer: parsed.answer };
}

/**
 * Supporting context explains a reply but is not a reply by itself.
 *
 * Reasoning-only records, including enhanced prompts and completed thought-process blocks, must not
 * own message actions or metadata. The following answer or generated artifact owns those controls.
 */
export function isSupportingChatContext(input: {
  answer?: string | null;
  reasoning?: string | null;
  reasoningLabel?: string | null;
}): boolean {
  return Boolean(input.reasoning?.trim() && !input.answer?.trim());
}

/** How long a chat-list preview may be before it is cut. One line on a phone, one line on a Mac. */
export const CHAT_PREVIEW_MAX_CHARS = 140;

/** Convert rich chat content into the plain sentence shown by conversation lists. */
export function chatPreviewPlainText(content: string): string {
  // Decode before stripping tags. Synced image messages can carry escaped HTML; decoding
  // after the tag pass would expose a literal `<img ...>` in the conversation list.
  const decoded = content.replace(
    /&(amp|lt|gt|quot|#39);/gi,
    (match, key: string) =>
      ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[key.toLowerCase()] ?? match,
  );
  const hasHtmlImage = /<img\b/i.test(decoded);
  let text = decoded
    // A reply that is a whole page keeps its words, not its CSS and code: "Liquid Chrome Orb
    // body { margin: 0; ..." read as the chat's last message. An unclosed block (a page cut off
    // mid-stream) runs to the end.
    .replace(/<(style|script)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_match, alt: string) => alt || "Image")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(
      /<img\b[^>]*\balt=(?:"([^"]*)"|'([^']*)')[^>]*>/gi,
      (_match, doubleQuoted: string, singleQuoted: string) =>
        doubleQuoted || singleQuoted || "Image",
    )
    .replace(/<img\b[^>]*>/gi, "Image")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s*(?:#{1,6}|>|[-+*]|\d+[.)])\s+/gm, "")
    .replace(/```[a-z0-9_-]*\s*/gi, "")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/([*_~])([^\n]*?)\1/g, "$2")
    .replace(/\s+/g, " ")
    .trim();

  if (hasHtmlImage) {
    text = text
      .replace(/^Generated(?:\s+image)?\s*:\s*/i, "Generated image: ")
      .replace(/Generated image:\s*(?:Image\s*)+$/i, "Generated image");
  }
  return text;
}

/**
 * The one-line preview of a conversation's last message, for a chat list.
 *
 * Defined once because both apps list chats and the line has to read the same on each: the phone had
 * it inline in its list screen and the Mac had nothing at all, so a synced conversation looked empty
 * on the Mac while the phone showed what was said.
 *
 * Whitespace is collapsed because a code block or a pasted document would otherwise blow the row's
 * height apart, and "You: " marks your own turn so a list of replies is readable at a glance.
 */
export function chatListPreviewLine(
  role: string | null | undefined,
  content: string | null | undefined,
): string {
  const rawContent = content ?? "";
  const parsed =
    role === "assistant" ? parseChatModelOutput(rawContent) : null;
  const previewContent = parsed
    ? parsed.answer ||
      (isPromptEnhancementReasoningLabel(parsed.reasoningLabel)
        ? (parsed.reasoning ?? "")
        : "")
    : rawContent;
  const text = chatPreviewPlainText(previewContent);
  if (!text) return "";
  const prefixed = role === "user" ? `You: ${text}` : text;
  return prefixed.length > CHAT_PREVIEW_MAX_CHARS
    ? `${prefixed.slice(0, CHAT_PREVIEW_MAX_CHARS - 1).trimEnd()}...`
    : prefixed;
}
