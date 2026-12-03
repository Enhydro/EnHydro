import { generateMessageId } from "./crypto";
import {
  modelPackageBytes,
  modelPackageIsComplete,
  modelPackagePhase,
  type ModelPackageFileProgress,
  type ModelPackagePhase,
} from "./model-package-state";
import type { DevicePlatform, FileRequestMessage } from "./types";
import type { FileTransferResult, TransferFileSink } from "./transfer/manager";
import { formatFileSize } from "./transfer/index";
import {
  modelPackageIdentity,
  modelTransferBlocker,
  parseModelTransferMetadata,
  type ModelTransferMetadata,
  type TransferredModelFile,
  type TransferredModelManifest,
} from "./transfer/model";

/** One immutable identity for every file sent by a single package attempt. */
export interface ModelPackageSendAttempt {
  packageId: string;
  manifest: TransferredModelManifest;
}

export interface ModelPackageSendFileContext extends ModelPackageSendAttempt {
  file: TransferredModelFile;
  fileIndex: number;
}

/** Transport I/O supplied by a host. Package policy and sequencing stay in this package. */
export interface ModelPackageSendPort {
  sendFile(context: ModelPackageSendFileContext): Promise<FileTransferResult>;
}

export interface ModelPackageSendSnapshot extends ModelPackageSendAttempt {
  activeFileIndex?: number;
  files: readonly ModelPackageFileProgress[];
  phase: ModelPackagePhase;
  requestIds: readonly string[];
  bytesTransferred: number;
  bytesTotal: number;
}

export interface ModelPackageSendObserver {
  onStateChanged(snapshot: ModelPackageSendSnapshot): void | Promise<void>;
}

export interface ModelPackageSendResult extends ModelPackageSendAttempt {
  /** The last request id, retained for callers whose public API predates packages. */
  requestId: string;
  requestIds: readonly string[];
  bytesTransferred: number;
}

export interface ModelPackageSendCoordinatorOptions {
  /** Injectable only for deterministic hosts/tests; production defaults to a fresh attempt id. */
  createPackageId?: () => string;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function assertPackageId(packageId: string): void {
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(packageId)) {
    throw new Error("model package attempt id is invalid");
  }
}

/**
 * The sender-side package transaction.
 *
 * Shared sync owns compatibility, attempt identity, manifest order, package progress and terminal
 * state. A platform adapter performs exactly one operation: send the file named by the context.
 */
export class ModelPackageSendCoordinator {
  private readonly createPackageId: () => string;

  constructor(options: ModelPackageSendCoordinatorOptions = {}) {
    this.createPackageId = options.createPackageId ?? generateMessageId;
  }

  async send(
    input: {
      manifest: TransferredModelManifest;
      receiverPlatform?: DevicePlatform;
    },
    port: ModelPackageSendPort,
    observer?: ModelPackageSendObserver,
  ): Promise<ModelPackageSendResult> {
    const identity = modelPackageIdentity(input.manifest);
    if (
      input.manifest.packageIdentity !== undefined &&
      input.manifest.packageIdentity !== identity
    ) {
      throw new Error("model package identity does not match its manifest");
    }
    // All version-2 senders receive the same normalized manifest from this coordinator. Hosts do
    // not own identity and cannot forget to add it to one file of a multi-file package.
    const manifest: TransferredModelManifest = {
      ...input.manifest,
      packageIdentity: identity,
    };
    const blocker = modelTransferBlocker({
      manifest,
      receiverPlatform: input.receiverPlatform,
    });
    if (blocker) throw new Error(blocker);

    const packageId = this.createPackageId();
    assertPackageId(packageId);
    const files: ModelPackageFileProgress[] = manifest.files.map((file) => ({
      name: file.name,
      sizeBytes: file.sizeBytes,
      state: "queued",
    }));
    const requestIds: string[] = [];
    let activeFileIndex: number | undefined;

    const publish = async (): Promise<void> => {
      if (!observer) return;
      const bytes = modelPackageBytes(files);
      await observer.onStateChanged({
        packageId,
        manifest,
        activeFileIndex,
        files: files.map((file) => ({ ...file })),
        phase: modelPackagePhase(files),
        requestIds: [...requestIds],
        bytesTransferred: bytes.transferred,
        bytesTotal: bytes.total,
      });
    };

    await publish();
    for (const [fileIndex, file] of manifest.files.entries()) {
      activeFileIndex = fileIndex;
      files[fileIndex]!.state = "transferring";
      await publish();
      try {
        const result = await port.sendFile({
          packageId,
          manifest,
          file,
          fileIndex,
        });
        requestIds.push(result.requestId);
        files[fileIndex]!.state = "completed";
        files[fileIndex]!.bytesTransferred = result.bytesTransferred;
        await publish();
      } catch (error) {
        files[fileIndex]!.state = "failed";
        files[fileIndex]!.error = errorMessage(error);
        for (const pending of files.slice(fileIndex + 1)) {
          pending.state = "failed";
          pending.error = "the package failed before this file was sent";
        }
        await publish();
        const { transferred, total } = modelPackageBytes(files);
        throw new Error(
          `${manifest.name}: ${file.name} failed after ${fileIndex} of ` +
            `${manifest.files.length} file(s) (${formatFileSize(transferred)} of ` +
            `${formatFileSize(total)}) - ` +
            `${files[fileIndex]!.error}`,
        );
      }
    }

    activeFileIndex = undefined;
    if (!modelPackageIsComplete(files)) {
      throw new Error(
        `${manifest.name}: package did not complete (${modelPackagePhase(files)})`,
      );
    }
    await publish();
    return {
      packageId,
      manifest,
      requestId: requestIds.at(-1) ?? "",
      requestIds,
      bytesTransferred: modelPackageBytes(files).transferred,
    };
  }
}

