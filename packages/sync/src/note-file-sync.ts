import {
  ControlledFileSync,
  type ControlledFileSyncObserver,
  type ControlledFileSyncResult,
  type ControlledFileSyncTrace,
  type DurableControlLog,
  type StagedControlledFile,
} from "./controlled-file-sync";
import { KeyedSerialQueue } from "./keyed-serial-queue";
import {
  noteFileControlMismatches,
  noteFileMetadataMatchesControl,
  parseNoteFileControl,
  type NoteFileControl,
  type NoteFileTransferMetadata,
} from "./transfer/note-file";

type MaybePromise<T> = T | Promise<T>;

export type StagedNoteFile<TStaged> = StagedControlledFile<NoteFileTransferMetadata, TStaged>;

/** What this device has at a path, as the host reads it at decision time. */
export interface LocalNoteFile {
  /** sha256 hex of the file on disk now. */
  contentHash: string;
  modifiedAt: string;
  /**
   * When the file still holds exactly the bytes sync last wrote from a paired device, and this device
   * has not changed it since: that revision's `modifiedAt`. Absent after a local edit, or when unknown.
   * Such a file has nothing of its own to keep, so a revision that skipped a step is no conflict.
   */
  settledAt?: string;
}

/**
 * What to do with an arriving revision. Pure; both devices reach the same answer, so a conflict
 * settles to the same files everywhere.
 */
export type NoteRevisionPlan =
  /** This device already has that content there (or a later one): nothing to write. */
  | { action: "none"; reason: "same_content" | "superseded" | "already_absent" }
  /** The local file is the revision's base, or there is none: write the revision at its path. */
  | { action: "write"; path: string }
  /** The local file is the base of a tombstone: delete it (to the trash, with a history version). */
  | { action: "delete"; path: string }
  /** A tombstone for content this device has since changed: the edit wins and the file stays. */
  | { action: "keep_local"; reason: "edited_since_delete" }
  /**
   * Both sides changed the file. Keep both, never overwrite silently: the winner stays at `path`,
   * the loser goes to `conflictCopy`. `incomingWins` says which is which. The local text also goes to
   * history before anything is written.
   */
  | { action: "conflict"; path: string; conflictCopy: string; incomingWins: boolean };

/**
 * `Note.md` → `Note (conflict 2026-10-30 2315).md`, numbered if taken. The same format as
 * `@offgrid/notes` `conflictCopyPath`; written here in UTC so both devices name the copy the same.
 */
export function noteConflictCopyPath(
  path: string,
  modifiedAt: string,
  exists: (path: string) => boolean = () => false,
): string {
  const d = new Date(Date.parse(modifiedAt));
  const pad = (n: number): string => String(n).padStart(2, "0");
  const stamp = Number.isFinite(d.getTime())
    ? `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`
    : "unknown";
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  const hasExt = dot > slash + 1;
  const stem = hasExt ? path.slice(0, dot) : path;
  const ext = hasExt ? path.slice(dot) : "";
  let candidate = `${stem} (conflict ${stamp})${ext}`;
  for (let n = 2; exists(candidate); n++) candidate = `${stem} (conflict ${stamp} ${n})${ext}`;
  return candidate;
}

/**
 * Decide one revision against what this device has. `seenHashes` holds every content hash this
 * device has had at the path (its history): a revision whose content is in it is old news.
 */
export function planNoteRevision(input: {
  revision: NoteFileControl;
  local: LocalNoteFile | null;
  seenHashes: ReadonlySet<string>;
  exists?: (path: string) => boolean;
}): NoteRevisionPlan {
  const { revision: r, local } = input;
  if (r.deleted) {
    if (!local) return { action: "none", reason: "already_absent" };
    if (local.contentHash === r.contentHash) return { action: "delete", path: r.path };
    return { action: "keep_local", reason: "edited_since_delete" };
  }
  if (!local) {
    // Gone here. If this device deleted it after having this content, the delete is newer.
    if (input.seenHashes.has(r.contentHash)) return { action: "none", reason: "superseded" };
    return { action: "write", path: r.path };
  }
  if (local.contentHash === r.contentHash) return { action: "none", reason: "same_content" };
  if (r.baseHash !== "" && local.contentHash === r.baseHash) return { action: "write", path: r.path };
  // Local moved past this revision already (it was an ancestor here).
  if (input.seenHashes.has(r.contentHash)) return { action: "none", reason: "superseded" };
  // Unchanged here since sync wrote it, so only one side edited: the newer revision simply wins. A
  // fast typist's revisions can arrive out of order or skip one; neither is a conflict.
  const st = local.settledAt === undefined ? NaN : Date.parse(local.settledAt);
  if (Number.isFinite(st)) {
    const rt = Date.parse(r.modifiedAt);
    const newer = rt !== st ? rt > st : r.contentHash > local.contentHash;
    return newer ? { action: "write", path: r.path } : { action: "none", reason: "superseded" };
  }
  // A real conflict. One total order on both devices: later modifiedAt wins, then the higher hash.
  const lt = Date.parse(local.modifiedAt);
  const rt = Date.parse(r.modifiedAt);
  const incomingWins = rt !== lt ? rt > lt : r.contentHash > local.contentHash;
  const loserTime = incomingWins ? local.modifiedAt : r.modifiedAt;
  return {
    action: "conflict",
    path: r.path,
    conflictCopy: noteConflictCopyPath(r.path, loserTime, input.exists),
    incomingWins,
  };
}

