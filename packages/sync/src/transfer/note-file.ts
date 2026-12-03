import type { FileRequestMessage } from "../types";
import { asRecord, isPortableTimestamp, isUuid } from "./validation";

/**
 * Notes vaults over controlled file sync: Markdown notes and their attachments, by vault-relative
 * path.
 *
 * A record is one REVISION of one file, never "the file". Revisions are immutable, so the generic
 * controlled-file owner's rules (either arrival order, tombstones, verified bytes) apply unchanged,
 * and a file edited on two devices is two revisions - never one record overwritten by the other.
 * Each revision names the content it was edited from (`baseHash`); that is what tells a
 * fast-forward from a conflict on arrival (see `planNoteRevision`).
 *
 * Deleting a file is a revision too: `deleted`, with the content it deleted. A receiver deletes only
 * on such a tombstone, and only when its copy is still that content. Never because a file is
 * missing from a list.
 */
export const NOTE_FILE_ENTITY = "note_file";
export const NOTE_FILE_MIME = "application/vnd.offgrid.note-file";
/** Notes and attachments share the chat-attachment ceiling (MAX_SHARED_FILE_BYTES). */
export const MAX_NOTE_FILE_BYTES = 256 * 1024 * 1024;

export interface NoteFileDescriptor {
  /** This revision's id (UUID). */
  syncId: string;
  /** The vault (UUID), so one device can sync several. */
  vaultId: string;
  /** Vault-relative POSIX path, e.g. `Projects/Alpha.md` or `Projects/attachments/a.png`. */
  path: string;
  /** sha256 hex of this revision's bytes; for a tombstone, of the bytes it deletes. */
  contentHash: string;
  /** sha256 hex of the revision this one was edited from; '' for a new file. */
  baseHash: string;
  size: number;
  modifiedAt: string;
  deleted: boolean;
}

export interface NoteFileTransferMetadata extends NoteFileDescriptor {
  type: "offgrid-note-file";
  version: 1;
}

export interface NoteFileStateFields extends Record<string, unknown> {
  vault_id: string;
  path: string;
  content_hash: string;
  base_hash: string;
  size: number;
  modified_at: string;
  deleted: 0 | 1;
}

export type NoteFileControl = NoteFileDescriptor;

const SHA256_HEX = /^[0-9a-f]{64}$/;

/**
 * A vault-relative path that can't escape the vault on any platform: no absolute or drive paths,
 * no `.`/`..` segments, no backslashes or NUL, no empty segments, each segment a portable file name.
 * `.obsidian/` and other dot-folders are allowed as paths; whether to sync them is the host's call.
 */
export function isSafeVaultPath(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 1024) return false;
  if (value.startsWith("/") || /[\\\0]/.test(value) || /^[a-zA-Z]:/.test(value)) return false;
  return value
    .split("/")
    .every((s) => s.length > 0 && s.length <= 255 && s !== "." && s !== ".." && s.trim() === s);
}

export function createNoteFileTransferMetadata(file: NoteFileDescriptor): NoteFileTransferMetadata {
  return { type: "offgrid-note-file", version: 1, ...file };
}

export function createNoteFileStateFields(file: NoteFileDescriptor): NoteFileStateFields {
  return {
    vault_id: file.vaultId,
    path: file.path,
    content_hash: file.contentHash,
    base_hash: file.baseHash,
    size: file.size,
    modified_at: file.modifiedAt,
    deleted: file.deleted ? 1 : 0,
  };
}

function validDescriptor(d: {
  syncId: unknown;
  vaultId: unknown;
  path: unknown;
  contentHash: unknown;
  baseHash: unknown;
  size: unknown;
  modifiedAt: unknown;
  deleted: unknown;
}): boolean {
  return (
    isUuid(d.syncId) &&
    isUuid(d.vaultId) &&
    isSafeVaultPath(d.path) &&
    typeof d.contentHash === "string" &&
    SHA256_HEX.test(d.contentHash) &&
    typeof d.baseHash === "string" &&
    (d.baseHash === "" || SHA256_HEX.test(d.baseHash)) &&
    typeof d.size === "number" &&
    Number.isInteger(d.size) &&
    d.size >= 0 &&
    d.size <= MAX_NOTE_FILE_BYTES &&
    isPortableTimestamp(d.modifiedAt) &&
    typeof d.deleted === "boolean"
  );
}

/** Admit one note-file revision record before a host coordinator observes it. */
export function parseNoteFileControl(
  syncId: string,
  fields: Record<string, unknown>,
): NoteFileControl | null {
  const control = {
    syncId,
    vaultId: fields.vault_id,
    path: fields.path,
    contentHash: fields.content_hash,
    baseHash: fields.base_hash,
    size: fields.size,
    modifiedAt: fields.modified_at,
    deleted: fields.deleted === 1 ? true : fields.deleted === 0 ? false : undefined,
  };
  return validDescriptor(control) ? (control as NoteFileControl) : null;
}

/**
 * Every field that differs. A revision is immutable, so unlike a knowledge document nothing may
 * drift: bytes that don't match the record exactly are not this revision.
 */
export function noteFileControlMismatches(
  metadata: NoteFileTransferMetadata,
  control: NoteFileControl,
): readonly string[] {
  const fields: (keyof NoteFileDescriptor)[] = [
    "syncId",
    "vaultId",
    "path",
    "contentHash",
    "baseHash",
    "size",
    "deleted",
  ];
  const out: string[] = fields.filter((f) => metadata[f] !== control[f]);
  if (Date.parse(metadata.modifiedAt) !== Date.parse(control.modifiedAt)) out.push("modifiedAt");
  return out;
}

export function noteFileMetadataMatchesControl(
  metadata: NoteFileTransferMetadata,
  control: NoteFileControl,
): boolean {
  return noteFileControlMismatches(metadata, control).length === 0;
}

/** Admit note-file transfer metadata at the shared wire boundary. */
export function parseNoteFileTransferMetadata(request: FileRequestMessage): NoteFileTransferMetadata {
  return parseNoteFileTransferMetadataFor(request, NOTE_FILE_MIME);
}

/** The same admission for another kind that rides note-file revisions (style guides), by MIME. */
export function parseNoteFileTransferMetadataFor(request: FileRequestMessage, mimeType: string): NoteFileTransferMetadata {
  const metadata = asRecord(request.payload.metadata);
  if (
    request.payload.mimeType !== mimeType ||
    metadata?.type !== "offgrid-note-file" ||
    metadata.version !== 1 ||
    !validDescriptor(metadata as Parameters<typeof validDescriptor>[0]) ||
    metadata.deleted === true ||
    typeof metadata.path !== "string" ||
    request.payload.fileName !== metadata.path.split("/").at(-1)
  ) {
    throw new Error("invalid note file transfer metadata");
  }
  return request.payload.metadata as NoteFileTransferMetadata;
}
