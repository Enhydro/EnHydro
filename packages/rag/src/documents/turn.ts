// One turn's documents: the project's knowledge base plus every document attached anywhere in the
// conversation (minus the ones the user excluded), rebuilt for this question. Documents never ride in history, so they never cause
// compaction and are never forgotten on the next question (Open WebUI re-retrieves every chat file
// each turn; NotebookLM keeps sources with the notebook).

import { contentTerms, isBroadQuestion } from './broad';
import { cleanPages } from './clean';
import {
  documentBudget,
  packDocuments,
  packedKeys,
  type DocumentBudgetInput,
  type PackDocument,
  type PackResult,
} from './context';
import { applyRerank, fuseRankings, passageKey, rankByVector, type RankedPassage } from './fusion';
import type { DocumentIngestService, IndexSnapshot } from './ingest';
import { documentBlocks, retrievalQuery, searchBlock, type CitedSource } from './prompt';
import { indexedText } from './split';
import type {
  ConversationDocumentsPort,
  DocumentIndexStore,
  DocumentSource,
  EmbedPort,
  KeywordHit,
  KeywordSearchPort,
  ProjectDocumentsPort,
  RerankPort,
} from './ports';

/** How long a turn waits for a document still being indexed before answering with what is ready. */
export const INDEX_WAIT_MS = 1_500;
const CANDIDATES = 60;
const RERANK_HEAD = 30;

export interface DocumentTurnDeps {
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
export type DocumentTurnStatus =
  | { kind: 'opening'; documents: number }
  | { kind: 'waiting'; name: string }
  | { kind: 'searching'; documents: number }
  | { kind: 'ranking'; passages: number };

/** The status line both apps show while a turn reads its documents. */
export function describeTurnStatus(status: DocumentTurnStatus): string {
  const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
  switch (status.kind) {
    case 'opening':
      return `Opening ${plural(status.documents, 'document')}…`;
    case 'waiting':
      return `Reading ${status.name}…`;
    case 'searching':
      return `Searching ${plural(status.documents, 'document')}…`;
    case 'ranking':
      return `Ranking ${plural(status.passages, 'passage')}…`;
  }
}

/** Which documents a turn or a search sees: a conversation's, a project's, or both. */
export interface DocumentScope {
  conversationId?: string;
  /** For a project chat that has no saved conversation yet. */
  projectId?: string;
  /** Exactly these indexed documents (e.g. meeting transcripts), by id. */
  documentIds?: string[];
}

export interface DocumentTurnInput {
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

export type ProjectDocumentsMode = 'when-needed' | 'relevant' | 'every-answer';

/** Passages a 'relevant' turn takes from the project's knowledge base. */
const RELEVANT_PROJECT_PASSAGES = 8;

/** One passage found by a knowledge-base search, ready to cite. */
export interface FoundPassage {
  documentId: string;
  name: string;
  page: number;
  label?: string;
  position: number;
  text: string;
}

export interface DocumentTurnSummary {
  id: string;
  name: string;
  pageCount: number;
  passages: number;
  pages: number[];
  whole: boolean;
  readPages?: number;
  unreadablePages: number;
}

export interface DocumentTurnResult {
  stable: string;
  turn: string;
  sources: CitedSource[];
  usedKeys: string[];
  mode: PackResult['mode'];
  broad: boolean;
  documents: DocumentTurnSummary[];
}

function summarize(result: PackResult): DocumentTurnSummary[] {
  const byId = new Map<string, DocumentTurnSummary>();
  for (const document of [...result.stable, ...result.turn]) {
    const entry = byId.get(document.id) ?? {
      id: document.id,
      name: document.name,
      pageCount: document.pageCount,
      passages: 0,
      pages: [],
      whole: document.whole,
      unreadablePages: document.unreadablePages,
      ...(document.readPages !== undefined ? { readPages: document.readPages } : {}),
    };
    entry.passages += document.passages.length;
    entry.whole = entry.whole || document.whole;
    for (const passage of document.passages) if (!entry.pages.includes(passage.page)) entry.pages.push(passage.page);
    entry.pages.sort((a, b) => a - b);
    byId.set(document.id, entry);
  }
  return [...byId.values()];
}

export class DocumentTurnService {
  constructor(private readonly deps: DocumentTurnDeps) {}

