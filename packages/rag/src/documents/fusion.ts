// Hybrid ranking: keyword hits and vector similarity fused by weighted Reciprocal Rank Fusion
// (Cormack et al. 2009, k = 60), with GPT4All LocalDocs' adaptive keyword weight: an exact quoted
// phrase leans on keywords; a question with few meaningful terms leans on meaning. Pure.

import type { KeywordHit } from './ports';
import { contentTerms } from './broad';
import { fuseLists } from '../retrieval/rank';

export const RRF_K = 60;

export interface RankedPassage {
  documentId: string;
  position: number;
  score: number;
}

export function passageKey(documentId: string, position: number): string {
  return `${documentId}:${position}`;
}

/** GPT4All's weight for the keyword list: 0.9 for a quoted phrase, else 0.25 + 0.5 / terms². */
export function keywordWeight(query: string): number {
  if (/"[^"]{3,}"/.test(query)) return 0.9;
  const terms = Math.max(1, contentTerms(query).length);
  return Math.min(0.75, 0.25 + 0.5 / (terms * terms));
}

/** Rank every chunk that has a vector by cosine similarity to the (normalised) query vector. */
export function rankByVector(
  query: number[] | null,
  vectors: Map<string, Float32Array>,
  limit: number
): RankedPassage[] {
  if (!query?.length || !vectors.size) return [];
  const scored: RankedPassage[] = [];
  for (const [key, vector] of vectors) {
    let dot = 0;
    const n = Math.min(vector.length, query.length);
    for (let i = 0; i < n; i++) dot += vector[i]! * query[i]!;
    const split = key.lastIndexOf(':');
    scored.push({ documentId: key.slice(0, split), position: Number(key.slice(split + 1)), score: dot });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

/** Weighted RRF over a keyword list and a vector list. Either may be empty. */
export function fuseRankings(query: string, keyword: KeywordHit[], vector: RankedPassage[]): RankedPassage[] {
  const wKeyword = vector.length ? (keyword.length ? keywordWeight(query) : 0) : 1;
  return fuseLists<{ documentId: string; position: number }>(
    [
      { items: keyword, weight: wKeyword },
      { items: vector, weight: 1 - wKeyword },
    ],
    (hit) => passageKey(hit.documentId, hit.position)
  ).map(({ item, score }) => ({ documentId: item.documentId, position: item.position, score }));
}

/** Reorder the head of a ranking by reranker scores; the tail keeps its fused order. */
export function applyRerank(ranked: RankedPassage[], head: number, scores: number[]): RankedPassage[] {
  const top = ranked.slice(0, head).map((passage, i) => ({ ...passage, score: scores[i] ?? -Infinity }));
  top.sort((a, b) => b.score - a.score);
  return [...top, ...ranked.slice(head)];
}
