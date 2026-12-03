import type { SyncControlAction } from "./control-center";
import { createSharedFileDescriptor } from "./transfer";
import type { SharedFileDescriptor } from "./transfer";

import {
  admitAmbientDirectoryCandidate,
  ambientDirectoryContentKey,
  ambientDirectorySourceKey,
  sourceActions,
  sourceCopy,
  validSeenRecord,
} from "./ambient-directory-rules";

export {
  admitAmbientDirectoryCandidate,
  ambientDirectoryContentKey,
  ambientDirectorySourceKey,
} from "./ambient-directory-rules";

export type AmbientDirectorySourceKind = Extract<
  SharedFileDescriptor["kind"],
  "screenshot" | "download"
>;

export type AmbientDirectoryScanReason =
  "start" | "foreground" | "manual" | "watch";

export type AmbientDirectorySourceState =
  "unsupported" | "unconfigured" | "idle" | "scanning" | "failed";

export interface AmbientDirectoryCandidate<TValue> {
  /**
   * Stable identity inside the selected directory, such as a relative path or
   * platform document identifier. The shared owner combines this with the
   * factual size and modification time before deduping.
   */
  sourceId: string;
  name: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  /**
   * When this directory entry arrived on this device.
   *
   * A copied or downloaded file can preserve an old modification date. Hosts that can observe the
   * local entry change supply this separately so the opt-in watermark still recognises it as new.
   */
  arrivalAt?: number;
  modifiedAt: number;
  value: TValue;
  width?: number;
  height?: number;
  durationSeconds?: number;
  metadataJson?: string;
}

export interface AmbientDirectorySeenRecord {
  sourceKey: string;
  syncId: string;
  ingestedAt: number;
}

/**
 * How THIS host gets at the folder, in the user's words.
 *
 * A folder grant is the assumption everywhere else, and where it holds none of this is needed. But
 * Android cannot grant the Download directory at all, so there the same source is read through a
 * media permission: no picker appears, and a button that says "Choose folder" is a lie - the user
 * taps it, no folder is ever chosen, and the source silently reports itself configured.
 *
 * So access is DATA the adapter reports, not a platform check in the UI, and the words follow it.
 */
export interface AmbientDirectoryAccessCopy {
  /** What the configure action is about to ask for. Defaults to choosing a folder. */
  configureLabel?: string;
  /** What is watched once access is held. */
  description?: string;
  /** What this access CANNOT see, said plainly rather than appearing to share everything. */
  limitation?: string;
  /** A further grant that removes that limitation, when the host can ask for one. */
  upgrade?: { label: string; description?: string };
}

export interface AmbientDirectorySourceAdapter<TGrant, TValue, TStaged> {
  supported: boolean;
  loadGrant(): Promise<TGrant | undefined>;
  saveGrant(grant: TGrant): Promise<void>;
  clearGrant(): Promise<void>;
  authorize(): Promise<TGrant | undefined>;
  /** Read on every snapshot, because a grant the user just gave changes what these words should say. */
  access?(): AmbientDirectoryAccessCopy | undefined;
  /** Ask for the wider access named in `access().upgrade`. */
  upgrade?(): Promise<void>;
  enumerate(
    grant: TGrant,
  ): Promise<readonly AmbientDirectoryCandidate<TValue>[]>;
  stage(
    grant: TGrant,
    candidate: AmbientDirectoryCandidate<TValue>,
  ): Promise<TStaged>;
  observe?(
    grant: TGrant,
    onChanged: () => void,
  ): (() => void) | Promise<() => void>;
  unsupportedIssue?: string;
}

export interface AmbientDirectorySeenPersistence {
  load(): Promise<unknown[]>;
  save(records: readonly AmbientDirectorySeenRecord[]): Promise<void>;
  /**
   * The moment sharing was turned on, if this host can remember one.
   *
   * Per-file records alone cannot express "everything before now is old news" on a folder with
   * thousands of files in it: the history is capped, so the oldest records fall off the end and the
   * files they stood for come back as new. A watermark is one number and cannot be evicted, so a
   * folder with ten years of downloads in it stays quiet.
   */
  loadWatermark?(): Promise<number | undefined>;
  saveWatermark?(value: number): Promise<void>;
}

