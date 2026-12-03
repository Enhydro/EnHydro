import {
  ControlledFileSync,
  type ControlledFileSyncObserver,
  type ControlledFileSyncResult,
  type ControlledFileSyncTrace,
  type DurableControlLog,
  type StagedControlledFile,
} from "./controlled-file-sync";
import {
  knowledgeDocumentAssociationDrift,
  knowledgeDocumentControlMismatches,
  knowledgeDocumentMetadataMatchesControl,
  parseKnowledgeDocumentControl,
  type KnowledgeDocumentControl,
  type KnowledgeDocumentTransferMetadata,
} from "./transfer/knowledge";

type MaybePromise<T> = T | Promise<T>;

export type StagedKnowledgeDocument<TStaged> = StagedControlledFile<
  KnowledgeDocumentTransferMetadata,
  TStaged
>;

export interface KnowledgeDocumentSyncAdapter<TStaged> {
  getDocument(syncId: string): MaybePromise<{ enabled: boolean } | undefined>;
  setDocumentEnabled(syncId: string, enabled: boolean): MaybePromise<void>;
  deleteDocument(syncId: string): MaybePromise<void>;
  projectExists(projectId: string): MaybePromise<boolean>;
  readStaged(
    syncId: string,
  ): MaybePromise<StagedKnowledgeDocument<TStaged> | undefined>;
  deleteStaged(syncId: string): MaybePromise<void>;
  importDocument(input: {
    control: KnowledgeDocumentControl;
    metadata: KnowledgeDocumentTransferMetadata;
    staged: TStaged;
  }): MaybePromise<void>;
}

export type KnowledgeDocumentSyncResult =
  | Exclude<ControlledFileSyncResult, "waiting_for_dependency">
  | "waiting_for_project";

const knowledgeResult = (
  result: ControlledFileSyncResult,
): KnowledgeDocumentSyncResult =>
  result === "waiting_for_dependency" ? "waiting_for_project" : result;

/**
 * Knowledge-document compatibility owner over the generic controlled-file ordering state machine.
 *
 * Hosts still inject only their filesystem, project lookup, and RAG owner. The shared generic
 * owner now also serves ambient files, so tombstone and either-order behavior cannot drift.
 */
export class KnowledgeDocumentSync<TStaged> {
  private readonly controlled: ControlledFileSync<
    KnowledgeDocumentControl,
    KnowledgeDocumentTransferMetadata,
    TStaged,
    { enabled: boolean }
  >;

  constructor(
    adapter: KnowledgeDocumentSyncAdapter<TStaged>,
    /**
     * Where each decision is recorded, so a document this device is expecting outlives the process.
     *
     * The same port shared files use, for the same reason: `projects` is a kind on the one queue,
     * even though Activity does not list it. Durability is not a display concern.
     */
    observer?: ControlledFileSyncObserver<KnowledgeDocumentControl>,
    /**
     * Where the REASON goes, when a host wants it in its log.
     *
     * A document that is discarded leaves no row to show, which makes it exactly the case that needed
     * explaining: the bytes were verified, then deleted, and nothing said so.
     */
    trace?: (event: ControlledFileSyncTrace) => void,
    /**
     * The host's durable `knowledge_document` log: the recorded control for one document, and which
     * documents this device is still waiting for.
     *
     * The same port shared files use, for the same reason: without it `controls` below is the ONLY
     * record that a document is expected, it is written only by an op that APPLIES, and an op already
     * in the log therefore leaves it empty. That gap is why startup had to replay the entire log -
     * 1,752 records and 13.5 seconds on device - to refill two in-memory maps.
     */
    durableControls?: DurableControlLog,
  ) {
    this.controlled = new ControlledFileSync({
      ...(observer ? { observer } : {}),
      ...(trace ? { trace } : {}),
      ...(durableControls ? { durableControls } : {}),
      // The verdict and its explanation come from one module, so they cannot disagree about which
      // fields define a match.
      describeMismatch: knowledgeDocumentControlMismatches,
      // A document renamed or moved while its bytes were travelling is ordinary. It is imported under
      // the newer description and the difference is logged, not acted on.
      noteToleratedDifference: (metadata, control) => {
        const drift = knowledgeDocumentAssociationDrift(metadata, control);
        return drift.length > 0 ? drift : undefined;
      },
      adapter: {
        getRecord: (syncId) => adapter.getDocument(syncId),
        updateRecord: (_existing, control) =>
          adapter.setDocumentEnabled(control.syncId, control.enabled),
        deleteRecord: (syncId) => adapter.deleteDocument(syncId),
        dependencyReady: (control) => adapter.projectExists(control.projectId),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        importRecord: (input) => adapter.importDocument(input),
      },
      parseControl: parseKnowledgeDocumentControl,
      metadataMatchesControl: knowledgeDocumentMetadataMatchesControl,
    });
  }

  async applyControlPut(
    syncId: string,
    fields: Record<string, unknown>,
  ): Promise<KnowledgeDocumentSyncResult> {
    return knowledgeResult(
      await this.controlled.applyControlPut(syncId, fields),
    );
  }

  async applyControlDelete(
    syncId: string,
  ): Promise<KnowledgeDocumentSyncResult> {
    return knowledgeResult(await this.controlled.applyControlDelete(syncId));
  }

  async staged(
    metadata: KnowledgeDocumentTransferMetadata,
  ): Promise<KnowledgeDocumentSyncResult> {
    return knowledgeResult(await this.controlled.staged(metadata));
  }

  projectAvailable(projectId: string): Promise<void> {
    return this.controlled.retryWhere(
      (control) => control.projectId === projectId,
    );
  }
}
