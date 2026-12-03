// The whole live-chat-streaming lifecycle, in one place, for every platform.
//
// `chat-stream.ts` holds the two primitives (throttled sender, preview coordinator). This is the
// thing that DECIDES: when a reply starts and ends, which peers get frames, whether streaming is
// allowed in either direction, when a preview stops being the truth. Those rules are identical on
// macOS, iOS and Android, so they are defined once here and each host supplies only what genuinely
// differs - its transport, its preference storage, its way of drawing.
//
// The alternative - a per-host service repeating the same rules - is how "it streams on Android but
// dies on iOS" happens: one host fixes an edge case and the others silently keep the bug.

import {
  ChatStreamCoordinator,
  ChatStreamSender,
  type ChatStreamCompletion,
  type ChatStreamFrame,
  type ChatStreamPhase,
  type ChatStreamPreview,
  type ChatStreamProgress,
  type ChatStreamTool,
} from "./chat-stream";

/**
 * What this device is generating right now, or null when it is generating nothing.
 *
 * ONE input, deliberately. Hosts route every path that changes streaming state - first token,
 * reasoning token, a tool call resetting the buffer, completion, cancellation, error - through this
 * single call, so a path cannot be "forgotten" and quietly stop streaming half way. If a host had to
 * remember to call `begin`/`update`/`end` separately, the tool-using path would be wrong again.
 */
export interface ChatStreamLocalSnapshot {
  conversationId: string;
  /** The reply so far, cumulative. */
  content: string;
  reasoning?: string;
  /** Current lifecycle phase. Older hosts may omit it; the orchestrator derives a safe fallback. */
  phase?: ChatStreamPhase;
  /** Optional progress keeps a long-running phase fresh without putting status copy in content. */
  progress?: ChatStreamProgress;
  /** Tool calls already started in this reply. The durable message remains authoritative. */
  tools?: ChatStreamTool[];
  /**
   * The durable id this reply will be stored under, when the host can already name it.
   *
   * This is what lets the RECEIVER retire its preview the instant the record lands. The frame id used
   * to be minted per generation, so it could never equal the id the durable op arrived under - the
   * exact-match retirement was dead code, and a preview was only dropped once it had been marked
   * complete. When the op beat the final frame (they travel on different channels) nothing retired it,
   * and the same answer stood on screen twice until the settle window expired.
   *
   * Optional because not every stream becomes a record: a cancelled or failed turn never inserts a
   * row, so there is genuinely no id to give. Hosts that CAN name it must, and the orchestrator says
   * so in the log when they do not, rather than quietly falling back to the racy path.
   */
  messageId?: string;
}

/** One explicit end for one local stream. Null remains the legacy "complete every open stream". */
export interface ChatStreamLocalTerminal {
  conversationId: string;
  completion: ChatStreamCompletion;
}

export type ChatStreamLocalState =
  ChatStreamLocalSnapshot | ChatStreamLocalTerminal | null;

/** One reply this device is streaming out, and the id every one of its frames carries. */
interface OpenStream {
  messageId: string;
  sender: ChatStreamSender;
}

/** Everything the orchestrator needs from its host. Nothing else is platform-specific. */
export interface ChatStreamHost {
  now(): number;
  /** Ids for one generation's frames. Never persisted, so any unique string will do. */
  uuid(): string;
  /** Deliver one frame. Returns whether the transport took it. */
  send(deviceId: string, frame: ChatStreamFrame): boolean;
  connectedDeviceIds(): readonly string[];
  /**
   * May live chat text leave this device at all?
   *
   * The same preference that gates durable chat sync. A live preview IS chat content, so a user who
   * stopped sharing chats must not have it leak out anyway through the faster channel.
   */
  canSend(): boolean;
  /** May a live preview from this peer be shown? The receive-side rule for chats. */
  canReceive(deviceId: string): boolean;
  onPreviewsChanged(previews: readonly ChatStreamPreview[]): void;
  /** Counts and lengths only - never the text being streamed. */
  log?(message: string): void;
}

export class ChatStreamOrchestrator {
  private readonly coordinator: ChatStreamCoordinator;
  private readonly senders = new Map<string, OpenStream>();
  private readonly lastObserved = new Map<string, string>();
  private previewList: readonly ChatStreamPreview[] = [];
  private loggedSendBlocked = false;

