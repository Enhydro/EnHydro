// Queue rows -> the facts Activity renders. PURE, platform-agnostic.
//
// This is the seam that takes the merge OUT of the hosts. `SyncActivityFact.source` exists because
// each host assembled its own Activity list from three places - live transfer progress, ambient
// deliveries, and finished history - and decided for itself which row won when two of them described
// the same transfer. Desktop did it in `DevicesScreen.tsx`, mobile did it again in its own screen,
// and the two disagreed the first time an edge case turned up: a re-registered peer read as "no local
// file" on one and opened fine on the other.
//
// With one durable row per item there is nothing to merge. A row already knows where it is, and this
// turns it into what the list draws. The host subscribes and renders. It decides nothing.

import {
  type CompletedTransferIdentity,
  type CompletedTransferRecord,
} from "./completed-transfer-history";
import {
  controlledFileSyncStatus,
  type ControlledFileSyncResult,
} from "./controlled-file-sync";
import {
  controlledFileActivityId,
  sharedFileActivityId,
  type ControlledFileActivityKind,
} from "./transfer/activity-id";
import type { SharedFileDescriptor } from "./transfer/shared-file";
import {
  isTerminalActivityStatus,
  type SyncActivityFact,
  type SyncActivityStatus,
} from "./control-center-data";
import {
  categoryShowsInActivity,
  receiveCategoryForTransfer,
  receiveCategoryForSharedFileKind,
} from "./receive-policy";
import {
  FILE_TRANSFER_TERMINAL_STATUSES,
  type FileTransferProgress,
  type FileTransferStatus,
} from "./transfer";

/**
 * What the user may do to a row, decided from its state alone.
 *
 * One rule, in one place, because "can I retry this" is the kind of question a UI answers slightly
 * differently on each platform and then nobody can say which is right. A failed row can be retried;
 * a row still moving can be cancelled; a finished row can be cleared away. Nothing else.
 */
export function queueItemCapabilities(
  record: Pick<CompletedTransferRecord, "status">,
): SyncActivityFact["capabilities"] {
  return activityCapabilities(record.status ?? "completed");
}

/**
 * What a host has actually WIRED for a row. Absent reads as "yes", because most rows support most
 * actions and only the exceptions are worth stating.
 *
 * Kept apart from the status rule because they answer different questions. The status says whether
 * the action makes SENSE - a finished transfer cannot be cancelled, whatever the host can do. The
 * wiring says whether pressing it reaches anything. Both must be true, and conflating them is what
 * produced buttons that threw: mobile advertised a retry it had no handler for, and both hosts
 * offered cancel on an ambient delivery whose bytes had already left.
 */
export interface ActivityCapabilityWiring {
  retry?: boolean;
  cancel?: boolean;
  dismiss?: boolean;
}

/**
 * The ONE rule for what a user may do to anything on the activity list.
 *
 * A failed thing can be retried. A thing still moving can be cancelled. A finished thing can be
 * cleared away. Nothing else, and nowhere else - every surface that used to write its own version
 * of these three lines now calls this, so a seventh status or a changed rule lands everywhere at
 * once instead of in whichever copy someone remembered.
 */
export function activityCapabilities(
  status: SyncActivityStatus,
  wiring: ActivityCapabilityWiring = {},
): SyncActivityFact["capabilities"] {
  const terminal = isTerminalActivityStatus(status);
  return {
    retry: status === "failed" && wiring.retry !== false,
    cancel: !terminal && wiring.cancel !== false,
    dismiss: terminal && wiring.dismiss !== false,
  };
}

/**
 * What a user may do to an ambient delivery - a file this device offered to a peer.
 *
 * Cancel is narrower here than for a transfer, and that is a fact about deliveries rather than a
 * platform preference: once a delivery has been handed to the transport there is nothing left to
 * withdraw. Both hosts enforce exactly that and BOTH advertised something wider - desktop offered
 * dismiss on a delivery in flight (`Only completed queue activity can be dismissed.`), mobile
 * offered cancel on one already transferring, where `cancelPending` returns without acting. One
 * rule, read by both, so the buttons cannot promise more than the services below them do.
 */
export const ambientDeliveryCapabilities = (
  status: SyncActivityStatus,
): SyncActivityFact["capabilities"] =>
  activityCapabilities(status, { cancel: status === "queued" });

/**
 * Whether this row belongs in Activity at all.
 *
 * Everything rides the queue - copied text, chats, model settings - but Activity is the list for
 * things whose BYTES the user is waiting on. The answer comes from the category definition, so a
 * kind is never shown or hidden by a list maintained here.
 *
 * A row with no `kind` is from a path not yet migrated, or from a build before the field existed.
 * Those are shown, because every row this store held before this change WAS a file transfer -
 * hiding them would empty the user's history on upgrade.
 */
