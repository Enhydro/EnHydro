import {
  FILE_TRANSFER_STATUSES,
  FILE_TRANSFER_TERMINAL_STATUSES,
  type FileTransferProgress,
  type FileTransferStatus,
} from "./transfer";
import { receiveCategoryForTransfer } from "./receive-policy";

export const COMPLETED_TRANSFER_CONFIRMATION_MS = 5_000;
export const DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT = 100;
export const DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT = 20;

export interface CompletedTransferIdentity {
  requestId: string;
  deviceId: string;
  direction: "send" | "receive";
}

export interface CompletedTransferRecord extends CompletedTransferIdentity {
  deviceName: string;
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  /**
   * When this row reached a state it will never leave. Absent while it is still moving.
   *
   * Kept distinct from `updatedAt` because they answer different questions: this one is "when did it
   * finish", which only a terminal row can answer, and it is what the confirmation window counts from.
   */
  completedAt?: number;
  /** The last transition, terminal or not. Always set, and what the list is ordered by. */
  updatedAt: number;
  /** What it was, so a finished model transfer still reads as a model and not as a missing file. */
  mimeType?: string;
  /** Why it failed, carried so a retry can say what it is retrying. */
  error?: string;
  /**
   * What this row IS, as a receive-category id - the one taxonomy, not a second one.
   *
   * Deliberately supplied by the caller rather than derived from `mimeType` here. Every shared file
   * travels under one mime, so guessing from it would label a generated image as a plain file, which
   * is precisely the confusion `receiveCategoryForSharedFileKind` was written to end. Absent on rows
   * written before this field, and on paths not yet migrated.
   */
  kind?: string;
  /**
   * Where it is now. Absent means completed, because every row written before this existed was one.
   *
   * Failures used to be dropped on the floor here, and the consequence was not a missing log line: a
   * two-file vision model whose second file failed showed ONE completed file, no failure anywhere, and
   * a "0 failed" counter - so the transfer read as a success on the sending device while the receiver
   * called it interrupted. A failure that is not persisted stops existing the moment the view resets,
   * which is precisely when someone goes looking for it.
   *
   * The same argument applies to every state BEFORE the last one, which is why this is now the whole
   * lifecycle rather than the two terminal states. An item queued for a device that is switched off is
   * not "lost", it is "not yet" - but only if something durable is holding it. It was not: this store
   * refused every non-terminal status, so a restart erased the fact that anything was expected at all.
   */
  status?: CompletedTransferStatus;
}

/**
 * Where a transfer is, terminal or not.
 *
 * The SAME vocabulary the transfer manager already publishes, deliberately not a second list. A
 * separate enum here would need mapping at every boundary, and the two would drift the first time a
 * state was added to one of them. `FILE_TRANSFER_TERMINAL_STATUSES` stays the one owner of which of
 * these are final, so nothing below re-decides it.
 */
export type CompletedTransferStatus = FileTransferStatus;

const TERMINAL: ReadonlySet<FileTransferStatus> = new Set(
  FILE_TRANSFER_TERMINAL_STATUSES,
);

/** Whether a row has reached its last state. Retention and the confirmation window both ask this. */
export const isTerminalTransferRecord = (
  record: Pick<CompletedTransferRecord, "status">,
): boolean => TERMINAL.has(record.status ?? "completed");

export interface CompletedTransferHistoryAdapter {
  load(limit: number): Promise<readonly unknown[]>;
  upsert(record: CompletedTransferRecord): Promise<void>;
  delete(key: string): Promise<void>;
  prune(limit: number): Promise<void>;
}

export interface CompletedTransferProjection {
  current: FileTransferProgress[];
  completed: CompletedTransferRecord[];
}

export interface CompletedTransferHistoryOptions {
  adapter: CompletedTransferHistoryAdapter;
  maxItems?: number;
  confirmationMs?: number;
  now?: () => number;
}

const nonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 1024;

const validAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export const completedTransferKey = (
  identity: CompletedTransferIdentity,
): string =>
  JSON.stringify([identity.deviceId, identity.direction, identity.requestId]);

