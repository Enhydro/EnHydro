// One search over everything the user did or saw.
//
//   question → time window (rules; a hard filter) → the rest of the words →
//   per source: keyword (FTS5 bm25) + vector, fused (RRF) → across sources + people named, fused →
//   relevance (cross-encoder on the head, or the fused rank) → Hindsight's combined score
//   (recency only for captured activity, closeness to the asked time, evidence) →
//   near-duplicates collapsed → diversity (MMR) → the best `limit`.
//
// Ports Hindsight's recall pipeline (search/retrieval.py, fusion.py, reranking.py) onto the
// keyword/vector stores a host already has.

import { fuseLists, combinedScore, mmr, rankSeed, recencyOf, setJaccard, temporalProximity, wordSet } from '../retrieval/rank';
import { ftsQuery, ftsTrigramQuery, ftsTypeahead, needsTrigram } from '../retrieval/text';
import { formatItemTime, parseTimeWindow, withoutTimePhrase, type TimeWindow } from '../retrieval/time';
import type {
  EntityRecallPort,
  QueryEmbedPort,
  RecordHit,
  RecordRerankPort,
  RecordSearchStatus,
  RecordSource,
  RecordVectorPort,
  ScoredRecord,
} from './ports';

/** Passages the cross-encoder scores; the rest keep their fused order below them. */
const RERANK_HEAD = 30;
/** Diversity (MMR) runs on at most this many of the best results; past it the order stands. */
const MMR_POOL = 60;
const VECTOR_CANDIDATES = 60;

export interface RecordSearchDeps {
  sources: RecordSource[];
  vectors?: RecordVectorPort | null;
  embed?: QueryEmbedPort | null;
  rerank?: RecordRerankPort | null;
  entities?: EntityRecallPort | null;
  onWarning?: (message: string, error: unknown) => void;
}

export interface RecordSearchOptions {
  limit?: number;
  /** Only these kinds. */
  kinds?: string[];
  /** Undefined: read the time from the question. Null: no time filter. */
  window?: TimeWindow | null;
  /**
   * What a time phrase in the question does. 'filter' (default; chat tools, where the model writes
   * the query): only items in the window, and the phrase is not searched as words. 'boost' (search
   * boxes, where "monday standup" or "Black Friday" may be words): every item can match, the phrase
   * stays in the words, and items near the window rank higher.
   */
  timeMode?: 'filter' | 'boost';
  /** Search-box typing: every word must match as a word start; no meaning search. */
  typeahead?: boolean;
  now?: number;
  /** Meaning search (embeds the question). Off for type-ahead. */
  semantic?: boolean;
  /** Cross-encoder on the head. Only where an answer waits on it. */
  rerank?: boolean;
  /** Items with the same collapse key are one result (e.g. the same screen seen again). */
  collapseKey?: (hit: RecordHit) => string;
  /** Leave out these keys (e.g. the chat being asked in). */
  exclude?: (hit: RecordHit) => boolean;
  onStatus?: (status: RecordSearchStatus) => void;
}

export interface RecordSearchResult {
  hits: ScoredRecord[];
  window: TimeWindow | null;
}

export class RecordSearchService {
  constructor(private readonly deps: RecordSearchDeps) {}

