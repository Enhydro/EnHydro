// Live chat streaming across the mesh - PURE, platform-agnostic.
//
// A generating reply should appear on your other device token by token, the way it does on the
// device producing it, instead of materialising all at once when it finishes.
//
// This deliberately does NOT go through the op-log. Ops are the durable convergence substrate:
// whole-record, last-writer-wins, persisted and version-vectored. One op per token would mean
// thousands of persisted ops per reply, permanently, to animate something that is interesting for
// two seconds. So a stream frame is EPHEMERAL - never persisted, never merged, never part of
// convergence - and the completed message still lands as exactly one op. The frames animate; the
// op-log remembers.
//
// The receiver therefore holds a live PREVIEW, which is replaced by the durable record when it
// arrives. A preview is never written into the chat store as a real message: if the sender dies
// mid-reply, the preview expires and leaves nothing behind, which is the honest outcome.

export const CHAT_STREAM_CHANNEL = "chat-stream";

/** Frames larger than this are dropped rather than trusted. */
export const MAX_CHAT_STREAM_CONTENT_BYTES = 64 * 1024;

/** Tool state is bounded independently from answer text before it crosses the mesh. */
export const MAX_CHAT_STREAM_TOOLS = 16;
export const MAX_CHAT_STREAM_TOOL_NAME_BYTES = 128;
export const MAX_CHAT_STREAM_TOOL_RESULT_BYTES = 16 * 1024;

/** A preview with no new frame for this long is treated as abandoned. */
export const CHAT_STREAM_STALE_MS = 20_000;

/** Refresh an open preview before the receiver can mistake a slow model pass for a dead sender. */
export const CHAT_STREAM_KEEPALIVE_MS = 10_000;

/**
 * How long a finished preview keeps rendering while its durable op is still in flight.
 *
 * The op normally lands within milliseconds. This only bounds the case where it never arrives at all
 * (chat sync off on this device, peer dropped after the last frame), so the preview does not sit
 * there forever pretending to be a message.
 */
export const CHAT_STREAM_SETTLE_MS = 10_000;

/** What a terminal frame means for the live preview already shown on another device. */
export type ChatStreamCompletion = "record_pending" | "discarded";

/**
 * The one portable lifecycle for a reply that is forming now.
 *
 * Hosts report their local state through these phases and render received previews from the same
 * values. The transfer queue is deliberately not involved: this state is ephemeral and belongs to
 * the live chat turn, while the completed message still converges through the durable op-log.
 */
export type ChatStreamPhase =
  | "waiting"
  | "thinking"
  | "answering"
  /**
   * The TEXT model is being loaded before a word can be generated.
   *
   * Its image counterpart existed from the start; this one did not, so a phone loading a 2B model
   * had no phase to send and fell through to `waiting`. Every paired device therefore showed
   * "Preparing reply..." for the tens of seconds the phone spent saying "Loading Qwen3.5 2B" - the
   * one part of a slow reply the user most needs explained.
   */
  | "loading_model"
  | "loading_image_model"
  | "generating_image"
  | "loading_video_model"
  | "generating_video";

export interface ChatStreamProgress {
  current: number;
  total: number;
}

/** One tool in the live reply. The durable message remains the long-term owner. */
export interface ChatStreamTool {
  name: string;
  status: "running" | "completed" | "failed" | "pending";
  result?: string;
}

export type ChatStreamToolResultStatus = Exclude<
  ChatStreamTool["status"],
  "running"
>;

/** Start a tool without waiting for its result. Pure so every host follows the same lifecycle. */
export function startChatStreamTool(
  tools: readonly ChatStreamTool[] | undefined,
  name: string,
): ChatStreamTool[] {
  const current = tools ?? [];
  if (current.some((tool) => tool.name === name && tool.status === "running")) {
    return [...current];
  }
  const started: ChatStreamTool = { name, status: "running" };
  return [...current, started].slice(-MAX_CHAT_STREAM_TOOLS);
}

/** Complete the newest matching live tool, or append it when its start frame was missed. */
export function completeChatStreamTool(
  tools: readonly ChatStreamTool[] | undefined,
  name: string,
  result: string,
  status: ChatStreamToolResultStatus = "completed",
): ChatStreamTool[] {
  const next = [...(tools ?? [])];
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const tool = next[index];
    if (tool?.name === name && tool.status === "running") {
      next[index] = { name, status, result };
      return next;
    }
  }
  const completed: ChatStreamTool = { name, status, result };
  return [...next, completed].slice(-MAX_CHAT_STREAM_TOOLS);
}

