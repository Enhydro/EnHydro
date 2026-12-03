import type { DevicePlatform } from "./types";

/**
 * Sending a model, as a thing that exists.
 *
 * It used to be a function call: you tapped Send, bytes moved, and nothing anywhere owned the fact
 * that a transfer was happening. So every surface guessed - the sheet inferred progress from
 * whatever was in flight to that device, the receiving phone showed nothing at all until the file
 * landed, and closing the app lost the transfer with no record that it had ever started.
 *
 * A job is that missing noun. It is created the moment the user asks, it is the only thing any
 * surface reads, and it ends in a state a person can act on. The rules live here because they are
 * the same on every platform; hosts supply storage and the bytes.
 */

export type ModelTransferPhase =
  | "queued"
  | "preparing"
  | "offering"
  | "transferring"
  | "verifying"
  | "installing"
  | "completed"
  | "failed"
  | "cancelled";

export interface ModelTransferJob {
  id: string;
  direction: "send" | "receive";
  /** The other device. */
  peerDeviceId: string;
  peerName?: string;
  peerPlatform?: DevicePlatform;
  /** The model as a person names it, plus the id that installs it. */
  modelId: string;
  /** The id selected in the sender UI, before package preparation resolves an exact variant id. */
  requestedModelId?: string;
  modelName: string;
  /** Every file of the package, so a vision model is ONE job rather than two transfers. */
  fileCount: number;
  bytesTotal: number;
  bytesTransferred: number;
  phase: ModelTransferPhase;
  error?: string;
  startedAt: number;
  /** First moment bytes started moving. Set once by the job owner. */
  transferStartedAt?: number;
  /** Bytes already present when this attempt started or resumed. */
  transferStartedBytes?: number;
  updatedAt: number;
  /** Ties the job to the transfers carrying it, so progress can be matched back. */
  packageId?: string;
  requestIds: string[];
}

export interface ModelTransferJobPersistence {
  load(): Promise<readonly unknown[]>;
  save(jobs: readonly ModelTransferJob[]): Promise<void>;
}

export interface ModelTransferJobStoreOptions {
  persistence: ModelTransferJobPersistence;
  generateId(): string;
  now?: () => number;
  /** Finished jobs kept for the activity list. */
  historyLimit?: number;
  onChanged?(jobs: readonly ModelTransferJob[]): void;
}

const DEFAULT_HISTORY_LIMIT = 50;

const TERMINAL: readonly ModelTransferPhase[] = [
  "completed",
  "failed",
  "cancelled",
];

/** Whether this job is still going. The one definition, so no surface invents its own. */
export function isModelTransferActive(job: ModelTransferJob): boolean {
  return !TERMINAL.includes(job.phase);
}

export function modelTransferPercent(job: ModelTransferJob): number {
  if (job.phase === "completed") return 100;
  if (job.bytesTotal <= 0) return 0;
  return Math.min(
    100,
    Math.round((job.bytesTransferred / job.bytesTotal) * 100),
  );
}

/**
 * What the person is told, per phase and direction.
 *
 * Written once so the sending phone, the receiving phone and the Mac describe the same transfer the
 * same way - and so "receiving" is never silent, which is what made a 700 MB arrival look like
 * nothing was happening.
 */
const SENDING_COPY: Record<ModelTransferPhase, string> = {
  queued: "Waiting to send",
  preparing: "Checking the file",
  offering: "Asking the other device",
  transferring: "Sending",
  verifying: "Verifying",
  installing: "Adding to Models",
  completed: "Sent",
  failed: "Failed",
  cancelled: "Cancelled",
};