export function queueItemShowsInActivity(
  record: Pick<CompletedTransferRecord, "kind" | "mimeType">,
): boolean {
  if (record.kind !== undefined) return categoryShowsInActivity(record.kind);
  // Old rows did not persist `kind`. A knowledge document has a unique MIME type, so it can still
  // be classified without guessing and stays hidden after an upgrade. Other old file rows keep the
  // visible fallback they had before.
  return record.mimeType === undefined
    ? true
    : categoryShowsInActivity(receiveCategoryForTransfer(record.mimeType));
}

/**
 * The one place a stored status becomes a status Activity understands.
 *
 * The two vocabularies are already the same six words, and that is not an accident - it is why the
 * queue could adopt `FileTransferStatus` wholesale instead of inventing a parallel enum that would
 * need a mapping table here. This function exists to make the identity explicit and to be the single
 * place to change if the two ever diverge.
 */
const activityStatus = (record: CompletedTransferRecord): SyncActivityStatus =>
  record.status ?? "completed";

export interface QueueActivityInput {
  rows: readonly CompletedTransferRecord[];
  /** This device's own id, so a row it originated is attributed to it rather than to the peer. */
  localDeviceId?: string;
  /** Names for peers, so a row reads as a device rather than an id. */
  peerNameByDeviceId?: Readonly<Record<string, string | undefined>>;
}

/**
 * Turn durable queue rows into the facts the Activity projection already consumes.
 *
 * Deliberately produces `SyncActivityFact[]` rather than a new shape: the presentation rules -
 * phases, percentages, labels, the file card - are already written once in `projectSyncActivity`,
 * and a second projection beside it would be the same duplication in a new coat.
 */
export function queueActivityFacts(
  input: QueueActivityInput,
): SyncActivityFact[] {
  const names = input.peerNameByDeviceId ?? {};
  return input.rows.filter(queueItemShowsInActivity).map((record) => {
    const originDeviceId =
      record.direction === "send" ? input.localDeviceId : record.deviceId;
    return {
      id: record.requestId,
      // Every row now comes from the same table. `source` survives only until the last host merge
      // is deleted, and it says "history" because that store is what this reads.
      source: "history" as const,
      ...(record.mimeType ? { mimeType: record.mimeType } : {}),
      deviceId: record.deviceId,
      ...(originDeviceId ? { originDeviceId } : {}),
      ...(originDeviceId && names[originDeviceId]
        ? { originDeviceName: names[originDeviceId] }
        : {}),
      direction: record.direction,
      name: record.fileName,
      status: activityStatus(record),
      bytesTransferred: record.bytesTransferred,
      totalBytes: record.totalBytes,
      // What the row last did, which is what "2 minutes ago" should count from. A finished row's
      // last change WAS its completion, so this reads the same for it as `completedAt` did.
      updatedAt: record.updatedAt,
      ...(record.error ? { error: record.error } : {}),
      capabilities: queueItemCapabilities(record),
    };
  });
}

/**
 * What a peer is called when its name cannot be resolved right now.
 *
 * Here rather than in each host because it is written INTO durable rows: desktop kept one constant,
 * mobile wrote the literal in two files, and the result was 87 stored rows reading "Paired device"
 * on one platform while the other had a real name for the same device. One spelling, one owner.
 */
export const UNKNOWN_PAIRED_DEVICE_NAME = "Paired device";

/**
 * What a host can do with a transfer it is watching right now.
 *
 * Retry is the only one that differs, and it differs because of what the host WIRED, not what it
 * prefers - so it is asked for rather than assumed. Cancel and dismiss follow the same terminal rule
 * as every other row.
 */
const liveCapabilities = (
  status: FileTransferStatus,
  canRetry: boolean | undefined,
): SyncActivityFact["capabilities"] =>
  activityCapabilities(status, { retry: canRetry === true });

/**
 * The durable rows, with live byte counts laid over the ones currently moving.
 *
 * Both are needed and neither is redundant. The row is the truth about WHETHER something is owed -
 * it survives a restart, which is the whole point. Live progress is the truth about HOW FAR it has
 * got right now, because a durable row is written on state changes, not on every chunk.
 *
 * The rule is one line and it lives here: while a transfer is in flight its live report wins; once
 * it is finished the durable row wins. Each host deciding that for itself is what produced two
 * screens that disagreed about the same transfer.
 */