/**
 * A desktop tells each paired phone which vault its library is, on connect and whenever it changes.
 * The desktop is the vault authority; a phone follows it so both sides apply each other's revisions.
 */
export const NOTE_VAULT_CHANNEL = "note-vault-v1";

export interface NoteVaultNotice {
  v: 1;
  vaultId: string;
}

const VAULT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createNoteVaultNotice(vaultId: string): NoteVaultNotice {
  return { v: 1, vaultId };
}

/** The announced vault id (lower case), or null for anything that is not a notice. */
export function parseNoteVaultNotice(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const { v, vaultId } = data as Record<string, unknown>;
  if (v !== 1 || typeof vaultId !== "string" || !VAULT_ID.test(vaultId)) return null;
  return vaultId.toLowerCase();
}

/** The phone's vault: its id, whether a paired device holds it, and which desktop it follows. */
export interface NoteVaultFollowState {
  vaultId: string;
  joined: boolean;
  /** The desktop whose vault this is. Absent before any desktop announced one. */
  authority?: string;
}

/**
 * What a phone does with a desktop's vault notice. Pure.
 * - `ignore`: not from a desktop, or from a second desktop while the phone's own desktop is paired
 *   (two desktops never make the phone flip between their vaults).
 * - `confirm`: already this vault; record the desktop as its authority.
 * - `adopt`: switch to the announced vault and offer every note again under it.
 */
export function planNoteVaultFollow(
  state: NoteVaultFollowState,
  notice: {
    vaultId: string;
    deviceId: string;
    fromDesktop: boolean;
    /** Whether `state.authority` is still a paired device. */
    authorityPaired: boolean;
  },
): "ignore" | "confirm" | "adopt" {
  if (!notice.fromDesktop) return "ignore";
  if (state.authority && state.authority !== notice.deviceId && notice.authorityPaired) {
    return "ignore";
  }
  if (notice.vaultId === state.vaultId) {
    return state.joined && state.authority === notice.deviceId ? "ignore" : "confirm";
  }
  return "adopt";
}

/**
 * What a desktop does with another desktop's vault id. Pure; the desktop's half of the rule
 * whose phone half is `planNoteVaultFollow`.
 * - `adopt`: this library holds no notes yet (a fresh install), so it joins the peer's vault.
 * - `ignore`: not from a desktop, already this vault, or this library holds notes. Two libraries
 *   that both hold notes never merge on their own: they may be different vaults (work and
 *   personal), so their revisions wait for that vault instead.
 * `libraryEmpty` is asked only when it decides, since it reads the disk.
 */
export function planDesktopVaultJoin(
  state: { vaultId: string; libraryEmpty: () => boolean },
  notice: { vaultId: string; fromDesktop: boolean },
): "ignore" | "adopt" {
  if (!notice.fromDesktop || notice.vaultId === state.vaultId) return "ignore";
  return state.libraryEmpty() ? "adopt" : "ignore";
}

export interface NoteFileSyncAdapter<TStaged> {
  /** This device's file at a vault path, or null when absent. */
  readLocal(vaultId: string, path: string): MaybePromise<LocalNoteFile | null>;
  /** Content hashes this device has had at the path (from notes history). */
  seenHashes(vaultId: string, path: string): MaybePromise<ReadonlySet<string>>;
  /** Whether a vault path exists, for numbering conflict copies. */
  exists(vaultId: string, path: string): MaybePromise<boolean>;
  /** Whether this device holds the vault (a revision for an unknown vault waits). */
  vaultExists(vaultId: string): MaybePromise<boolean>;
  /** A revision already applied here (or settled as none), so a replay does nothing. */
  getRevision(syncId: string): MaybePromise<{ applied: boolean } | undefined>;
  /** Forget a revision record. Never deletes a vault file: only a tombstone revision does that. */
  forgetRevision(syncId: string): MaybePromise<void>;
  readStaged(syncId: string): MaybePromise<StagedNoteFile<TStaged> | undefined>;
  deleteStaged(syncId: string): MaybePromise<void>;
  /**
   * Carry out a plan. For `write`, `delete` and `conflict` the host first keeps the current local
   * text in notes history (`outside` / `trashed` / `conflict`), then writes. For `conflict` it writes
   * the winner at `path` and the loser at `conflictCopy`: the staged bytes are the incoming side.
   * Records the revision as applied.
   */
  apply(input: {
    plan: NoteRevisionPlan;
    revision: NoteFileControl;
    staged: TStaged | null;
  }): MaybePromise<void>;
}

export type NoteFileSyncResult =
  | Exclude<ControlledFileSyncResult, "waiting_for_dependency">
  | "waiting_for_vault";