  /**
   * The project's knowledge base first (it changes least, so it keeps the stable block cacheable),
   * then the conversation's documents in attach order, then this turn's; minus excluded ones.
   */
  async documentsFor(
    scope: DocumentScope,
    current: DocumentSource[],
    options: { includeProject?: boolean } = {}
  ): Promise<DocumentSource[]> {
    const { conversationId } = scope;
    const project = options.includeProject === false ? [] : await this.projectDocuments(scope);
    const saved = conversationId ? await this.deps.conversations.list(conversationId) : [];
    const named: DocumentSource[] = [];
    for (const id of scope.documentIds ?? []) {
      const stored = await this.deps.store.getDocument(id);
      // Already indexed, so the source needs no file or text: ingest finds it ready.
      if (stored) named.push({ id, name: stored.name, kind: stored.kind });
    }
    const excluded = conversationId ? await this.deps.conversations.excluded(conversationId) : new Set<string>();
    const seen = new Set<string>();
    const all: DocumentSource[] = [];
    for (const source of [...project, ...saved, ...named, ...current]) {
      if (seen.has(source.id)) continue;
      seen.add(source.id);
      if (!excluded.has(source.id)) all.push(source);
    }
    return all;
  }

  /** The project knowledge base in scope: the project's own, or the conversation's project. */
  private async projectDocuments(scope: DocumentScope): Promise<DocumentSource[]> {
    const projects = this.deps.projects;
    if (projects && scope.projectId) return projects.forProject(scope.projectId);
    if (projects && scope.conversationId) return projects.forConversation(scope.conversationId);
    return [];
  }

  async prepare(input: DocumentTurnInput): Promise<DocumentTurnResult | null> {
    const scope = { conversationId: input.conversationId, projectId: input.projectId };
    // Only the chat's own attachments; the model looks in the knowledge base itself if it must.
    if (input.projectDocuments === 'when-needed')
      return this.prepareDocuments(input, { includeProject: false });
    if (input.projectDocuments !== 'relevant') return this.prepareDocuments(input);
    // The chat's own attachments go in as usual; the knowledge base adds only what matches.
    const attached = await this.prepareDocuments(input, { includeProject: false });
    const project = await this.projectDocuments(scope);
    if (!project.length) return attached;
    const followUp = input.previousQuestions.length > 0 && contentTerms(input.question).length < 4;
    const query = retrievalQuery(input.question, input.previousQuestions, followUp);
    const found = await this.findPassages(project, query, RELEVANT_PROJECT_PASSAGES, input.onStatus);
    if (!found.length) return attached;
    const offset = attached?.sources.length ?? 0;
    const block = searchBlock(query, found, found.map((_, i) => offset + i + 1));
    const documents = new Map<string, DocumentTurnSummary>();
    for (const passage of found) {
      const entry = documents.get(passage.documentId) ?? {
        id: passage.documentId,
        name: passage.name,
        pageCount: 0,
        passages: 0,
        pages: [],
        whole: false,
        unreadablePages: 0,
      };
      entry.passages += 1;
      if (!entry.pages.includes(passage.page)) entry.pages.push(passage.page);
      documents.set(passage.documentId, entry);
    }
    return {
      stable: attached?.stable ?? '',
      turn: attached?.turn ? `${attached.turn}\n\n${block.text}` : block.text,
      sources: [...(attached?.sources ?? []), ...block.sources],
      usedKeys: [
        ...(attached?.usedKeys ?? []),
        ...found.map((passage) => passageKey(passage.documentId, passage.position)),
      ],
      mode: attached?.mode ?? 'retrieved',
      broad: attached?.broad ?? false,
      documents: [...(attached?.documents ?? []), ...documents.values()],
    };
  }

