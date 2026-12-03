interface FrontmatterSplit {
    /** The fences and everything between them, plus the line break after the closing fence. '' when none. */
    frontmatter: string;
    /** The YAML between the fences. */
    yaml: string;
    /** Everything after `frontmatter`. */
    body: string;
    /** Offset of `body` in the text (= frontmatter.length). */
    bodyStart: number;
}
declare function splitFrontmatter(text: string): FrontmatterSplit;
/** Put a frontmatter block back on a body. With an unchanged frontmatter this is the identity. */
declare function joinFrontmatter(frontmatter: string, body: string): string;
type YamlValue = string | number | boolean | null | YamlValue[];
/**
 * Read top-level keys: `key: value`, `key: [a, b]`, and `key:` followed by `- item` lines.
 * Nested maps and multi-line strings are kept as their raw text. Never throws.
 */
declare function parseFrontmatter(yaml: string): Record<string, YamlValue>;
/** `tags` / `tag` from frontmatter, without a leading '#'. */
declare function frontmatterTags(data: Record<string, YamlValue>): string[];
/** `aliases` / `alias` from frontmatter. Aliases may contain spaces, so only lists and commas split. */
declare function frontmatterAliases(data: Record<string, YamlValue>): string[];

type LinkKind = 'wikilink' | 'markdown';
interface ParsedLink {
    kind: LinkKind;
    /** `![[x]]` or `![](x)`. */
    embed: boolean;
    /** The note or file as written, without `#heading`, `#^block` or `|alias`. '' for `[[#heading]]` (this note). */
    target: string;
    heading?: string;
    block?: string;
    /** `[[note|alias]]`, or the text of a Markdown link. */
    alias?: string;
    /** The whole link, `[[` to `]]` (or `![` to `)`). */
    span: [number, number];
    /** The `target` part only: what a rename rewrites. */
    targetSpan: [number, number];
    /** Markdown links only: the target was percent-encoded or wrapped in `<>`. */
    encoding?: 'percent' | 'angle' | 'plain';
    /** Inside YAML frontmatter (a property value). */
    inFrontmatter: boolean;
}
interface ParsedTag {
    /** Without '#', as written (case kept). Nested tags keep their '/'. */
    tag: string;
    /** Null for a frontmatter tag. */
    span: [number, number] | null;
}
interface ParsedHeading {
    level: number;
    text: string;
    span: [number, number];
}
interface ParsedBlockId {
    id: string;
    /** The `^id` marker. */
    span: [number, number];
    /** The block (line or paragraph) it names. */
    blockSpan: [number, number];
}
interface ParsedNote {
    frontmatter: string;
    properties: Record<string, YamlValue>;
    aliases: string[];
    links: ParsedLink[];
    tags: ParsedTag[];
    headings: ParsedHeading[];
    blockIds: ParsedBlockId[];
    /** Spans never treated as prose: code, comments, frontmatter. */
    skipped: [number, number][];
}
/** Code fences, inline code and HTML comments in `text`, from `from` on. */
declare function codeRanges(text: string, from?: number): [number, number][];
/**
 * One character of a `[[link]]` target: anything but a bracket or a line break, or a whole
 * `[bracketed]` part of a note's name (`[[[draft] Plan]]`). Obsidian cannot link such names; we can,
 * and every parser of a link (here, Page view, the pickers) is built from this one pattern.
 */
declare const WIKI_INNER: string;
/** Parse every link, tag, heading and block id in a note. */
declare function parseNote(text: string): ParsedNote;
/** A heading's text as Obsidian matches it in `[[note#heading]]`: case-insensitive, spaces collapsed. */
declare function headingKey(h: string): string;

/** The line a note carries where its table of contents goes. */
declare const TOC_MARKER = "[TOC]";
/** True when a line is the table-of-contents marker. */
declare const isTocLine: (line: string) => boolean;
interface TocEntry {
    /** 1 for `#`, 2 for `##`, and so on. */
    level: number;
    text: string;
    /** What `[[note#heading]]` matches (headingKey). */
    key: string;
    /** Where the heading starts in the note. */
    offset: number;
}
/** The headings of a note, in order, outside code. The note's title (a lone top `#`) is left out
 *  when the note has one, since a contents list under the title need not repeat it. */