  constructor(private readonly host: ChatStreamHost) {
    this.coordinator = new ChatStreamCoordinator({
      now: () => host.now(),
      onChange: (previews) => this.publish(previews),
    });
  }

  /** The previews currently worth drawing. */
  previews(): readonly ChatStreamPreview[] {
    return this.previewList;
  }

  /**
   * Report this device's streaming state. Safe to call on every token and every state change.
   *
   * Idempotent by construction: pushing the same cumulative text twice sends at most one extra
   * frame, and `null` twice completes once.
   */
  observeLocalStream(state: ChatStreamLocalState): void {
    if (!state) {
      this.completeAll();
      return;
    }
    if ("completion" in state) {
      this.complete(state.conversationId, state.completion);
      return;
    }
    const snapshot = state;
    if (!this.host.canSend()) {
      // A settings state, not an event: one line, not one per token.
      if (!this.loggedSendBlocked) {
        this.loggedSendBlocked = true;
        this.host.log?.("[ChatStream] not sending: chat sharing is off");
      }
      this.completeAll();
      return;
    }
    this.loggedSendBlocked = false;
    const { conversationId, content, reasoning, messageId, progress, tools } =
      snapshot;
    const phase =
      snapshot.phase ??
      (reasoning ? "thinking" : content ? "answering" : "waiting");
    // Hosts are encouraged to feed this from a state subscription, which fires for unrelated changes
    // too. Identical text is not an event, so drop it here rather than making every host remember to.
    const fingerprint = `${phase}:${progress?.current ?? ""}/${progress?.total ?? ""}:${content.length}:${reasoning?.length ?? 0}:${content}${reasoning ?? ""}:${JSON.stringify(tools ?? [])}`;
    if (this.lastObserved.get(conversationId) === fingerprint) return;
    this.lastObserved.set(conversationId, fingerprint);
    // Only one reply is generated at a time. Anything still open for another conversation belongs to
    // a finished generation whose end we were never told about, so close it rather than leak it.
    for (const openId of [...this.senders.keys()]) {
      if (openId !== conversationId) this.complete(openId);
    }
    // A different durable id in the SAME conversation is a different reply - a resend, a retry, a
    // regenerate. Closing the open stream first stops the peer holding two previews for one
    // conversation, and unlike the empty-buffer rule below it does not depend on catching the buffer
    // at the one moment it happens to be empty.
    const open = this.senders.get(conversationId);
    if (open && messageId !== undefined && open.messageId !== messageId) {
      this.complete(conversationId);
    }
    // An empty buffer on a stream that already sent something means a NEW reply in the same
    // conversation - a resend, or a retry. Reusing the stream id would make the peer reject every
    // following frame as out-of-order and leave the previous preview standing next to the new one.
    //
    // EMPTY means neither content nor reasoning. Content alone was the wrong proxy: a thinking model
    // streams reasoning first with content still empty, so every reasoning frame after the first was
    // read as a new reply. The sender was torn down and rebuilt per frame, each rebuild minting a new
    // message id - 73 previews for one answer, a row that remounts per token, and 72 that never
    // complete (device, 2026-07-31).
    const unnamedReplyRestart =
      phase === "waiting" &&
      content.length === 0 &&
      !reasoning &&
      messageId === undefined;
    if (
      unnamedReplyRestart &&
      this.senders.get(conversationId)?.sender.started()
    ) {
      this.complete(conversationId);
    }
    // A named waiting phase is intentional UI state, not an empty answer. It starts the remote loader
    // before the first token arrives. Legacy unnamed empty snapshots remain silent until they have a
    // phase or content.
    if (unnamedReplyRestart) return;
    this.senderFor(conversationId, messageId).push(
      content,
      reasoning || undefined,
      phase,
      progress,
      tools,
    );
  }

  /** A frame arrived from a peer. Returns whether the visible previews changed. */
  acceptFrame(deviceId: string, frame: unknown): boolean {
    if (!this.host.canReceive(deviceId)) {
      this.host.log?.(
        `[ChatStream] refused frame from ${short(deviceId)}: receiving chats from it is off`,
      );
      return false;
    }
    const applied = this.coordinator.accept(deviceId, frame);
    // applied=false separates "never arrived" from "arrived and was dropped": malformed, or a stale
    // seq. Both are real faults with different causes.
    this.host.log?.(
      `[ChatStream] recv device=${short(deviceId)} applied=${applied}`,
    );
    return applied;
  }

