import { KeyedSerialQueue } from "./keyed-serial-queue";
import type { FileTransferStatus } from "./transfer";

type MaybePromise<T> = T | Promise<T>;

export interface ControlledFileDescriptor {
  syncId: string;
}

export interface StagedControlledFile<
  TMetadata extends ControlledFileDescriptor,
  TStaged,
> {
  metadata: TMetadata;
  value: TStaged;
}

export interface ControlledFileSyncAdapter<
  TControl extends ControlledFileDescriptor,
  TMetadata extends ControlledFileDescriptor,
  TStaged,
  TExisting,
> {
  getRecord(syncId: string): MaybePromise<TExisting | undefined>;
  updateRecord(existing: TExisting, control: TControl): MaybePromise<void>;
  deleteRecord(syncId: string): MaybePromise<void>;
  dependencyReady(control: TControl): MaybePromise<boolean>;
  readStaged(
    syncId: string,
  ): MaybePromise<StagedControlledFile<TMetadata, TStaged> | undefined>;
  deleteStaged(syncId: string): MaybePromise<void>;
  importRecord(input: {
    control: TControl;
    metadata: TMetadata;
    staged: TStaged;
  }): MaybePromise<void>;
  /**
   * The cheap lookup before an arriving record becomes anything: does this device already hold the
   * same CONTENT under another record id? The record id is exactly what identity churn re-mints, so
   * a lookup keyed only on it cannot see an echo of a file coming home. Optional - a host that
   * cannot answer cheaply behaves exactly as before.
   */
  findDuplicateContent?(control: TControl): MaybePromise<TExisting | undefined>;
}

/**
 * Told where a file got to, every time this owner decides.
 *
 * The reason this exists: the states below were computed correctly and then thrown away. `controls`
 * and `tombstones` are in-memory, and the result was returned to whoever happened to call - so a
 * control that had arrived while its bytes had not was known to this object and to nothing else.
 * Restart the app and the fact that a file was expected at all was gone, which is why a transfer
 * that never completed left no trace and no loader to show for it.
 *
 * A port, not a store: this owner still decides, and the host still persists. Optional, so an
 * existing caller keeps working untouched.
 */
export interface ControlledFileSyncObserver<
  TControl extends ControlledFileDescriptor,
> {
  settled(
    syncId: string,
    result: ControlledFileSyncResult,
    control: TControl | undefined,
  ): void;
}

/**
 * Why this owner decided what it decided, named at the moment it happens.
 *
 * Every branch below that calls `deleteStaged` destroys bytes the receiver has already accepted,
 * verified against the sender's checksum, and written to disk. Not one of them said so. The
 * consequence was a class of bug that cannot be investigated: the transfer log reads
 * `settled … completed`, the staging directory is empty, the file is nowhere, and no line anywhere
 * connects the three. Two platforms lost the same generated image that way and both reported success.
 *
 * `reason` is the branch, and `detail` is whatever makes it actionable - which fields disagreed, what
 * the existing record pointed at. A trace that only says "discarded" would repeat the original fault.
 */
export interface ControlledFileSyncTrace {
  syncId: string;
  result: ControlledFileSyncResult;
  reason:
    | "tombstoned"
    | "metadata_mismatch"
    /** A record already existed, so the arriving bytes were dropped rather than imported. */
    | "record_already_present"
    /** This device already holds identical content under another record, so nothing was imported.
     *  The branch that stops an echoed file from becoming "name (1a2b3c4d).ext" forever. */
    | "duplicate_content"
    | "control_missing"
    /** A control IS recorded and could not be read, so the file waits on something already present. */
    | "unparsable_control"
    | "bytes_missing"
    | "dependency_missing"
    | "superseded_during_import"
    /** The host could not write the file. The bytes are still staged; the caller sees the throw. */
    | "import_failed"
    /** Imported although the description had moved on. The control wins; the bytes are kept. */
    | "imported_with_drift"
    | "imported";
  /** Named so the reason can be acted on. Never the file's contents. */
  detail?: Record<string, unknown>;
  /** Whether this decision deleted staged bytes. The line that matters when a file vanishes. */
  deletedStaged: boolean;
}

