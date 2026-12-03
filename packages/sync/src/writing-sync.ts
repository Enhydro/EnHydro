// Scribe across devices: learned words, dismissed flags, Scribe-wide preferences and style guides.
//
// No new transport. Learned items and preferences are op-store records (like `model_setting`), so
// the op-log's per-record last-writer-wins does the merge:
// - a learned item is its own record, keyed by its content, so the same word learned on two
//   devices is one record; learning is a put, removing is a tombstone. The set is the union of
//   learns minus later removals.
// - a preference is one record per key; the later write wins.
// Style guides are files: revisions over the Notes file-sync owner, under their own entity so they
// follow the "Writing" switch in Devices, not Notes.
import { NoteFileSync, type NoteFileSyncAdapter } from "./note-file-sync";
import {
  createNoteFileStateFields,
  createNoteFileTransferMetadata,
  parseNoteFileTransferMetadataFor,
  type NoteFileDescriptor,
  type NoteFileStateFields,
  type NoteFileTransferMetadata,
} from "./transfer/note-file";
import type { FileRequestMessage } from "./types";

// ---- learned words and "Wrong" dismissals -------------------------------------------------------

export const WRITING_LEARNED_ENTITY = "writing_learned";
const MAX_LEARNED_VALUE = 128;

export type WritingLearned =
  /** Added to the dictionary, or "Wrong" on a spelling flag. */
  | { kind: "term"; term: string }
  /** "Wrong" on a rule: stop flagging this kind of thing. */
  | { kind: "rule-muted"; ruleId: string };

export interface WritingLearnedFields extends Record<string, unknown> {
  kind: WritingLearned["kind"];
  value: string;
  learned_at: number;
}

const learnedValue = (item: WritingLearned): string =>
  item.kind === "term" ? item.term.normalize("NFC").trim() : item.ruleId.trim();

const validLearnedValue = (value: unknown): value is string =>
  typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= MAX_LEARNED_VALUE && !/[\n\r\0]/.test(value);

/** The record id: the same item on every device ("term:wednesday", "rule:passive-voice"). */
export function writingLearnedEntityId(item: WritingLearned): string {
  const value = learnedValue(item);
  return item.kind === "term" ? `term:${value.toLowerCase()}` : `rule:${value}`;
}

export function createWritingLearnedFields(item: WritingLearned, learnedAt: number): WritingLearnedFields {
  return { kind: item.kind, value: learnedValue(item), learned_at: learnedAt };
}

/** Admit a learned record on receive; null means drop it. */
export function parseWritingLearned(entityId: string, fields: Record<string, unknown>): WritingLearned | null {
  const { kind, value } = fields;
  if (!validLearnedValue(value)) return null;
  if (kind !== "term" && kind !== "rule-muted") return null;
  const item: WritingLearned = kind === "term" ? { kind, term: value } : { kind, ruleId: value };
  return writingLearnedEntityId(item) === entityId ? item : null;
}

// ---- Scribe-wide preferences --------------------------------------------------------------------

export const WRITING_PREFERENCE_ENTITY = "writing_preference";

/** The @offgrid/writing actions behind Improve, Clearer, Shorter, Persuasive and Structure. */
export const WRITING_SYNCED_REWRITE_MODES = ["improve", "simplify", "shorten", "persuasive", "structure"] as const;
export type WritingSyncedRewriteMode = (typeof WRITING_SYNCED_REWRITE_MODES)[number];

export interface WritingPreferenceValues {
  enabled: boolean;
  defaultRewriteMode: WritingSyncedRewriteMode;
  /** "Show changes" (WritingSettings.showDiff). */
  showChanges: boolean;
}

/**
 * The only preferences that leave the device. Per-device switches ("Other apps", "Browser", the
 * hotkey, pause, trigger) depend on the device and never sync.
 */
export const WRITING_SYNCED_PREFERENCES = ["enabled", "defaultRewriteMode", "showChanges"] as const satisfies readonly (keyof WritingPreferenceValues)[];
export type WritingSyncedPreference = (typeof WRITING_SYNCED_PREFERENCES)[number];

export type WritingPreference = {
  [K in WritingSyncedPreference]: { key: K; value: WritingPreferenceValues[K] };
}[WritingSyncedPreference];

