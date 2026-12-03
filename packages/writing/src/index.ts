// @offgrid/writing — public entry.
//
// Scribe's engine, pure TypeScript (no Electron, DOM or Node built-ins), so the same code runs in
// the browser extension's content script, a renderer Web Worker, the desktop main process and
// Hermes on phones.
//   - Contracts: Issue, the ports (CompletionClient, ContextStore, DictionaryProvider,
//     GrammarChecker) and the /v1/writing/* request/response shapes.
//   - Live: createChecker(), an incremental checker that rechecks only changed paragraphs.
//   - Review and rewrite: WritingService, rewrite prompts (1 or 3 options), tone.
//   - Dictation: formatDictation().
//   - Quality gate: the M2 F0.5 scorer and the false-flag count.

// ---- contracts ----
export * from './engine/types'
export * from './api'

// ---- live checking ----
export {
  createChecker,
  createDictionaryProvider,
  splitParagraphs,
  type CheckerOptions,
  type IncrementalChecker,
  type Paragraph
} from './checker'
export {
  createSpeller,
  loadEnglishDictionary,
  setEnglishDictionarySource,
  spellerFromWordList,
  type Speller,
  type SpellerOptions
} from './dictionary'
export { protectedRanges, protectedBlocks } from './protect'
export { detectLanguage } from './language'

// ---- engine ----
export * from './engine/settings'
export { RuleProofreader, isContraction, UNKNOWN_WORD_MESSAGE, type ProofreadOptions } from './engine/proofread'
export { mergeIssues } from './engine/merge'
export {
  buildRewritePrompt,
  buildLayoutPrompt,
  layOut,
  buildCompanionPrompt,
  buildRewriteOptionsPrompt,
  parseRewriteOptions,
  RewriteOptionsSplitter,
  REWRITE_OPTION_SEPARATOR,
  softerRequest,
  NO_AI_TELLS,
  LlmProofreader,
  LlmRewriter,
  rewriteKeepingShape
} from './engine/rewrite'
export { draftAsks, missingAsks } from './engine/asks'
export { restoreAuxiliaries, keepsTense } from './engine/auxiliaries'
export { DEFAULT_RULES, runRules, commaSplice } from './engine/rules/catalog'
export type { Rule, RuleContext } from './engine/rules/types'
export { toSegments, applyReplacement, replaceRange, removeSpan, type Segment } from './engine/decorate'
export { candidateStems, isDerivedWord } from './engine/morphology'
export { SymSpell, damerauLevenshtein, type SpellSuggestion } from './engine/spell/symspell'
export { tokenizeWords, segmentSentences, type Token, type Sentence } from './engine/segment'
export { scoreText } from './engine/score'
export { analyzeDocument, type DocumentReport } from './engine/report'
export { readabilitySpans, type ReadabilitySpan } from './engine/readability-spans'
export { countSyllables } from './engine/syllables'
export { composeStyleContext, activeGuides, type StyleGuide, type ComposeStyleInput } from './engine/style'
export { parseVerbVocab, applyLabel, decodeEdits, type WordTok } from './engine/gector/decode'
export { WritingService, type WritingServiceDeps } from './service'
export {
  replyFacts,
  wantsTimes,
  candidateNames,
  freeSlots,
  zoneLabel,
  type BusyTime,
  type KnownEntity,
  type ReplyFactsInput,
  type FreeSlotOptions
} from './reply-facts'