declare function tableOfContents(text: string): TocEntry[];

/** A new note's file name: its first heading, else its first line; 'Untitled' when it has none. */
declare function titleOf(text: string): string;
/**
 * What a note says, for a list row: its text after the title line, as plain words (no Markdown
 * marks, links shown by their names), on one line. '' when there is nothing more.
 */
declare function excerptOf(text: string, title: string, max?: number): string;

interface ResolvedLink {
    source: string;
    link: ParsedLink;
    /** The vault path it points to, or null when no such file exists. */
    path: string | null;
    /** For `#heading` / `#^block`: whether the target note has it. Undefined when not asked or unresolved. */
    anchorFound?: boolean;
}
interface Mention {
    source: string;
    /** Offsets of the mention in the source note. */
    span: [number, number];
    /** The name or alias it matched, as written in the source. */
    text: string;
    /** The line it is on, for display. */
    line: string;
}
interface TagCount {
    /** As first written (case kept). */
    tag: string;
    count: number;
    paths: string[];
}
interface Completion {
    path: string;
    /** The note's name, or the alias that matched. */
    label: string;
    alias?: string;
}
declare class LinkIndex {
    private readonly files;
    /** Lowercased path → path. */
    private readonly byPath;
    /** Lowercased link name → paths with that name. */
    private readonly byName;
    /** Lowercased link key of a target → notes that link to something by that key. */
    private readonly linkers;
    /** Lowercased tag → (path → count). */
    private readonly tagIndex;
    private readonly tagCase;
    private namesCache;
    private version;
    /** Bumps on every change, so a view can tell whether to redraw. */
    get revision(): number;
    /** Add or update a file. Pass the text for notes; other files (attachments) need none. */
    set(path: string, text?: string): void;
    remove(path: string): void;
    /** Move a file in the index (the text is unchanged). Links in other notes are not rewritten; see planRename. */
    move(from: string, to: string): void;
    private drop;
    has(path: string): boolean;
    /** Every indexed path. */
    paths(): string[];
    notes(): string[];
    text(path: string): string | null;
    parsed(path: string): ParsedNote | null;
    /** Paths whose link name is `name` (case-insensitive). */
    pathsNamed(name: string): string[];
    private exact;
    /**
     * The path a link target points to from `from`, or null. `kind` matters only for Markdown
     * links, which are relative to the source folder first.
     */
    resolve(target: string, from: string, kind?: ParsedLink['kind']): string | null;
    /** Resolve a parsed link, checking its #heading or #^block in the target. */
    resolveLink(link: ParsedLink, source: string): ResolvedLink;
    /** Links out of a note, resolved. */
    outgoing(path: string): ResolvedLink[];
    /** Links into a note from other notes (and from itself, by name). */
    backlinks(path: string): ResolvedLink[];
    /** Links whose target doesn't exist. */
    unresolved(): ResolvedLink[];
    /**
     * Plain-text mentions of a note's name or aliases in other notes, outside links, code and
     * frontmatter. Whole words, case-insensitive. Scans the notes' text: call it for the open note,
     * not for the whole vault.
     */
    unlinkedMentions(path: string): Mention[];
    /**
     * Known note names (and aliases) in `text` that aren't linked: what "typing a known name
     * suggests a link" needs. Longest match wins. Offsets into `text`.
     */
    linkableNames(text: string, exclude?: string): {
        span: [number, number];
        path: string;
        text: string;
    }[];
    /** Link autocomplete: notes and aliases matching `query`, best first. */
    complete(query: string, limit?: number): Completion[];
    /** Every tag with how many times it is used and where. Nested tags count only as themselves. */
    tags(): TagCount[];
    /** Notes with `tag`; with `nested`, also its children (`#a` finds `#a/b`). */
    notesWithTag(tag: string, nested?: boolean): string[];
    private namesOf;
    private nameMap;
}