const RECEIVING_COPY: Record<ModelTransferPhase, string> = {
  queued: "Waiting to receive",
  preparing: "Getting ready",
  offering: "Incoming",
  transferring: "Receiving",
  verifying: "Verifying",
  installing: "Adding to Models",
  completed: "Added to Models",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function modelTransferStatusLine(job: ModelTransferJob): string {
  if (job.phase === "failed" && job.error) return job.error;
  const copy = job.direction === "send" ? SENDING_COPY : RECEIVING_COPY;
  return copy[job.phase];
}

export interface ModelTransferAction {
  visible: boolean;
  enabled: boolean;
}

export interface ModelTransferRow extends ModelTransferJob {
  percent: number;
  statusLine: string;
  active: boolean;
  actions: {
    cancel: ModelTransferAction;
    retry: ModelTransferAction;
    dismiss: ModelTransferAction;
  };
}

/**
 * The rows every surface renders: the sheet's model row, the activity list, the notification.
 *
 * Cancel while it is moving, retry only what failed on THIS device's initiative, dismiss only what
 * has finished. A receiver cannot retry a transfer it did not start, which is why retry is a
 * send-side action.
 */
export function projectModelTransfers(
  jobs: readonly ModelTransferJob[],
): ModelTransferRow[] {
  return [...jobs]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((job) => {
      const active = isModelTransferActive(job);
      return {
        ...job,
        percent: modelTransferPercent(job),
        statusLine: modelTransferStatusLine(job),
        active,
        actions: {
          cancel: { visible: active, enabled: active },
          retry: {
            visible: job.phase === "failed" && job.direction === "send",
            enabled: job.phase === "failed" && job.direction === "send",
          },
          dismiss: { visible: !active, enabled: !active },
        },
      };
    });
}

/** Match a durable package job back to the model row that started it. */
export function modelTransferMatchesModel(
  job: Pick<ModelTransferJob, "modelId" | "requestedModelId">,
  modelId: string,
): boolean {
  return job.modelId === modelId || job.requestedModelId === modelId;
}

const validJob = (value: unknown): value is ModelTransferJob => {
  if (!value || typeof value !== "object") return false;
  const job = value as Partial<ModelTransferJob>;
  return (
    typeof job.id === "string" &&
    job.id.length > 0 &&
    (job.direction === "send" || job.direction === "receive") &&
    typeof job.peerDeviceId === "string" &&
    typeof job.modelId === "string" &&
    typeof job.modelName === "string" &&
    typeof job.bytesTotal === "number" &&
    typeof job.bytesTransferred === "number" &&
    typeof job.phase === "string" &&
    typeof job.startedAt === "number" &&
    typeof job.updatedAt === "number"
  );
};

/**
 * The owner. Every change to a transfer goes through here, and every surface reads from here.
 *
 * A job that was interrupted by the app closing is loaded back as FAILED rather than pretending it
 * is still running: the bytes are not moving, and a row that claims otherwise is a lie the user
 * cannot act on.
 */
export class ModelTransferJobStore {
  private jobs = new Map<string, ModelTransferJob>();
  private loaded = false;

  constructor(private readonly options: ModelTransferJobStoreOptions) {}

  async load(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    const stored = await this.options.persistence.load();
    for (const value of stored) {
      if (!validJob(value)) continue;
      const job = { ...value };
      if (isModelTransferActive(job)) {
        job.phase = "failed";
        job.error = "Interrupted when the app closed";
      }
      this.jobs.set(job.id, job);
    }
    this.publish();
  }

  list(): ModelTransferJob[] {
    return [...this.jobs.values()];
  }

  /** The job moving this model to this peer, if one is live. */
  activeFor(
    peerDeviceId: string,
    modelId?: string,
  ): ModelTransferJob | undefined {
    return this.list().find(
      (job) =>
        job.peerDeviceId === peerDeviceId &&
        isModelTransferActive(job) &&
        (modelId === undefined || job.modelId === modelId),
    );
  }

  start(input: {
    direction: ModelTransferJob["direction"];
    peerDeviceId: string;
    peerName?: string;
    peerPlatform?: DevicePlatform;
    modelId: string;
    requestedModelId?: string;
    modelName: string;
    fileCount: number;
    bytesTotal: number;
    packageId?: string;
  }): ModelTransferJob {
    const at = this.now();
    const job: ModelTransferJob = {
      ...input,
      id: this.options.generateId(),
      bytesTransferred: 0,
      phase: "preparing",
      startedAt: at,
      updatedAt: at,
      requestIds: [],
    };
    this.jobs.set(job.id, job);
    this.publish();
    return job;
  }

  update(
    jobId: string,
    change: Partial<
      Pick<
        ModelTransferJob,
        | "phase"
        | "bytesTransferred"
        | "bytesTotal"
        | "error"
        | "packageId"
        | "modelName"
        | "fileCount"
      >
    > & { requestId?: string },
  ): ModelTransferJob | undefined {
    const existing = this.jobs.get(jobId);
    if (!existing) return undefined;
    // A finished job does not come back to life on a late progress event from its own transport.
    if (!isModelTransferActive(existing) && change.phase === undefined) {
      return existing;
    }
    const { requestId, ...fields } = change;
    const at = this.now();
    const beginsTransfer =
      change.phase === "transferring" &&
      existing.transferStartedAt === undefined;
    const job: ModelTransferJob = {
      ...existing,
      ...fields,
      ...(beginsTransfer
        ? {
            transferStartedAt: at,
            transferStartedBytes:
              change.bytesTransferred ?? existing.bytesTransferred,
          }
        : {}),
      requestIds:
        requestId && !existing.requestIds.includes(requestId)
          ? [...existing.requestIds, requestId]
          : existing.requestIds,
      updatedAt: at,
    };
    this.jobs.set(jobId, job);
    this.trim();
    this.publish();
    return job;
  }

  dismiss(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job || isModelTransferActive(job)) return;
    this.jobs.delete(jobId);
    this.publish();
  }

  private trim(): void {
    const limit = this.options.historyLimit ?? DEFAULT_HISTORY_LIMIT;
    const finished = this.list()
      .filter((job) => !isModelTransferActive(job))
      .sort((a, b) => a.updatedAt - b.updatedAt);
    for (const job of finished.slice(0, Math.max(0, finished.length - limit))) {
      this.jobs.delete(job.id);
    }
  }

  private publish(): void {
    const jobs = this.list();
    this.options.onChanged?.(jobs);
    void this.options.persistence.save(jobs);
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }
}
