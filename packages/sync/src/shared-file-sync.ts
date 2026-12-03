import {
  ControlledFileSync,
  type ControlledFileSyncObserver,
  type ControlledFileSyncResult,
  type ControlledFileSyncTrace,
  type DurableControlLog,
  type StagedControlledFile,
} from "./controlled-file-sync";
import {
  parseSharedFileControl,
  sharedFileAssociationDrift,
  sharedFileMetadataControlMismatches,
  sharedFileMetadataMatchesControl,
  type SharedFileControl,
  type SharedFileDescriptor,
  type SharedFileTransferMetadata,
} from "./transfer/shared-file";
import { sharedFileActivityId } from "./transfer/activity-id";

type MaybePromise<T> = T | Promise<T>;

export type StagedSharedFile<TStaged> = StagedControlledFile<
  SharedFileTransferMetadata,
  TStaged
>;

export interface SharedFileSyncAdapter<TStaged, TExisting> {
  getFile(syncId: string): MaybePromise<TExisting | undefined>;
  updateFile(
    existing: TExisting,
    control: SharedFileControl,
  ): MaybePromise<void>;
  deleteFile(syncId: string): MaybePromise<void>;
  dependencyReady(control: SharedFileControl): MaybePromise<boolean>;
  readStaged(
    syncId: string,
  ): MaybePromise<StagedSharedFile<TStaged> | undefined>;
  deleteStaged(syncId: string): MaybePromise<void>;
  importFile(input: {
    control: SharedFileControl;
    metadata: SharedFileTransferMetadata;
    staged: TStaged;
  }): MaybePromise<void>;
  /** Content-identity lookup for de-duplication; see ControlledFileSyncAdapter.findDuplicateContent. */
  findDuplicateContent?(
    control: SharedFileControl,
  ): MaybePromise<TExisting | undefined>;
}

export interface SharedFileDeliveryAdapter {
  publishControl(
    deviceId: string,
    file: SharedFileDescriptor,
  ): MaybePromise<void>;
  sendBytes(
    deviceId: string,
    file: SharedFileDescriptor,
    options: { beforeTransfer(): MaybePromise<void> },
  ): Promise<void>;
}

export interface SharedFileDeliveryLifecycle {
  started?(): MaybePromise<void>;
  completed?(): MaybePromise<void>;
  failed?(error: Error): MaybePromise<void>;
}

export class SharedFileDelivery {
  /** Duplicate submissions share work. This map does not schedule; FileTransferManager does. */
  private readonly inFlight = new Map<string, Promise<void>>();
  private readonly activeControls = new Map<string, number>();

  constructor(private readonly adapter: SharedFileDeliveryAdapter) {}

  async announce(deviceId: string, file: SharedFileDescriptor): Promise<void> {
    const key = sharedFileActivityId(deviceId, file.syncId);
    // Reconnect reconciliation may run after the durable delivery ledger has already resubmitted this
    // file. That delivery owns when its control becomes visible: publishing here would put the durable
    // row on the receiver while the bytes are still behind an unrelated item in the peer's queue.
    if (this.inFlight.has(key)) return;
    await this.publishControl(deviceId, file);
  }

  /**
   * Publish one control while exposing only this exact destination + record to the host's StateSync
   * filter. The sender may keep thousands of durable queue rows, but anti-entropy must not announce
   * any of them before the delivery window reaches them.
   *
   * Repair uses this method too. That keeps normal delivery and repair behind one publication rule.
   */
  async publishControl(
    deviceId: string,
    file: SharedFileDescriptor,
  ): Promise<void> {
    const key = sharedFileActivityId(deviceId, file.syncId);
    this.activeControls.set(key, (this.activeControls.get(key) ?? 0) + 1);
    try {
      await this.adapter.publishControl(deviceId, file);
    } finally {
      const remaining = (this.activeControls.get(key) ?? 1) - 1;
      if (remaining > 0) this.activeControls.set(key, remaining);
      else this.activeControls.delete(key);
    }
  }

  /** True only while the matching control frame is being published. */
  isControlActive(deviceId: string, syncId: string): boolean {
    try {
      return this.activeControls.has(sharedFileActivityId(deviceId, syncId));
    } catch {
      return false;
    }
  }

