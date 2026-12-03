/** One page of a document. Transcripts use a timestamp label in place of a page number. */
interface DocumentPage {
    /** 1-based page number (or segment index for transcripts). */
    page: number;
    text: string;
    /** The page has no usable text layer and should be read by OCR. */
    needsOcr?: boolean;
    /** Shown instead of "p. N" when present (e.g. "12:40" for a transcript). */
    label?: string;
}
/** A document as the conversation knows it. `id` is the SHA-256 of its content. */
interface DocumentSource {
    id: string;
    name: string;
    kind: string;
    /** Local file the content can be read from. */
    path?: string;
    /** Inline text (pasted text, transcripts, or a synced preview when the file is not here). */
    text?: string;
}
type DocumentState = 'reading' | 'indexing' | 'ready' | 'failed';
interface StoredDocument {
    id: string;
    name: string;
    kind: string;
    state: DocumentState;
    pageCount: number;
    chunkCount: number;
    embeddedCount: number;
    /** Pages that had no readable text and could not be read by OCR (yet). */
    unreadablePages: number;
    /** Embedding model the vectors were made with. A different model re-embeds. */
    embedder: string;
    schemaVersion: number;
    error?: string;
    createdAt: number;
    lastUsedAt: number;
}
interface DocumentChunk {
    documentId: string;
    /** Insertion order. Unique per document; pages read later by OCR get later positions. */
    position: number;
    page: number;
    label?: string;
    heading?: string;
    text: string;
    /** Estimated tokens of `text`. */
    tokens: number;
}
interface ExtractPort {
    /** Stream pages as they are read. Resolves with the page count once every page is read. */
    extract(source: DocumentSource, options: {
        signal?: AbortSignal;
        onPages: (pages: DocumentPage[]) => void;
    }): Promise<{
        pageCount: number;
    }>;
}
interface EmbedPort {
    /** Identity of the embedding model, stored with the vectors. */
    readonly embedder: string;
    embedPassages(texts: string[]): Promise<number[][]>;
    embedQuery(text: string): Promise<number[]>;
}
interface KeywordHit {
    documentId: string;
    position: number;
    score: number;
}
interface KeywordSearchPort {
    /** Best keyword matches across the given documents, best first. */
    search(documentIds: string[], query: string, limit: number): Promise<KeywordHit[]>;
}
interface RerankPort {
    /** Relevance score per passage, same order as `passages`. Higher is better. */
    rerank(query: string, passages: string[]): Promise<number[]>;
}
interface PageOcrPort {
    /** Read the given pages of a document. Pages it cannot read come back with empty text. */
    recognize(source: DocumentSource, pages: number[], options: {
        signal?: AbortSignal;
        onPage?: (page: DocumentPage) => void;
    }): Promise<DocumentPage[]>;
}
interface DocumentIndexStore {
    getDocument(id: string): Promise<StoredDocument | null>;
    putDocument(document: StoredDocument): Promise<void>;
    updateDocument(id: string, patch: Partial<StoredDocument>): Promise<void>;
    putPages(id: string, pages: DocumentPage[]): Promise<void>;
    readPages(id: string): Promise<DocumentPage[]>;
    /** Remove every chunk and vector of a document (before a re-index). */
    clearChunks(id: string): Promise<void>;
    /** Append chunks; keyword search sees them at once. */
    appendChunks(id: string, chunks: DocumentChunk[]): Promise<void>;
    readChunks(id: string): Promise<DocumentChunk[]>;
    /** Vectors for positions `from`, `from + 1`, … */
    putVectors(id: string, from: number, vectors: number[][]): Promise<void>;
    /** Vectors by position. Missing positions are absent from the map. */
    readVectors(id: string): Promise<Map<number, Float32Array>>;
    putMap(id: string, positions: number[]): Promise<void>;
    readMap(id: string): Promise<number[] | null>;
    deleteDocument(id: string): Promise<void>;
    listDocuments(): Promise<{
        id: string;
        lastUsedAt: number;
    }[]>;
}
interface ConversationDocumentsPort {
    /** Every document attached anywhere in the conversation, oldest first. */
    list(conversationId: string): Promise<DocumentSource[]>;
    /** Documents the user excluded from this conversation's answers. */
    excluded(conversationId: string): Promise<Set<string>>;
}
/** A project's knowledge base: documents every chat in the project can use. */
interface ProjectDocumentsPort {
    /** Enabled knowledge-base documents of the project this conversation belongs to. */
    forConversation(conversationId: string): Promise<DocumentSource[]>;
    /** Enabled knowledge-base documents of a project. */
    forProject(projectId: string): Promise<DocumentSource[]>;
}
interface Scheduler {
    /** Resolves when background work may continue (e.g. no chat reply is being generated). */
    yieldToForeground(): Promise<void>;
}
type DocumentPhase = 'reading' | 'ocr' | 'indexing' | 'ready' | 'failed';
interface DocumentProgress {
    id: string;
    name: string;
    phase: DocumentPhase;
    done: number;
    total: number;
    pageCount: number;
    error?: string;
}

