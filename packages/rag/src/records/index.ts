// @offgrid/rag/records — search over everything the user did or saw (screen moments, actions,
// meetings, people, chats), plus the retrieval core every corpus shares: Hindi-safe FTS text and
// queries, time windows, fusion and scoring, the int8 vector index and citations.

export type {
  EntityRecallPort,
  QueryEmbedPort,
  RecordHit,
  RecordRerankPort,
  RecordSearchStatus,
  RecordSource,
  RecordVectorPort,
  ScoredRecord,
} from './ports';
export { describeRecordStatus } from './ports';
export { RecordSearchService, type RecordSearchDeps, type RecordSearchOptions, type RecordSearchResult } from './service';
export { recordBlock, type RecordBlock } from './blocks';

export {
  FTS_SCHEMA_VERSION,
  FTS_TOKENIZE,
  FTS_TRIGRAM_TOKENIZE,
  ftsQuery,
  ftsTrigramQuery,
  ftsTypeahead,
  needsTrigram,
  normaliseForIndex,
  type TrigramQuery,
} from '../retrieval/text';
export {
  DAY_MS,
  formatDay,
  formatItemTime,
  parseTimeWindow,
  resolveDatesRule,
  timeAnchor,
  withoutTimePhrase,
  type TimeWindow,
} from '../retrieval/time';
export {
  combinedScore,
  fillByBudget,
  fuseLists,
  jaccard,
  mmr,
  setJaccard,
  wordSet,
  rankSeed,
  recencyOf,
  RRF_K60,
  temporalProximity,
  type Fused,
  type RankList,
} from '../retrieval/rank';
export { resolveDueAt } from '../retrieval/due';
export { calibrate, Int8Index, quantize, type Int8Calibration, type VectorHit } from '../retrieval/int8';
export {
  CITED_SENTENCES_FORMAT,
  CITED_SENTENCES_SCHEMA,
  CitationRegistry,
  keepCitedSentences,
  quoteAppears,
  type CitedSentence,
} from '../retrieval/cite';
export {
  formatTurnTime,
  groupLines,
  MEETING_MAP_FORMAT,
  MEETING_MAP_SCHEMA,
  MEETING_SUMMARY_FORMAT,
  MEETING_SUMMARY_SCHEMA,
  MeetingDigest,
  meetingDocumentText,
  meetingMapPrompt,
  meetingReducePrompt,
  meetingTurns,
  packTurns,
  parseMeetingMap,
  parseMeetingSummary,
  parseTranscriptLine,
  renderTurn,
  summaryWordTarget,
  transcriptLine,
  type MeetingItem,
  type MeetingMap,
  type MeetingSummary,
  type MeetingTurn,
} from './meeting';
export { reduceMeetingNotes } from './meeting';