export function parseCompletedTransferRecord(
  value: unknown,
): CompletedTransferRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<CompletedTransferRecord>;
  if (
    !nonEmptyString(record.requestId) ||
    !nonEmptyString(record.deviceId) ||
    !nonEmptyString(record.deviceName) ||
    !nonEmptyString(record.fileName) ||
    (record.direction !== "send" && record.direction !== "receive") ||
    !validAmount(record.bytesTransferred) ||
    !validAmount(record.totalBytes) ||
    record.bytesTransferred > record.totalBytes
  ) {
    return null;
  }
  // Absent, or anything unrecognised, reads as completed: that is what every row written before this
  // field existed actually was.
  const status: CompletedTransferStatus = FILE_TRANSFER_STATUSES.includes(
    record.status as FileTransferStatus,
  )
    ? (record.status as FileTransferStatus)
    : "completed";
  // A row written before `updatedAt` existed carries only `completedAt`, and it was terminal, so the
  // two are the same instant for it. Requiring one of them keeps every row orderable.
  const updatedAt = validAmount(record.updatedAt)
    ? record.updatedAt
    : validAmount(record.completedAt)
      ? record.completedAt
      : undefined;
  if (updatedAt === undefined) return null;
  const terminal = TERMINAL.has(status);
  return {
    requestId: record.requestId,
    deviceId: record.deviceId,
    deviceName: record.deviceName,
    direction: record.direction,
    fileName: record.fileName,
    ...(nonEmptyString(record.mimeType) ? { mimeType: record.mimeType } : {}),
    ...(nonEmptyString(record.error) ? { error: record.error } : {}),
    ...(nonEmptyString(record.kind) ? { kind: record.kind } : {}),
    status,
    bytesTransferred: record.bytesTransferred,
    totalBytes: record.totalBytes,
    // Only a terminal row has finished, so only a terminal row gets a completion time. A stored
    // `completedAt` on a row that is still moving is stale data from a previous terminal state.
    ...(terminal
      ? {
          completedAt: validAmount(record.completedAt)
            ? record.completedAt
            : updatedAt,
        }
      : {}),
    updatedAt,
  };
}

const cloneRecord = (
  record: CompletedTransferRecord,
): CompletedTransferRecord => ({ ...record });

/**
 * Whether a transfer still describes the same user-visible and durable state.
 *
 * `updatedAt` records a real transition. It must not manufacture one when anti-entropy replays an
 * identical completed file. Otherwise every replay moves the row, rewrites persistence, and tells
 * every status subscriber to read the same snapshot again.
 */
const sameTransferState = (
  left: CompletedTransferRecord,
  right: CompletedTransferRecord,
): boolean =>
  left.requestId === right.requestId &&
  left.deviceId === right.deviceId &&
  left.direction === right.direction &&
  left.deviceName === right.deviceName &&
  left.fileName === right.fileName &&
  left.bytesTransferred === right.bytesTransferred &&
  left.totalBytes === right.totalBytes &&
  left.status === right.status &&
  left.completedAt === right.completedAt &&
  left.mimeType === right.mimeType &&
  left.error === right.error &&
  left.kind === right.kind;

const settleRestoredAttempt = (
  record: CompletedTransferRecord,
): CompletedTransferRecord =>
  isTerminalTransferRecord(record)
    ? record
    : {
        ...record,
        status: "failed",
        error: "Transfer stopped when Off Grid closed.",
        // Preserve the attempt's last real activity time. Stamping the restart time here would make
        // an old interruption look new and move it to the top of Activity on every launch.
        completedAt: record.updatedAt,
      };

/**
 * Shared completed-transfer state machine.
 *
 * Hosts provide only persistence and live transport progress. This owner defines identity,
 * admission, deduplication, bounded retention, the five-second confirmation window, and the
 * live-versus-history projection.
 */