/** Ligatures, soft hyphens, non-breaking spaces, words hyphenated across a line break. */
declare function normalizeText(text: string): string;
/** Remove headers, footers and page numbers that repeat across pages. */
declare function stripRunningHeaders(pages: DocumentPage[]): DocumentPage[];
/** Every page normalised, with running matter removed. */
declare function cleanPages(pages: DocumentPage[]): DocumentPage[];

declare function pageNeedsOcr(text: string): boolean;

/** Text without pages, cut at paragraph boundaries into labelled parts. */
declare function textParts(text: string): DocumentPage[];

/** ~900 chars ≈ 220 tokens: under MiniLM's 256-token limit, large enough to answer from. */
declare const CHUNK_CHARS = 900;
declare const CHUNK_OVERLAP = 150;
/** Estimate tokens: CJK characters cost 1/1.5 tokens; other code points cost 1/4. */
declare function estimateTokens(text: string): number;
/** "Iliad.pdf › Book IX › p. 214": prepended to a passage for keyword search and embeddings. */
declare function contextualHeader(name: string, chunk: Pick<DocumentChunk, 'page' | 'label' | 'heading'>): string;
/** The text that keyword search and embeddings index for a passage. */
declare function indexedText(name: string, chunk: DocumentChunk): string;
/**
 * Split pages into passages that never cross a page, so every passage has one page to cite.
 * `startPosition` continues numbering for pages added later (OCR); `heading` carries the heading
 * in force from the previous page.
 */
declare function splitPages(documentId: string, kind: string, pages: DocumentPage[], startPosition?: number, heading?: string): Promise<{
    chunks: DocumentChunk[];
    heading?: string;
}>;

/** Words that carry meaning: letters or digits, at least 3 long, not a stop-word. */
declare function contentTerms(text: string): string[];
declare function isBroadQuestion(question: string): boolean;

declare const RRF_K = 60;
interface RankedPassage {
    documentId: string;
    position: number;
    score: number;
}
declare function passageKey(documentId: string, position: number): string;
/** GPT4All's weight for the keyword list: 0.9 for a quoted phrase, else 0.25 + 0.5 / terms². */
declare function keywordWeight(query: string): number;
/** Rank every chunk that has a vector by cosine similarity to the (normalised) query vector. */
declare function rankByVector(query: number[] | null, vectors: Map<string, Float32Array>, limit: number): RankedPassage[];
/** Weighted RRF over a keyword list and a vector list. Either may be empty. */
declare function fuseRankings(query: string, keyword: KeywordHit[], vector: RankedPassage[]): RankedPassage[];
/** Reorder the head of a ranking by reranker scores; the tail keeps its fused order. */
declare function applyRerank(ranked: RankedPassage[], head: number, scores: number[]): RankedPassage[];

/** Indices spread evenly through 1..n-1 at any cut-off: n/2, n/4, 3n/4, n/8, … */
declare function evenlySpread(n: number): number[];
/**
 * Representative positions, biggest cluster first. `vectors` holds one normalised vector per
 * position in `positions` (same order).
 */
declare function kmeansRepresentatives(positions: number[], vectors: Float32Array[]): number[];
/**
 * The map for one document: the opening passage, then representatives (or an even spread through
 * the document while vectors are missing).
 */
declare function documentMap(positions: number[], vectors: Map<number, Float32Array>): number[];

