// @offgrid/notes — public entry.
//
// Notes logic with Obsidian behaviour, shared by desktop, phones and sync. Pure TypeScript: no file
// access, no Electron, DOM or Node built-ins. The host reads and writes files and feeds the text in.
//   - Parsing: [[note]], [[note|alias]], [[note#heading]], [[note#^block]], ![[embed]], Markdown
//     links, #tags, headings, block ids; a byte-preserving YAML frontmatter split.
//   - LinkIndex: incremental (one file per change); backlinks, unlinked mentions, tags, autocomplete.
//   - planRename: the link rewrites that keep links working after a rename or move.
//   - buildGraph: the graph view's model.
//   - History: the version rules from Olympus Notes, plus sync-conflict decisions.
//   - Blocks: the change map that lets Page view save only the blocks you changed.

export {
  splitFrontmatter,
  joinFrontmatter,
  parseFrontmatter,
  frontmatterTags,
  frontmatterAliases,
  type FrontmatterSplit,
  type YamlValue
} from './frontmatter'
export {
  parseNote,
  WIKI_INNER,
  codeRanges,
  headingKey,
  type LinkKind,
  type ParsedLink,
  type ParsedTag,
  type ParsedHeading,
  type ParsedBlockId,
  type ParsedNote
} from './parse'
export { tableOfContents, isTocLine, TOC_MARKER, type TocEntry } from './toc'
export { titleOf, excerptOf } from './title'
export { LinkIndex, type ResolvedLink, type Mention, type TagCount, type Completion } from './link-index'
export {
  planRename,
  expandMoves,
  applyTextChanges,
  type Move,
  type TextChange,
  type FileEdit,
  type RenamePlan
} from './rename'
export {
  buildGraph,
  type GraphModel,
  type GraphNode,
  type GraphEdge,
  type GraphNodeKind,
  type GraphOptions
} from './graph'
export {
  HISTORY_RULES,
  WRITTEN_REASONS,
  planRecord,
  pruneVersions,
  lastWritten,
  planSave,
  planExternalChange,
  conflictCopyPath,
  movedHistoryPath,
  mergeHistories,
  charCount,
  wordCount,
  localDay,
  type VersionReason,
  type HistoryVersion,
  type RecordPlan,
  type RecordInput,
  type SavePlan,
  type SaveInput,
  type ExternalChangePlan,
  type DayKey
} from './history'
export {
  splitBlocks,
  blockText,
  applyBlockEdits,
  saveChangedBlocks,
  pageViewBlockers,
  DEFAULT_PAGE_VIEW_SUPPORT,
  type Block,
  type BlockKind,
  type BlockMap,
  type BlockEdit
} from './blocks'
export {
  NOTE_EXT,
  isNote,
  dirname,
  basename,
  linkName,
  join,
  normalize,
  relative,
  encodeLinkPath
} from './paths'