  /**
   * The durable message for a conversation landed, so any finished preview it replaces can go.
   *
   * Hosts call this from wherever chat records are applied, passing the record's origin device when
   * they know it. Until it fires, a finished preview keeps rendering - which is why the answer no
   * longer blinks out on completion and back in when the op arrives.
   */
  noteDurableRecord(
    conversationId: string,
    deviceId?: string,
    messageId?: string,
  ): void {
    this.coordinator.noteDurableRecord(conversationId, deviceId, messageId);
  }

  /**
   * A local resend/regenerate for this conversation replaced its reply: drop every live preview it
   * holds. The record layer tombstones the durable message separately, so the reply cannot return.
   */
  discardConversation(conversationId: string): boolean {
    return this.coordinator.discardConversation(conversationId);
  }

  /** A peer went away: drop its half-written replies rather than leave them frozen on screen. */
  forgetDevice(deviceId: string): void {
    this.coordinator.forgetDevice(deviceId);
  }

  /** Drop previews whose sender went quiet. Hosts may call this on a timer; optional. */
  expireStale(): void {
    this.coordinator.expireStale();
  }

  /** Keep a valid live preview visible while the model is busy but produces no new stream chunk. */
  keepAlive(): void {
    for (const { sender } of this.senders.values()) sender.keepAlive();
  }

  /** Close every open stream. Called on shutdown so peers do not hold previews until they rot. */
  stop(): void {
    this.completeAll();
  }

  private completeAll(
    completion: ChatStreamCompletion = "record_pending",
  ): void {
    for (const conversationId of [...this.senders.keys()]) {
      this.complete(conversationId, completion);
    }
  }

  private complete(
    conversationId: string,
    completion: ChatStreamCompletion = "record_pending",
  ): void {
    const open = this.senders.get(conversationId);
    if (!open) return;
    this.senders.delete(conversationId);
    this.lastObserved.delete(conversationId);
    open.sender.complete(completion);
  }

  private senderFor(
    conversationId: string,
    messageId?: string,
  ): ChatStreamSender {
    const existing = this.senders.get(conversationId);
    if (existing) return existing.sender;
    // The reply's DURABLE id, so the receiver can retire this preview the moment that record arrives.
    // Falling back to a per-generation id keeps a host that cannot name its message working, but it
    // restores the race - the preview then waits to be marked complete - so it is logged, once per
    // reply, rather than degrading in silence.
    const id = messageId ?? this.host.uuid();
    if (messageId === undefined) {
      this.host.log?.(
        "[ChatStream] no durable message id for this reply: its preview retires on completion, not on the record",
      );
    }
    const sender = new ChatStreamSender(conversationId, id, {
      now: () => this.host.now(),
      send: (frame) => this.broadcast(frame),
    });
    this.senders.set(conversationId, { messageId: id, sender });
    return sender;
  }

  private broadcast(frame: ChatStreamFrame): void {
    const deviceIds = this.host.connectedDeviceIds();
    let accepted = 0;
    for (const deviceId of deviceIds) {
      if (this.host.send(deviceId, frame)) accepted += 1;
    }
    // Length only, never the text. peers=0 is the difference between "we never sent" and "we sent
    // and the peer ignored it" - the two failures that look identical from the receiving end.
    this.host.log?.(
      `[ChatStream] send seq=${frame.seq} done=${frame.done} phase=${frame.phase ?? '-'} completion=${frame.completion ?? '-'} chars=${frame.content.length} peers=${deviceIds.length} accepted=${accepted}`,
    );
  }

  private publish(previews: readonly ChatStreamPreview[]): void {
    this.previewList = previews;
    // Conversation ids matter: a host only draws previews for the conversation on screen, so a
    // mismatch here is the explanation for frames arriving with nothing appearing.
    this.host.log?.(
      `[ChatStream] previews=${previews.length} conversations=${previews
        .map((preview) => short(preview.conversationId))
        .join(",")}`,
    );
    this.host.onPreviewsChanged(previews);
  }
}

function short(id: string): string {
  return id.slice(0, 8);
}