/** Seconds of prompt reading the first answer may spend on documents. */
declare const FIRST_ANSWER_SECONDS = 8;
/** Assumed prompt-reading speed when none has been measured (Apple M-series, ~9B model). */
declare const DEFAULT_PREFILL_TOKENS_PER_SECOND = 450;
interface DocumentBudgetInput {
    ctx: number;
    replyReserve: number;
    systemTokens: number;
    requiredToolTokens: number;
    historyTokens: number;
    questionTokens: number;
    /** Measured prompt-reading speed of the active model, if known. */
    prefillTokensPerSecond?: number;
    /** A remote server: no local reading-time cap. */
    remote?: boolean;
    /** Shrink everything (0–1): a retry after the model said the prompt did not fit. */
    scale?: number;
}
interface DocumentBudget {
    /** Everything the documents may use on this turn. */
    total: number;
    /** The stable part. Depends only on the model's window and speed, so it does not move per turn. */
    stable: number;
    /** A document set at or under this size goes in whole. */
    wholeLimit: number;
}
declare function documentBudget(input: DocumentBudgetInput): DocumentBudget;
interface PackDocument {
    id: string;
    name: string;
    kind: string;
    pageCount: number;
    unreadablePages: number;
    /** Still being read or indexed: pages read so far, when not finished. */
    readPages?: number;
    chunks: DocumentChunk[];
    /** Page text, when the caller loaded it for a possible whole-document answer. */
    pages?: DocumentPage[];
    /** Map positions: opening first, then representatives. */
    map: number[];
}
interface PackedPassage {
    documentId: string;
    position: number;
    page: number;
    label?: string;
    heading?: string;
    text: string;
}
interface PackedDocument {
    id: string;
    name: string;
    kind: string;
    pageCount: number;
    whole: boolean;
    passages: PackedPassage[];
    totalPassages: number;
    unreadablePages: number;
    readPages?: number;
}
interface PackResult {
    mode: 'whole' | 'retrieved';
    stable: PackedDocument[];
    turn: PackedDocument[];
}
interface PackInput {
    documents: PackDocument[];
    /** Hybrid ranking for this question, best first (fused, then reranked). */
    ranked: RankedPassage[];
    broad: boolean;
    budget: DocumentBudget;
    /** Passages the previous answer used (AnythingLLM's fillSourceWindow): kept for follow-ups. */
    previous?: string[];
    /** The question is a short follow-up ("tell me more"). */
    followUp?: boolean;
    countTokens: (text: string) => number;
}
declare function packDocuments(input: PackInput): PackResult;
/** Passage keys a packed answer used, for the next turn's follow-up boost. */
declare function packedKeys(result: PackResult): string[];

interface CitedSource {
    /** "S3": what the model writes, and the 1-based place in the turn's source list. */
    id: string;
    documentId: string;
    name: string;
    page: number;
    label?: string;
    heading?: string;
    position: number;
    snippet: string;
}
interface DocumentBlocks {
    /** After the system prompt; identical across turns while the documents do not change. */
    stable: string;
    /** Prepended to this turn's question. Empty when every document is in the stable block. */
    turn: string;
    sources: CitedSource[];
}
declare function documentBlocks(result: PackResult): DocumentBlocks;
/**
 * A document search as a tool result: passages as `<source>` blocks tagged with the numbers the host
 * gave them (`ids[i]`, after the turn's own sources), so the answer cites them like any passage.
 */
declare function searchBlock(query: string, found: {
    documentId: string;
    name: string;
    page: number;
    label?: string;
    position: number;
    text: string;
}[], ids: number[]): {
    text: string;
    sources: CitedSource[];
};
/** One passage of a search tool result, for showing it as a row instead of raw text. */
interface SearchBlockPassage {
    id: string;
    document: string;
    page?: number;
    label?: string;
    text: string;
}
/** The passages of a `searchBlock` result (empty for any other text). */
declare function parseSearchBlock(result: string): SearchBlockPassage[];
/** `[S5, S13]` (a model's grouped tags) as `[S5][S13]`, so each one links to its passage. */
declare function expandCitationGroups(answer: string): string;
/** Drop `[S#]` tags that point at no source, so a citation never leads nowhere. */
declare function checkCitations(answer: string, sourceCount: number): string;
/** What to search for: the question, plus the previous one when this is a short follow-up. */
declare function retrievalQuery(question: string, previousQuestions: string[], followUp: boolean): string;
type CitationSegment = {
    kind: 'text';
    text: string;
} | {
    kind: 'citation';
    index: number;
    text: string;
};
/** Answer text cut into plain text and `[S#]` tags, for a host to render the tags as source pills. */
declare function splitCitations(answer: string): CitationSegment[];

