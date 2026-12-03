import type {
  FileAcceptMessage,
  FileAckMessage,
  FileChunkMessage,
  FileCompleteMessage,
  FileRejectMessage,
  FileRequestMessage,
  Message,
} from "../types";
import { generateMessageId } from "../crypto";
import { KeyedSerialQueue } from "../keyed-serial-queue";
import { receiveCategoryForTransfer } from "../receive-policy";
import {
  blobResumeOffset,
  parseBlobEndpoint,
  shouldUseBlobChannel,
  type BlobChannelHost,
  type BlobEndpoint,
} from "./blob-channel";
import {
  ACK_EVERY_CHUNKS,
  createFileAcceptHttp,
  CHUNK_SIZE,
  createFileAccept,
  createFileAck,
  createFileChunk,
  createFileCompleteStreaming,
  createFileReject,
  createFileRequestStreaming,
  decodeBase64,
} from "./index";

export interface TransferFileSource {
  readonly fileName: string;
  readonly fileSize: number;
  readonly mimeType: string;
  /** Small host-owned manifest forwarded with the encrypted request. */
  readonly metadata?: unknown;
  checksum(): Promise<string>;
  read(offset: number, length: number): Promise<Uint8Array>;
  /**
   * The file on this device, for a source that is one.
   *
   * Present, the payload can be streamed natively instead of read into JavaScript chunk by chunk.
   * Absent - a source that generates its bytes, say - and the chunked path is the only way.
   */
  readonly filePath?: string;
}

export interface TransferFileSink {
  /**
   * Prepare a hidden partial and return the durable byte offset already present.
   * The offset must align to CHUNK_SIZE unless the whole file is already staged.
   */
  prepare(request: FileRequestMessage): Promise<number>;
  write(offset: number, data: Uint8Array): Promise<void>;
  /**
   * Verify checksum + size, atomically promote, and register with the host.
   * A positive final ACK is sent only after this returns true.
   */
  finalize(request: FileRequestMessage): Promise<boolean>;
  /** Preserve a valid partial only for retryable transport interruption. */
  abort(reason: string, preservePartial: boolean): Promise<void>;
  /**
   * Where a natively streamed payload should land, for a sink that can accept one whole.
   *
   * A sink that only knows how to be fed chunks simply omits this, and the transfer stays on the
   * chunked path. Returning a path is a promise that `finalize` will verify and promote whatever
   * ends up there, exactly as it would after the last chunk.
   */
  blobDestination?(request: FileRequestMessage): Promise<string | undefined>;
}

/**
 * Every state a transfer can be in, in lifecycle order.
 *
 * A list rather than a bare union because anything that PERSISTS a status has to validate one read
 * back from disk, and a validator that restates the states is a second owner waiting to drift. The
 * type is derived from this, so adding a state here adds it everywhere.
 */
export const FILE_TRANSFER_STATUSES = [
  "queued",
  "offering",
  "transferring",
  "verifying",
  "completed",
  "failed",
  "cancelled",
] as const;

export type FileTransferStatus = (typeof FILE_TRANSFER_STATUSES)[number];

export interface FileTransferProgress {
  requestId: string;
  deviceId: string;
  direction: "send" | "receive";
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  /** Average payload rate since this transfer started, excluding resumed bytes. */
  bytesPerSecond?: number;
  status: FileTransferStatus;
  error?: string;
  /**
   * What is moving, so activity can describe it without guessing from the file name.
   *
   * A model package and a shared screenshot travel the same channel; only the mime tells them apart,
   * and both ends need to say "sending a model" rather than showing a stray .gguf with no preview.
   */
  mimeType?: string;
  /** Canonical transfer category. Queue, history, policy and Activity all read this same value. */
  kind: string;
}

/** Statuses a transfer never leaves. Anything else is still moving. */
export const FILE_TRANSFER_TERMINAL_STATUSES: readonly FileTransferStatus[] = [
  "completed",
  "failed",
  "cancelled",
];

/**
 * Whether a transfer is still working, which is what UI should gate on.
 *
 * Defined once because a host that tracks "busy" separately - a boolean flipped around an
 * await, say - drifts from the transfer's real status the moment a failure arrives by progress
 * event rather than by rejecting: the UI then shows FAILED and "Sending..." at the same time and
 * refuses to close. The transfer's own status is the only source of truth for this.
 */
export function isFileTransferInFlight(
  progress: Pick<FileTransferProgress, "status"> | null | undefined,
): boolean {
  if (!progress) return false;
  return !FILE_TRANSFER_TERMINAL_STATUSES.includes(progress.status);
}

/** What a trace line can carry. Small scalars only: this is read by a person, in a log. */
export type FileTransferTraceFields = Readonly<
  Record<string, string | number | boolean | undefined>
>;

/**
 * Where a transfer got to, step by step.
 *
 * A transfer that stalls records only its OUTCOME - failed, zero bytes - and the outcome is the same
 * whichever step stopped it: an offer that never arrived, a policy that declined, a sink that never
 * opened, an accept that was never written. Naming the step is the difference between reading a log
 * and guessing.
 *
 * Lifecycle only. A chunk is not a step, and a trace per chunk is a log nobody can read.
 */
export type FileTransferTrace = (
  event: string,
  fields: FileTransferTraceFields,
) => void;

export interface FileTransferManagerOptions {
  send(deviceId: string, message: Message): boolean;
  createSink(
    deviceId: string,
    request: FileRequestMessage,
  ): Promise<TransferFileSink | null>;
  /**
   * Receive-side consent, consulted BEFORE a sink is built.
   *
   * One gate for every channel, so no sink factory has to remember to check. The host resolves
   * "ask" itself (it owns the prompt and the queue for offers that arrive while the app is shut),
   * and returns accept or reject. Omitted means accept, which is the pre-policy behaviour.
   */
  admitIncoming?(
    deviceId: string,
    request: FileRequestMessage,
  ): Promise<"accept" | "reject"> | "accept" | "reject";
  onProgress?: (progress: FileTransferProgress) => void;
  chunkSize?: number;
  /**
   * Moves the payload without JavaScript touching it. Absent on a host that cannot, in which case
   * every transfer uses the chunked path - same result, slower.
   */
  blob?: BlobChannelHost;
  windowChunks?: number;
  /** Maximum accepted source size. Defaults to 64 GiB. */
  maxFileSize?: number;
  /** Maximum simultaneous sends or receives for one peer. Defaults to 4. */
  maxConcurrentTransfers?: number;
  /** Idle timeout, reset whenever the peer acknowledges or durably writes progress. */
  timeoutMs?: number;
  /** Where the step-by-step trace goes. Absent on a host that does not want one. */
  trace?: FileTransferTrace;
}