const noteResult = (r: ControlledFileSyncResult): NoteFileSyncResult =>
  r === "waiting_for_dependency" ? "waiting_for_vault" : r;

/**
 * Notes vault sync over the generic controlled-file owner. Revisions with bytes take the generic
 * path (either arrival order, verified bytes, record tombstones); a deletion is a revision without
 * bytes and is decided directly. Every decision for one vault path is serialized, so a delete and
 * an edit of the same file can't interleave.
 */
export class NoteFileSync<TStaged> {
  private readonly controlled: ControlledFileSync<
    NoteFileControl,
    NoteFileTransferMetadata,
    TStaged,
    { applied: boolean }
  >;
  private readonly paths = new KeyedSerialQueue<string>();
  /** Tombstones that arrived before their vault. The durable log replays them after a restart. */
  private readonly waitingTombstones = new Map<string, NoteFileControl>();
  private readonly onPlan?: (plan: NoteRevisionPlan, revision: NoteFileControl) => void;

  constructor(
    private readonly adapter: NoteFileSyncAdapter<TStaged>,
    options: {
      observer?: ControlledFileSyncObserver<NoteFileControl>;
      trace?: (event: ControlledFileSyncTrace) => void;
      durableControls?: DurableControlLog;
      /** Every plan carried out, for the host's log. A conflict is the line worth showing. */
      onPlan?: (plan: NoteRevisionPlan, revision: NoteFileControl) => void;
    } = {},
  ) {
    this.onPlan = options.onPlan;
    this.controlled = new ControlledFileSync({
      ...(options.observer ? { observer: options.observer } : {}),
      ...(options.trace ? { trace: options.trace } : {}),
      ...(options.durableControls ? { durableControls: options.durableControls } : {}),
      describeMismatch: noteFileControlMismatches,
      adapter: {
        getRecord: (syncId) => adapter.getRevision(syncId),
        // A revision is immutable: a second put of the same record changes nothing.
        updateRecord: () => undefined,
        deleteRecord: (syncId) => adapter.forgetRevision(syncId),
        dependencyReady: (control) => adapter.vaultExists(control.vaultId),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        importRecord: ({ control, staged }) => this.decide(control, staged),
      },
      parseControl: parseNoteFileControl,
      metadataMatchesControl: noteFileMetadataMatchesControl,
    });
  }

  private decide(revision: NoteFileControl, staged: TStaged | null): Promise<void> {
    return this.paths.run(`${revision.vaultId}\u0000${revision.path}`, async () => {
      const [local, seen] = await Promise.all([
        this.adapter.readLocal(revision.vaultId, revision.path),
        this.adapter.seenHashes(revision.vaultId, revision.path),
      ]);
      // Numbering a conflict copy needs a sync answer; ask for the first few names up front.
      const taken = new Set<string>();
      if (local && !revision.deleted) {
        for (let n = 1; n <= 5; n++) {
          const probe = planNoteRevision({
            revision,
            local,
            seenHashes: seen,
            exists: (p) => taken.has(p),
          });
          if (probe.action !== "conflict") break;
          if (!(await this.adapter.exists(revision.vaultId, probe.conflictCopy))) break;
          taken.add(probe.conflictCopy);
        }
      }
      const plan = planNoteRevision({ revision, local, seenHashes: seen, exists: (p) => taken.has(p) });
      await this.adapter.apply({ plan, revision, staged });
      this.onPlan?.(plan, revision);
    });
  }

  async applyControlPut(syncId: string, fields: Record<string, unknown>): Promise<NoteFileSyncResult> {
    const control = parseNoteFileControl(syncId, fields);
    if (control?.deleted) {
      // A tombstone revision carries no bytes; it is decided as soon as its vault is here.
      const existing = await this.adapter.getRevision(syncId);
      if (existing?.applied) return "updated";
      if (!(await this.adapter.vaultExists(control.vaultId))) {
        this.waitingTombstones.set(syncId, control);
        return "waiting_for_vault";
      }
      this.waitingTombstones.delete(syncId);
      await this.decide(control, null);
      return "imported";
    }
    return noteResult(await this.controlled.applyControlPut(syncId, fields));
  }

  /** The revision RECORD is gone. The file stays: deleting a file takes a tombstone revision. */
  async applyControlDelete(syncId: string): Promise<NoteFileSyncResult> {
    return noteResult(await this.controlled.applyControlDelete(syncId));
  }

  async staged(metadata: NoteFileTransferMetadata): Promise<NoteFileSyncResult> {
    return noteResult(await this.controlled.staged(metadata));
  }

  /** A vault arrived on this device: revisions waiting for it can apply now. */
  async vaultAvailable(vaultId: string): Promise<void> {
    for (const [syncId, control] of [...this.waitingTombstones]) {
      if (control.vaultId !== vaultId) continue;
      this.waitingTombstones.delete(syncId);
      await this.decide(control, null);
    }
    await this.controlled.retryWhere((control) => control.vaultId === vaultId);
  }
}