const CHAT_STREAM_PHASES = new Set<ChatStreamPhase>([
  "waiting",
  "thinking",
  "answering",
  "loading_model",
  "loading_image_model",
  "generating_image",
  "loading_video_model",
  "generating_video",
]);

/** Shared copy for a phase that has no answer text of its own. */
export function chatStreamPhaseLabel(
  phase: ChatStreamPhase,
  progress?: ChatStreamProgress,
): string | null {
  switch (phase) {
    case "waiting":
      return "Preparing reply...";
    case "thinking":
      return "Thinking...";
    case "loading_model":
      return "Loading model...";
    case "loading_image_model":
      return "Loading image model...";
    case "generating_image":
      return progress
        ? `Generating image... ${progress.current}/${progress.total}`
        : "Generating image...";
    case "loading_video_model":
      return "Loading video model...";
    case "generating_video":
      return progress
        ? `Generating video... ${progress.current}/${progress.total}`
        : "Generating video...";
    case "answering":
      return null;
  }
}

/**
 * What a device is doing, in the only terms the mesh needs.
 *
 * Hosts report FACTS; this file decides what they mean. Both callers used to decide for themselves,
 * inline and separately, which is why the text path could ship without a loading phase while the
 * image path had had one from the start: nothing put the two answers side by side.
 */
export type ChatStreamWork =
  | { kind: "image"; stage: "enhancing" | "loading" | "generating" }
  | { kind: "video"; stage: "enhancing" | "loading" | "generating" }
  | {
      kind: "text";
      modelLoading: boolean;
      reasoning?: string;
      content: string;
      thinking: boolean;
    };

/**
 * The one place a phase is decided.
 *
 * Adding a phase is now a change to this function and the vocabulary above it - not a hunt through
 * every host for the branch that happens to produce frames.
 */
export function chatStreamPhaseFor(work: ChatStreamWork): ChatStreamPhase {
  if (work.kind === "video") {
    if (work.stage === "enhancing") return "thinking";
    return work.stage === "loading" ? "loading_video_model" : "generating_video";
  }
  if (work.kind === "image") {
    if (work.stage === "enhancing") return "thinking";
    return work.stage === "loading"
      ? "loading_image_model"
      : "generating_image";
  }
  // Loading comes FIRST: nothing has been produced yet, so every later test is false and the reply
  // would report itself as merely `waiting` for the whole load.
  if (work.modelLoading) return "loading_model";
  if (work.reasoning) return "thinking";
  if (work.content) return "answering";
  return work.thinking ? "thinking" : "waiting";
}

/**
 * Is this phase MACHINERY the user is waiting on, rather than a reply being written?
 *
 * These render as a status line beside whatever text has arrived - never instead of it, which is why
 * `waiting` is NOT one of them: waiting has no text by definition and draws its own loader.
 *
 * One question, asked instead of listed. Every surface kept its own copy of these names - the phone
 * did it three times in a single function - so adding `loading_model` meant finding each list, and
 * missing one drew an empty bubble where a status line belonged.
 */
export function chatStreamPhaseIsStatus(phase: ChatStreamPhase): boolean {
  return (
    phase === "loading_model" ||
    phase === "loading_image_model" ||
    phase === "generating_image"
    || phase === "loading_video_model"
    || phase === "generating_video"
  );
}

export interface ChatStreamFrame {
  conversationId: string;
  messageId: string;
  /**
   * Monotonic per message, so a late or duplicated frame cannot rewind the text.
   *
   * Transport delivers in order today, but a preview that flickers backwards is worse than one
   * that misses an intermediate frame, so ordering is enforced here rather than assumed.
   */
  seq: number;
  /** The answer so far, cumulative - not a delta, so a dropped frame self-heals. */
  content: string;
  /** Reasoning so far, for models that stream it on a separate channel. */
  reasoning?: string;
  /** Current lifecycle phase. Optional on the wire so older mesh builds remain admissible. */
  phase?: ChatStreamPhase;
  /** Optional bounded progress for long-running phases. */
  progress?: ChatStreamProgress;
  /** Tool calls completed or still running in this reply, in display order. */
  tools?: ChatStreamTool[];
  /**
   * Final frame for this reply, carrying the complete text.
   *
   * It carries content like any other frame rather than being an empty marker, so the last tokens
   * can never be stranded by the send throttle: whatever the receiver missed, this frame supplies.
   */
  done: boolean;
  /**
   * A completed reply keeps rendering until its durable record arrives. Cancelled or failed work
   * has no record coming, so receivers remove it as soon as this frame arrives.
   * Missing means `record_pending` for an older sender.
   */
  completion?: ChatStreamCompletion;
}