export interface FileTransferResult {
  requestId: string;
  bytesTransferred: number;
}

export interface FileTransferSendOptions {
  /**
   * Stable logical activity identity shared by queue, transport progress, retry, and history.
   * When supplied it is also the protocol request id, so both peers observe the same identity.
   */
  activityId?: string;
  /**
   * Feature-owned work that must happen only when this job reaches the front of the shared queue.
   * Shared-file control publication is the primary case. The queue owns WHEN; the feature owns WHAT.
   */
  beforeTransfer?: () => void | Promise<void>;
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
  reject(error: Error): void;
}

interface OutgoingTransfer {
  /** Where the receiver will take the payload natively, when it offered such a place. */
  blobEndpoint?: BlobEndpoint;
  deviceId: string;
  request: FileRequestMessage;
  source: TransferFileSource;
  accepted: Deferred<number>;
  completed: Deferred<FileTransferResult>;
  latestAck: number;
  progressWaiter?: { target: number; deferred: Deferred<void> };
  timer?: ReturnType<typeof setTimeout>;
  settled: boolean;
  failure?: Error;
  transferStartedAt: number;
  transferStartedBytes: number;
}

interface IncomingTransfer {
  deviceId: string;
  request: FileRequestMessage;
  sink: TransferFileSink;
  nextOffset: number;
  lastAckOffset: number;
  totalChunks: number;
  queue: Promise<void>;
  timer?: ReturnType<typeof setTimeout>;
  ackTimer?: ReturnType<typeof setTimeout>;
  settled: boolean;
  transferStartedAt: number;
  transferStartedBytes: number;
}

interface OutgoingTransferJob {
  requestId: string;
  deviceId: string;
  source: TransferFileSource;
  kind: string;
  generation: number;
  beforeTransfer?: () => void | Promise<void>;
  cancellation?: Error;
  failureReported: boolean;
  task?: Promise<FileTransferResult>;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  // A transfer can fail before the caller reaches every internal await. Mark the original promise
  // handled while preserving its rejection for the eventual await.
  void promise.catch(() => undefined);
  return { promise, resolve, reject };
}