// ---- the writing standard ----
export {
  WRITING_STANDARD,
  PERSUASIVE_STANDARD,
  SLOP_WORDS,
  SLOP_VERBS,
  EMPTY_PHRASES,
  WEASEL_PHRASES,
  SUMMARY_OPENERS,
  ING_ANALYSIS,
  CHAT_SHORTHAND,
  STANDARD_LIMITS,
  KEEP_SHAPE,
  STRUCTURE_STANDARD,
  STRUCTURE_FORMAT,
  type PhraseFix
} from './standard'
export {
  markdownBlocks,
  blockShape,
  compareShape,
  linkTargets,
  rebuildList,
  replaceBlocks,
  undoAddedStructure,
  compareLayout,
  keepsWords,
  tightenLists,
  bulletsToMarkdown,
  markdownToBullets,
  markdownPlain,
  type BulletText,
  wordsOf,
  type MdBlock,
  type MdBlockKind,
  type MdListItem,
  type BlockShape
} from './markdown'
export { DEFAULT_FORMAT_TARGETS, formatTargetFor, type FormatTarget } from './format-targets'

// ---- the request contract: wording action + tone + layout, rich input ----
export {
  composeRewriteRequest,
  parseRewriteApiRequest,
  toRewriteRequest,
  requestMarkdown,
  rewriteParts,
  type RewriteChoice,
  type RewriteParts
} from './request'
export { htmlToMarkdown, markdownToHtml } from './html'

// ---- a corrected sentence back into fixes ----
export { diffToIssues, joinWords, wordSpans, type WordSpan } from './grammar-diff'

// ---- the choice a rewrite starts from ----
export { isMarkdownShaped, firstChoice, voiceEditFor, type ChoiceParts } from './choice'
// Where Scribe may help: one rule for every surface (fields.ts).
export { isProseField, nonProseReason, OPT_OUT_ATTRIBUTES, QUIET_ATTRIBUTES, type FieldFacts } from './fields'

// ---- words every surface shares ----
export { CATEGORY_LABELS, ERROR_COPY, I18N_KEYS, SCRIBE_COPY, learnedLine } from './copy'

// ---- a local model's answer, before it is a version ----
export { insideThinking, stripThinking, stripPreamble, withoutThinking, classifyVersion, type VersionOutcome } from './model-output'

// ---- showing and applying issues ----
export {
  ISSUE_GROUP,
  issueGroup,
  isLive,
  issueAt,
  ignoreKey,
  stillValid,
  shiftIssues,
  fixAllOrder,
  fixAll,
  applySureFixes,
  type IssueGroup
} from './issues'

// ---- what a one-tap rewrite takes from a text box ----
export {
  lineAt,
  blockAt,
  selectionAt,
  paragraphAt,
  contextAround,
  worthImproving,
  sentenceCount,
  wordCount,
  MIN_SENTENCES,
  MIN_WORDS,
  CONTEXT_CHARS,
  finishedSentence,
  type RewriteSpan
} from './paragraph'
export { STANDARD_RULES } from './engine/rules/standard'
export {
  youWeRatio,
  wallOfText,
  WALL_OF_TEXT_WORDS,
  soWhatReview,
  buildSoWhatPrompt,
  parseSoWhat,
  proseParagraphs,
  isCleanReview,
  needsLayout,
  parseReviewSignals,
  mergeReview,
  NO_SIGNALS,
  type MergedReview,
  scoreReview,
  type YouWeRatio,
  type SoWhatFinding,
  type WallOfTextFinding,
  type ReviewSignals,
  type ParagraphRef
} from './review'

// ---- tone ----
export { readTone, readToneDeep, buildTonePrompt, badgeTone, type BadgeTone } from './tone'

// ---- dictation ----
export { formatDictation, formatSpoken, applySpokenCorrections, structureText, type DictationTarget } from './dictation'

// ---- rewrite-quality eval (run on a model by the host) ----
export {
  REWRITE_EVAL_CASES,
  checkRewrite,
  runRewriteEval,
  type RewriteEvalCase,
  type RewriteEvalResult,
  type RewriteEvalReport
} from './eval'

// ---- quality gate ----
export {
  parseM2,
  issuesToEdits,
  scoreSentence,
  scoreM2,
  scoreFalseFlags,
  fBeta,
  compareToBaseline,
  type Edit,
  type M2Sentence,
  type Counts,
  type GrammarScore,
  type FalseFlagScore,
  type QualityBaseline
} from './quality'