export interface ChatStreamPreview {
  conversationId: string;
  messageId: string;
  content: string;
  reasoning?: string;
  /** Optional only for in-memory snapshots created by older hosts; coordinators always set it. */
  phase?: ChatStreamPhase;
  progress?: ChatStreamProgress;
  tools?: ChatStreamTool[];
  seq: number;
  /** Which device is generating, so the UI can attribute it. */
  deviceId: string;
  updatedAt: number;
  /**
   * The sender finished. The text is final and the durable op is on its way.
   *
   * The preview deliberately keeps rendering until that op lands (see `noteDurableRecord`). Deleting
   * it here would withdraw a finished answer from the screen and put it back seconds later, which
   * reads as the message being lost.
   */
  complete: boolean;
  /** A discarded preview remains internally as an ordering tombstone, but is not rendered. */
  completion?: ChatStreamCompletion;
}

/**
 * Whether a live preview contains a message body that a chat surface should render.
 *
 * Image lifecycle frames often contain only a phase and progress. They still need a status row,
 * but rendering an assistant bubble for their empty content creates a blank message on receivers.
 */
export function chatStreamPreviewHasMessageBody(
  preview: Pick<ChatStreamPreview, "content" | "reasoning">,
): boolean {
  const content = preview.content.trim();
  return Boolean((content && content !== "-") || preview.reasoning?.trim());
}

/**
 * One row to append to a conversation for a peer's live reply.
 *
 * The rule for turning previews into rows lives here rather than in each app: which previews belong
 * to the open conversation, in what order, and under what stable id. Two platforms inventing that
 * separately is how they end up disagreeing about whether a reply is visible.
 */
export interface ChatStreamPreviewRow {
  /** Stable across frames, so the row updates in place instead of remounting per token. */
  id: string;
  messageId: string;
  content: string;
  reasoning?: string;
  phase: ChatStreamPhase;
  progress?: ChatStreamProgress;
  tools?: ChatStreamTool[];
  /** Which device is generating it, for attribution. */
  deviceId: string;
}

/** Has this preview outlived the time it is allowed to stand in for a message? */
export function chatStreamPreviewExpired(
  preview: ChatStreamPreview,
  now: number,
): boolean {
  if (preview.completion === "discarded") return true;
  const age = now - preview.updatedAt;
  return (
    age > (preview.complete ? CHAT_STREAM_SETTLE_MS : CHAT_STREAM_STALE_MS)
  );
}