/** The shared identity used to resume one receive attempt, including legacy single-file senders. */
export function modelPackageAttemptId(
  request: FileRequestMessage,
  metadata: ModelTransferMetadata,
): string {
  return metadata.version === 2 ? metadata.packageId : request.id;
}

export interface ModelPackageReceiveContext {
  deviceId: string;
  request: FileRequestMessage;
  metadata: ModelTransferMetadata;
  manifest: TransferredModelManifest;
  packageId: string;
  file: TransferredModelFile;
  fileIndex: number;
}

/** One platform-resolved member of the install plan. */
export interface ModelPackageInstallFile {
  originalName: string;
  resolvedName: string;
  alreadyPresent: boolean;
}

export interface ModelPackageInstallPlan {
  files: readonly ModelPackageInstallFile[];
  /** The manifest with the names the receiving runtime will actually load. */
  manifest: TransferredModelManifest;
}

/**
 * Host mechanisms used by the shared receive transaction.
 *
 * `commitPackage` is the single commit point and must make registration atomic from the caller's
 * perspective. Shared sync decides when it may run. The host decides how its filesystem and model
 * registry implement each primitive.
 */
export interface ModelPackageReceivePort {
  planInstall(
    context: ModelPackageReceiveContext,
  ): Promise<ModelPackageInstallPlan>;
  /**
   * Whether the resolved package already has an authoritative registry entry. A host that can
   * distinguish "files exist" from "package installed" uses this to repair a missing projection
   * instead of refusing the transfer before checksums are verified.
   */
  hasInstalledPackage?(
    context: ModelPackageReceiveContext,
    manifest: TransferredModelManifest,
  ): Promise<boolean>;
  prepareFile(context: ModelPackageReceiveContext): Promise<number>;
  blobDestination?(
    context: ModelPackageReceiveContext,
  ): Promise<string | undefined>;
  writeFile(
    context: ModelPackageReceiveContext,
    offset: number,
    data: Uint8Array,
  ): Promise<void>;
  validateAndStageFile(context: ModelPackageReceiveContext): Promise<boolean>;
  hasStagedFile(
    context: ModelPackageReceiveContext,
    file: TransferredModelFile,
  ): Promise<boolean>;
  promoteFile(
    context: ModelPackageReceiveContext,
    file: ModelPackageInstallFile,
  ): Promise<void>;
  commitPackage(
    context: ModelPackageReceiveContext,
    manifest: TransferredModelManifest,
  ): Promise<void>;
  rollbackPromotedFiles(
    context: ModelPackageReceiveContext,
    files: readonly ModelPackageInstallFile[],
  ): Promise<void>;
  closeFile(context: ModelPackageReceiveContext): Promise<void>;
  cleanupAttempt(context: ModelPackageReceiveContext): Promise<void>;
}

export interface ModelPackageReceiveSinkOptions {
  deviceId: string;
  request: FileRequestMessage;
  receiverPlatform?: DevicePlatform;
  port: ModelPackageReceivePort;
  releaseReservation: () => void;
  /** Post-commit notification. Its failure can never roll back an installed package. */
  onInstalled?: () => void | Promise<void>;
}

export interface ModelPackageReceiveTransactionOptions {
  context: ModelPackageReceiveContext;
  port: ModelPackageReceivePort;
  releaseReservation: () => void;
  /** Post-commit notification. Its failure can never roll back an installed package. */
  onInstalled?: () => void | Promise<void>;
}

/**
 * Admit already-decoded metadata into the shared transaction.
 *
 * Production wire callers should use `ModelPackageReceiveSink`, which parses and validates the
 * request first. This lower seam exists for host-level sinks and tests that already hold metadata;
 * compatibility and package membership are still decided here rather than by a platform adapter.
 */