/** Bump when splitting or cleaning changes: stored documents re-index lazily. */
declare const DOCUMENT_SCHEMA_VERSION = 1;
interface DocumentIngestDeps {
    extract: ExtractPort;
    store: DocumentIndexStore;
    scheduler: Scheduler;
    embed?: EmbedPort | null;
    ocr?: PageOcrPort | null;
    onProgress?: (progress: DocumentProgress) => void;
    now?: () => number;
    /** Background failures that do not fail the document (e.g. the embedding model is missing). */
    onWarning?: (message: string, error: unknown) => void;
}
interface IndexSnapshot {
    document: StoredDocument;
    chunks: DocumentChunk[];
    vectors: Map<number, Float32Array>;
    map: number[];
}
declare class DocumentIngestService {
    private readonly deps;
    private readonly running;
    private readonly progress;
    private readonly cache;
    private controller;
    constructor(deps: DocumentIngestDeps);
    private now;
    private report;
    /** The last progress reported for a document in this session. */
    progressOf(id: string): DocumentProgress | undefined;
    /** Start (or join) ingesting a document. Never rejects; failures are recorded on the document. */
    ingest(source: DocumentSource): Promise<void>;
    isRunning(id: string): boolean;
    /** Stop background work (app quit). Stored progress lets the next run resume. */
    shutdown(): void;
    private run;
    private embed;
    private ocr;
    /** What is ready for a turn, waiting up to `waitMs` for a running ingest. */
    snapshot(id: string, waitMs: number): Promise<IndexSnapshot | null>;
    /** Delete documents that no conversation references and that have not been used for `maxAgeMs`. */
    collectGarbage(referenced: Set<string>, maxAgeMs: number): Promise<string[]>;
    /** Delete documents right away (their last conversation was deleted). */
    forget(ids: string[]): Promise<void>;
}

