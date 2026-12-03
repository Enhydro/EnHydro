// @offgrid/rag/documents — documents attached to a chat: ingest, hybrid retrieval, packing and
// prompt shape. Its own entry so `@offgrid/rag` stays free of the splitter dependency for callers
// that only need chunking (mobile).

export type {
  ConversationDocumentsPort,
  DocumentChunk,
  DocumentIndexStore,
  DocumentPage,
  DocumentPhase,
  DocumentProgress,
  DocumentSource,
  DocumentState,
  EmbedPort,
  ExtractPort,
  KeywordHit,
  KeywordSearchPort,
  PageOcrPort,
  ProjectDocumentsPort,
  RerankPort,
  Scheduler,
  StoredDocument,
} from './ports';
export { cleanPages, normalizeText, stripRunningHeaders } from './clean';
export { pageNeedsOcr } from './page-quality';
export { textParts } from './parts';
export { CHUNK_CHARS, CHUNK_OVERLAP, contextualHeader, estimateTokens, indexedText, splitPages } from './split';
export { contentTerms, isBroadQuestion } from './broad';
export { applyRerank, fuseRankings, keywordWeight, passageKey, rankByVector, RRF_K, type RankedPassage } from './fusion';
export { documentMap, evenlySpread, kmeansRepresentatives } from './map';
export {
  documentBudget,
  packDocuments,
  packedKeys,
  DEFAULT_PREFILL_TOKENS_PER_SECOND,
  FIRST_ANSWER_SECONDS,
  type DocumentBudget,
  type DocumentBudgetInput,
  type PackDocument,
  type PackedDocument,
  type PackedPassage,
  type PackResult,
} from './context';
export {
  checkCitations,
  expandCitationGroups,
  documentBlocks,
  retrievalQuery,
  parseSearchBlock,
  searchBlock,
  type SearchBlockPassage,
  splitCitations,
  type CitationSegment,
  type CitedSource,
  type DocumentBlocks,
} from './prompt';
export { DOCUMENT_SCHEMA_VERSION, DocumentIngestService, type DocumentIngestDeps, type IndexSnapshot } from './ingest';
export {
  describeTurnStatus,
  DocumentTurnService,
  INDEX_WAIT_MS,
  type DocumentScope,
  type DocumentTurnStatus,
  type FoundPassage,
  type DocumentTurnDeps,
  type DocumentTurnInput,
  type DocumentTurnResult,
  type DocumentTurnSummary,
  type ProjectDocumentsMode,
} from './turn';
