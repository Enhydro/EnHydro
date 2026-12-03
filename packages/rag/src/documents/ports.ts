// Documents attached to a chat: the shapes and the ports an app implements. Everything else in
// this folder is pure and shared by desktop and mobile; an app supplies extraction, embeddings,
// keyword search, reranking, OCR and storage behind these interfaces.

/** One page of a document. Transcripts use a timestamp label in place of a page number. */
export interface DocumentPage {
  /** 1-based page number (or segment index for transcripts). */
  page: number;
  text: string;
  /** The page has no usable text layer and should be read by OCR. */
  needsOcr?: boolean;
  /** Shown instead of "p. N" when present (e.g. "12:40" for a transcript). */
  label?: string;
}

/** A document as the conversation knows it. `id` is the SHA-256 of its content. */
export interface DocumentSource {
  id: string;
  name: string;
  kind: string;
  /** Local file the content can be read from. */
  path?: string;
  /** Inline text (pasted text, transcripts, or a synced preview when the file is not here). */
  text?: string;
}

export type DocumentState = 'reading' | 'indexing' | 'ready' | 'failed';

export interface StoredDocument {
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

export interface DocumentChunk {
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

export interface ExtractPort {
  /** Stream pages as they are read. Resolves with the page count once every page is read. */
  extract(
    source: DocumentSource,
    options: { signal?: AbortSignal; onPages: (pages: DocumentPage[]) => void }
  ): Promise<{ pageCount: number }>;
}

export interface EmbedPort {
  /** Identity of the embedding model, stored with the vectors. */
  readonly embedder: string;
  embedPassages(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}

export interface KeywordHit {
  documentId: string;
  position: number;
  score: number;
}

export interface KeywordSearchPort {
  /** Best keyword matches across the given documents, best first. */
  search(documentIds: string[], query: string, limit: number): Promise<KeywordHit[]>;
}

export interface RerankPort {
  /** Relevance score per passage, same order as `passages`. Higher is better. */
  rerank(query: string, passages: string[]): Promise<number[]>;
}

export interface PageOcrPort {
  /** Read the given pages of a document. Pages it cannot read come back with empty text. */
  recognize(
    source: DocumentSource,
    pages: number[],
    options: { signal?: AbortSignal; onPage?: (page: DocumentPage) => void }
  ): Promise<DocumentPage[]>;
}

export interface DocumentIndexStore {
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
  listDocuments(): Promise<{ id: string; lastUsedAt: number }[]>;
}

export interface ConversationDocumentsPort {
  /** Every document attached anywhere in the conversation, oldest first. */
  list(conversationId: string): Promise<DocumentSource[]>;
  /** Documents the user excluded from this conversation's answers. */
  excluded(conversationId: string): Promise<Set<string>>;
}

/** A project's knowledge base: documents every chat in the project can use. */
export interface ProjectDocumentsPort {
  /** Enabled knowledge-base documents of the project this conversation belongs to. */
  forConversation(conversationId: string): Promise<DocumentSource[]>;
  /** Enabled knowledge-base documents of a project. */
  forProject(projectId: string): Promise<DocumentSource[]>;
}

export interface Scheduler {
  /** Resolves when background work may continue (e.g. no chat reply is being generated). */
  yieldToForeground(): Promise<void>;
}

export type DocumentPhase = 'reading' | 'ocr' | 'indexing' | 'ready' | 'failed';

export interface DocumentProgress {
  id: string;
  name: string;
  phase: DocumentPhase;
  done: number;
  total: number;
  pageCount: number;
  error?: string;
}