export function modelPackageReceiveContext(input: {
  deviceId: string;
  request: FileRequestMessage;
  metadata: ModelTransferMetadata;
  receiverPlatform?: DevicePlatform;
}): ModelPackageReceiveContext {
  const blocker = modelTransferBlocker({
    manifest: input.metadata.manifest,
    receiverPlatform: input.receiverPlatform,
  });
  if (blocker) throw new Error(blocker);
  const fileIndex = input.metadata.version === 2 ? input.metadata.fileIndex : 0;
  const file = input.metadata.manifest.files[fileIndex];
  if (!file) throw new Error("invalid model package member");
  return {
    deviceId: input.deviceId,
    request: input.request,
    metadata: input.metadata,
    manifest: input.metadata.manifest,
    packageId: modelPackageAttemptId(input.request, input.metadata),
    file,
    fileIndex,
  };
}

/**
 * The receive-side package transaction and its atomicity policy.
 *
 * Every member is first validated into hidden staging. Only a complete package may be promoted.
 * Registration is the commit point; failures before it trigger compensating rollback of every file
 * promoted by this attempt. Retryable interruptions retain valid staging, while terminal failures
 * discard the attempt. Stage cleanup and UI notification happen after commit and cannot turn an
 * installed model back into a failed transfer.
 */
export class ModelPackageReceiveTransaction implements TransferFileSink {
  private released = false;

  constructor(
    private readonly options: ModelPackageReceiveTransactionOptions,
  ) {}

  get context(): ModelPackageReceiveContext {
    return this.options.context;
  }

  async prepare(): Promise<number> {
    const plan = await this.options.port.planInstall(this.context);
    const allFilesPresent = plan.files.every((file) => file.alreadyPresent);
    const packageInstalled = allFilesPresent
      ? await this.options.port.hasInstalledPackage?.(
          this.context,
          plan.manifest,
        )
      : false;
    // Files can outlive their registry row after deletion, migration, or a crash. Refuse only when
    // the host explicitly confirms that the package is registered; an absent answer must take the
    // normal verify-and-repair path.
    if (allFilesPresent && packageInstalled === true) {
      throw new Error(
        `${plan.manifest.name} is already installed on the receiving device`,
      );
    }
    return this.options.port.prepareFile(this.context);
  }

  async blobDestination(): Promise<string | undefined> {
    return this.options.port.blobDestination?.(this.context);
  }

  async write(offset: number, data: Uint8Array): Promise<void> {
    await this.options.port.writeFile(this.context, offset, data);
  }

  async finalize(): Promise<boolean> {
    if (!(await this.options.port.validateAndStageFile(this.context)))
      return false;

    const staged = await Promise.all(
      this.context.manifest.files.map((file) =>
        this.options.port.hasStagedFile(this.context, file),
      ),
    );
    if (!staged.every(Boolean)) {
      this.release();
      return true;
    }

    const plan = await this.options.port.planInstall(this.context);
    const promoted: ModelPackageInstallFile[] = [];
    try {
      for (const file of plan.files) {
        if (file.alreadyPresent) continue;
        await this.options.port.promoteFile(this.context, file);
        promoted.push(file);
      }
      await this.options.port.commitPackage(this.context, plan.manifest);
    } catch (error) {
      await this.options.port
        .rollbackPromotedFiles(this.context, promoted)
        .catch(() => undefined);
      await this.options.port
        .cleanupAttempt(this.context)
        .catch(() => undefined);
      this.release();
      throw error;
    }

    // Registration is committed. Housekeeping and observers cannot invalidate that fact.
    await this.options.port.cleanupAttempt(this.context).catch(() => undefined);
    await Promise.resolve(this.options.onInstalled?.()).catch(() => undefined);
    this.release();
    return true;
  }

  async abort(_reason: string, preservePartial: boolean): Promise<void> {
    await this.options.port.closeFile(this.context).catch(() => undefined);
    if (!preservePartial) {
      await this.options.port
        .cleanupAttempt(this.context)
        .catch(() => undefined);
    }
    this.release();
  }

  private release(): void {
    if (this.released) return;
    this.released = true;
    this.options.releaseReservation();
  }
}

function parsedReceiveTransaction(
  options: ModelPackageReceiveSinkOptions,
): ModelPackageReceiveTransactionOptions {
  return {
    ...options,
    context: modelPackageReceiveContext({
      deviceId: options.deviceId,
      request: options.request,
      metadata: parseModelTransferMetadata(options.request),
      receiverPlatform: options.receiverPlatform,
    }),
  };
}

/** Production receive sink: strict wire parsing followed by the shared package transaction. */
export class ModelPackageReceiveSink extends ModelPackageReceiveTransaction {
  constructor(options: ModelPackageReceiveSinkOptions) {
    super(parsedReceiveTransaction(options));
  }
}
