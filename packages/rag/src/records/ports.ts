// Records: short, dated items the user did or saw — screen moments, actions and to-dos, meetings,
// people and organisations, chats. The engine ranks them; a host supplies where they live.

import type { TrigramQuery } from '../retrieval/text';
import type { TimeWindow } from '../retrieval/time';

export interface RecordHit {
  /** Unique across kinds, e.g. "obs:42". */
  key: string;
  /** The host's kind, e.g. 'screen', 'action', 'meeting', 'entity', 'chat'. */
  kind: string;
  refId: number | string;
  title: string;
  /** What the item says; shown, reranked and cited. */
  text: string;
  /** When it happened, epoch ms; 0 when unknown. */
  ts: number;
  surface?: string;
  url?: string | null;
  imagePath?: string | null;
  /** 0–1 strength of evidence (salience, engagement); 0.5 when unknown. */
  evidence?: number;
  /** 0–1 share of the score taken away (e.g. 0.5 for bulk mail), after everything else. */
  penalty?: number;
}

export interface ScoredRecord extends RecordHit {
  score: number;
}

/** One table (or family) of records, searched by keyword. */
export interface RecordSource {
  /** The kind this source returns; filters by kind use it. */
  kind: string;
  /** Captured activity fades with age; actions, meetings and people do not. */
  decays: boolean;
  /** Keyword hits for an FTS5 MATCH expression, best first, within `window` when given. */
  keyword(match: string, window: TimeWindow | null, limit: number): RecordHit[] | Promise<RecordHit[]>;
  /**
   * Keyword hits for a question in a script written without spaces (Chinese, Japanese, Thai…), from
   * the source's trigram index, best first. Fused with its keyword and meaning lists.
   */
  trigram?(query: TrigramQuery, window: TimeWindow | null, limit: number): RecordHit[] | Promise<RecordHit[]>;
  /** The newest items in a window, for questions that only name a time ("what did I do yesterday"). */
  recent?(window: TimeWindow, limit: number): RecordHit[] | Promise<RecordHit[]>;
}

/** Nearest records by meaning. Keys are RecordHit keys. */
export interface RecordVectorPort {
  search(
    query: number[],
    limit: number,
    filter: { kinds?: ReadonlySet<string>; window?: TimeWindow | null }
  ): Promise<{ key: string; score: number }[]> | { key: string; score: number }[];
  hydrate(keys: string[]): Promise<RecordHit[]> | RecordHit[];
}

/** Records about the people and organisations a question names (resolved by the host). */
export interface EntityRecallPort {
  recall(question: string, window: TimeWindow | null, limit: number): Promise<RecordHit[]> | RecordHit[];
}

export interface QueryEmbedPort {
  embedQuery(text: string): Promise<number[]>;
}

export interface RecordRerankPort {
  /** Relevance of each passage to the query, in [0, 1], same order. */
  rerank(query: string, passages: string[]): Promise<number[]>;
}

export type RecordSearchStatus = { kind: 'searching'; sources: number } | { kind: 'ranking'; results: number };

/** The status line while memory is searched. */
export function describeRecordStatus(status: RecordSearchStatus): string {
  return status.kind === 'searching'
    ? 'Searching your memory…'
    : `Ranking ${status.results} result${status.results === 1 ? '' : 's'}…`;
}
