// What the model reads from the conversation's documents on this turn. Pure.
//
// - Whole or excerpts: a document set that fits goes in whole (LM Studio / Jan rule), capped by how
//   long the model takes to read it (local prefill runs at a few hundred tokens a second).
// - Two parts: a STABLE part (whole documents, or each document's map) that is identical across
//   turns while the document set is unchanged, so the model server reuses its cached prefix; and a
//   TURN part (passages for this question) placed next to the question.
// - Every document gets a share (Open WebUI / LibreChat per-file retrieval) inside one budget, so a
//   large file cannot crowd out the others and many files cannot overflow the window.

import type { DocumentChunk, DocumentPage } from './ports';
import { passageKey, type RankedPassage } from './fusion';

/** Seconds of prompt reading the first answer may spend on documents. */
export const FIRST_ANSWER_SECONDS = 8;
/** Assumed prompt-reading speed when none has been measured (Apple M-series, ~9B model). */
export const DEFAULT_PREFILL_TOKENS_PER_SECOND = 450;
/** Share of the documents budget that holds the stable map, and the share broad questions may use. */
const STABLE_MAP_SHARE = 0.2;
const BROAD_MAP_SHARE = 0.7;
/** Documents always get this share of the window; optional tools give way first. */
const DOCUMENT_FLOOR_SHARE = 0.35;
/** Whole-document rule: the set fits this share of the room (Jan's auto-inline ratio). */
const WHOLE_SHARE = 0.75;
/** Above this many large documents, only the best-matching ones get a guaranteed passage. */
const MAX_GUARANTEED_DOCUMENTS = 8;
const PER_FILE_MINIMUM = 2;
/** Tag and label overhead per passage, in tokens. */
const PASSAGE_OVERHEAD = 14;