const validPreference: { [K in WritingSyncedPreference]: (v: unknown) => v is WritingPreferenceValues[K] } = {
  enabled: (v): v is boolean => typeof v === "boolean",
  showChanges: (v): v is boolean => typeof v === "boolean",
  defaultRewriteMode: (v): v is WritingSyncedRewriteMode =>
    typeof v === "string" && (WRITING_SYNCED_REWRITE_MODES as readonly string[]).includes(v),
};

const isSyncedPreference = (key: unknown): key is WritingSyncedPreference =>
  typeof key === "string" && (WRITING_SYNCED_PREFERENCES as readonly string[]).includes(key);

/** The record id is the key. */
export function createWritingPreferenceFields(preference: WritingPreference): Record<string, unknown> {
  return { key: preference.key, value: preference.value };
}

/** Admit a preference record on receive. An unknown or per-device key, or a bad value, is null. */
export function parseWritingPreference(entityId: string, fields: Record<string, unknown>): WritingPreference | null {
  const { key, value } = fields;
  if (!isSyncedPreference(key) || key !== entityId) return null;
  return validPreference[key](value) ? ({ key, value } as WritingPreference) : null;
}

// ---- style guides ------------------------------------------------------------------------------

export const WRITING_STYLE_GUIDE_ENTITY = "writing_style_guide";
export const WRITING_STYLE_GUIDE_MIME = "application/vnd.offgrid.writing-style-guide";
/** The style-guides folder, as one vault with the same id on every device. */
export const WRITING_STYLE_GUIDE_VAULT_ID = "5c1b2e4a-7d3f-4e8a-9b61-0f2d8c7a3e15";

/** A style guide is a top-level Markdown file ("brand_voice.md"); nothing else syncs. */
export function isWritingStyleGuidePath(path: unknown): path is string {
  return typeof path === "string" && /^[^/\\\0]{1,251}\.md$/i.test(path) && !path.startsWith(".") && path.trim() === path;
}

const styleGuideRevision = (revision: NoteFileDescriptor): boolean =>
  revision.vaultId === WRITING_STYLE_GUIDE_VAULT_ID && isWritingStyleGuidePath(revision.path);

export function createWritingStyleGuideStateFields(revision: NoteFileDescriptor): NoteFileStateFields {
  if (!styleGuideRevision(revision)) throw new Error("not a style guide revision");
  return createNoteFileStateFields(revision);
}

export function createWritingStyleGuideTransferMetadata(revision: NoteFileDescriptor): NoteFileTransferMetadata {
  if (!styleGuideRevision(revision)) throw new Error("not a style guide revision");
  return createNoteFileTransferMetadata(revision);
}

export function parseWritingStyleGuideTransferMetadata(request: FileRequestMessage): NoteFileTransferMetadata {
  const metadata = parseNoteFileTransferMetadataFor(request, WRITING_STYLE_GUIDE_MIME);
  if (!styleGuideRevision(metadata)) throw new Error("invalid writing style guide transfer metadata");
  return metadata;
}

/**
 * The style-guide owner: the Notes revision owner over the style-guides folder. Only the fixed
 * vault exists here, and a revision whose path is not a top-level `.md` settles as nothing to do,
 * so a malformed or foreign revision never writes a file.
 */
export function createWritingStyleGuideSync<TStaged>(
  adapter: NoteFileSyncAdapter<TStaged>,
  options?: ConstructorParameters<typeof NoteFileSync<TStaged>>[1],
): NoteFileSync<TStaged> {
  // Delegate method by method: a class-instance adapter keeps its `this`.
  return new NoteFileSync<TStaged>(
    {
      readLocal: (vaultId, path) => adapter.readLocal(vaultId, path),
      seenHashes: (vaultId, path) => adapter.seenHashes(vaultId, path),
      exists: (vaultId, path) => adapter.exists(vaultId, path),
      vaultExists: (vaultId) => vaultId === WRITING_STYLE_GUIDE_VAULT_ID,
      getRevision: (syncId) => adapter.getRevision(syncId),
      forgetRevision: (syncId) => adapter.forgetRevision(syncId),
      readStaged: (syncId) => adapter.readStaged(syncId),
      deleteStaged: (syncId) => adapter.deleteStaged(syncId),
      apply: (input) =>
        adapter.apply(
          styleGuideRevision(input.revision) ? input : { ...input, plan: { action: "none", reason: "superseded" } },
        ),
    },
    options,
  );
}