export function queueActivityFactsWithProgress(input: {
  rows: readonly CompletedTransferRecord[];
  live: readonly FileTransferProgress[];
  localDeviceId?: string;
  localDeviceName?: string;
  peerNameByDeviceId?: Readonly<Record<string, string | undefined>>;
  now: number;
  /**
   * Whether this host can re-run a LIVE transfer that failed. Capability, not preference.
   *
   * The two hosts genuinely differ: desktop's activity row can re-dispatch a failed transfer, and
   * mobile's cannot - it has a cancel and a dismiss for that source and nothing else. Advertising
   * retry where nothing can perform it produces a button that throws when pressed, which is how this
   * surfaced. Reported as data so the rule stays one rule, rather than a branch on the platform.
   */
  canRetryLiveTransfer?: boolean;
}): SyncActivityFact[] {
  const facts = queueActivityFacts(input);
  const byId = new Map(facts.map((fact) => [fact.id, fact]));
  const hiddenIds = new Set(
    input.rows
      .filter((record) => !queueItemShowsInActivity(record))
      .map((record) => record.requestId),
  );
  for (const progress of input.live) {
    // The live overlay cannot make a hidden durable row visible again. Knowledge documents also
    // have their own MIME type, so they stay hidden when bytes arrive before their control row.
    if (
      hiddenIds.has(progress.requestId) ||
      !categoryShowsInActivity(
        progress.kind || receiveCategoryForTransfer(progress.mimeType),
      )
    ) {
      continue;
    }
    const existing = byId.get(progress.requestId);
    // A live report about something with no durable row yet is still worth showing: the row lands a
    // moment later, and a transfer that appears only after it finishes reads as if nothing happened.
    const originDeviceId =
      progress.direction === "send" ? input.localDeviceId : progress.deviceId;
    const originDeviceName =
      progress.direction === "send"
        ? input.localDeviceName
        : input.peerNameByDeviceId?.[progress.deviceId];
    // The durable row's event time survives this overlay. A transport-only progress report has no
    // event time, so leave it absent rather than stamping the time the Activity view was opened.
    byId.set(progress.requestId, {
      ...(existing ?? {
        id: progress.requestId,
        source: "transfer" as const,
        deviceId: progress.deviceId,
        direction: progress.direction,
        name: progress.fileName,
        totalBytes: progress.totalBytes,
        capabilities: liveCapabilities(
          progress.status,
          input.canRetryLiveTransfer,
        ),
      }),
      ...(progress.mimeType ? { mimeType: progress.mimeType } : {}),
      ...(originDeviceId ? { originDeviceId } : {}),
      ...(originDeviceName ? { originDeviceName } : {}),
      bytesTransferred: progress.bytesTransferred,
      ...(progress.bytesPerSecond !== undefined
        ? { bytesPerSecond: progress.bytesPerSecond }
        : {}),
      totalBytes: progress.totalBytes,
      status: progress.status,
      ...(progress.error ? { error: progress.error } : {}),
      capabilities: liveCapabilities(
        progress.status,
        input.canRetryLiveTransfer,
      ),
    });
  }
  return [...byId.values()];
}

/**
 * The minimum an item needs to be a row the user can read.
 *
 * Structural rather than tied to `SharedFileDescriptor`, because a knowledge document, a model
 * package and a shared file are all items on the same queue and only one of them is a shared file.
 * Size and mime are optional: a document control carries neither, and a row with no size is honest
 * about that rather than claiming zero.
 */
export interface QueueItemDescriptor {
  syncId: string;
  name: string;
  mimeType?: string;
  fileSize?: number;
}

/**
 * The category a shared file belongs to, total by construction.
 *
 * `receiveCategoriesCoverEveryFileKind` already guarantees every kind has an owner, so the fallback
 * here is unreachable rather than a papering-over - it exists because the map returns `undefined`
 * for a string TypeScript cannot narrow, not because a kind is allowed to have no category.
 */
/**
 * The queue kind for the non-file item types, named once rather than spelled at each call site.
 *
 * They are ids from `SYNC_RECEIVE_CATEGORIES`, so a typo here would silently produce a row that no
 * category governs - shown or hidden by accident rather than by decision.
 */
export const KNOWLEDGE_DOCUMENT_QUEUE_KIND = "projects";
export const MODEL_QUEUE_KIND = "models";
export const CLIPBOARD_QUEUE_KIND = "clipboard";
export const CHAT_QUEUE_KIND = "chats";

export const sharedFileQueueKind = (file: SharedFileDescriptor): string =>
  receiveCategoryForSharedFileKind(file.kind) ?? "files";

export interface IncomingFileQueueRowInput {
  item: QueueItemDescriptor;
  /** The portable record type used by the transfer protocol identity. */
  activityKind: ControlledFileActivityKind;
  /** Which receive category this is, from the one taxonomy. Never guessed from the mime. */
  kind: string;
  /** What this owner just decided about the file. */
  result: ControlledFileSyncResult;
  /** The peer this file is coming FROM, and what to call it on screen. */
  peerDeviceId: string;
  peerDeviceName: string;
  /** This device is the sender's destination, so both ends use it to derive the same request id. */
  receivingDeviceId: string;
  now: number;
  /** How much is durably on disk, when the host knows. Absent reads as none yet. */
  bytesTransferred?: number;
}