export function chatStreamPreviewRows(
  previews: readonly ChatStreamPreview[] | undefined,
  conversationId: string | null | undefined,
  /**
   * When the rows are being built, so a preview that has outlived its hold is not drawn.
   *
   * Expiry used to be applied only when a preview was PUBLISHED, and publishing only happens when a
   * frame arrives - so a stream that went quiet left its last preview in place forever, rendering
   * beside the durable message that replaced it. The same answer, twice, until the app restarted.
   */
  now: number = Date.now(),
): ChatStreamPreviewRow[] {
  if (!previews || !conversationId) return [];
  // At most ONE row per device. A device answers one message at a time in a conversation, so a second
  // preview from the same device is a superseded generation - a finished reply whose durable record
  // has not landed yet, or a stream that restarted under a new id. Both were being drawn, which put
  // the same answer on screen twice (seen on the Mac, 2026-07-31). The newest frame is the live one.
  const newestByDevice = new Map<string, ChatStreamPreview>();
  for (const preview of previews) {
    if (preview.conversationId !== conversationId) continue;
    if (chatStreamPreviewExpired(preview, now)) continue;
    // Reasoning counts as something to show. Requiring CONTENT made a thinking model invisible until
    // its first visible token, which is the part of the answer that takes longest to arrive.
    const held = newestByDevice.get(preview.deviceId);
    if (!held || preview.updatedAt > held.updatedAt) {
      newestByDevice.set(preview.deviceId, preview);
    }
  }
  return [...newestByDevice.values()]
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .map((preview) => ({
      id: `remote-stream:${preview.messageId}`,
      messageId: preview.messageId,
      content: preview.content,
      reasoning: preview.reasoning || undefined,
      phase: phaseOf(preview),
      ...(preview.progress ? { progress: preview.progress } : {}),
      ...(preview.tools?.length ? { tools: preview.tools } : {}),
      deviceId: preview.deviceId,
    }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function admissibleText(value: unknown): value is string {
  return (
    typeof value === "string" && value.length <= MAX_CHAT_STREAM_CONTENT_BYTES
  );
}

function isChatStreamPhase(value: unknown): value is ChatStreamPhase {
  return (
    typeof value === "string" &&
    CHAT_STREAM_PHASES.has(value as ChatStreamPhase)
  );
}

function isChatStreamCompletion(value: unknown): value is ChatStreamCompletion {
  return value === "record_pending" || value === "discarded";
}

function isChatStreamProgress(value: unknown): value is ChatStreamProgress {
  if (!isRecord(value)) return false;
  return (
    typeof value.current === "number" &&
    Number.isFinite(value.current) &&
    value.current >= 0 &&
    typeof value.total === "number" &&
    Number.isFinite(value.total) &&
    value.total > 0 &&
    value.current <= value.total
  );
}

function isChatStreamTools(value: unknown): value is ChatStreamTool[] {
  if (!Array.isArray(value) || value.length > MAX_CHAT_STREAM_TOOLS)
    return false;
  let resultBytes = 0;
  for (const tool of value) {
    if (!isRecord(tool)) return false;
    if (
      typeof tool.name !== "string" ||
      tool.name.length === 0 ||
      tool.name.length > MAX_CHAT_STREAM_TOOL_NAME_BYTES ||
      typeof tool.status !== "string" ||
      !["running", "completed", "failed", "pending"].includes(tool.status) ||
      (tool.result !== undefined &&
        (typeof tool.result !== "string" ||
          tool.result.length > MAX_CHAT_STREAM_TOOL_RESULT_BYTES))
    ) {
      return false;
    }
    if (tool.status !== "running" && typeof tool.result !== "string")
      return false;
    resultBytes += typeof tool.result === "string" ? tool.result.length : 0;
  }
  return resultBytes <= MAX_CHAT_STREAM_CONTENT_BYTES;
}

/** Normalize frames from an older build that predates the explicit phase field. */
function phaseOf(
  frame: Pick<ChatStreamFrame, "content" | "reasoning" | "phase">,
): ChatStreamPhase {
  // A phase this build does not know is treated as absent, not as a reason to distrust the frame.
  // The vocabulary grows: a peer on a newer build sends `loading_model`, and an older one must still
  // render the text it came with rather than showing nothing at all.
  if (frame.phase && isChatStreamPhase(frame.phase)) return frame.phase;
  if (frame.reasoning) return "thinking";
  if (frame.content) return "answering";
  return "waiting";
}

/** Admit a peer-controlled frame without trusting its shape. */
export function isChatStreamFrame(value: unknown): value is ChatStreamFrame {
  if (!isRecord(value)) return false;
  return (
    typeof value.conversationId === "string" &&
    value.conversationId.length > 0 &&
    value.conversationId.length <= 256 &&
    typeof value.messageId === "string" &&
    value.messageId.length > 0 &&
    value.messageId.length <= 256 &&
    typeof value.seq === "number" &&
    Number.isSafeInteger(value.seq) &&
    value.seq >= 0 &&
    admissibleText(value.content) &&
    (value.reasoning === undefined || admissibleText(value.reasoning)) &&
    // Any string is admissible here, and `phaseOf` decides whether this build understands it.
    // Rejecting the WHOLE frame on an unrecognised phase made every added phase a breaking wire
    // change: the peer would drop the frame entirely - losing its content, reasoning and tools -
    // rather than degrade to the state it already knew how to draw.
    (value.phase === undefined || typeof value.phase === "string") &&
    (value.progress === undefined || isChatStreamProgress(value.progress)) &&
    (value.tools === undefined || isChatStreamTools(value.tools)) &&
    typeof value.done === "boolean" &&
    (value.completion === undefined ||
      (value.done && isChatStreamCompletion(value.completion)))
  );
}

export interface ChatStreamCoordinatorOptions {
  now: () => number;
  /** Notified whenever the visible set of previews changes. */
  onChange?: (previews: readonly ChatStreamPreview[]) => void;
  staleMs?: number;
  settleMs?: number;
}

/**
 * Tracks the live previews arriving from peers.
 *
 * Owns exactly one thing: which in-progress replies a peer is currently showing us, and what text
 * each has so far. It never touches durable chat state - the host renders these alongside its real
 * messages and drops them when the op arrives.
 */
export class ChatStreamCoordinator {
  private readonly previews = new Map<string, ChatStreamPreview>();
  private readonly staleMs: number;
  private readonly settleMs: number;

  constructor(private readonly options: ChatStreamCoordinatorOptions) {
    this.staleMs = options.staleMs ?? CHAT_STREAM_STALE_MS;
    this.settleMs = options.settleMs ?? CHAT_STREAM_SETTLE_MS;
  }

  /**
   * Apply a frame from a peer. Returns true when the visible previews changed.
   *
   * A `done` frame does NOT retire the preview - it finalises its text and marks it complete. The
   * preview is only dropped once the durable record actually exists (`noteDurableRecord`), because
   * the op arrives strictly after the frame: retiring on `done` would blank the answer and then
   * re-show it, which is exactly what "the message disappeared" looks like.
   */
  accept(deviceId: string, frame: unknown): boolean {
    if (!isChatStreamFrame(frame)) return false;
    const key = this.key(deviceId, frame.messageId);
    const existing = this.previews.get(key);
    if (existing && frame.seq <= existing.seq) return false;
    this.previews.set(key, {
      conversationId: frame.conversationId,
      messageId: frame.messageId,
      content: frame.content,
      reasoning: frame.reasoning,
      phase: phaseOf(frame),
      ...(frame.progress ? { progress: frame.progress } : {}),
      ...(frame.tools?.length ? { tools: frame.tools } : {}),
      seq: frame.seq,
      deviceId,
      updatedAt: this.options.now(),
      complete: frame.done,
      ...(frame.completion ? { completion: frame.completion } : {}),
    });
    this.publish();
    return true;
  }

  /**
   * A durable message landed for this conversation: retire any finished preview it replaces.
   *
   * Scoped two ways. Finished previews only - a peer still generating keeps its live preview, since
   * the arriving op is not that reply's record. And, when the record's origin device is known, only
   * that device's previews: another peer's finished reply is waiting for its own op, and dropping it
   * here would blank a message that has not arrived yet.
   */
  noteDurableRecord(
    conversationId: string,
    deviceId?: string,
    messageId?: string,
  ): boolean {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.conversationId !== conversationId) continue;
      // The record IS this preview's message: retire it whether or not its last frame arrived. A
      // dropped `done` frame used to leave the preview marked unfinished forever, so it kept rendering
      // next to the message it had become - the same answer twice.
      if (messageId !== undefined && preview.messageId === messageId) {
        this.previews.delete(key);
        changed = true;
        continue;
      }
      if (deviceId !== undefined && preview.deviceId !== deviceId) continue;
      if (preview.complete) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }

  /**
   * A local resend/regenerate replaced this conversation's reply, so drop every preview it holds now.
   *
   * Unlike noteDurableRecord (which waits for the op and only retires the reply it replaces), this is
   * the explicit user action "redo this turn": the reply on screen is being superseded, so it must go
   * immediately whether or not its durable op has landed. The caller also tombstones each preview's
   * record, so the origin's op cannot re-materialise the reply after it is gone.
   */
  discardConversation(conversationId: string): boolean {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.conversationId === conversationId) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }

  /** Previews for one conversation, excluding any that went quiet. */
  forConversation(conversationId: string): readonly ChatStreamPreview[] {
    return this.active().filter(
      (preview) => preview.conversationId === conversationId,
    );
  }

  /** Drop previews whose sender stopped mid-reply. Returns true when something was removed. */
  expireStale(): boolean {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (this.expired(preview)) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }

  /** Forget everything from a device that disconnected or lost trust. */
  forgetDevice(deviceId: string): boolean {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.deviceId === deviceId) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }

  private active(): ChatStreamPreview[] {
    return [...this.previews.values()].filter(
      (preview) => preview.completion !== "discarded" && !this.expired(preview),
    );
  }

  /**
   * A finished preview is held only long enough for its op to arrive; a live one is held for as long
   * as a slow model might plausibly still be thinking.
   */
  private expired(preview: ChatStreamPreview): boolean {
    const age = this.options.now() - preview.updatedAt;
    return age > (preview.complete ? this.settleMs : this.staleMs);
  }

  private key(deviceId: string, messageId: string): string {
    return `${deviceId}:${messageId}`;
  }

  private publish(): void {
    this.options.onChange?.(this.active());
  }
}