  async search(question: string, options: RecordSearchOptions = {}): Promise<RecordSearchResult> {
    const now = options.now ?? Date.now();
    const limit = Math.max(1, options.limit ?? 10);
    const window = options.window === undefined ? parseTimeWindow(question, now) : options.window;
    const filtering = options.timeMode !== 'boost';
    // The window filters only in 'filter' mode; in 'boost' mode it only scores.
    const filter = filtering ? window : null;
    const text = filtering ? withoutTimePhrase(question, window) : question;
    const match = options.typeahead ? ftsTypeahead(text) : ftsQuery(text);
    // Chinese, Japanese, Thai…: unicode61 makes a whole run one token, so sources with a trigram
    // index also search its substrings.
    const trigram = needsTrigram(text) ? ftsTrigramQuery(text) : null;
    const searchable = !!match || !!trigram;
    const kinds = options.kinds?.length ? new Set(options.kinds) : null;
    const sources = this.deps.sources.filter((source) => !kinds || kinds.has(source.kind));
    if (!sources.length) return { hits: [], window };
    options.onStatus?.({ kind: 'searching', sources: sources.length });

    const candidates = Math.max(limit * 3, 30);
    const perSource = new Map<string, RecordHit[][]>();
    const push = (kind: string, list: RecordHit[]): void => {
      if (!list.length) return;
      const lists = perSource.get(kind) ?? [];
      lists.push(list);
      perSource.set(kind, lists);
    };

    await Promise.all(
      sources.map(async (source) => {
        try {
          if (match) push(source.kind, await source.keyword(match, filter, candidates));
          if (trigram && source.trigram) push(source.kind, await source.trigram(trigram, filter, candidates));
          if (!searchable && filter && source.recent) push(source.kind, await source.recent(filter, candidates));
        } catch (error) {
          this.deps.onWarning?.(`Keyword search failed for ${source.kind}`, error);
        }
      })
    );

    if (searchable && !options.typeahead && options.semantic !== false && this.deps.vectors && this.deps.embed) {
      try {
        const vector = await this.deps.embed.embedQuery(text);
        const near = await this.deps.vectors.search(vector, VECTOR_CANDIDATES, {
          ...(kinds ? { kinds } : {}),
          window: filter,
        });
        const hydrated = new Map((await this.deps.vectors.hydrate(near.map((hit) => hit.key))).map((hit) => [hit.key, hit]));
        const byKind = new Map<string, RecordHit[]>();
        for (const { key } of near) {
          const hit = hydrated.get(key);
          if (!hit || (kinds && !kinds.has(hit.kind))) continue;
          const list = byKind.get(hit.kind) ?? [];
          list.push(hit);
          byKind.set(hit.kind, list);
        }
        for (const [kind, list] of byKind) push(kind, list);
      } catch (error) {
        this.deps.onWarning?.('Meaning search failed', error);
      }
    }

    const key = (hit: RecordHit): string => hit.key;
    // Level 1: each source's keyword (and trigram) and meaning lists become one list.
    const sourceLists = [...perSource.values()].map((lists) =>
      fuseLists(lists.map((items) => ({ items })), key)
        .slice(0, candidates)
        .map((entry) => entry.item)
    );
    if (searchable && this.deps.entities) {
      try {
        const named = await this.deps.entities.recall(text, filter, candidates);
        if (named.length) sourceLists.push(named.filter((hit) => !kinds || kinds.has(hit.kind)));
      } catch (error) {
        this.deps.onWarning?.('People lookup failed', error);
      }
    }
    // Level 2: across sources, each source one vote.
    let fused = fuseLists(sourceLists.map((items) => ({ items })), key).map((entry) => entry.item);
    if (options.exclude) fused = fused.filter((hit) => !options.exclude!(hit));
    if (!fused.length) return { hits: [], window };

    // Relevance: the cross-encoder on the head, or Hindsight's rank seed.
    const relevance = new Map<string, number>(fused.map((hit, rank) => [hit.key, rankSeed(rank, fused.length)]));
    if (options.rerank && this.deps.rerank && searchable && fused.length > 1) {
      const head = fused.slice(0, RERANK_HEAD);
      options.onStatus?.({ kind: 'ranking', results: head.length });
      try {
        const scores = await this.deps.rerank.rerank(
          text,
          head.map((hit) => `[Date: ${hit.ts ? formatItemTime(hit.ts) : 'unknown'}] ${hit.title}: ${hit.text}`)
        );
        const floor = Math.min(...scores);
        head.forEach((hit, i) => relevance.set(hit.key, scores[i] ?? 0));
        // The tail stays below the head, in fused order.
        fused.slice(RERANK_HEAD).forEach((hit, i, tail) =>
          relevance.set(hit.key, Math.max(0, floor) * 0.5 * rankSeed(i, tail.length))
        );
      } catch (error) {
        this.deps.onWarning?.('Reranking failed', error);
      }
    }

    const decays = new Set(this.deps.sources.filter((source) => source.decays).map((source) => source.kind));
    const scored: ScoredRecord[] = fused
      .map((hit) => ({
        ...hit,
        score: combinedScore({
          relevance: relevance.get(hit.key) ?? 0,
          recency: decays.has(hit.kind) ? recencyOf(hit.ts, now) : 0.5,
          temporal: window ? temporalProximity(hit.ts, window) : 0.5,
          evidence: hit.evidence ?? 0.5,
        }) * (1 - Math.min(1, Math.max(0, hit.penalty ?? 0))),
      }))
      .sort((a, b) => b.score - a.score);

    const seen = new Set<string>();
    const collapsed = scored.filter((hit) => {
      const id = options.collapseKey?.(hit) ?? hit.key;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    // Diversity on the head only (MMR is quadratic): the first results stop repeating each other,
    // and the long tail keeps its score order.
    const top = collapsed[0]?.score || 1;
    const pool = collapsed.slice(0, Math.min(MMR_POOL, Math.max(limit, 1) * 2));
    const words = new Map(pool.map((hit) => [hit.key, wordSet(`${hit.title} ${hit.text}`)]));
    const head = mmr(
      pool,
      (hit) => hit.score / top,
      (a, b) => setJaccard(words.get(a.key)!, words.get(b.key)!),
      Math.min(limit, pool.length)
    );
    const picked = new Set(head.map((hit) => hit.key));
    const hits = [...head, ...collapsed.filter((hit) => !picked.has(hit.key))].slice(0, limit);
    return { hits, window };
  }
}