/**
 * The durable row for a file this device is expecting, or `null` when there is nothing to record.
 *
 * In shared rather than in each host because it decides three things a host must not decide for
 * itself: the row's identity, its state, and its kind. Two hosts answering those separately is how
 * the same transfer came to read as delivered on one device and missing on the other.
 *
 * `remove` is returned to the caller as `null` with the result still readable, so a host deletes the
 * row rather than writing a discarded one. That distinction is why this returns a row OR a removal
 * rather than an optional row.
 */
export function incomingFileQueueRow(
  input: IncomingFileQueueRowInput,
):
  | { action: "write"; record: CompletedTransferRecord }
  | { action: "remove"; identity: CompletedTransferIdentity }
  | null {
  const status = controlledFileSyncStatus(input.result);
  if (status === null) return null;
  const requestId = controlledFileActivityId(
    input.activityKind,
    input.receivingDeviceId,
    input.item.syncId,
  );
  const identity = {
    requestId,
    deviceId: input.peerDeviceId,
    direction: "receive" as const,
  };
  // A device cannot receive from itself. This happens for real: a host's OWN file, its bytes gone
  // locally, replays from the durable log as waiting_for_file with provenance pointing home - and on
  // device that wrote rows reading "Receiving - 0% From <this phone>" that animated forever, keyed to
  // a transfer no peer is running. Desktop guarded this in its caller and mobile did not; the rule
  // lives HERE now so no host can diverge, and it answers with a REMOVE so any such row a host
  // already persisted is cleaned the next time the file is decided, not merely no longer written.
  if (input.peerDeviceId === input.receivingDeviceId) {
    return { action: "remove", identity };
  }
  if (status === "remove") {
    return { action: "remove", identity };
  }
  const terminal = status === "completed";
  // An item whose control carries no size - a knowledge document - is recorded at zero rather than
  // inventing one. A progress bar over an unknown total would be a made-up number.
  const size = input.item.fileSize ?? 0;
  return {
    action: "write",
    record: {
      ...identity,
      deviceName: input.peerDeviceName,
      fileName: input.item.name,
      ...(input.item.mimeType ? { mimeType: input.item.mimeType } : {}),
      kind: input.kind,
      // A file that has landed is wholly here; one still expected has whatever the host has staged.
      bytesTransferred: terminal
        ? size
        : Math.min(input.bytesTransferred ?? 0, size),
      totalBytes: size,
      status,
      ...(terminal ? { completedAt: input.now } : {}),
      updatedAt: input.now,
    },
  };
}

/**
 * The durable row for a file this device is SENDING.
 *
 * The mirror of `incomingFileQueueRow`, and the half that did not exist at all. A send lived in an
 * in-memory queue and a fire-and-forget promise, so a file offered to a device that was switched off
 * was not "not yet" - it was gone, with nothing left to retry from and nothing to show the user.
 *
 * Same identity rule as the receive side, so the two ends of one transfer are the same row id on
 * both machines. That is what lets a peer's report update the sender's row instead of duplicating it.
 */
export function outgoingFileQueueRow(input: {
  item: QueueItemDescriptor;
  /** Which receive category this is, from the one taxonomy. */
  kind: string;
  peerDeviceId: string;
  peerDeviceName: string;
  status: FileTransferStatus;
  now: number;
  bytesTransferred?: number;
  error?: string;
}): CompletedTransferRecord {
  const terminal = FILE_TRANSFER_TERMINAL_STATUSES.includes(input.status);
  const size = input.item.fileSize ?? 0;
  return {
    requestId: sharedFileActivityId(input.peerDeviceId, input.item.syncId),
    deviceId: input.peerDeviceId,
    direction: "send",
    deviceName: input.peerDeviceName,
    fileName: input.item.name,
    ...(input.item.mimeType ? { mimeType: input.item.mimeType } : {}),
    kind: input.kind,
    bytesTransferred:
      input.status === "completed"
        ? size
        : Math.min(input.bytesTransferred ?? 0, size),
    totalBytes: size,
    status: input.status,
    ...(input.error ? { error: input.error } : {}),
    ...(terminal ? { completedAt: input.now } : {}),
    updatedAt: input.now,
  };
}

/**
 * How many rows are still owed to a peer, so a device row can say "3 waiting" without counting.
 *
 * Reads the same terminal rule as everything else rather than testing for two status strings, which
 * is the kind of copy that survives a seventh state being added and quietly starts lying.
 */
export function queuedCountByDevice(
  rows: readonly CompletedTransferRecord[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const record of rows) {
    if (
      FILE_TRANSFER_TERMINAL_STATUSES.includes(record.status ?? "completed")
    ) {
      continue;
    }
    counts.set(record.deviceId, (counts.get(record.deviceId) ?? 0) + 1);
  }
  return counts;
}