interface Move {
    from: string;
    to: string;
}
interface TextChange {
    /** [start, end) in the file's current text. */
    span: [number, number];
    text: string;
}
interface FileEdit {
    /** The file's path BEFORE the moves. Apply the edits, then move the files. */
    path: string;
    changes: TextChange[];
}
interface RenamePlan {
    moves: Move[];
    edits: FileEdit[];
    /** How many links the plan rewrites. */
    linkCount: number;
}
/** Apply non-overlapping changes to a text. Pure. */
declare function applyTextChanges(text: string, changes: TextChange[]): string;
/**
 * Expand a folder move into one move per file inside it. A file move passes through unchanged.
 */
declare function expandMoves(index: LinkIndex, moves: Move[]): Move[];
/**
 * Plan the link rewrites for moving or renaming files or folders. Pure: reads the index, changes
 * nothing. The host applies `edits` to the files (each against its current text), then moves them,
 * then updates the index.
 */
declare function planRename(index: LinkIndex, movesIn: Move[]): RenamePlan;

type GraphNodeKind = 'note' | 'attachment' | 'unresolved' | 'tag';
interface GraphNode {
    /** A vault path, `unresolved:<target>` or `tag:<tag>`. */
    id: string;
    kind: GraphNodeKind;
    label: string;
    /** Edges in + out. */
    degree: number;
}
interface GraphEdge {
    source: string;
    target: string;
    kind: 'link' | 'embed' | 'tag';
    /** Links between the same pair are folded into one edge. */
    count: number;
}
interface GraphModel {
    nodes: GraphNode[];
    edges: GraphEdge[];
}
interface GraphOptions {
    includeUnresolved?: boolean;
    includeTags?: boolean;
    includeAttachments?: boolean;
    /** Drop notes with no edges. */
    hideOrphans?: boolean;
    /** Local graph: only nodes within `depth` steps of this path. */
    focus?: string;
    depth?: number;
}
declare function buildGraph(index: LinkIndex, opts?: GraphOptions): GraphModel;

/** Why a version exists. */
type VersionReason = 'edit' | 'restore'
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
 | 'conflict';