  deliver(
    deviceId: string,
    file: SharedFileDescriptor,
    started?: SharedFileDeliveryLifecycle["started"],
  ): Promise<void> {
    const key = sharedFileActivityId(deviceId, file.syncId);
    const existing = this.inFlight.get(key);
    if (existing) return existing;
    const task = this.adapter
      .sendBytes(deviceId, file, {
        beforeTransfer: async () => {
          await started?.();
          await this.publishControl(deviceId, file);
        },
      })
      .finally(() => {
        if (this.inFlight.get(key) === task) this.inFlight.delete(key);
      });
    this.inFlight.set(key, task);
    return task;
  }

  schedule(
    deviceId: string,
    file: SharedFileDescriptor,
    lifecycle: SharedFileDeliveryLifecycle = {},
  ): void {
    void this.deliver(deviceId, file, lifecycle.started).then(
      () => {
        return lifecycle.completed?.();
      },
      (cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        return lifecycle.failed?.(error);
      },
    );
  }
}

/**
 * Portable ambient-file coordinator shared by Desktop and Mobile.
 *
 * StateSync carries the `shared_file` control and provenance; FileTransferManager carries verified
 * source bytes. Hosts supply only durable staging/storage, owner lookups, and richer local mapping.
 */
export class SharedFileSync<TStaged, TExisting> {
  private readonly controlled: ControlledFileSync<
    SharedFileControl,
    SharedFileTransferMetadata,
    TStaged,
    TExisting
  >;

  constructor(
    adapter: SharedFileSyncAdapter<TStaged, TExisting>,
    /**
     * Where each decision is recorded, so an expected file outlives the process that expected it.
     *
     * Optional: a host that has not been wired to the durable queue yet behaves exactly as before.
     */
    observer?: ControlledFileSyncObserver<SharedFileControl>,
    /**
     * Where the REASON goes, when a host wants it in its device log.
     *
     * Separate from the observer because they answer different questions: the observer records what
     * the user should see, this explains what the code did. A file that is discarded has no row to
     * show and is exactly the case that needed explaining.
     */
    trace?: (event: ControlledFileSyncTrace) => void,
    /**
     * The host's durable `shared_file` log: the recorded control for one file, and which files this
     * device is still waiting for.
     *
     * Supplying it is what stops a staged file waiting on a control the device already holds, and
     * what lets a late-arriving message pick its picture up after a restart. See `DurableControlLog`
     * for the failures it removes.
     */
    durableControls?: DurableControlLog,
  ) {
    this.controlled = new ControlledFileSync({
      ...(observer ? { observer } : {}),
      ...(trace ? { trace } : {}),
      ...(durableControls ? { durableControls } : {}),
      // The verdict and its explanation come from one module, so they cannot disagree about which
      // fields define a match.
      describeMismatch: sharedFileMetadataControlMismatches,
      // A file whose description settled AFTER its bytes left is normal, and is imported. Logged
      // because it is also the shape of the bug it replaces: this used to delete the file.
      noteToleratedDifference: (metadata, control) => {
        const drift = sharedFileAssociationDrift(metadata, control);
        return drift.length > 0 ? drift : undefined;
      },
      adapter: {
        getRecord: (syncId) => adapter.getFile(syncId),
        updateRecord: (existing, control) =>
          adapter.updateFile(existing, control),
        deleteRecord: (syncId) => adapter.deleteFile(syncId),
        dependencyReady: (control) => adapter.dependencyReady(control),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        ...(adapter.findDuplicateContent
          ? {
              findDuplicateContent: (control: SharedFileControl) =>
                adapter.findDuplicateContent!(control),
            }
          : {}),
        importRecord: (input) => adapter.importFile(input),
      },
      parseControl: parseSharedFileControl,
      metadataMatchesControl: sharedFileMetadataMatchesControl,
    });
  }

  applyControlPut(
    syncId: string,
    fields: Record<string, unknown>,
  ): Promise<ControlledFileSyncResult> {
    return this.controlled.applyControlPut(syncId, fields);
  }

  applyControlDelete(syncId: string): Promise<ControlledFileSyncResult> {
    return this.controlled.applyControlDelete(syncId);
  }

  staged(
    metadata: SharedFileTransferMetadata,
  ): Promise<ControlledFileSyncResult> {
    return this.controlled.staged(metadata);
  }

  retryPending(
    predicate?: (control: SharedFileControl) => boolean,
  ): Promise<void> {
    return this.controlled.retryWhere(predicate);
  }

  ownerAvailable(conversationId: string, messageId?: string): Promise<void> {
    return this.controlled.retryWhere(
      (control) =>
        control.conversationId === conversationId &&
        (messageId === undefined || control.messageId === messageId),
    );
  }
}