export interface ChatStreamSenderOptions {
  /** Cumulative text is resent, so frames can be coalesced; ~10/s reads as smooth. */
  minIntervalMs?: number;
  now: () => number;
  send: (frame: ChatStreamFrame) => void;
}

/**
 * Throttles outgoing frames for one generating reply.
 *
 * A token-per-frame stream would put thousands of tiny messages on the socket and compete with
 * real transfers for the same connection. Because frames carry cumulative text, dropping the
 * intermediate ones costs nothing: the next frame is still correct on its own.
 */
export class ChatStreamSender {
  private seq = 0;
  private lastSentAt = 0;
  private flushTimer: ReturnType<typeof setTimeout> | undefined;
  private pending: {
    content: string;
    reasoning?: string;
    phase: ChatStreamPhase;
    progress?: ChatStreamProgress;
    tools?: ChatStreamTool[];
  } | null = null;
  private latest: {
    content: string;
    reasoning?: string;
    phase: ChatStreamPhase;
    progress?: ChatStreamProgress;
    tools?: ChatStreamTool[];
  } = { content: "", phase: "waiting" };
  private readonly minIntervalMs: number;

  constructor(
    private readonly conversationId: string,
    private readonly messageId: string,
    private readonly options: ChatStreamSenderOptions,
  ) {
    this.minIntervalMs = options.minIntervalMs ?? 100;
  }