  private async prepareDocuments(
    input: DocumentTurnInput,
    options: { includeProject?: boolean } = {}
  ): Promise<DocumentTurnResult | null> {
    const sources = await this.documentsFor(
      { conversationId: input.conversationId, projectId: input.projectId },
      input.current,
      options
    );
    if (!sources.length) return null;
    const status = input.onStatus;
    status?.({ kind: 'opening', documents: sources.length });
    for (const source of sources) void this.deps.ingest.ingest(source);
    const waitMs = input.waitMs ?? INDEX_WAIT_MS;
    const snapshots = (
      await Promise.all(
        sources.map(async (source) => {
          const ready = await this.deps.ingest.snapshot(source.id, 0);
          if (ready && ready.document.state !== 'reading') return ready;
          status?.({ kind: 'waiting', name: source.name });
          return this.deps.ingest.snapshot(source.id, waitMs);
        })
      )
    ).map((snapshot, i) => ({ source: sources[i]!, snapshot }));

    const budget = documentBudget(input.budget);
    const share = Math.floor(budget.stable / sources.length);
    const estimate = (snapshot: IndexSnapshot | null): number =>
      Math.round((snapshot?.chunks.reduce((sum, chunk) => sum + chunk.tokens, 0) ?? 0) * 0.87);
    const total = snapshots.reduce((sum, { snapshot }) => sum + estimate(snapshot), 0);
    const documents: PackDocument[] = [];
    for (const { source, snapshot } of snapshots) {
      const reading = !snapshot || snapshot.document.state === 'reading';
      // Page text is loaded only for documents that may go in whole.
      const mayBeWhole = !reading && (total <= budget.wholeLimit * 1.1 || estimate(snapshot) <= share);
      const pages = mayBeWhole
        ? cleanPages((await this.deps.store.readPages(source.id)).filter((page) => !page.needsOcr))
        : undefined;
      documents.push({
        id: source.id,
        name: source.name,
        kind: source.kind,
        pageCount: snapshot?.document.pageCount ?? 0,
        unreadablePages: snapshot?.document.unreadablePages ?? 0,
        ...(reading ? { readPages: snapshot?.document.pageCount ?? 0 } : {}),
        chunks: snapshot?.chunks ?? [],
        ...(pages ? { pages } : {}),
        map: snapshot?.map ?? [],
      });
    }

    const broad = isBroadQuestion(input.question);
    const followUp = !broad && input.previousQuestions.length > 0 && contentTerms(input.question).length < 4;
    const query = retrievalQuery(input.question, input.previousQuestions, followUp);
    status?.({ kind: 'searching', documents: sources.length });
    const ranked = await this.rank(
      query,
      snapshots.map((s) => s.snapshot).filter(Boolean) as IndexSnapshot[],
      sources,
      status
    );

    const result = packDocuments({
      documents,
      ranked,
      broad,
      budget,
      previous: input.previousSources,
      followUp,
      countTokens: this.deps.countTokens,
    });
    const blocks = documentBlocks(result);
    return {
      stable: blocks.stable,
      turn: blocks.turn,
      sources: blocks.sources,
      usedKeys: packedKeys(result),
      mode: result.mode,
      broad,
      documents: summarize(result),
    };
  }

  /**
   * The best passages for a query across the documents in scope (or one of them, by name): the
   * model's own lookup when it has tools (LibreChat's file_search, Jan's retrieve).
   */
  async searchPassages(
    scope: DocumentScope,
    query: string,
    options: { limit?: number; documentName?: string; onStatus?: (status: DocumentTurnStatus) => void } = {}
  ): Promise<FoundPassage[]> {
    let sources = await this.documentsFor(scope, []);
    if (options.documentName) {
      const wanted = options.documentName.toLowerCase();
      const named = sources.filter((source) => source.name.toLowerCase().includes(wanted));
      if (named.length) sources = named;
    }
    return this.findPassages(sources, query, options.limit ?? 6, options.onStatus);
  }