export interface AmbientDirectorySourceSnapshot {
  kind: AmbientDirectorySourceKind;
  state: AmbientDirectorySourceState;
  supported: boolean;
  configured: boolean;
  lastScanReason?: AmbientDirectoryScanReason;
  lastScannedAt?: number;
  /**
   * A problem with the SOURCE itself: no access, or the folder could not be read. Never a single
   * file's problem - one unusable file is counted in `skipped`, because a source that reports itself
   * broken because of one empty download reads as broken when it is working.
   */
  issue?: string;
  /** Items the last scan could not take, so the count is visible without pretending the source failed. */
  skipped?: number;
  copy: {
    title: "Downloads folder" | "Screenshots folder";
    description: string;
    /** What the access this host holds cannot see. Shown once configured, so it is never a surprise. */
    limitation?: string;
  };
  actions: {
    /** The label follows the access the host reports: a folder to pick, or a permission to give. */
    configure: SyncControlAction & { label: string };
    rescan: SyncControlAction & { label: "Scan now" };
    remove: SyncControlAction & { label: "Stop watching" };
    /** Present only where the host has wider access to offer. */
    upgrade?: SyncControlAction & { label: string };
  };
}

export interface AmbientDirectorySourceOptions<TGrant, TValue, TStaged> {
  kind: AmbientDirectorySourceKind;
  adapter: AmbientDirectorySourceAdapter<TGrant, TValue, TStaged>;
  persistence: AmbientDirectorySeenPersistence;
  generateId(): string;
  ingest(descriptor: SharedFileDescriptor, staged: TStaged): Promise<void>;
  onChanged?(snapshot: AmbientDirectorySourceSnapshot): void;
  now?: () => number;
  completedFileSettleMs?: number;
  historyLimit?: number;
}

const DEFAULT_COMPLETED_FILE_SETTLE_MS = 1_000;
const DEFAULT_AMBIENT_DIRECTORY_HISTORY_LIMIT = 2_000;
// Filesystem entry times are not a wall clock. Linux ctime and Android MediaStore timestamps can be
// rounded behind Date.now() even when the entry was created immediately after the opt-in baseline.
// Baseline source keys still reject files that were already present; this tolerance only prevents a
// genuinely new, previously unseen identity from being lost at that timestamp boundary.
const AMBIENT_DIRECTORY_TIMESTAMP_TOLERANCE_MS = 2_000;