export interface DocumentBudgetInput {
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

export interface DocumentBudget {
  /** Everything the documents may use on this turn. */
  total: number;
  /** The stable part. Depends only on the model's window and speed, so it does not move per turn. */
  stable: number;
  /** A document set at or under this size goes in whole. */
  wholeLimit: number;
}

export function documentBudget(input: DocumentBudgetInput): DocumentBudget {
  const latencyCap = input.remote
    ? Number.POSITIVE_INFINITY
    : Math.max(
        1_500,
        Math.round((input.prefillTokensPerSecond || DEFAULT_PREFILL_TOKENS_PER_SECOND) * FIRST_ANSWER_SECONDS)
      );
  const room = input.ctx - input.replyReserve - input.systemTokens - input.requiredToolTokens;
  // JSON escaping and the per-message envelope cost a little more than the estimate.
  const window = Math.floor(0.9 * (room - Math.min(input.historyTokens, Math.floor(input.ctx * 0.2)))) - input.questionTokens;
  // The floor displaces history (which compacts), never the reply, system prompt or required tools.
  const floor = Math.min(Math.floor(input.ctx * DOCUMENT_FLOOR_SHARE), Math.floor(0.9 * room) - input.questionTokens);
  const total = Math.max(256, Math.min(Math.max(window, floor), latencyCap));
  const stable = Math.floor(STABLE_MAP_SHARE * Math.min(Math.floor(input.ctx * 0.6), latencyCap));
  const wholeLimit = Math.min(total, Math.floor(WHOLE_SHARE * Math.min(Math.floor(0.9 * room), latencyCap)));
  const scale = Math.min(1, Math.max(0.25, input.scale ?? 1));
  return {
    total: Math.floor(total * scale),
    stable: Math.floor(stable * scale),
    wholeLimit: Math.floor(wholeLimit * scale),
  };
}

export interface PackDocument {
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

export interface PackedPassage {
  documentId: string;
  position: number;
  page: number;
  label?: string;
  heading?: string;
  text: string;
}

export interface PackedDocument {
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

export interface PackResult {
  mode: 'whole' | 'retrieved';
  stable: PackedDocument[];
  turn: PackedDocument[];
}

export interface PackInput {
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

function documentTokens(document: PackDocument, countTokens: (text: string) => number): number {
  if (document.pages) return document.pages.reduce((sum, page) => sum + countTokens(page.text) + PASSAGE_OVERHEAD, 0);
  // Passages overlap by ~15%; the whole text is a little smaller than their sum.
  return Math.round(document.chunks.reduce((sum, chunk) => sum + chunk.tokens + PASSAGE_OVERHEAD, 0) * 0.87);
}

function wholeDocument(document: PackDocument): PackedDocument {
  const passages: PackedPassage[] = document.pages
    ? document.pages
        .filter((page) => page.text.trim())
        .map((page) => ({
          documentId: document.id,
          position: -page.page,
          page: page.page,
          ...(page.label ? { label: page.label } : {}),
          text: page.text.trim(),
        }))
    : document.chunks.map(toPassage);
  return {
    id: document.id,
    name: document.name,
    kind: document.kind,
    pageCount: document.pageCount,
    whole: true,
    passages,
    totalPassages: passages.length,
    unreadablePages: document.unreadablePages,
    ...(document.readPages !== undefined ? { readPages: document.readPages } : {}),
  };
}

function toPassage(chunk: DocumentChunk): PackedPassage {
  return {
    documentId: chunk.documentId,
    position: chunk.position,
    page: chunk.page,
    ...(chunk.label ? { label: chunk.label } : {}),
    ...(chunk.heading ? { heading: chunk.heading } : {}),
    text: chunk.text,
  };
}

function excerptDocument(document: PackDocument, chunks: DocumentChunk[]): PackedDocument {
  return {
    id: document.id,
    name: document.name,
    kind: document.kind,
    pageCount: document.pageCount,
    whole: false,
    passages: [...chunks].sort((a, b) => a.page - b.page || a.position - b.position).map(toPassage),
    totalPassages: document.chunks.length,
    unreadablePages: document.unreadablePages,
    ...(document.readPages !== undefined ? { readPages: document.readPages } : {}),
  };
}

export function packDocuments(input: PackInput): PackResult {
  const { documents, budget, countTokens } = input;
  if (!documents.length) return { mode: 'retrieved', stable: [], turn: [] };
  const sizes = documents.map((document) => documentTokens(document, countTokens));
  const everyPageLoaded = documents.every((document) => document.pages || !document.chunks.length);
  const allIndexed = documents.every((document) => document.readPages === undefined);
  if (allIndexed && everyPageLoaded && sizes.reduce((a, b) => a + b, 0) <= budget.wholeLimit) {
    return { mode: 'whole', stable: documents.map(wholeDocument), turn: [] };
  }

  const cost = (chunk: DocumentChunk): number => chunk.tokens + PASSAGE_OVERHEAD;
  const taken = new Set<string>();
  // Documents repeat themselves (running sections, copied boilerplate): a passage whose text was
  // already given adds nothing, so its budget goes to the next one.
  const givenText = new Set<string>();
  const textKey = (chunk: DocumentChunk): string =>
    chunk.text.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 400);
  const byKey = new Map<string, DocumentChunk>();
  const byDocument = new Map<string, Map<number, DocumentChunk>>();
  for (const document of documents) {
    const positions = new Map<number, DocumentChunk>();
    for (const chunk of document.chunks) {
      byKey.set(passageKey(document.id, chunk.position), chunk);
      positions.set(chunk.position, chunk);
    }
    byDocument.set(document.id, positions);
  }

  // Stable part: small documents whole, the rest as maps, each with an equal share. It depends
  // only on the documents and `budget.stable`, so it stays byte-identical across turns.
  const share = Math.floor(budget.stable / documents.length);
  const stable: PackedDocument[] = [];
  const wholeInStable = new Set<string>();
  const stablePicks = new Map<string, DocumentChunk[]>();
  let stableUsed = 0;
  documents.forEach((document, i) => {
    if (document.readPages === undefined && document.pages && sizes[i]! <= share) {
      wholeInStable.add(document.id);
      stable.push(wholeDocument(document));
      stableUsed += sizes[i]!;
      return;
    }
    const positions = byDocument.get(document.id)!;
    const picks: DocumentChunk[] = [];
    let used = 0;
    for (const position of document.map) {
      const chunk = positions.get(position);
      if (!chunk || used + cost(chunk) > share || givenText.has(textKey(chunk))) continue;
      givenText.add(textKey(chunk));
      picks.push(chunk);
      used += cost(chunk);
      taken.add(passageKey(document.id, position));
    }
    stablePicks.set(document.id, picks);
    stableUsed += used;
    stable.push(excerptDocument(document, picks));
  });

