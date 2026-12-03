// History rules, ported from Olympus Notes (`app/notes.swift`, "history"). Every version of every
// file is kept so no text is ever lost. These are the decisions only; the host stores the
// versions (one text file per version plus an index) and reads the disk.
//
//   - Saves within 5 minutes of each other fold into one version, unless the save deletes a lot
//     (over 200 characters, or a fifth of a text of 50+ characters): then the version before the
//     deletion stays as it was.
//   - A restore, text you chose not to keep, a change made in another app, and the file as it was
//     before Off Grid first wrote it each get their own version.
//   - Versions are kept for good: past 30 days, the last one of each day, and always the newest 20.
//   - A rename or a move takes the history along; a folder's move takes every file's inside it.

/** Why a version exists. */
export type VersionReason =
  | 'edit'
  | 'restore'
  /** The file as it was before Off Grid first saved it. */
  | 'original'
  /** A change another app made (Obsidian, a git pull, sync). */
  | 'outside'
  /** Unsaved text the person chose not to keep. */
  | 'unsaved'
  /** The text just before an older version was restored. */
  | 'before-restore'
  /** The text when the file went to the Trash. */
  | 'trashed'
  /** The other side of a sync conflict. */
  | 'conflict'

export interface HistoryVersion {
  /** Milliseconds since the epoch, as a string; unique per file. */
  id: string
  /** Seconds since the epoch: when the version was first written. */
  at: number
  /** Seconds: when it was last folded into. */
  end: number
  why: VersionReason
  chars: number
  words: number
}

export const HISTORY_RULES = {
  /** Saves closer than this fold into one version. */
  foldSeconds: 300,
  /** A deletion bigger than this many characters keeps the version before it. */
  bigDeletionChars: 200,
  /** ... or bigger than this share of a text of `bigDeletionMinChars` or more. */
  bigDeletionShare: 0.2,
  bigDeletionMinChars: 50,
  /** Every version younger than this is kept. */
  keepAllDays: 30,
  /** The newest N are always kept. */
  keepNewest: 20
} as const

/** Reasons whose text reached the file on disk (the others were kept aside). */
export const WRITTEN_REASONS: ReadonlySet<VersionReason> = new Set(['edit', 'restore', 'original', 'outside'])