  /** The best `limit` passages for a query across these documents (indexed ones only). */
  private async findPassages(
    sources: DocumentSource[],
    query: string,
    limit: number,
    onStatus?: (status: DocumentTurnStatus) => void
  ): Promise<FoundPassage[]> {
    if (!sources.length) return [];
    for (const source of sources) void this.deps.ingest.ingest(source);
    onStatus?.({ kind: 'searching', documents: sources.length });
    const snapshots = (await Promise.all(sources.map((source) => this.deps.ingest.snapshot(source.id, 0)))).filter(
      Boolean
    ) as IndexSnapshot[];
    const ranked = await this.rank(query, snapshots, sources, onStatus);
    const names = new Map(sources.map((source) => [source.id, source.name]));
    const chunks = new Map(snapshots.flatMap((s) => s.chunks.map((chunk) => [passageKey(chunk.documentId, chunk.position), chunk] as const)));
    return ranked.slice(0, limit).flatMap((passage) => {
      const chunk = chunks.get(passageKey(passage.documentId, passage.position));
      return chunk
        ? [
            {
              documentId: chunk.documentId,
              name: names.get(chunk.documentId) ?? '',
              page: chunk.page,
              ...(chunk.label ? { label: chunk.label } : {}),
              position: chunk.position,
              text: chunk.text,
            },
          ]
        : [];
    });
  }

  /**
   * A document search as a tool result. `citationId` gives each passage its `[S#]` number: the
   * host reuses the number of a passage the turn already cited and appends new ones after it.
   */
  async searchForTool(
    scope: DocumentScope,
    query: string,
    citationId: (passage: FoundPassage) => number,
    options: { documentName?: string; onStatus?: (status: DocumentTurnStatus) => void } = {}
  ): Promise<{ text: string; sources: CitedSource[] }> {
    const found = await this.searchPassages(scope, query, { limit: 6, ...options });
    return searchBlock(query, found, found.map(citationId));
  }

  /** Keyword + vector ranking fused by RRF, then the head reranked by a cross-encoder. */
  private async rank(
    query: string,
    snapshots: IndexSnapshot[],
    sources: DocumentSource[],
    onStatus?: (status: DocumentTurnStatus) => void
  ): Promise<RankedPassage[]> {
    const ids = snapshots.filter((s) => s.chunks.length).map((s) => s.document.id);
    if (!ids.length) return [];
    const names = new Map(sources.map((source) => [source.id, source.name]));
    const chunks = new Map(snapshots.flatMap((s) => s.chunks.map((chunk) => [passageKey(chunk.documentId, chunk.position), chunk] as const)));
    let keyword: KeywordHit[] = [];
    try {
      keyword = await this.deps.keyword.search(ids, query, CANDIDATES);
    } catch (error) {
      this.deps.onWarning?.('Keyword search failed', error);
    }
    const vectors = new Map<string, Float32Array>();
    for (const snapshot of snapshots)
      for (const [position, vector] of snapshot.vectors) vectors.set(passageKey(snapshot.document.id, position), vector);
    let queryVector: number[] | null = null;
    if (vectors.size && this.deps.embed) {
      try {
        queryVector = await this.deps.embed.embedQuery(query);
      } catch (error) {
        this.deps.onWarning?.('Query embedding failed', error);
      }
    }
    let ranked = fuseRankings(query, keyword, rankByVector(queryVector, vectors, CANDIDATES));
    if (this.deps.rerank && ranked.length > 1) {
      const head = Math.min(RERANK_HEAD, ranked.length);
      onStatus?.({ kind: 'ranking', passages: head });
      try {
        const texts = ranked.slice(0, head).map((passage) => {
          const chunk = chunks.get(passageKey(passage.documentId, passage.position))!;
          return indexedText(names.get(passage.documentId) ?? '', chunk);
        });
        ranked = applyRerank(ranked, head, await this.deps.rerank.rerank(query, texts));
      } catch (error) {
        this.deps.onWarning?.('Reranking failed', error);
      }
    }
    return ranked;
  }
}