  /** Offer the latest cumulative text. Sends now, or holds it for the next window. */
  push(
    content: string,
    reasoning: string | undefined,
    phase: ChatStreamPhase,
    progress?: ChatStreamProgress,
    tools?: ChatStreamTool[],
  ): void {
    // A lifecycle transition is not an intermediate token. It changes what the peer tells the user
    // is happening, so it must cross the mesh even when it occurs inside the normal text throttle
    // window. Without this, `loading_image_model` could be replaced by `generating_image` before a
    // frame was sent and paired devices never showed the model-loading state at all.
    const phaseChanged = phase !== this.latest.phase;
    this.pending = { content, reasoning, phase, progress, tools };
    this.latest = { content, reasoning, phase, progress, tools };
    const now = this.options.now();
    if (!phaseChanged && now - this.lastSentAt < this.minIntervalMs) {
      if (!this.flushTimer) {
        this.flushTimer = setTimeout(() => {
          this.flushTimer = undefined;
          this.flush();
        }, this.minIntervalMs - (now - this.lastSentAt));
      }
      return;
    }
    this.flush();
  }

  /** Whether any frame has been sent for this reply. */
  started(): boolean {
    return this.seq > 0;
  }

  /** Send whatever is held. Hosts call this on a timer so a final partial frame is not stranded. */
  flush(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
    if (!this.pending) return;
    const { content, reasoning, phase, progress, tools } = this.pending;
    this.pending = null;
    this.lastSentAt = this.options.now();
    this.options.send({
      conversationId: this.conversationId,
      messageId: this.messageId,
      seq: this.seq++,
      content,
      reasoning,
      phase,
      ...(progress ? { progress } : {}),
      ...(tools?.length ? { tools } : {}),
      done: false,
    });
  }

  /** Resend the current state while a model or tool is working without producing new output. */
  keepAlive(): void {
    this.pending = { ...this.latest };
    this.flush();
  }

  /**
   * Close the stream, handing the peer the final text.
   *
   * Carries `latest` rather than nothing: the throttle may have swallowed the last push, and this is
   * the frame that guarantees the receiver ends up with the whole reply. Always sent, even when
   * nothing was streamed, otherwise a peer that saw frames would hold a preview until it went stale.
   */
  complete(completion: ChatStreamCompletion = "record_pending"): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
    this.pending = null;
    this.lastSentAt = this.options.now();
    const discarded = completion === "discarded";
    this.options.send({
      conversationId: this.conversationId,
      messageId: this.messageId,
      seq: this.seq++,
      content: discarded ? "" : this.latest.content,
      reasoning: discarded ? undefined : this.latest.reasoning,
      phase: this.latest.phase,
      ...(!discarded && this.latest.progress
        ? { progress: this.latest.progress }
        : {}),
      ...(!discarded && this.latest.tools?.length
        ? { tools: this.latest.tools }
        : {}),
      done: true,
      completion,
    });
  }
}