export class AmbientDirectorySource<TGrant, TValue, TStaged> {
  private readonly now: () => number;
  private readonly completedFileSettleMs: number;
  private readonly historyLimit: number;
  private grant?: TGrant;
  private state: AmbientDirectorySourceState;
  private issue?: string;
  /** Items the last scan could not take. Reset when a scan starts, so it describes that scan. */
  private skipped = 0;
  /** Content keys of files this device received FROM the mesh, which must never be shared back. */
  private readonly fromMesh = new Set<string>();
  private lastScanReason?: AmbientDirectoryScanReason;
  private lastScannedAt?: number;
  private seen = new Map<string, AmbientDirectorySeenRecord>();
  /** Nothing modified at or before this moment is an arrival. Set when watching starts. */
  private since?: number;
  /** True only between drawing the opt-in line and the first scan after it. See timestampTolerance. */
  private atOptInBoundary = false;
  private initialized = false;
  private scanPromise?: Promise<AmbientDirectorySourceSnapshot>;
  private queuedReason?: AmbientDirectoryScanReason;
  private stopObserving?: () => void;
  private settleTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly options: AmbientDirectorySourceOptions<
      TGrant,
      TValue,
      TStaged
    >,
  ) {
    this.now = options.now ?? Date.now;
    this.completedFileSettleMs =
      options.completedFileSettleMs ?? DEFAULT_COMPLETED_FILE_SETTLE_MS;
    this.historyLimit =
      options.historyLimit ?? DEFAULT_AMBIENT_DIRECTORY_HISTORY_LIMIT;
    this.state = options.adapter.supported ? "unconfigured" : "unsupported";
  }

  snapshot(): AmbientDirectorySourceSnapshot {
    const access = this.options.adapter.access?.();
    const availability = {
      supported: this.options.adapter.supported,
      configured: this.grant !== undefined,
      busy: this.state === "scanning",
      upgradable: this.options.adapter.upgrade !== undefined,
    };
    return {
      kind: this.options.kind,
      state: this.state,
      supported: availability.supported,
      configured: availability.configured,
      lastScanReason: this.lastScanReason,
      lastScannedAt: this.lastScannedAt,
      issue: this.issue,
      skipped: this.skipped > 0 ? this.skipped : undefined,
      copy: sourceCopy(this.options.kind, access),
      actions: sourceActions(availability, access),
    };
  }

  /**
   * Take the wider access the host offered, then look again with it.
   *
   * The scan matters: the whole point of asking is that the folder holds files the narrower access
   * could not see, and they should appear without the user hunting for a Scan now button.
   */
  async upgrade(): Promise<AmbientDirectorySourceSnapshot> {
    if (!this.options.adapter.upgrade) return this.snapshot();
    await this.options.adapter.upgrade();
    if (!this.grant) return this.publish();
    // Files that were invisible a moment ago are not new arrivals, so they are baselined, not shared.
    return this.baseline(this.grant);
  }

  async start(): Promise<AmbientDirectorySourceSnapshot> {
    if (this.initialized) return this.snapshot();
    this.initialized = true;
    if (!this.options.adapter.supported) {
      this.issue =
        this.options.adapter.unsupportedIssue ??
        "This device does not provide a selectable folder source.";
      return this.publish();
    }
    const loaded = await this.options.persistence.load();
    this.seen = new Map(
      loaded
        .filter(validSeenRecord)
        .map((record) => [record.sourceKey, { ...record }]),
    );
    const watermark = await this.options.persistence.loadWatermark?.();
    this.since =
      typeof watermark === "number" &&
      Number.isFinite(watermark) &&
      watermark > 0
        ? watermark
        : undefined;
    this.grant = await this.options.adapter.loadGrant();
    if (!this.grant) {
      this.state = "unconfigured";
      this.issue = undefined;
      return this.publish();
    }
    await this.bindObserver();
    // A persisted grant can predate watermark support. Treat that first launch as the original
    // opt-in boundary: files already in the folder are a baseline, not new arrivals. Without this
    // migration, adding durable watermark support to a configured host sends the folder's full
    // history once before it ever gets a chance to save the line.
    if (
      this.options.persistence.saveWatermark &&
      this.since === undefined
    ) {
      return this.baseline(this.grant);
    }
    return this.scan("start");
  }

  async configure(): Promise<AmbientDirectorySourceSnapshot> {
    if (!this.options.adapter.supported) return this.snapshot();
    const grant = await this.options.adapter.authorize();
    if (!grant) return this.snapshot();
    await this.options.adapter.saveGrant(grant);
    this.grant = grant;
    this.issue = undefined;
    this.state = "idle";
    await this.bindObserver();
    return this.baseline(grant);
  }

  async remove(): Promise<AmbientDirectorySourceSnapshot> {
    this.clearObserver();
    await this.options.adapter.clearGrant();
    this.grant = undefined;
    this.issue = undefined;
    this.since = undefined;
    this.state = this.options.adapter.supported
      ? "unconfigured"
      : "unsupported";
    return this.publish();
  }

  foreground(): Promise<AmbientDirectorySourceSnapshot> {
    return this.scan("foreground");
  }

  rescan(): Promise<AmbientDirectorySourceSnapshot> {
    return this.scan("manual");
  }

  /** A new sharing choice starts at this moment, without revisiting files from the old choice. */
  async beginFromNow(): Promise<AmbientDirectorySourceSnapshot> {
    if (!this.grant) return this.snapshot();
    this.since = this.now();
    this.atOptInBoundary = false;
    await this.options.persistence.saveWatermark?.(this.since);
    return this.publish();
  }

  async scan(
    reason: AmbientDirectoryScanReason,
  ): Promise<AmbientDirectorySourceSnapshot> {
    if (!this.grant || !this.options.adapter.supported) {
      return this.snapshot();
    }
    if (this.scanPromise) {
      this.queuedReason = reason;
      return this.scanPromise;
    }
    this.scanPromise = this.drainScans(reason).finally(() => {
      this.scanPromise = undefined;
    });
    return this.scanPromise;
  }

  private async drainScans(
    reason: AmbientDirectoryScanReason,
  ): Promise<AmbientDirectorySourceSnapshot> {
    let nextReason: AmbientDirectoryScanReason | undefined = reason;
    let snapshot = this.snapshot();
    while (nextReason) {
      const currentReason = nextReason;
      this.queuedReason = undefined;
      snapshot = await this.performScan(currentReason);
      nextReason = this.queuedReason;
    }
    return snapshot;
  }

  stop(): void {
    this.clearObserver();
  }

  /**
   * A file this device received from a paired device.
   *
   * Told to the source rather than inferred, because only the host knows a file came off the mesh.
   * From then on a watcher that meets the same name and size treats it as already handled, so saving
   * a received file into a watched folder cannot bounce it back to the device that sent it.
   */
  noteReceivedFromMesh(file: { name: string; fileSize: number }): void {
    this.fromMesh.add(ambientDirectoryContentKey(file));
  }

  private async performScan(
    reason: AmbientDirectoryScanReason,
  ): Promise<AmbientDirectorySourceSnapshot> {
    const grant = this.grant;
    if (!grant) return this.snapshot();
    this.state = "scanning";
    this.issue = undefined;
    this.skipped = 0;
    this.lastScanReason = reason;
    this.publish();
    try {
      const candidates = await this.options.adapter.enumerate(grant);
      let retryAt: number | undefined;
      for (const candidate of candidates) {
        if (!admitAmbientDirectoryCandidate(this.options.kind, candidate)) {
          continue;
        }
        // Already there when watching started: not an arrival, and not remembered file by file.
        const arrivalAt = candidate.arrivalAt ?? candidate.modifiedAt;
        if (
          this.since !== undefined &&
          arrivalAt < this.since - this.timestampTolerance()
        ) {
          continue;
        }
        const stableAt = candidate.modifiedAt + this.completedFileSettleMs;
        if (stableAt > this.now()) {
          retryAt = Math.min(retryAt ?? stableAt, stableAt);
          continue;
        }
        const sourceKey = ambientDirectorySourceKey({
          kind: this.options.kind,
          sourceId: candidate.sourceId,
          fileSize: candidate.fileSize,
          modifiedAt: Math.max(candidate.modifiedAt, arrivalAt),
        });
        if (this.seen.has(sourceKey)) continue;
        // Arrived from the mesh: this device is not its origin, so sharing it back would return a
        // file to the device that sent it as though it were new.
        if (this.fromMesh.has(ambientDirectoryContentKey(candidate))) continue;
        // One unusable item does not fail the folder. An empty download, or one over the size limit,
        // used to throw out of this loop: every remaining item went un-ingested and the source showed
        // that single file's message as its own problem until the next successful scan.
        try {
          const syncId = this.options.generateId();
          // Described before it is staged: a candidate a peer could never read is not worth copying
          // to disk, and the throw lands in the same place as every other unusable item.
          const descriptor = createSharedFileDescriptor({
            syncId,
            kind: this.options.kind,
            name: candidate.name,
            mimeType: candidate.mimeType,
            fileSize: candidate.fileSize,
            createdAt: candidate.createdAt,
            width: candidate.width,
            height: candidate.height,
            durationSeconds: candidate.durationSeconds,
            metadataJson: candidate.metadataJson,
          });
          if (!descriptor) throw new Error(`cannot describe ${candidate.name}`);
          const staged = await this.options.adapter.stage(grant, candidate);
          await this.options.ingest(descriptor, staged);
          this.seen.set(sourceKey, {
            sourceKey,
            syncId,
            ingestedAt: this.now(),
          });
          await this.persistSeen();
        } catch {
          // Not marked as seen: a file that is unusable today because it is still being written, or
          // was replaced, becomes usable later and this retries it on the next scan.
          this.skipped += 1;
        }
      }
      this.lastScannedAt = this.now();
      this.state = "idle";
      // The boundary has been crossed once. From here the line is settled, and anything older than it
      // is history rather than a rounding artefact.
      this.atOptInBoundary = false;
      if (retryAt !== undefined) this.scheduleSettleScan(retryAt);
      return this.publish();
    } catch (error) {
      this.state = "failed";
      this.issue =
        error instanceof Error ? error.message : "Could not scan this folder.";
      return this.publish();
    }
  }

  /**
   * How far behind the line a file may be stamped and still count as an arrival.
   *
   * Only at the opt-in boundary. The tolerance exists because a file created moments AFTER the user
   * turned sharing on can be stamped a little before it - Linux ctime and Android MediaStore round
   * behind Date.now() - and the baseline's own source keys are what stop it re-taking files that were
   * genuinely already there.
   *
   * Those keys are bounded and evict; the watermark is one number and does not. So on a later launch
   * the tolerance would be the ONLY gate, and it would hand back every file stamped within two
   * seconds of the line, every time the app opened. A file that old is history, not a rounding
   * artefact: past the boundary the line is exact.
   */
  private timestampTolerance(): number {
    return this.atOptInBoundary ? AMBIENT_DIRECTORY_TIMESTAMP_TOLERANCE_MS : 0;
  }

  private async baseline(
    grant: TGrant,
  ): Promise<AmbientDirectorySourceSnapshot> {
    this.state = "scanning";
    this.issue = undefined;
    this.skipped = 0;
    this.lastScanReason = "manual";
    this.publish();
    try {
      const candidates = await this.options.adapter.enumerate(grant);
      const ingestedAt = this.now();
      for (const candidate of candidates) {
        if (!admitAmbientDirectoryCandidate(this.options.kind, candidate)) {
          continue;
        }
        // Keep the recent identities even when a durable watermark exists. Filesystem timestamps can
        // have finer precision than the millisecond watermark, so a file enumerated while the line is
        // drawn can otherwise appear a fraction newer on the first scan and be sent as an arrival.
        // The watermark still protects older identities after this bounded recent set is evicted.
        const sourceKey = ambientDirectorySourceKey({
          kind: this.options.kind,
          sourceId: candidate.sourceId,
          fileSize: candidate.fileSize,
          modifiedAt: Math.max(
            candidate.modifiedAt,
            candidate.arrivalAt ?? candidate.modifiedAt,
          ),
        });
        if (!this.seen.has(sourceKey)) {
          this.seen.set(sourceKey, {
            sourceKey,
            syncId: this.options.generateId(),
            ingestedAt,
          });
        }
      }
      // Only if watching is starting fresh. Widening access later must not move the line forward:
      // a file saved after the user turned sharing on is an arrival even if the system was not
      // showing it to us yet, and moving the watermark would quietly drop it.
      if (this.options.persistence.saveWatermark && this.since === undefined) {
        // This moment, not the newest file's time: a file stamped in the future would otherwise
        // silence every genuine arrival until that time passed.
        this.since = ingestedAt;
        await this.options.persistence.saveWatermark(this.since);
        // The next scan is the one that races the line, and the only one allowed the tolerance.
        this.atOptInBoundary = true;
      }
      await this.persistSeen();
      this.lastScannedAt = ingestedAt;
      this.state = "idle";
      return this.publish();
    } catch (error) {
      this.state = "failed";
      this.issue =
        error instanceof Error ? error.message : "Could not scan this folder.";
      return this.publish();
    }
  }

  private async bindObserver(): Promise<void> {
    this.clearObserver();
    if (!this.grant || !this.options.adapter.observe) return;
    this.stopObserving = await this.options.adapter.observe(this.grant, () => {
      void this.scan("watch");
    });
  }

  private clearObserver(): void {
    this.stopObserving?.();
    this.stopObserving = undefined;
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = undefined;
  }

  private scheduleSettleScan(stableAt: number): void {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(
      () => {
        this.settleTimer = undefined;
        void this.scan("watch");
      },
      Math.max(0, stableAt - this.now()),
    );
  }

  private async persistSeen(): Promise<void> {
    const records = [...this.seen.values()]
      .sort((a, b) => b.ingestedAt - a.ingestedAt)
      .slice(0, this.historyLimit);
    this.seen = new Map(records.map((record) => [record.sourceKey, record]));
    await this.options.persistence.save(records);
  }

  private publish(): AmbientDirectorySourceSnapshot {
    const snapshot = this.snapshot();
    this.options.onChanged?.(snapshot);
    return snapshot;
  }
}