/** Characters as the person sees them (code points; close to Swift's Character count). */
export function charCount(text: string): number {
  let n = 0
  for (const _ of text) n++
  return n
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

/** Local calendar day of a time in seconds. Injected in tests and on hosts with another calendar. */
export type DayKey = (seconds: number) => string

export const localDay: DayKey = (s) => {
  const d = new Date(s * 1000)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export type RecordPlan =
  /** The text equals the last version: nothing to write. */
  | { action: 'skip' }
  /** Overwrite the last version's text (`id`) and store `versions`. */
  | { action: 'replace'; id: string; versions: HistoryVersion[] }
  /** Write the text as a new version `id`, delete the texts of `prune`, store `versions`. */
  | { action: 'append'; id: string; versions: HistoryVersion[]; prune: string[] }

export interface RecordInput {
  /** The stored index, oldest first. */
  versions: HistoryVersion[]
  /** The text of the last version, or null when there is none (or it can't be read). */
  lastText: string | null
  text: string
  why: VersionReason
  /** Seconds since the epoch. */
  now: number
  dayKey?: DayKey
}

/** Decide how to keep `text` as a version. Mirrors `Notes.record`. */
export function planRecord(input: RecordInput): RecordPlan {
  const { versions, lastText, text, why, now } = input
  const dayKey = input.dayKey ?? localDay
  const chars = charCount(text)
  const words = wordCount(text)
  const last = versions[versions.length - 1]
  if (last && lastText !== null) {
    if (lastText === text) return { action: 'skip' }
    const oldChars = charCount(lastText)
    const lost = oldChars - chars
    const big =
      lost > HISTORY_RULES.bigDeletionChars ||
      (oldChars >= HISTORY_RULES.bigDeletionMinChars && lost > oldChars * HISTORY_RULES.bigDeletionShare)
    if (why === 'edit' && last.why === 'edit' && now - last.at < HISTORY_RULES.foldSeconds && !big) {
      const next = versions.slice(0, -1).concat({ ...last, end: now, chars, words })
      return { action: 'replace', id: last.id, versions: next }
    }
  }
  let ms = Math.floor(now * 1000)
  const taken = new Set(versions.map((v) => v.id))
  while (taken.has(String(ms))) ms++
  const id = String(ms)
  const all = versions.concat({ id, at: now, end: now, why, chars, words })
  const { keep, prune } = pruneVersions(all, now, dayKey)
  return { action: 'append', id, versions: keep, prune }
}

/** Past 30 days, one version a day (the day's last); the newest 20 always stay. */
export function pruneVersions(
  versions: HistoryVersion[],
  now: number,
  dayKey: DayKey = localDay
): { keep: HistoryVersion[]; prune: string[] } {
  const old = now - HISTORY_RULES.keepAllDays * 86400
  const seen = new Set<string>()
  const keep: HistoryVersion[] = []
  const prune: string[] = []
  for (let i = versions.length - 1; i >= 0; i--) {
    const v = versions[i] as HistoryVersion
    const day = dayKey(v.at)
    const firstOfDay = !seen.has(day)
    seen.add(day)
    if (v.at >= old || i >= versions.length - HISTORY_RULES.keepNewest || firstOfDay) keep.unshift(v)
    else prune.push(v.id)
  }
  return { keep, prune }
}

/** The last version whose text reached the disk: what Off Grid last wrote. */
export function lastWritten(versions: HistoryVersion[]): HistoryVersion | undefined {
  for (let i = versions.length - 1; i >= 0; i--) if (WRITTEN_REASONS.has(versions[i]!.why)) return versions[i]
  return undefined
}

export type SavePlan =
  /** The file changed on disk since it was opened: ask before writing over it. */
  | { action: 'conflict' }
  /**
   * Write. When `keepDisk` is set, first record what is on disk with that reason (the file as it
   * was before the first save, or another app's change). Then record the new text with `why`.
   */
  | { action: 'write'; keepDisk: 'original' | 'outside' | null; why: 'edit' | 'restore' }

export interface SaveInput {
  /** mtime (seconds) of the file now; 0 when it doesn't exist. */
  diskMtime: number
  /** mtime when the editor loaded it; 0 for a new file. */
  seenMtime: number
  force: boolean
  /** The text on disk now, or null when missing, unreadable or too big. */
  diskText: string | null
  /** The text Off Grid last wrote (the `lastWritten` version's text), or null. */
  writtenText: string | null
  /** True when the file has no versions yet. */
  noHistory: boolean
  restore?: boolean
}

/** Decide a save. Mirrors `Notes.save`: a 0.5 s mtime slack, then keep what's on disk if it's new to history. */
export function planSave(input: SaveInput): SavePlan {
  if (!input.force && input.seenMtime > 0 && input.diskMtime > input.seenMtime + 0.5) return { action: 'conflict' }
  const d = input.diskText
  const keepDisk = d !== null && d !== '' && d !== input.writtenText ? (input.noHistory ? 'original' : 'outside') : null
  return { action: 'write', keepDisk, why: input.restore ? 'restore' : 'edit' }
}

export type ExternalChangePlan =
  /** The editor has no unsaved edits: load the disk text. */
  | { action: 'reload' }
  /**
   * The editor has unsaved edits and the disk changed too: keep both. The editor keeps its text;
   * the disk text goes to history (`outside`) and to a conflict copy beside the note. Nothing is
   * overwritten silently.
   */
  | { action: 'keep-both'; conflictCopy: string }
  /** The disk text equals the editor text: nothing to do. */
  | { action: 'none' }

/** What to do when the file changes on disk under an open editor (sync, Obsidian, a phone). */
export function planExternalChange(input: {
  path: string
  dirty: boolean
  editorText: string
  diskText: string
  /** Seconds. */
  now: number
  exists?: (path: string) => boolean
}): ExternalChangePlan {
  if (input.diskText === input.editorText) return { action: 'none' }
  if (!input.dirty) return { action: 'reload' }
  return { action: 'keep-both', conflictCopy: conflictCopyPath(input.path, input.now, input.exists) }
}

/** `Note.md` → `Note (conflict 2026-10-30 2315).md`, numbered if taken. */
export function conflictCopyPath(path: string, nowSeconds: number, exists: (p: string) => boolean = () => false): string {
  const d = new Date(nowSeconds * 1000)
  const pad = (n: number): string => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`
  const slash = path.lastIndexOf('/')
  const dot = path.lastIndexOf('.')
  const hasExt = dot > slash + 1
  const stem = hasExt ? path.slice(0, dot) : path
  const ext = hasExt ? path.slice(dot) : ''
  let candidate = `${stem} (conflict ${stamp})${ext}`
  for (let n = 2; exists(candidate); n++) candidate = `${stem} (conflict ${stamp} ${n})${ext}`
  return candidate
}

/** The path a history moves to when `from` is renamed or moved to `to`, or null if unaffected. */
export function movedHistoryPath(historyPath: string, from: string, to: string): string | null {
  if (historyPath === from) return to
  if (historyPath.startsWith(`${from}/`)) return to + historyPath.slice(from.length)
  return null
}

/**
 * Join two histories (the moved file's onto one that already had that path): all versions, by
 * time. Ids are unique per millisecond; a clash keeps both by bumping the later one.
 */
export function mergeHistories(a: HistoryVersion[], b: HistoryVersion[]): { versions: HistoryVersion[]; renamed: { from: string; to: string }[] } {
  const ids = new Set(a.map((v) => v.id))
  const renamed: { from: string; to: string }[] = []
  const moved = b.map((v) => {
    if (!ids.has(v.id)) {
      ids.add(v.id)
      return v
    }
    let ms = Number(v.id)
    while (ids.has(String(ms))) ms++
    ids.add(String(ms))
    renamed.push({ from: v.id, to: String(ms) })
    return { ...v, id: String(ms) }
  })
  return { versions: [...a, ...moved].sort((x, y) => x.at - y.at), renamed }
}