  // Turn part.
  let room = Math.max(0, budget.total - stableUsed);
  const turnPicks = new Map<string, DocumentChunk[]>();
  const take = (chunk: DocumentChunk): boolean => {
    const key = passageKey(chunk.documentId, chunk.position);
    if (taken.has(key) || wholeInStable.has(chunk.documentId) || cost(chunk) > room) return false;
    if (givenText.has(textKey(chunk))) return false;
    givenText.add(textKey(chunk));
    taken.add(key);
    room -= cost(chunk);
    const list = turnPicks.get(chunk.documentId) ?? [];
    list.push(chunk);
    turnPicks.set(chunk.documentId, list);
    return true;
  };
  const takeWithNeighbour = (chunk: DocumentChunk): void => {
    if (!take(chunk)) return;
    const next = byDocument.get(chunk.documentId)!.get(chunk.position + 1);
    if (next && next.page - chunk.page <= 1) take(next);
  };

  if (input.broad) {
    // More of each map, round-robin, until maps fill the broad share.
    const mapRoom = Math.floor(budget.total * BROAD_MAP_SHARE) - stableUsed;
    const startRoom = room;
    const queues = documents
      .filter((document) => !wholeInStable.has(document.id))
      .map((document) => document.map.map((position) => byDocument.get(document.id)!.get(position)).filter(Boolean) as DocumentChunk[]);
    let progressed = true;
    while (progressed && startRoom - room < mapRoom) {
      progressed = false;
      for (const queue of queues) {
        while (queue.length) {
          const chunk = queue.shift()!;
          if (taken.has(passageKey(chunk.documentId, chunk.position))) continue;
          if (take(chunk)) progressed = true;
          break;
        }
      }
    }
  }

  // Relevance: previous answer's passages first for a follow-up, then a per-file minimum, then the
  // global order.
  let ranked = input.ranked.filter((passage) => byKey.has(passageKey(passage.documentId, passage.position)));
  if (input.followUp && input.previous?.length) {
    const previous = new Set(input.previous);
    ranked = [
      ...ranked.slice(0, 3),
      ...input.previous
        .filter((key) => byKey.has(key))
        .map((key) => {
          const chunk = byKey.get(key)!;
          return { documentId: chunk.documentId, position: chunk.position, score: 0 };
        }),
      ...ranked.slice(3).filter((passage) => !previous.has(passageKey(passage.documentId, passage.position))),
    ];
  }
  const large = documents.filter((document) => !wholeInStable.has(document.id)).map((document) => document.id);
  const bestRank = new Map<string, number>();
  ranked.forEach((passage, rank) => {
    if (!bestRank.has(passage.documentId)) bestRank.set(passage.documentId, rank);
  });
  const guaranteed = new Set(
    [...large].sort((a, b) => (bestRank.get(a) ?? Infinity) - (bestRank.get(b) ?? Infinity)).slice(0, MAX_GUARANTEED_DOCUMENTS)
  );
  const perFile = new Map<string, number>();
  for (const passage of ranked) {
    if (!guaranteed.has(passage.documentId) || (perFile.get(passage.documentId) ?? 0) >= PER_FILE_MINIMUM) continue;
    const chunk = byKey.get(passageKey(passage.documentId, passage.position))!;
    if (taken.has(passageKey(chunk.documentId, chunk.position))) continue;
    perFile.set(passage.documentId, (perFile.get(passage.documentId) ?? 0) + 1);
    takeWithNeighbour(chunk);
  }
  for (const passage of ranked) {
    if (room < PASSAGE_OVERHEAD * 2) break;
    takeWithNeighbour(byKey.get(passageKey(passage.documentId, passage.position))!);
  }

  const turn = documents
    .filter((document) => turnPicks.get(document.id)?.length)
    .map((document) => excerptDocument(document, turnPicks.get(document.id)!));
  return { mode: 'retrieved', stable, turn };
}

/** Passage keys a packed answer used, for the next turn's follow-up boost. */
export function packedKeys(result: PackResult): string[] {
  return [...result.stable, ...result.turn].flatMap((document) =>
    document.passages.filter((passage) => passage.position >= 0).map((passage) => passageKey(document.id, passage.position))
  );
}