export class CompletedTransferHistory {
  private readonly records = new Map<string, CompletedTransferRecord>();
  private readonly listeners = new Set<() => void>();
  private readonly maxItems: number;
  private readonly confirmationMs: number;
  private readonly now: () => number;
  private loaded = false;
  private loadTask: Promise<void> | null = null;
  private writeTask: Promise<void> = Promise.resolve();
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly options: CompletedTransferHistoryOptions) {
    this.maxItems = positiveInteger(
      options.maxItems,
      DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT,
    );
    this.confirmationMs = positiveInteger(
      options.confirmationMs,
      COMPLETED_TRANSFER_CONFIRMATION_MS,
    );
    this.now = options.now ?? Date.now;
  }

  async load(): Promise<void> {
    if (this.loaded) return;
    if (this.loadTask) return this.loadTask;
    this.loadTask = this.loadFromAdapter();
    try {
      await this.loadTask;
    } finally {
      this.loadTask = null;
    }
  }

  /**
   * Persist where a transfer is now, at ANY state.
   *
   * This used to accept only `completed` and `failed` and return early on everything else, which is
   * what made an in-flight transfer exist solely in memory. The consequence was not a cosmetic one:
   * an item queued for a device that was switched off left no trace, so a restart could not tell the
   * user it was still coming, and nothing was holding it to be retried.
   */
  async record(
    progress: FileTransferProgress,
    deviceName: string,
  ): Promise<void> {
    await this.load();
    const identity: CompletedTransferIdentity = {
      requestId: progress.requestId,
      deviceId: progress.deviceId,
      direction: progress.direction,
    };
    const key = completedTransferKey(identity);
    const existing = this.records.get(key);
    const now = this.now();
    const record = parseCompletedTransferRecord({
      ...identity,
      deviceName,
      fileName: progress.fileName,
      mimeType: progress.mimeType,
      // The typed transfer queue owns the category. Existing rows remain the upgrade fallback.
      kind: progress.kind ?? existing?.kind,
      error: progress.error,
      bytesTransferred: progress.bytesTransferred,
      totalBytes: progress.totalBytes,
      // The first arrival at a terminal state stamps it; later writes of the same terminal row keep
      // the original instant, so the confirmation window is not restarted by a duplicate event.
      completedAt: TERMINAL.has(progress.status)
        ? (existing?.completedAt ?? now)
        : undefined,
      updatedAt: now,
      status: progress.status,
    });
    if (!record) throw new Error("invalid completed transfer");

    this.records.delete(key);
    this.records.set(key, record);
    this.trimMemory();
    this.emitAndSchedule();
    await this.queueWrite(async () => {
      await this.options.adapter.upsert(record);
      await this.options.adapter.prune(this.maxItems);
    });
  }

  /**
   * Write a row a caller has already built, through the same identity, trim and persist path.
   *
   * `record()` exists for callers holding a live `FileTransferProgress`. The queue also carries rows
   * that never were one - a file announced by its control while its bytes are still coming. Both go
   * through here so dedup, retention and the change notification cannot differ between them.
   */
  async upsertRecord(candidate: CompletedTransferRecord): Promise<void> {
    await this.load();
    const record = parseCompletedTransferRecord(candidate);
    if (!record) throw new Error("invalid queue record");
    const key = completedTransferKey(record);
    const existing = this.records.get(key);
    // A terminal row keeps the instant it FIRST finished, so a duplicate write cannot restart the
    // confirmation window and make a landed file look like it just arrived again.
    const settled =
      existing?.completedAt !== undefined && record.completedAt !== undefined
        ? { ...record, completedAt: existing.completedAt }
        : record;
    if (existing && sameTransferState(existing, settled)) return;
    this.records.delete(key);
    this.records.set(key, settled);
    this.trimMemory();
    this.emitAndSchedule();
    await this.queueWrite(async () => {
      await this.options.adapter.upsert(settled);
      await this.options.adapter.prune(this.maxItems);
    });
  }

  /**
   * Give up on a row that has not finished, so the queue stops claiming the file is still owed.
   *
   * This exists because a durable row can OUTLIVE the transfer that made it. After a restart the
   * queue still says a file is coming, but the in-memory transfer it belonged to is gone - so the
   * host had nothing to cancel, and the Cancel button on the restored row reached nothing at all.
   * The row is durable, so the thing that ends it has to be durable too, and it belongs to whatever
   * owns the row rather than to a service that only remembers this session.
   *
   * Cancellation is a distinct shared terminal state, so every host presents the user's action as
   * Cancelled instead of reporting a transport failure.
   *
   * Returns false when there is nothing to end - no such row, or one that has already finished -
   * so a caller can fall through to whatever else owns the id rather than assume it acted.
   */
  async cancel(identity: CompletedTransferIdentity): Promise<boolean> {
    await this.load();
    const key = completedTransferKey(identity);
    const existing = this.records.get(key);
    if (!existing || isTerminalTransferRecord(existing)) return false;
    await this.upsertRecord({
      ...existing,
      status: "cancelled",
      error: "Transfer cancelled.",
      completedAt: this.now(),
      updatedAt: this.now(),
    });
    return true;
  }

  /**
   * The history: rows that have finished.
   *
   * Deliberately unchanged in meaning. Before this store held non-terminal rows, every row was
   * terminal, so filtering here is what keeps every existing caller reading exactly what it read
   * before. Rows still moving are `pending()`.
   */
  list(): CompletedTransferRecord[] {
    return this.sortedRecords()
      .filter(isTerminalTransferRecord)
      .map(cloneRecord);
  }

  /** Rows that have not finished. The durable answer to "what is still coming". */
  pending(): CompletedTransferRecord[] {
    return this.sortedRecords()
      .filter((record) => !isTerminalTransferRecord(record))
      .map(cloneRecord);
  }

  project(
    liveProgress: readonly FileTransferProgress[] = [],
  ): CompletedTransferProjection {
    const currentByKey = new Map<string, FileTransferProgress>();
    for (const record of this.sortedRecords()) {
      // A row that has not finished is current for as long as that stays true - there is nothing to
      // expire. The confirmation window only governs a FINISHED row lingering so the user sees it land.
      if (isTerminalTransferRecord(record)) {
        if (
          (record.completedAt ?? record.updatedAt) + this.confirmationMs <=
          this.now()
        )
          continue;
      }
      currentByKey.set(
        completedTransferKey(record),
        progressFromRecord(record),
      );
    }
    const current: FileTransferProgress[] = [];
    for (const progress of liveProgress) {
      if (progress.status === "completed") continue;
      const key = completedTransferKey(progress);
      currentByKey.delete(key);
      current.push({ ...progress });
    }
    current.push(...currentByKey.values());
    return { current, completed: this.list() };
  }

  async dismiss(identity: CompletedTransferIdentity): Promise<boolean> {
    await this.load();
    const key = completedTransferKey(identity);
    if (!this.records.delete(key)) return false;
    this.emitAndSchedule();
    await this.queueWrite(() => this.options.adapter.delete(key));
    return true;
  }

  onChanged(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  flush(): Promise<void> {
    return this.writeTask;
  }

  dispose(): void {
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    this.listeners.clear();
  }

  private async loadFromAdapter(): Promise<void> {
    const values = await this.options.adapter.load(this.maxItems);
    const admitted = new Map<string, CompletedTransferRecord>();
    const restoredAttemptKeys = new Set<string>();
    for (const value of values) {
      const parsed = parseCompletedTransferRecord(value);
      if (!parsed) continue;
      const record = settleRestoredAttempt(parsed);
      const key = completedTransferKey(record);
      const existing = admitted.get(key);
      if (!existing || record.updatedAt > existing.updatedAt) {
        admitted.set(key, record);
        if (record !== parsed) restoredAttemptKeys.add(key);
        else restoredAttemptKeys.delete(key);
      }
    }
    this.records.clear();
    for (const record of keepWithinLimit(
      [...admitted.values()].sort((a, b) => b.updatedAt - a.updatedAt),
      this.maxItems,
    ).reverse()) {
      this.records.set(completedTransferKey(record), record);
    }
    this.loaded = true;
    this.emitAndSchedule();
    const restoredAttempts = [...restoredAttemptKeys]
      .map((key) => admitted.get(key))
      .filter(
        (record): record is CompletedTransferRecord => record !== undefined,
      );
    if (restoredAttempts.length > 0) {
      await this.queueWrite(async () => {
        // A transfer attempt cannot resume after its transport process is gone. Persist the shared
        // state transition so every host reports the interruption once instead of showing a
        // permanent 0% transfer. Higher-level durable queues remain free to create a fresh attempt.
        for (const record of restoredAttempts) {
          await this.options.adapter.upsert(record);
        }
        await this.options.adapter.prune(this.maxItems);
      });
    }
  }

  /**
   * Bound the history without ever dropping work that has not finished.
   *
   * The limit exists so a log does not grow forever, and a finished row is the only kind that is
   * safely forgettable. Trimming by recency alone would evict an item queued for a device that has
   * been offline a while - which is precisely the row the user is waiting on, deleted by the
   * mechanism meant to tidy up behind it.
   */
  private trimMemory(): void {
    const sorted = this.sortedRecords();
    const kept = keepWithinLimit(sorted, this.maxItems);
    this.records.clear();
    for (const record of kept.reverse()) {
      this.records.set(completedTransferKey(record), record);
    }
  }

  /**
   * Newest first, and deterministic when two rows share an instant.
   *
   * Three transfers finishing inside one millisecond is not a contrived case - a multi-file model
   * package does it every time. `updatedAt` alone leaves those tied, and a tied sort falls back to
   * whatever order the map happens to hold, so the list could reorder itself between two reads of
   * the same data. Reversing first makes the most recently WRITTEN row win a tie, which is the
   * order the user watched them happen in.
   */
  private sortedRecords(): CompletedTransferRecord[] {
    return [...this.records.values()]
      .reverse()
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  private queueWrite(operation: () => Promise<void>): Promise<void> {
    this.writeTask = this.writeTask.then(operation, operation);
    return this.writeTask;
  }

  private emitAndSchedule(): void {
    for (const listener of this.listeners) listener();
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    const now = this.now();
    // Only a finished row expires out of `current`. A row still moving has no expiry to schedule -
    // it leaves when it reaches a terminal state, which arrives as a write, not as a timer.
    const nextExpiry = this.sortedRecords().reduce((next, record) => {
      if (!isTerminalTransferRecord(record)) return next;
      const expiry =
        (record.completedAt ?? record.updatedAt) + this.confirmationMs;
      return expiry > now ? Math.min(next, expiry) : next;
    }, Number.POSITIVE_INFINITY);
    if (!Number.isFinite(nextExpiry)) {
      this.expiryTimer = null;
      return;
    }
    this.expiryTimer = setTimeout(
      () => {
        this.expiryTimer = null;
        this.emitAndSchedule();
      },
      Math.max(0, nextExpiry - now),
    );
    (this.expiryTimer as unknown as { unref?: () => void }).unref?.();
  }
}

const positiveInteger = (
  value: number | undefined,
  fallback: number,
): number =>
  value !== undefined && Number.isSafeInteger(value) && value > 0
    ? value
    : fallback;

/**
 * Apply the retention limit to finished rows only, newest first.
 *
 * Exported so both the in-memory trim and a host's `prune` answer this the same way. A host that
 * wrote its own "delete all but the newest N" would delete queued work, and only on that platform.
 */
export function keepWithinLimit(
  newestFirst: readonly CompletedTransferRecord[],
  maxItems: number,
): CompletedTransferRecord[] {
  const kept: CompletedTransferRecord[] = [];
  let finished = 0;
  for (const record of newestFirst) {
    if (!isTerminalTransferRecord(record)) {
      kept.push(record);
      continue;
    }
    if (finished >= maxItems) continue;
    finished += 1;
    kept.push(record);
  }
  return kept;
}

const progressFromRecord = (
  record: CompletedTransferRecord,
): FileTransferProgress => ({
  requestId: record.requestId,
  deviceId: record.deviceId,
  direction: record.direction,
  fileName: record.fileName,
  ...(record.mimeType ? { mimeType: record.mimeType } : {}),
  kind: record.kind ?? receiveCategoryForTransfer(record.mimeType),
  ...(record.error ? { error: record.error } : {}),
  bytesTransferred: record.bytesTransferred,
  totalBytes: record.totalBytes,
  // The row's own state, not an assumption. This was hardcoded to "completed", which was true only
  // while the store refused to hold anything else.
  status: record.status ?? "completed",
});