/**
 * Did this decision LOSE something the user had?
 *
 * One rule, here, because both hosts and both subsystems ask it and they must agree. Deleting staged
 * bytes is ordinary on the way to an import - that is how the staging area is cleared - so the
 * question is not "were bytes deleted" but "were bytes deleted INSTEAD of being kept". A host reads
 * this to decide whether the line it writes is a warning or a note; nothing else may decide it.
 */
export function isDestructiveFileDecision(
  event: ControlledFileSyncTrace,
): boolean {
  return event.deletedStaged && event.result !== "imported";
}

/**
 * What the host's durable log knows about controls, asked at the moment it is needed.
 *
 * One port rather than two loose callbacks, because both questions have the same single answer - the
 * log - and a host that wired only one of them would fix half of the same bug. `controls` below is a
 * CACHE: it is written ONLY by an op that APPLIES, so an op already in the host's log leaves the map
 * empty, and the peer cannot help - it re-announces the same op, the receiver discards it by opId as
 * already-seen, and the file waits on a control the device has had all along. Observed on Android:
 * the bytes and the control were both present and the image stayed a spinner until a restart.
 */
export interface DurableControlLog {
  /**
   * The recorded control fields for one file, or undefined when the log holds none.
   *
   * Raw fields rather than a parsed control so `parseControl` stays the ONLY parser; a host that read
   * the log and parsed it too would be the second source this exists to remove.
   */
  fields(syncId: string): MaybePromise<Record<string, unknown> | undefined>;
  /**
   * Files this device is still WAITING for - announced, or held behind a dependency, and not settled.
   *
   * Without it a retry can only revisit what this process happened to apply, which is nothing at all
   * after a restart: the file whose owning message arrives later is then never picked up, because the
   * cache that `retryWhere` walks is empty. Kept deliberately narrow - the unsettled rows the host
   * already persists, not every record in the log - so a retry stays cheap enough to run on every
   * arriving message.
   */
  pendingSyncIds?(): MaybePromise<readonly string[]>;
}

/**
 * The durable log for ONE kind of record, as any host can answer it.
 *
 * `fields` is the recorded control; `entityIds` is which records the log holds for this kind. Plain
 * reads with no policy in them - the rule that turns them into "what am I still waiting for" lives in
 * `durableControlLog` below, once, so no host writes it again.
 */
export interface EntityControlLog {
  fields(syncId: string): MaybePromise<Record<string, unknown> | undefined>;
  entityIds(): MaybePromise<readonly string[]>;
}

/**
 * Build the `DurableControlLog` a coordinator wants, from the log plus "what do I already hold".
 *
 * ONE implementation for every host and every kind. All four coordinators - shared files and
 * knowledge documents, on the phone and on the Mac - need the same two answers and differ in exactly
 * one way: where the record of what they imported lives (an in-memory store on one, a SQL index on
 * another). Written per host it drifted immediately: one filtered the log itself, another passed a
 * `pendingSyncIds` that its injected object never had, so its retry silently returned nothing at all
 * and only half the restart bug was fixed.
 *
 * Both inputs are read at CALL time, never captured: the log is injected after the coordinator is
 * built, and the held set changes on every import.
 *
 * Cost, stated plainly because this runs per arriving message: `entityIds()` walks the log for this
 * kind. That is the price of an answer that survives a restart - the alternative is a cache, which is
 * empty after one and is the reason this exists. The held-set read is skipped entirely when the log
 * holds nothing for the kind.
 */
export function durableControlLog(
  entityLog: () => EntityControlLog | undefined,
  heldSyncIds: () => MaybePromise<Iterable<string>>,
): DurableControlLog {
  return {
    fields: (syncId) => entityLog()?.fields(syncId),
    pendingSyncIds: async () => {
      const log = entityLog();
      if (!log) return [];
      const announced = await log.entityIds();
      if (announced.length === 0) return [];
      const held = new Set(await heldSyncIds());
      return announced.filter((syncId) => !held.has(syncId));
    },
  };
}

export interface ControlledFileSyncOptions<
  TControl extends ControlledFileDescriptor,
  TMetadata extends ControlledFileDescriptor,
  TStaged,
  TExisting,