function transferKey(deviceId: string, requestId: string): string {
  return `${deviceId}\u0000${requestId}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function validId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 128;
}

function validFileName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 255 &&
    value !== "." &&
    value !== ".." &&
    !value.includes("/") &&
    !value.includes("\\") &&
    !value.includes("\0")
  );
}

function validChecksum(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9+/]{22}==$/.test(value);
}

function validRequest(
  message: Message,
  maxFileSize: number,
): message is FileRequestMessage {
  if (message.type !== "file_request") return false;
  const payload = record(message.payload);
  if (!payload) return false;
  return (
    validId(message.id) &&
    validFileName(payload.fileName) &&
    typeof payload.fileSize === "number" &&
    Number.isSafeInteger(payload.fileSize) &&
    payload.fileSize > 0 &&
    payload.fileSize <= maxFileSize &&
    typeof payload.mimeType === "string" &&
    payload.mimeType.length <= 255 &&
    validChecksum(payload.checksum) &&
    validMetadata(payload.metadata)
  );
}

function validMetadata(value: unknown): boolean {
  if (value === undefined) return true;
  try {
    return JSON.stringify(value).length <= 16 * 1024;
  } catch {
    return false;
  }
}

function payloadRequestId(message: Message): string | null {
  const requestId = record(message.payload)?.requestId;
  return validId(requestId) ? requestId : null;
}

function validAccept(message: Message): message is FileAcceptMessage {
  const payload = record(message.payload);
  return (
    message.type === "file_accept" &&
    !!payload &&
    validId(payload.requestId) &&
    (payload.resumeOffset === undefined ||
      (typeof payload.resumeOffset === "number" &&
        Number.isSafeInteger(payload.resumeOffset) &&
        payload.resumeOffset >= 0))
  );
}

function validReject(message: Message): message is FileRejectMessage {
  const payload = record(message.payload);
  return (
    message.type === "file_reject" &&
    !!payload &&
    validId(payload.requestId) &&
    typeof payload.reason === "string" &&
    payload.reason.length > 0 &&
    payload.reason.length <= 1024 &&
    (payload.cancelled === undefined || typeof payload.cancelled === "boolean")
  );
}

function validComplete(message: Message): message is FileCompleteMessage {
  const payload = record(message.payload);
  return (
    message.type === "file_complete" &&
    !!payload &&
    validId(payload.requestId) &&
    validChecksum(payload.checksum)
  );
}

function validAck(message: Message): message is FileAckMessage {
  const payload = record(message.payload);
  return (
    message.type === "file_ack" &&
    !!payload &&
    validId(payload.requestId) &&
    typeof payload.success === "boolean" &&
    (payload.bytesReceived === undefined ||
      (typeof payload.bytesReceived === "number" &&
        Number.isSafeInteger(payload.bytesReceived) &&
        payload.bytesReceived >= 0)) &&
    (payload.complete === undefined || typeof payload.complete === "boolean") &&
    (payload.error === undefined ||
      (typeof payload.error === "string" && payload.error.length <= 1024)) &&
    (payload.cancelled === undefined || typeof payload.cancelled === "boolean")
  );
}

export class FileTransferManager {
  private readonly chunkSize: number;
  private readonly windowChunks: number;
  private readonly maxFileSize: number;
  private readonly maxConcurrentTransfers: number;
  private readonly timeoutMs: number;
  private readonly outgoing = new Map<string, OutgoingTransfer>();
  private readonly incoming = new Map<string, IncomingTransfer>();
  /** Every feature submits here; one owner prevents model, file and project lanes from overlapping. */
  private readonly outgoingQueue = new KeyedSerialQueue<string>();
  private readonly outgoingJobs = new Map<string, OutgoingTransferJob>();
  private queueGeneration = 0;

  constructor(private readonly options: FileTransferManagerOptions) {
    this.chunkSize = options.chunkSize ?? CHUNK_SIZE;
    this.windowChunks = options.windowChunks ?? 8;
    this.maxFileSize = options.maxFileSize ?? 64 * 1024 * 1024 * 1024;
    this.maxConcurrentTransfers = options.maxConcurrentTransfers ?? 4;
    this.timeoutMs = options.timeoutMs ?? 120_000;
    if (
      !Number.isSafeInteger(this.chunkSize) ||
      this.chunkSize <= 0 ||
      !Number.isSafeInteger(this.windowChunks) ||
      !Number.isSafeInteger(this.maxFileSize) ||
      this.maxFileSize <= 0 ||
      !Number.isSafeInteger(this.maxConcurrentTransfers) ||
      this.maxConcurrentTransfers <= 0 ||
      !Number.isSafeInteger(this.timeoutMs) ||
      this.timeoutMs <= 0
    ) {
      throw new Error("invalid file transfer manager options");
    }
    // A window smaller than the acknowledgement interval is a transfer that stops and never resumes,
    // so it is refused here rather than discovered at 2 MB on somebody's phone. Named specifically,
    // because "invalid options" would send the reader looking through all of them.
    if (this.windowChunks < ACK_EVERY_CHUNKS) {
      throw new Error(
        `a send window of ${this.windowChunks} chunks is smaller than the acknowledgement interval`,
      );
    }
  }

  sendFile(
    deviceId: string,
    source: TransferFileSource,
    options: FileTransferSendOptions = {},
  ): Promise<FileTransferResult> {
    if (
      !Number.isSafeInteger(source.fileSize) ||
      source.fileSize <= 0 ||
      source.fileSize > this.maxFileSize
    ) {
      return Promise.reject(new Error("invalid source size"));
    }
    if (!validFileName(source.fileName)) {
      return Promise.reject(new Error("invalid source file name"));
    }
    if (options.activityId !== undefined && !validId(options.activityId)) {
      return Promise.reject(new Error("invalid transfer activity id"));
    }
    const requestId = options.activityId ?? generateMessageId();
    const key = transferKey(deviceId, requestId);
    const existing = this.outgoingJobs.get(key)?.task;
    if (existing) return existing;
    const job: OutgoingTransferJob = {
      requestId,
      deviceId,
      source,
      kind: receiveCategoryForTransfer(source.mimeType, source.metadata),
      generation: this.queueGeneration,
      ...(options.beforeTransfer
        ? { beforeTransfer: options.beforeTransfer }
        : {}),
      failureReported: false,
    };
    this.outgoingJobs.set(key, job);
    this.options.onProgress?.({
      requestId,
      deviceId,
      direction: "send",
      fileName: source.fileName,
      bytesTransferred: 0,
      totalBytes: source.fileSize,
      status: "queued",
      mimeType: source.mimeType,
      kind: job.kind,
    });
    const task = this.outgoingQueue
      .run(deviceId, async () => {
        this.throwIfJobCancelled(job);
        await job.beforeTransfer?.();
        this.throwIfJobCancelled(job);
        return this.sendFileNow(job);
      })
      .catch((error: unknown) => {
        if (!this.outgoing.has(key) && !job.failureReported) {
          job.failureReported = true;
          this.options.onProgress?.({
            requestId,
            deviceId,
            direction: "send",
            fileName: source.fileName,
            bytesTransferred: 0,
            totalBytes: source.fileSize,
            status: "failed",
            mimeType: source.mimeType,
            kind: job.kind,
            error: errorMessage(error),
          });
        }
        throw error;
      })
      .finally(() => {
        if (this.outgoingJobs.get(key) === job) this.outgoingJobs.delete(key);
      });
    job.task = task;
    return task;
  }

  private throwIfJobCancelled(job: OutgoingTransferJob): void {
    if (job.generation !== this.queueGeneration) {
      throw new Error("transfer manager stopped");
    }
    if (job.cancellation) throw job.cancellation;
  }

  private async sendFileNow(
    job: OutgoingTransferJob,
  ): Promise<FileTransferResult> {
    const { deviceId, source, requestId } = job;
    if (
      this.transferCount(this.outgoing.values(), deviceId) >=
      this.maxConcurrentTransfers
    ) {
      throw new Error("too many concurrent transfers for device");
    }
    const checksum = await source.checksum();
    const key = transferKey(deviceId, requestId);
    this.throwIfJobCancelled(job);
    if (!validChecksum(checksum)) throw new Error("invalid source checksum");
    const request = createFileRequestStreaming(
      source.fileName,
      source.fileSize,
      source.mimeType,
      checksum,
      source.metadata,
      requestId,
    );
    if (this.outgoing.has(key))
      throw new Error("transfer activity is already running");
    const accepted = deferred<number>();
    const completed = deferred<FileTransferResult>();
    const state: OutgoingTransfer = {
      deviceId,
      request,
      source,
      accepted,
      completed,
      latestAck: 0,
      settled: false,
      transferStartedAt: Date.now(),
      transferStartedBytes: 0,
    };
    this.outgoing.set(key, state);
    this.armOutgoingTimeout(key, state);
    this.emit(state, "send", 0, "offering");

    const delivered = this.options.send(deviceId, request);
    this.trace("transfer_offer_sent", {
      requestId: request.id,
      deviceId,
      fileName: source.fileName,
      fileSize: source.fileSize,
      mimeType: source.mimeType,
      delivered,
    });
    if (!delivered) {
      this.failOutgoing(key, "device is not connected");
    }

    try {
      const resumeOffset = await accepted.promise;
      const chunkOffset = await this.pumpThroughBlob(state, resumeOffset);
      if (chunkOffset !== null) await this.pump(state, chunkOffset);
      return await completed.promise;
    } catch (error) {
      this.failOutgoing(key, errorMessage(error));
      throw error;
    } finally {
      this.releaseBlob(request.id);
      this.cleanupOutgoing(key);
    }
  }

  handleMessage(deviceId: string, message: Message): void {
    switch (message.type) {
      case "file_request":
        void this.acceptIncoming(deviceId, message);
        return;
      case "file_accept":
        if (validAccept(message)) this.handleAccept(deviceId, message);
        return;
      case "file_reject":
        if (validReject(message)) this.handleReject(deviceId, message);
        return;
      case "file_chunk":
        if (this.validChunk(message)) {
          this.handleChunk(deviceId, message);
        } else {
          this.failMalformedIncoming(deviceId, message);
        }
        return;
      case "file_complete":
        if (validComplete(message)) {
          this.handleComplete(deviceId, message);
        } else {
          this.failMalformedIncoming(deviceId, message);
        }
        return;
      case "file_ack":
        if (validAck(message)) this.handleAck(deviceId, message);
        return;
      default:
        return;
    }
  }

  cancel(
    deviceId: string,
    requestId: string,
    reason = "Transfer cancelled.",
  ): void {
    if (!validId(requestId)) return;
    const key = transferKey(deviceId, requestId);
    const job = this.outgoingJobs.get(key);
    if (job && !this.outgoing.has(key)) {
      job.cancellation = new Error(reason);
      if (!job.failureReported) {
        job.failureReported = true;
        this.options.onProgress?.({
          requestId,
          deviceId,
          direction: "send",
          fileName: job.source.fileName,
          bytesTransferred: 0,
          totalBytes: job.source.fileSize,
          status: job.cancellation ? "cancelled" : "failed",
          mimeType: job.source.mimeType,
          kind: job.kind,
          error: reason,
        });
      }
      return;
    }
    if (this.outgoing.has(key)) {
      this.options.send(deviceId, createFileReject(requestId, reason, true));
      this.failOutgoing(key, reason, "cancelled");
    }
    if (this.incoming.has(key)) {
      void this.failIncoming(key, reason, true, true, "cancelled");
    }
  }

  /**
   * Let go of a transfer's channel, whichever end of it this device is.
   *
   * Both halves matter and both were missing. An endpoint left served keeps a port open and a token
   * live for a transfer that is over; a stream left running keeps sending a payload nobody is waiting
   * for. Cancel has to reach the bytes, not just stop watching them.
   */
  private releaseBlob(requestId: string): void {
    const blob = this.options.blob;
    if (!blob) return;
    try {
      blob.release?.(requestId);
      blob.abort?.(requestId);
    } catch {
      // Letting go must never be the thing that fails a transfer.
    }
  }

  async handleDisconnect(deviceId: string): Promise<void> {
    for (const [key, state] of this.outgoing) {
      if (state.deviceId === deviceId) {
        this.failOutgoing(key, "device disconnected during transfer");
      }
    }
    const failures: Promise<void>[] = [];
    for (const [key, state] of this.incoming) {
      if (state.deviceId === deviceId) {
        failures.push(
          this.failIncoming(
            key,
            "device disconnected during transfer",
            true,
            false,
          ),
        );
      }
    }
    await Promise.all(failures);
  }

  async dispose(): Promise<void> {
    this.queueGeneration += 1;
    for (const [key, job] of this.outgoingJobs) {
      // A queued row belongs to its durable feature owner, not to this process lifetime. Shutdown
      // rejects the in-memory waiter so teardown can finish, but it must not replace that durable
      // `queued` fact with a false transfer failure before a single byte was attempted. The owner
      // submits the same stable activity again after restart. An ACTIVE transfer still reports its
      // interruption below because bytes were in flight and the receiver may hold a partial.
      if (!this.outgoing.has(key)) job.failureReported = true;
      job.cancellation = new Error("transfer manager stopped");
    }
    for (const key of [...this.outgoing.keys()]) {
      this.failOutgoing(key, "transfer manager stopped");
    }
    const aborts: Promise<void>[] = [];
    for (const [key, state] of this.incoming) {
      if (state.timer) clearTimeout(state.timer);
      if (state.ackTimer) clearTimeout(state.ackTimer);
      state.settled = true;
      this.releaseBlob(state.request.id);
      aborts.push(
        state.sink
          .abort("transfer manager stopped", true)
          .catch(() => undefined),
      );
      this.incoming.delete(key);
    }
    await Promise.all(aborts);
  }

  /**
   * Stream the payload through the endpoint the receiver offered, if there is one.
   *
   * Returning an offset means "continue there with chunks"; null means the native stream completed.
   * A channel that cannot be reached must never turn into a failed transfer, only a slower one. The
   * completion message is the same either way, so the receiver verifies and promotes exactly as it
   * always has.
   */
  private async pumpThroughBlob(
    state: OutgoingTransfer,
    resumeOffset: number,
  ): Promise<number | null> {
    const stream = this.options.blob?.stream;
    const endpoint = state.blobEndpoint;
    const filePath = state.source.filePath;
    if (!stream || !endpoint || !filePath) return resumeOffset;
    try {
      // Raced against the transfer's own outcome, because a native stream is not obliged to notice
      // that it has been cancelled. Waiting only on the stream means a cancelled transfer never
      // settles at all: the user pressed cancel, the screen kept saying "sending", and the promise
      // nobody could resolve was still there.
      // Where the receiver said it already is. Progress counts from there, so a resumed transfer does
      // not appear to start over on the sender's screen either.
      const offset = endpoint.offset ?? 0;
      await Promise.race([
        stream.call(this.options.blob, {
          endpoint,
          deviceId: state.deviceId,
          requestId: state.request.id,
          filePath,
          fileSize: state.source.fileSize,
          offset,
          onProgress: (bytes) => {
            this.armOutgoingTimeout(
              transferKey(state.deviceId, state.request.id),
              state,
            );
            this.emit(state, "send", Math.max(offset, bytes), "transferring");
          },
        }),
        state.completed.promise,
      ]);
    } catch {
      // A transfer that was cancelled or failed is not a transfer that needs the slower path.
      this.throwIfOutgoingFailed(state);
      // Native streaming can fail after one or more authenticated frames reached the receiver. Its
      // next accepted chunk is then no longer the offset from the first offer. Re-offer the same
      // stable request id: an existing receiver answers with its current durable offset and without
      // another blob endpoint, so chunk fallback resumes instead of starting at zero and being
      // rejected as out of order.
      const accepted = deferred<number>();
      state.accepted = accepted;
      state.blobEndpoint = undefined;
      const delivered = this.options.send(state.deviceId, state.request);
      this.trace("transfer_blob_fallback_requested", {
        requestId: state.request.id,
        deviceId: state.deviceId,
        delivered,
      });
      if (!delivered) {
        throw new Error("device disconnected during transfer fallback");
      }
      return accepted.promise;
    }
    this.throwIfOutgoingFailed(state);
    this.emit(state, "send", state.source.fileSize, "verifying");
    if (
      !this.options.send(
        state.deviceId,
        createFileCompleteStreaming(
          state.request.id,
          state.request.payload.checksum,
        ),
      )
    ) {
      throw new Error("device disconnected during transfer");
    }
    return null;
  }

  private async pump(
    state: OutgoingTransfer,
    resumeOffset: number,
  ): Promise<void> {
    if (
      !Number.isSafeInteger(resumeOffset) ||
      resumeOffset < 0 ||
      resumeOffset > state.source.fileSize ||
      (resumeOffset !== state.source.fileSize &&
        resumeOffset % this.chunkSize !== 0)
    ) {
      throw new Error("receiver returned an invalid resume offset");
    }

    let offset = resumeOffset;
    const totalChunks = Math.ceil(state.source.fileSize / this.chunkSize);
    state.latestAck = resumeOffset;
    while (offset < state.source.fileSize) {
      const windowEnd = Math.min(
        state.source.fileSize,
        offset + this.chunkSize * this.windowChunks,
      );
      while (offset < windowEnd) {
        this.throwIfOutgoingFailed(state);
        const length = Math.min(this.chunkSize, state.source.fileSize - offset);
        const data = await state.source.read(offset, length);
        this.throwIfOutgoingFailed(state);
        if (data.length !== length)
          throw new Error("source returned an incomplete chunk");
        const sent = this.options.send(
          state.deviceId,
          createFileChunk(
            state.request.id,
            Math.floor(offset / this.chunkSize),
            totalChunks,
            data,
          ),
        );
        if (!sent) throw new Error("device disconnected during transfer");
        offset += data.length;
        this.emit(state, "send", offset, "transferring");
      }
      await this.waitForProgress(state, offset);
    }

    if (
      !this.options.send(
        state.deviceId,
        createFileCompleteStreaming(
          state.request.id,
          state.request.payload.checksum,
        ),
      )
    ) {
      throw new Error("device disconnected before transfer completion");
    }
  }

  private waitForProgress(
    state: OutgoingTransfer,
    target: number,
  ): Promise<void> {
    if (state.failure) return Promise.reject(state.failure);
    if (state.latestAck >= target) return Promise.resolve();
    const waiter = deferred<void>();
    state.progressWaiter = { target, deferred: waiter };
    return waiter.promise;
  }

  private async acceptIncoming(
    deviceId: string,
    message: Message,
  ): Promise<void> {
    // Before any check, so a log can answer the first question - did the offer arrive at all - without
    // depending on which of the checks below happened to run.
    const offered = record(message.payload);
    this.trace("transfer_offer_received", {
      requestId: message.id,
      deviceId,
      fileName: String(offered?.fileName ?? ""),
      fileSize: Number(offered?.fileSize ?? 0),
      mimeType: String(offered?.mimeType ?? ""),
    });
    if (!validRequest(message, this.maxFileSize)) {
      this.traceRefusal(
        deviceId,
        message.id,
        "malformed_offer",
        "invalid request",
      );
      if (validId(message.id)) {
        this.options.send(
          deviceId,
          createFileReject(message.id, "invalid request"),
        );
      }
      return;
    }
    const key = transferKey(deviceId, message.id);
    const existing = this.incoming.get(key);
    if (existing) {
      this.options.send(
        deviceId,
        createFileAccept(message.id, existing.nextOffset),
      );
      this.trace("transfer_offer_accepted", {
        requestId: message.id,
        deviceId,
        resumeOffset: existing.nextOffset,
        blob: false,
        resumed: true,
      });
      return;
    }
    if (
      this.transferCount(this.incoming.values(), deviceId) >=
      this.maxConcurrentTransfers
    ) {
      this.traceRefusal(
        deviceId,
        message.id,
        "peer_limit",
        "too many concurrent transfers for device",
      );
      this.options.send(
        deviceId,
        createFileReject(
          message.id,
          "too many concurrent transfers for device",
        ),
      );
      this.emitRefusal(
        deviceId,
        message,
        "too many concurrent transfers for device",
      );
      return;
    }

    // Ask the receiver's policy before touching disk. A refusal is a normal outcome, not an
    // error: the peer is told plainly so its UI can say the transfer was declined.
    if (this.options.admitIncoming) {
      let admitted: "accept" | "reject";
      try {
        admitted = await this.options.admitIncoming(deviceId, message);
      } catch {
        // A policy that cannot be resolved must not silently accept.
        admitted = "reject";
      }
      if (admitted === "reject") {
        this.traceRefusal(
          deviceId,
          message.id,
          "declined_by_policy",
          "declined by receiver",
        );
        this.options.send(
          deviceId,
          createFileReject(message.id, "declined by receiver"),
        );
        this.emitRefusal(deviceId, message, "declined by receiver");
        return;
      }
    }

    let sink: TransferFileSink | null = null;
    try {
      sink = await this.options.createSink(deviceId, message);
      if (!sink) {
        this.traceRefusal(deviceId, message.id, "no_sink", "transfer refused");
        this.options.send(
          deviceId,
          createFileReject(message.id, "transfer refused"),
        );
        this.emitRefusal(deviceId, message, "transfer refused");
        return;
      }
      const resumeOffset = await sink.prepare(message);
      if (
        !Number.isSafeInteger(resumeOffset) ||
        resumeOffset < 0 ||
        resumeOffset > message.payload.fileSize ||
        (resumeOffset !== message.payload.fileSize &&
          resumeOffset % this.chunkSize !== 0)
      ) {
        throw new Error("sink returned an invalid resume offset");
      }
      const state: IncomingTransfer = {
        deviceId,
        request: message,
        sink,
        nextOffset: resumeOffset,
        lastAckOffset: resumeOffset,
        totalChunks: Math.ceil(message.payload.fileSize / this.chunkSize),
        queue: Promise.resolve(),
        settled: false,
        transferStartedAt: Date.now(),
        transferStartedBytes: resumeOffset,
      };
      this.incoming.set(key, state);
      this.armIncomingTimeout(key, state);
      this.emit(state, "receive", resumeOffset, "transferring");

      // A large payload is worth a second connection that streams disk to disk. The offer is made
      // only when this device can host one AND the sink can take the bytes whole; otherwise the
      // sender is told nothing about it and keeps chunking, which always works.
      const endpoint = await this.offerBlobEndpoint(state, resumeOffset);
      const delivered = this.options.send(
        deviceId,
        endpoint
          ? createFileAcceptHttp(message.id, endpoint)
          : createFileAccept(message.id, resumeOffset),
      );
      this.trace("transfer_offer_accepted", {
        requestId: message.id,
        deviceId,
        resumeOffset,
        blob: endpoint !== undefined,
        delivered,
      });
    } catch (error) {
      this.traceRefusal(
        deviceId,
        message.id,
        "sink_error",
        errorMessage(error),
      );
      await sink?.abort(errorMessage(error), false).catch(() => undefined);
      this.options.send(
        deviceId,
        createFileReject(message.id, errorMessage(error)),
      );
      // Say so on THIS device too. A refusal that happens before the transfer is registered used to
      // be told only to the sender, so the two devices disagreed about the same transfer: one said
      // failed and the other sat at pending forever, with nothing left to move it.
      this.emitRefusal(deviceId, message, errorMessage(error));
    }
  }

  /** A receive that never started, reported as what it is: failed, with the reason. */
  private emitRefusal(
    deviceId: string,
    message: FileRequestMessage,
    reason: string,
  ): void {
    this.options.onProgress?.({
      requestId: message.id,
      deviceId,
      direction: "receive",
      fileName: message.payload.fileName,
      bytesTransferred: 0,
      totalBytes: message.payload.fileSize,
      status: "failed",
      mimeType: message.payload.mimeType,
      kind: receiveCategoryForTransfer(
        message.payload.mimeType,
        message.payload.metadata,
      ),
      error: reason,
    });
  }

  /**
   * An endpoint for this transfer's bytes, when everything involved can use one.
   *
   * A transfer that already has bytes on disk resumes from them: the offset is cut back to the last
   * whole frame, because a frame is what gets sealed and verified, and everything past that boundary
   * is dropped. Before this, a four gigabyte model that died at ninety percent started again at zero.
   */
  private async offerBlobEndpoint(
    state: IncomingTransfer,
    resumeOffset: number,
  ): Promise<BlobEndpoint | undefined> {
    const serve = this.options.blob?.serve;
    const destination = state.sink.blobDestination;
    if (!serve || !destination) return undefined;
    // Already here in full: there is nothing to stream, and the chunked path answers "no bytes needed"
    // without a second connection to say it.
    if (resumeOffset === state.request.payload.fileSize) return undefined;
    // Back to the last whole frame. The host trims the file to it before taking a byte, because the
    // side that writes the payload is the side that owns what is already in it.
    const offset = blobResumeOffset(resumeOffset);
    // Something on disk but less than one frame: not worth resuming, and not worth a second idea about
    // where the bytes start, so this one chunks.
    if (resumeOffset > 0 && offset === 0) return undefined;
    if (
      !shouldUseBlobChannel({
        fileSize: state.request.payload.fileSize,
        mimeType: state.request.payload.mimeType,
        encrypted: this.options.blob?.encrypted,
      })
    ) {
      return undefined;
    }
    try {
      const filePath = await destination.call(state.sink, state.request);
      if (!filePath) return undefined;
      const endpoint = await serve.call(this.options.blob, {
        requestId: state.request.id,
        deviceId: state.deviceId,
        filePath,
        fileSize: state.request.payload.fileSize,
        offset,
        mode: "upload",
        onProgress: (bytes) => {
          // Bytes that land natively still have to be counted here: the completion check and the
          // acknowledgement both read this offset, and nothing wrote to it because no chunk arrived.
          state.nextOffset = Math.min(
            state.request.payload.fileSize,
            Math.max(state.nextOffset, bytes),
          );
          state.lastAckOffset = state.nextOffset;
          // Native streaming bypasses `handleChunk`, so its progress must refresh the same idle
          // deadline. Without this, every healthy stream longer than two minutes failed at exactly
          // two minutes, even while bytes were landing continuously.
          this.armIncomingTimeout(
            transferKey(state.deviceId, state.request.id),
            state,
          );
          this.emit(state, "receive", state.nextOffset, "transferring");
        },
      });
      // What this device already holds travels with the endpoint, so the sender knows where to begin.
      return endpoint && offset > 0 ? { ...endpoint, offset } : endpoint;
    } catch {
      // A channel that cannot be hosted is not a failed transfer: fall back to chunks.
      return undefined;
    }
  }

  private handleAccept(deviceId: string, message: FileAcceptMessage): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    const state = this.outgoing.get(transferKey(deviceId, requestId));
    if (!state || state.settled) return;
    this.armOutgoingTimeout(transferKey(deviceId, requestId), state);
    // An accept may name a place to stream the payload instead of chunking it. The endpoint is
    // admitted through the shared rules - private address, real token - or ignored entirely.
    state.blobEndpoint = message.payload.uploadUrl
      ? (parseBlobEndpoint({
          url: message.payload.uploadUrl,
          token: message.payload.uploadToken,
          nonce: message.payload.uploadNonce,
          offset: message.payload.uploadOffset,
          mode: "upload",
        }) ?? undefined)
      : undefined;
    this.trace("transfer_offer_answered", {
      requestId,
      deviceId,
      answer: "accept",
      resumeOffset: message.payload.resumeOffset ?? 0,
      blob: state.blobEndpoint !== undefined,
    });
    state.accepted.resolve(message.payload.resumeOffset ?? 0);
  }

  private handleReject(deviceId: string, message: FileRejectMessage): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    const reason =
      typeof message.payload.reason === "string" && message.payload.reason
        ? message.payload.reason
        : "transfer rejected";
    this.trace("transfer_offer_answered", {
      requestId,
      deviceId,
      answer: "reject",
      reason,
    });
    const key = transferKey(deviceId, requestId);
    if (this.outgoing.has(key)) {
      this.failOutgoing(
        key,
        reason,
        message.payload.cancelled ? "cancelled" : "failed",
      );
    } else if (this.incoming.has(key)) {
      void this.failIncoming(
        key,
        reason,
        true,
        false,
        message.payload.cancelled ? "cancelled" : "failed",
      );
    }
  }

  private handleChunk(deviceId: string, message: FileChunkMessage): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.queue = state.queue
      .then(async () => {
        if (state.settled) return;
        const expectedIndex = Math.floor(state.nextOffset / this.chunkSize);
        if (
          message.payload.chunkIndex !== expectedIndex ||
          message.payload.totalChunks !== state.totalChunks
        ) {
          throw new Error("received an out-of-order chunk");
        }
        const data = decodeBase64(message.payload.data);
        const remaining = state.request.payload.fileSize - state.nextOffset;
        const expectedLength = Math.min(this.chunkSize, remaining);
        if (data.length !== expectedLength)
          throw new Error("received an invalid chunk size");
        await state.sink.write(state.nextOffset, data);
        state.nextOffset += data.length;
        this.armIncomingTimeout(key, state);
        this.emit(state, "receive", state.nextOffset, "transferring");
        if (
          state.nextOffset === state.request.payload.fileSize ||
          state.nextOffset - state.lastAckOffset >=
            this.chunkSize * ACK_EVERY_CHUNKS
        ) {
          state.lastAckOffset = state.nextOffset;
          this.sendIncomingProgressAck(key, state);
        }
      })
      .catch((error) => this.failIncoming(key, errorMessage(error), false));
  }

  private handleComplete(deviceId: string, message: FileCompleteMessage): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.queue = state.queue
      .then(async () => {
        if (state.settled) return;
        if (
          state.nextOffset !== state.request.payload.fileSize ||
          message.payload.checksum !== state.request.payload.checksum
        ) {
          throw new Error(
            "transfer completed with missing or mismatched bytes",
          );
        }
        this.emit(state, "receive", state.nextOffset, "verifying");
        if (!(await state.sink.finalize(state.request))) {
          throw new Error("receiver could not verify or register the file");
        }
        state.settled = true;
        if (state.timer) clearTimeout(state.timer);
        if (state.ackTimer) clearTimeout(state.ackTimer);
        this.incoming.delete(key);
        this.releaseBlob(state.request.id);
        this.options.send(
          deviceId,
          createFileAck(requestId, true, {
            bytesReceived: state.nextOffset,
            complete: true,
          }),
        );
        this.emit(state, "receive", state.nextOffset, "completed");
      })
      .catch((error) => this.failIncoming(key, errorMessage(error), false));
  }

  private handleAck(deviceId: string, message: FileAckMessage): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.outgoing.get(key);
    if (!state || state.settled) return;
    if (typeof message.payload.success !== "boolean") return;
    if (!message.payload.success) {
      const error =
        typeof message.payload.error === "string" && message.payload.error
          ? message.payload.error
          : "receiver rejected the transferred bytes";
      this.failOutgoing(
        key,
        error,
        message.payload.cancelled ? "cancelled" : "failed",
      );
      return;
    }
    this.armOutgoingTimeout(key, state);
    const bytesReceived =
      typeof message.payload.bytesReceived === "number" &&
      Number.isSafeInteger(message.payload.bytesReceived) &&
      message.payload.bytesReceived >= 0 &&
      message.payload.bytesReceived <= state.source.fileSize
        ? message.payload.bytesReceived
        : 0;
    if (bytesReceived > state.latestAck) state.latestAck = bytesReceived;
    const waiter = state.progressWaiter;
    if (waiter && state.latestAck >= waiter.target) {
      state.progressWaiter = undefined;
      waiter.deferred.resolve();
    }
    if (message.payload.complete) {
      if (state.latestAck !== state.source.fileSize) {
        this.failOutgoing(key, "receiver acknowledged an incomplete transfer");
        return;
      }
      state.settled = true;
      if (state.timer) clearTimeout(state.timer);
      state.completed.resolve({ requestId, bytesTransferred: state.latestAck });
      this.emit(state, "send", state.latestAck, "completed");
    }
  }

  private failOutgoing(
    key: string,
    reason: string,
    status: "failed" | "cancelled" = "failed",
  ): void {
    const state = this.outgoing.get(key);
    if (!state || state.settled) return;
    state.settled = true;
    if (state.timer) clearTimeout(state.timer);
    const error = new Error(reason);
    state.failure = error;
    this.releaseBlob(state.request.id);
    state.accepted.reject(error);
    state.progressWaiter?.deferred.reject(error);
    state.completed.reject(error);
    this.emit(state, "send", state.latestAck, status, reason);
  }

  private async failIncoming(
    key: string,
    reason: string,
    preservePartial: boolean,
    notifyPeer = true,
    status: "failed" | "cancelled" = "failed",
  ): Promise<void> {
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.settled = true;
    if (state.timer) clearTimeout(state.timer);
    if (state.ackTimer) clearTimeout(state.ackTimer);
    this.incoming.delete(key);
    this.releaseBlob(state.request.id);
    // A large partial can take time to close. User cancellation must stop Activity immediately;
    // failures still finish cleanup before they claim the transfer has settled.
    const notify = (): void => {
      if (!notifyPeer) return;
      this.options.send(
        state.deviceId,
        createFileAck(state.request.id, false, {
          bytesReceived: state.nextOffset,
          complete: true,
          error: reason,
          ...(status === "cancelled" ? { cancelled: true } : {}),
        }),
      );
    };
    if (status === "cancelled") {
      this.emit(state, "receive", state.nextOffset, status, reason);
      notify();
    }
    await state.sink.abort(reason, preservePartial).catch(() => undefined);
    if (status !== "cancelled") {
      notify();
      this.emit(state, "receive", state.nextOffset, status, reason);
    }
  }

  private cleanupOutgoing(key: string): void {
    const state = this.outgoing.get(key);
    if (!state) return;
    if (state.timer) clearTimeout(state.timer);
    this.outgoing.delete(key);
  }

  private throwIfOutgoingFailed(state: OutgoingTransfer): void {
    if (state.failure) throw state.failure;
  }

  private armOutgoingTimeout(key: string, state: OutgoingTransfer): void {
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(
      () => this.failOutgoing(key, "transfer timed out"),
      this.timeoutMs,
    );
  }

  private armIncomingTimeout(key: string, state: IncomingTransfer): void {
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      void this.failIncoming(key, "transfer timed out", true);
    }, this.timeoutMs);
  }

  /**
   * Progress ACKs are cumulative and idempotent. Repeat the latest durable boundary while the
   * sender is waiting so a transient transport handoff or bridge write cannot strand a resumable
   * transfer until the full idle timeout.
   */
  private sendIncomingProgressAck(key: string, state: IncomingTransfer): void {
    if (state.settled || this.incoming.get(key) !== state) return;
    this.options.send(
      state.deviceId,
      createFileAck(state.request.id, true, {
        bytesReceived: state.lastAckOffset,
        complete: false,
      }),
    );
    if (state.ackTimer) clearTimeout(state.ackTimer);
    const retryMs = Math.max(
      100,
      Math.min(1_000, Math.floor(this.timeoutMs / 4)),
    );
    state.ackTimer = setTimeout(
      () => this.sendIncomingProgressAck(key, state),
      retryMs,
    );
    state.ackTimer.unref?.();
  }

  private validChunk(message: Message): message is FileChunkMessage {
    const payload = record(message.payload);
    if (
      message.type !== "file_chunk" ||
      !payload ||
      !validId(payload.requestId) ||
      typeof payload.chunkIndex !== "number" ||
      !Number.isSafeInteger(payload.chunkIndex) ||
      payload.chunkIndex < 0 ||
      typeof payload.totalChunks !== "number" ||
      !Number.isSafeInteger(payload.totalChunks) ||
      payload.totalChunks <= 0 ||
      typeof payload.data !== "string"
    ) {
      return false;
    }
    const maxEncodedLength = Math.ceil(this.chunkSize / 3) * 4;
    return (
      payload.data.length > 0 &&
      payload.data.length <= maxEncodedLength &&
      /^[A-Za-z0-9+/]+={0,2}$/.test(payload.data)
    );
  }

  private failMalformedIncoming(deviceId: string, message: Message): void {
    const requestId = payloadRequestId(message);
    if (!requestId) return;
    void this.failIncoming(
      transferKey(deviceId, requestId),
      `received an invalid ${message.type} message`,
      false,
    );
  }

  private transferCount(
    transfers: Iterable<OutgoingTransfer | IncomingTransfer>,
    deviceId: string,
  ): number {
    let count = 0;
    for (const state of transfers) {
      if (state.deviceId === deviceId && !state.settled) count += 1;
    }
    return count;
  }

  private trace(event: string, fields: FileTransferTraceFields): void {
    this.options.trace?.(event, fields);
  }

  /**
   * One event for every way a receiver says no, with WHICH way in `stage`.
   *
   * Each refusal reaches the sender as a sentence and nothing else, so the sender cannot tell a
   * policy decline from a malformed offer from a sink that would not open. The stage is the part
   * that is worth reading.
   */
  private traceRefusal(
    deviceId: string,
    requestId: unknown,
    stage: string,
    reason: string,
  ): void {
    this.trace("transfer_offer_refused", {
      requestId: typeof requestId === "string" ? requestId : undefined,
      deviceId,
      stage,
      reason,
    });
  }

  private emit(
    state: OutgoingTransfer | IncomingTransfer,
    direction: "send" | "receive",
    bytesTransferred: number,
    status: FileTransferProgress["status"],
    error?: string,
  ): void {
    const progress: FileTransferProgress = {
      requestId: state.request.id,
      deviceId: state.deviceId,
      direction,
      fileName: state.request.payload.fileName,
      bytesTransferred,
      totalBytes: state.request.payload.fileSize,
      status,
      // Known on both sides from the offer, so a receiver can describe what is arriving before it lands.
      mimeType: state.request.payload.mimeType,
      kind: receiveCategoryForTransfer(
        state.request.payload.mimeType,
        state.request.payload.metadata,
      ),
    };
    const elapsedMs = Date.now() - state.transferStartedAt;
    const moved = bytesTransferred - state.transferStartedBytes;
    if (elapsedMs > 500 && moved > 0) {
      progress.bytesPerSecond = Math.round((moved * 1000) / elapsedMs);
    }
    if (error) progress.error = error;
    // Every ending funnels through here, so the trace for one sits here too rather than at each of
    // the several places a transfer can stop. A tick is not an ending and is not traced.
    if (FILE_TRANSFER_TERMINAL_STATUSES.includes(status)) {
      this.trace("transfer_settled", {
        requestId: progress.requestId,
        deviceId: progress.deviceId,
        direction,
        status,
        bytes: bytesTransferred,
        totalBytes: progress.totalBytes,
        mimeType: progress.mimeType,
        reason: error,
      });
    }
    this.options.onProgress?.(progress);
  }
}