interface HistoryVersion {
    /** Milliseconds since the epoch, as a string; unique per file. */
    id: string;
    /** Seconds since the epoch: when the version was first written. */
    at: number;
    /** Seconds: when it was last folded into. */
    end: number;
    why: VersionReason;
    chars: number;
    words: number;
}
declare const HISTORY_RULES: {
    /** Saves closer than this fold into one version. */
    readonly foldSeconds: 300;
    /** A deletion bigger than this many characters keeps the version before it. */
    readonly bigDeletionChars: 200;
    /** ... or bigger than this share of a text of `bigDeletionMinChars` or more. */
    readonly bigDeletionShare: 0.2;
    readonly bigDeletionMinChars: 50;
    /** Every version younger than this is kept. */
    readonly keepAllDays: 30;
    /** The newest N are always kept. */
    readonly keepNewest: 20;
};
/** Reasons whose text reached the file on disk (the others were kept aside). */
declare const WRITTEN_REASONS: ReadonlySet<VersionReason>;
/** Characters as the person sees them (code points; close to Swift's Character count). */
declare function charCount(text: string): number;
declare function wordCount(text: string): number;
/** Local calendar day of a time in seconds. Injected in tests and on hosts with another calendar. */
type DayKey = (seconds: number) => string;
declare const localDay: DayKey;
type RecordPlan = 
/** The text equals the last version: nothing to write. */
{
    action: 'skip';
}
/** Overwrite the last version's text (`id`) and store `versions`. */
 | {
    action: 'replace';
    id: string;
    versions: HistoryVersion[];
}
/** Write the text as a new version `id`, delete the texts of `prune`, store `versions`. */
 | {
    action: 'append';
    id: string;
    versions: HistoryVersion[];
    prune: string[];
};
interface RecordInput {
    /** The stored index, oldest first. */
    versions: HistoryVersion[];
    /** The text of the last version, or null when there is none (or it can't be read). */
    lastText: string | null;
    text: string;
    why: VersionReason;
    /** Seconds since the epoch. */
    now: number;
    dayKey?: DayKey;
}
/** Decide how to keep `text` as a version. Mirrors `Notes.record`. */
declare function planRecord(input: RecordInput): RecordPlan;
/** Past 30 days, one version a day (the day's last); the newest 20 always stay. */
declare function pruneVersions(versions: HistoryVersion[], now: number, dayKey?: DayKey): {
    keep: HistoryVersion[];
    prune: string[];
};
/** The last version whose text reached the disk: what Off Grid last wrote. */
declare function lastWritten(versions: HistoryVersion[]): HistoryVersion | undefined;
type SavePlan = 
/** The file changed on disk since it was opened: ask before writing over it. */
{
    action: 'conflict';
}
/**
 * Write. When `keepDisk` is set, first record what is on disk with that reason (the file as it
 * was before the first save, or another app's change). Then record the new text with `why`.
 */
 | {
    action: 'write';
    keepDisk: 'original' | 'outside' | null;
    why: 'edit' | 'restore';
};
interface SaveInput {
    /** mtime (seconds) of the file now; 0 when it doesn't exist. */
    diskMtime: number;
    /** mtime when the editor loaded it; 0 for a new file. */
    seenMtime: number;
    force: boolean;
    /** The text on disk now, or null when missing, unreadable or too big. */
    diskText: string | null;
    /** The text Off Grid last wrote (the `lastWritten` version's text), or null. */
    writtenText: string | null;
    /** True when the file has no versions yet. */
    noHistory: boolean;
    restore?: boolean;
}
/** Decide a save. Mirrors `Notes.save`: a 0.5 s mtime slack, then keep what's on disk if it's new to history. */
declare function planSave(input: SaveInput): SavePlan;
type ExternalChangePlan = 
/** The editor has no unsaved edits: load the disk text. */
{
    action: 'reload';
}
/**
 * The editor has unsaved edits and the disk changed too: keep both. The editor keeps its text;
 * the disk text goes to history (`outside`) and to a conflict copy beside the note. Nothing is
 * overwritten silently.
 */
 | {
    action: 'keep-both';
    conflictCopy: string;
}
/** The disk text equals the editor text: nothing to do. */
 | {
    action: 'none';
};
/** What to do when the file changes on disk under an open editor (sync, Obsidian, a phone). */
declare function planExternalChange(input: {
    path: string;
    dirty: boolean;
    editorText: string;
    diskText: string;
    /** Seconds. */
    now: number;
    exists?: (path: string) => boolean;
}): ExternalChangePlan;
/** `Note.md` → `Note (conflict 2026-10-30 2315).md`, numbered if taken. */
declare function conflictCopyPath(path: string, nowSeconds: number, exists?: (p: string) => boolean): string;
/** The path a history moves to when `from` is renamed or moved to `to`, or null if unaffected. */
declare function movedHistoryPath(historyPath: string, from: string, to: string): string | null;
/**
 * Join two histories (the moved file's onto one that already had that path): all versions, by
 * time. Ids are unique per millisecond; a clash keeps both by bumping the later one.
 */
declare function mergeHistories(a: HistoryVersion[], b: HistoryVersion[]): {
    versions: HistoryVersion[];
    renamed: {
        from: string;
        to: string;
    }[];
};