/** How long a turn waits for a document still being indexed before answering with what is ready. */
declare const INDEX_WAIT_MS = 1500;
interface DocumentTurnDeps {
    ingest: DocumentIngestService;
    store: DocumentIndexStore;
    conversations: ConversationDocumentsPort;
    /** The project knowledge base; absent where there are no projects. */
    projects?: ProjectDocumentsPort;
    keyword: KeywordSearchPort;
    embed?: EmbedPort | null;
    rerank?: RerankPort | null;
    countTokens: (text: string) => number;
    onWarning?: (message: string, error: unknown) => void;
}
/** What a turn is doing with its documents, for a live status line. */
type DocumentTurnStatus = {
    kind: 'opening';
    documents: number;
} | {
    kind: 'waiting';
    name: string;
} | {
    kind: 'searching';
    documents: number;
} | {
    kind: 'ranking';
    passages: number;
};
/** The status line both apps show while a turn reads its documents. */
declare function describeTurnStatus(status: DocumentTurnStatus): string;
/** Which documents a turn or a search sees: a conversation's, a project's, or both. */
interface DocumentScope {
    conversationId?: string;
    /** For a project chat that has no saved conversation yet. */
    projectId?: string;
    /** Exactly these indexed documents (e.g. meeting transcripts), by id. */
    documentIds?: string[];
}
interface DocumentTurnInput {
    conversationId?: string;
    projectId?: string;
    /** Documents attached to this message (they may not be saved to the conversation yet). */
    current: DocumentSource[];
    question: string;
    previousQuestions: string[];
    /** Passage keys the previous answer used. */
    previousSources?: string[];
    budget: DocumentBudgetInput;
    waitMs?: number;
    onStatus?: (status: DocumentTurnStatus) => void;
    /**
     * How a project's knowledge base joins the turn. 'when-needed' adds none of it: the model
     * searches it (its knowledge-base tool) only when a question needs it, so a turn that does not
     * pays nothing for a large knowledge base. 'relevant' searches it for every question and adds
     * the best passages. 'every-answer' (when unset) reads every project document like an attachment.
     */
    projectDocuments?: ProjectDocumentsMode;
}
type ProjectDocumentsMode = 'when-needed' | 'relevant' | 'every-answer';
/** One passage found by a knowledge-base search, ready to cite. */
interface FoundPassage {
    documentId: string;
    name: string;
    page: number;
    label?: string;
    position: number;
    text: string;
}
interface DocumentTurnSummary {
    id: string;
    name: string;
    pageCount: number;
    passages: number;
    pages: number[];
    whole: boolean;
    readPages?: number;
    unreadablePages: number;
}
interface DocumentTurnResult {
    stable: string;
    turn: string;
    sources: CitedSource[];
    usedKeys: string[];
    mode: PackResult['mode'];
    broad: boolean;
    documents: DocumentTurnSummary[];
}
declare class DocumentTurnService {
    private readonly deps;
    constructor(deps: DocumentTurnDeps);
    /**
     * The project's knowledge base first (it changes least, so it keeps the stable block cacheable),
     * then the conversation's documents in attach order, then this turn's; minus excluded ones.
     */
    documentsFor(scope: DocumentScope, current: DocumentSource[], options?: {
        includeProject?: boolean;
    }): Promise<DocumentSource[]>;
    /** The project knowledge base in scope: the project's own, or the conversation's project. */
    private projectDocuments;
    prepare(input: DocumentTurnInput): Promise<DocumentTurnResult | null>;
    private prepareDocuments;
    /**
     * The best passages for a query across the documents in scope (or one of them, by name): the
     * model's own lookup when it has tools (LibreChat's file_search, Jan's retrieve).
     */
    searchPassages(scope: DocumentScope, query: string, options?: {
        limit?: number;
        documentName?: string;
        onStatus?: (status: DocumentTurnStatus) => void;
    }): Promise<FoundPassage[]>;
    /** The best `limit` passages for a query across these documents (indexed ones only). */
    private findPassages;
    /**
     * A document search as a tool result. `citationId` gives each passage its `[S#]` number: the
     * host reuses the number of a passage the turn already cited and appends new ones after it.
     */
    searchForTool(scope: DocumentScope, query: string, citationId: (passage: FoundPassage) => number, options?: {
        documentName?: string;
        onStatus?: (status: DocumentTurnStatus) => void;
    }): Promise<{
        text: string;
        sources: CitedSource[];
    }>;
    /** Keyword + vector ranking fused by RRF, then the head reranked by a cross-encoder. */
    private rank;
}

export { CHUNK_CHARS, CHUNK_OVERLAP, type CitationSegment, type CitedSource, type ConversationDocumentsPort, DEFAULT_PREFILL_TOKENS_PER_SECOND, DOCUMENT_SCHEMA_VERSION, type DocumentBlocks, type DocumentBudget, type DocumentBudgetInput, type DocumentChunk, type DocumentIndexStore, type DocumentIngestDeps, DocumentIngestService, type DocumentPage, type DocumentPhase, type DocumentProgress, type DocumentScope, type DocumentSource, type DocumentState, type DocumentTurnDeps, type DocumentTurnInput, type DocumentTurnResult, DocumentTurnService, type DocumentTurnStatus, type DocumentTurnSummary, type EmbedPort, type ExtractPort, FIRST_ANSWER_SECONDS, type FoundPassage, INDEX_WAIT_MS, type IndexSnapshot, type KeywordHit, type KeywordSearchPort, type PackDocument, type PackResult, type PackedDocument, type PackedPassage, type PageOcrPort, type ProjectDocumentsMode, type ProjectDocumentsPort, RRF_K, type RankedPassage, type RerankPort, type Scheduler, type SearchBlockPassage, type StoredDocument, applyRerank, checkCitations, cleanPages, contentTerms, contextualHeader, describeTurnStatus, documentBlocks, documentBudget, documentMap, estimateTokens, evenlySpread, expandCitationGroups, fuseRankings, indexedText, isBroadQuestion, keywordWeight, kmeansRepresentatives, normalizeText, packDocuments, packedKeys, pageNeedsOcr, parseSearchBlock, passageKey, rankByVector, retrievalQuery, searchBlock, splitCitations, splitPages, stripRunningHeaders, textParts };