> {
  adapter: ControlledFileSyncAdapter<TControl, TMetadata, TStaged, TExisting>;
  parseControl(
    syncId: string,
    fields: Record<string, unknown>,
  ): TControl | null;
  /**
   * The durable log, for the two questions this owner cannot answer from memory.
   *
   * Optional: a host that does not supply it behaves exactly as before.
   */
  durableControls?: DurableControlLog;
  metadataMatchesControl(metadata: TMetadata, control: TControl): boolean;
  /**
   * WHICH fields disagreed, when the caller can say. Only ever read to explain a discard.
   *
   * Separate from `metadataMatchesControl` so the verdict stays one line and the explanation cannot
   * change it: a describer that throws or returns nothing still discards exactly as before.
   */
  describeMismatch?(
    metadata: TMetadata,
    control: TControl,
  ): readonly string[];
  /**
   * Differences this owner is RIGHT to ignore, named so they are still visible.
   *
   * A file may be re-described after its bytes are already moving. That is not a fault and must not
   * stop the import - but it is worth a line, because the same shape once destroyed the file.
   */
  noteToleratedDifference?(
    metadata: TMetadata,
    control: TControl,
  ): readonly string[] | undefined;
  observer?: ControlledFileSyncObserver<TControl>;
  /** Where the reasons go. Absent means silent, which is how this behaved before. */
  trace?(event: ControlledFileSyncTrace): void;
}

/**
 * Where a receiving file IS, in the vocabulary every other transfer already uses.
 *
 * Pure, and here rather than in a host, because "control arrived, bytes have not" is the loading
 * state the user sees - and two hosts deciding that separately is how one platform shows a spinner
 * and the other shows nothing at all.
 *
 * `null` means there is no row to write: nothing is known about the file yet, or the caller handed
 * over something this owner does not govern.
 */
export function controlledFileSyncStatus(
  result: ControlledFileSyncResult,
): FileTransferStatus | "remove" | null {
  switch (result) {
    // The control names the file, its size and its kind, and the bytes are still coming. This is
    // exactly what a placeholder is drawn from, and it must survive a restart to be worth anything.
    case "waiting_for_file":
      return "offering";
    // Held behind something else - the conversation it belongs to has not arrived yet. Still owed.
    case "waiting_for_dependency":
      return "queued";
    case "imported":
    case "updated":
      return "completed";
    case "deleted":
    case "discarded":
      return "remove";
    // Nothing is known about the file yet, so there is nothing honest to show for it.
    case "waiting_for_control":
    case "ignored":
      return null;
  }
}

export type ControlledFileSyncResult =
  | "ignored"
  | "waiting_for_control"
  | "waiting_for_file"
  | "waiting_for_dependency"
  | "imported"
  | "updated"
  | "deleted"
  | "discarded";

/**
 * Platform-neutral ordering state machine for a StateSync control plus verified file bytes.
 *
 * Hosts retain filesystem staging, dependency lookups, durable import, and local deletion. This
 * owner serializes one stable id, handles either arrival order, and re-reads winning state after
 * every slow host operation so a tombstone or newer put cannot be overwritten by stale work.
 */
export class ControlledFileSync<
  TControl extends ControlledFileDescriptor,
  TMetadata extends ControlledFileDescriptor,
  TStaged,
  TExisting,