type BlockKind = 'frontmatter' | 'heading' | 'paragraph' | 'list' | 'quote' | 'callout' | 'code' | 'math' | 'table' | 'rule' | 'html' | 'embed';
interface Block {
    /** Index in the original note. */
    id: number;
    kind: BlockKind;
    /** [start, end) of the block's content (no trailing line break). */
    start: number;
    end: number;
    /** The line breaks and blank lines after the block, up to the next block (or the end). */
    gap: string;
}
interface BlockMap {
    source: string;
    /** Blank lines before the first block. */
    lead: string;
    blocks: Block[];
}
/** Split a note into blocks. `source === lead + Σ(content + gap)` always. */
declare function splitBlocks(source: string): BlockMap;
/** A block's original text. */
declare function blockText(map: BlockMap, b: Block): string;
/** One block of the note being saved: an original block kept as-is, or new Markdown. */
type BlockEdit = {
    keep: number;
}
/** `replaces`: the original block this one edits (its gap is reused). */
 | {
    text: string;
    replaces?: number;
};
/**
 * Compose the note from `edits`, in order. Kept blocks are copied byte-for-byte with their gaps.
 * With `edits` = every block kept, the result is the source exactly.
 */
declare function applyBlockEdits(map: BlockMap, edits: BlockEdit[]): string;
/**
 * Save from an editor that only gives Markdown per block. `loaded[i]` is what the editor's
 * serializer produced for original block i when the note was opened; `current` is what it
 * produces now. A current block equal to a loaded one (matched in order, LCS) is unchanged and
 * written from the original bytes; the rest take the editor's Markdown. Serializer quirks on
 * untouched blocks (bullet style, escaping, frontmatter) therefore never reach the file.
 */
declare function saveChangedBlocks(map: BlockMap, loaded: string[], current: string[]): string;
/**
 * Can Page view hold this note without losing anything? Notes with syntax the rich editor can't
 * represent open in Markdown view instead, with the reason. The editor passes the kinds of syntax
 * it supports; the default is what the Tiptap nodes in the plan cover.
 */
declare function pageViewBlockers(source: string, supported?: ReadonlySet<string>): string[];
declare const DEFAULT_PAGE_VIEW_SUPPORT: ReadonlySet<string>;

declare const NOTE_EXT = ".md";
declare function isNote(path: string): boolean;
declare function dirname(path: string): string;
declare function basename(path: string): string;
/** The name a note is linked by: its file name without `.md`. Other files keep their extension. */
declare function linkName(path: string): string;
declare function join(dir: string, rel: string): string;
/** Resolve `.` and `..`, collapse slashes, drop a leading '/'. '..' above the root is dropped. */
declare function normalize(path: string): string;
/** The relative path from directory `fromDir` to `to`. */
declare function relative(fromDir: string, to: string): string;
/** Encode a path for a Markdown link the way Obsidian writes it: spaces and a few others. */
declare function encodeLinkPath(path: string): string;

export { type Block, type BlockEdit, type BlockKind, type BlockMap, type Completion, DEFAULT_PAGE_VIEW_SUPPORT, type DayKey, type ExternalChangePlan, type FileEdit, type FrontmatterSplit, type GraphEdge, type GraphModel, type GraphNode, type GraphNodeKind, type GraphOptions, HISTORY_RULES, type HistoryVersion, LinkIndex, type LinkKind, type Mention, type Move, NOTE_EXT, type ParsedBlockId, type ParsedHeading, type ParsedLink, type ParsedNote, type ParsedTag, type RecordInput, type RecordPlan, type RenamePlan, type ResolvedLink, type SaveInput, type SavePlan, TOC_MARKER, type TagCount, type TextChange, type TocEntry, type VersionReason, WIKI_INNER, WRITTEN_REASONS, type YamlValue, applyBlockEdits, applyTextChanges, basename, blockText, buildGraph, charCount, codeRanges, conflictCopyPath, dirname, encodeLinkPath, excerptOf, expandMoves, frontmatterAliases, frontmatterTags, headingKey, isNote, isTocLine, join, joinFrontmatter, lastWritten, linkName, localDay, mergeHistories, movedHistoryPath, normalize, pageViewBlockers, parseFrontmatter, parseNote, planExternalChange, planRecord, planRename, planSave, pruneVersions, relative, saveChangedBlocks, splitBlocks, splitFrontmatter, tableOfContents, titleOf, wordCount };