> {
  private readonly controls = new Map<string, TControl>();
  private readonly tombstones = new Set<string>();
  private readonly queues = new KeyedSerialQueue<string>();

  constructor(
    private readonly options: ControlledFileSyncOptions<
      TControl,
      TMetadata,
      TStaged,
      TExisting
    >,
  ) {}

  applyControlPut(
    syncId: string,
    fields: Record<string, unknown>,
  ): Promise<ControlledFileSyncResult> {
    const control = this.options.parseControl(syncId, fields);
    if (!control) {
      // Was silent. An op that names a file this owner cannot read is indistinguishable from no op at
      // all, and the file then waits forever with nothing to say why.
      return Promise.resolve(
        this.traced(syncId, "ignored", "unparsable_control", false, {
          source: "applied",
        }),
      );
    }
    this.controls.set(syncId, control);
    this.tombstones.delete(syncId);
    return this.enqueue(syncId, () => this.reconcile(syncId));
  }

  applyControlDelete(syncId: string): Promise<ControlledFileSyncResult> {
    this.controls.delete(syncId);
    this.tombstones.add(syncId);
    return this.enqueue(syncId, async () => {
      if (!this.tombstones.has(syncId)) return this.reconcile(syncId);
      const [record, staged] = await Promise.all([
        this.options.adapter.getRecord(syncId),
        this.options.adapter.readStaged(syncId),
      ]);
      if (!this.tombstones.has(syncId)) return this.reconcile(syncId);

      // State Sync replays durable winners when the app starts. Most tombstones
      // have already been applied, so repeating their database and filesystem
      // deletes adds startup work and one alarming log line per old file. The
      // absence of both accepted and staged data is the durable result: there
      // is nothing left for this tombstone to do.
      if (!record && !staged) return "deleted";

      if (record) await this.options.adapter.deleteRecord(syncId);
      if (staged) await this.options.adapter.deleteStaged(syncId);
      // The loudest of the lot: this deletes the file the user already HAS, on the sender's word.
      // A peer that tombstones a record it should have kept takes the local copy with it, and the
      // only difference from "it never arrived" is this line.
      return this.traced(syncId, "deleted", "tombstoned", Boolean(staged), {
        onPeerRequest: true,
      });
    });
  }

  staged(metadata: TMetadata): Promise<ControlledFileSyncResult> {
    return this.enqueue(metadata.syncId, async () => {
      if (this.tombstones.has(metadata.syncId)) {
        await this.options.adapter.deleteStaged(metadata.syncId);
        return this.traced(metadata.syncId, "discarded", "tombstoned", true);
      }
      const control = await this.currentControl(metadata.syncId);
      if (!control) {
        // The bytes are HERE and no record names them yet. Kept, deliberately: the control usually
        // follows, and reconcile picks the file up when it does.
        return this.traced(
          metadata.syncId,
          "waiting_for_control",
          "control_missing",
          false,
        );
      }
      if (!this.options.metadataMatchesControl(metadata, control)) {
        await this.options.adapter.deleteStaged(metadata.syncId);
        return this.traced(
          metadata.syncId,
          "discarded",
          "metadata_mismatch",
          true,
          { fields: this.mismatchedFields(metadata, control) },
        );
      }
      return this.reconcile(metadata.syncId);
    });
  }

  /**
   * Reconsider every file this device is still owed, not merely the ones this process has seen.
   *
   * The cache is not the candidate list. A control that was applied in an EARLIER process is durable
   * and invisible here, so filtering `controls` alone made this a no-op after a restart - and this is
   * the path a late-arriving owner (the message a picture belongs to, the project a document belongs
   * to) takes. The host names the files it is still waiting for; their controls are then read through
   * to the log, so the predicate judges what is recorded rather than what happens to be in memory.
   */
  async retryWhere(
    predicate: (control: TControl) => boolean = () => true,
  ): Promise<void> {
    const candidates = new Set(this.controls.keys());
    for (const syncId of await this.pendingSyncIds()) candidates.add(syncId);
    const eligible: string[] = [];
    for (const syncId of candidates) {
      if (this.tombstones.has(syncId)) continue;
      const control = await this.currentControl(syncId);
      if (control && predicate(control)) eligible.push(syncId);
    }
    await Promise.all(
      eligible.map((syncId) =>
        this.enqueue(syncId, () => this.reconcile(syncId)),
      ),
    );
  }

  /** The host's unsettled files, or none when it cannot say. Never allowed to fail a retry. */
  private async pendingSyncIds(): Promise<readonly string[]> {
    const pending = this.options.durableControls?.pendingSyncIds;
    if (!pending) return [];
    try {
      return await pending.call(this.options.durableControls);
    } catch {
      // A host that cannot answer leaves this exactly where it was: the cache alone.
      return [];
    }
  }

  /**
   * The control for this file, from the durable log when this object has not seen one.
   *
   * `controls` is a CACHE, not the answer. It is only ever written by an op that applied, so anything
   * already in the host's log is invisible to it - and because peers decline to resend an op the
   * receiver already holds, nothing re-warms it either. Reading through to the host closes that: the
   * log is the one source, and a restart stops being the only way out.
   *
   * A tombstone still wins, and the durable read is never allowed to resurrect one.
   */
  private async currentControl(syncId: string): Promise<TControl | undefined> {
    if (this.tombstones.has(syncId)) return undefined;
    const remembered = this.controls.get(syncId);
    if (remembered) return remembered;
    const log = this.options.durableControls;
    if (!log) return undefined;
    let fields: Record<string, unknown> | undefined;
    try {
      fields = await log.fields(syncId);
    } catch {
      // A host that cannot answer must not fail the transfer; it just leaves us where we were.
      return undefined;
    }
    if (!fields) return undefined;
    const parsed = this.options.parseControl(syncId, fields);
    if (!parsed) {
      // The log HAS a control and this owner cannot read it. Silent, this is a file that waits for
      // something that is already there - the exact shape of the bug this read exists to fix.
      this.traced(syncId, "ignored", "unparsable_control", false, {
        source: "durable",
      });
      return undefined;
    }
    // Re-checked after the await: a delete may have landed while the host was answering.
    if (this.tombstones.has(syncId)) return undefined;
    this.controls.set(syncId, parsed);
    return parsed;
  }

  private async reconcile(syncId: string): Promise<ControlledFileSyncResult> {
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");

    let control = await this.currentControl(syncId);
    if (!control) return "waiting_for_control";

    const existing = await this.options.adapter.getRecord(syncId);
    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control) return "waiting_for_control";
    if (existing) {
      // The bytes may already be in the gallery while the message that owns them is still crossing
      // the mesh. Updating now would consume the linked control without attaching it anywhere, and
      // `ownerAvailable` would have nothing left to finish. Keep the control pending until its owner
      // exists, exactly as the first import path below does.
      if (!(await this.options.adapter.dependencyReady(control)))
        return this.traced(
          syncId,
          "waiting_for_dependency",
          "dependency_missing",
          false,
        );
      // A record already names this file, so the arriving bytes are treated as a duplicate of what
      // the record points at and dropped. That is right ONLY while the record's own file is really
      // there - otherwise this is the branch that throws away the copy that would have fixed it, and
      // it is traced for exactly that reason.
      await this.options.adapter.updateRecord(existing, control);
      const hadStaged = !!(await this.options.adapter.readStaged(syncId));
      await this.options.adapter.deleteStaged(syncId);
      const latest = await this.currentControl(syncId);
      if (latest && !this.tombstones.has(syncId)) {
        await this.options.adapter.updateRecord(existing, latest);
      }
      // This control now has a durable owner and no staged work. It is not pending. Keeping it in
      // the process cache makes every later owner notification update the same record again. A new
      // PUT will add the control again, and the durable log remains the source for real retries.
      this.controls.delete(syncId);
      return this.traced(syncId, "updated", "record_already_present", hadStaged, {
        droppedArrivingBytes: hadStaged,
      });
    }

    const staged = await this.options.adapter.readStaged(syncId);
    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control)
      return this.traced(syncId, "waiting_for_control", "control_missing", false);
    // Content first, id second: an arriving record whose content this device already holds is the
    // same file wearing a new id, not a new file. Without this, an echoed copy was imported under a
    // collision-renamed path and re-announced - one download became seven records, each re-offered
    // to every peer - and copies with no bytes yet sat as "waiting for file" rows forever.
    const duplicate = await this.options.adapter.findDuplicateContent?.(
      control,
    );
    if (duplicate !== undefined) {
      const hadStaged = !!staged;
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "duplicate_content", hadStaged, {
        droppedArrivingBytes: hadStaged,
      });
    }
    if (!staged)
      return this.traced(syncId, "waiting_for_file", "bytes_missing", false);
    if (!this.options.metadataMatchesControl(staged.metadata, control)) {
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "metadata_mismatch", true, {
        fields: this.mismatchedFields(staged.metadata, control),
        at: "before_dependency",
      });
    }
    if (!(await this.options.adapter.dependencyReady(control)))
      return this.traced(
        syncId,
        "waiting_for_dependency",
        "dependency_missing",
        false,
      );

    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control)
      return this.traced(syncId, "waiting_for_control", "control_missing", false);
    if (!this.options.metadataMatchesControl(staged.metadata, control)) {
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "metadata_mismatch", true, {
        fields: this.mismatchedFields(staged.metadata, control),
        at: "after_dependency",
      });
    }

    try {
      await this.options.adapter.importRecord({
        control,
        metadata: staged.metadata,
        staged: staged.value,
      });
    } catch (cause) {
      // Named before it is re-thrown. A host that cannot move the file into place fails the whole
      // reconcile, and every caller of this path swallows the rejection - so without this line the
      // only evidence is a file that is not there.
      this.traced(syncId, "waiting_for_file", "import_failed", false, {
        error: cause instanceof Error ? cause.message : String(cause),
      });
      throw cause;
    }

    const latest = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (
      !latest ||
      !this.options.metadataMatchesControl(staged.metadata, latest)
    ) {
      // The control changed WHILE the bytes were being imported, so the file just written describes
      // something the sender has since replaced. Traced because it undoes a completed import.
      return this.discard(syncId, "superseded_during_import", {
        fields: latest
          ? this.mismatchedFields(staged.metadata, latest)
          : ["control_removed"],
      });
    }
    const imported = await this.options.adapter.getRecord(syncId);
    if (imported) await this.options.adapter.updateRecord(imported, latest);
    await this.options.adapter.deleteStaged(syncId);
    // The imported record is durable. A later owner notification must not retry it from this
    // process cache; an actual new PUT will put its control back in the cache.
    this.controls.delete(syncId);
    // Kept and named: the description moved on while the bytes were in flight, which is ordinary and
    // is now imported rather than discarded.
    const tolerated = this.toleratedDifference(staged.metadata, latest);
    if (tolerated) {
      return this.traced(syncId, "imported", "imported_with_drift", true, {
        fields: tolerated,
      });
    }
    return this.traced(syncId, "imported", "imported", true);
  }

  private async discard(
    syncId: string,
    reason: ControlledFileSyncTrace["reason"],
    detail?: Record<string, unknown>,
  ): Promise<"discarded"> {
    await this.options.adapter.deleteRecord(syncId);
    await this.options.adapter.deleteStaged(syncId);
    return this.traced(syncId, "discarded", reason, true, detail);
  }

  /**
   * Name the decision, then return it unchanged.
   *
   * Returning the result keeps every call site a single `return`, so a branch cannot be traced and
   * then accidentally answer something else - which is how the two descriptions of one file drifted
   * in the first place.
   */
  private traced<TResult extends ControlledFileSyncResult>(
    syncId: string,
    result: TResult,
    reason: ControlledFileSyncTrace["reason"],
    deletedStaged: boolean,
    detail?: Record<string, unknown>,
  ): TResult {
    const trace = this.options.trace;
    if (trace) {
      try {
        trace({
          syncId,
          result,
          reason,
          deletedStaged,
          ...(detail ? { detail } : {}),
        });
      } catch {
        // Explaining the transfer must never be able to break it.
      }
    }
    return result;
  }

  /** Differences that were ignored on purpose, when the caller names any. Never throws. */
  private toleratedDifference(
    metadata: TMetadata,
    control: TControl,
  ): readonly string[] | undefined {
    try {
      const fields = this.options.noteToleratedDifference?.(metadata, control);
      return fields && fields.length > 0 ? fields : undefined;
    } catch {
      return undefined;
    }
  }

  /** The mismatched field names, when the caller supplied a describer. Never throws. */
  private mismatchedFields(
    metadata: TMetadata,
    control: TControl,
  ): readonly string[] {
    try {
      return this.options.describeMismatch?.(metadata, control) ?? ["unknown"];
    } catch {
      return ["unknown"];
    }
  }

  /**
   * Every decision this owner makes leaves through here, so the observer cannot miss one.
   *
   * Reporting at each call site instead would mean four places to remember, and the one that got
   * forgotten would be a file that silently never appeared - the failure this whole change exists
   * to stop. An observer that throws is not allowed to break the transfer it is describing.
   */
  private enqueue<T>(syncId: string, task: () => Promise<T>): Promise<T> {
    return this.queues.run(syncId, async () => {
      const outcome = await task();
      const observer = this.options.observer;
      if (observer) {
        try {
          observer.settled(
            syncId,
            outcome as unknown as ControlledFileSyncResult,
            this.controls.get(syncId),
          );
        } catch {
          // Reporting is not the job. A host that fails to persist a row must not also lose the file.
        }
      }
      return outcome;
    });
  }
}
