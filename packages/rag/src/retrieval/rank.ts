// Ranking parts every corpus shares. Pure.
//
// - fuseLists: weighted Reciprocal Rank Fusion, k = 60, 1-based ranks (Cormack 2009; the form
//   Hindsight `search/fusion.py`, LangChain's EnsembleRetriever and Azure use). Fusing in two levels —
//   keyword + vector inside each source, then across sources — keeps a source with two lists from
//   out-voting one with one.
// - combinedScore: Hindsight's final score (`search/reranking.py`): the relevance score scaled by
//   small factors for recency, closeness to an asked-for time and evidence, so a fresh item edges
//   ahead of an equally relevant old one but never buries a better match.
// - rankSeed: Hindsight's relevance stand-in when no reranker ran.
// - mmr: greedy Maximal Marginal Relevance (Carbonell & Goldstein 1998) — iterative, unlike
//   Graphiti's one-pass variant, so two near-twins do not both survive or both get dropped.
// - fillByBudget: Hindsight `fact_budget.py`: take items in rank order, skip one that does not fit
//   and keep going; the top item is always kept.

export const RRF_K60 = 60;

export interface RankList<T> {
  items: T[];
  /** Default 1. */
  weight?: number;
}

export interface Fused<T> {
  item: T;
  score: number;
}

/** Weighted RRF: score(d) = Σ weight / (k + rank), rank from 1. The first list an item is in supplies it. */
export function fuseLists<T>(lists: RankList<T>[], key: (item: T) => string, k = RRF_K60): Fused<T>[] {
  const fused = new Map<string, Fused<T>>();
  for (const list of lists) {
    const weight = list.weight ?? 1;
    if (!weight) continue;
    list.items.forEach((item, index) => {
      const id = key(item);
      const entry = fused.get(id) ?? { item, score: 0 };
      entry.score += weight / (k + index + 1);
      fused.set(id, entry);
    });
  }
  return [...fused.values()].sort((a, b) => b.score - a.score);
}

/** Hindsight's linear recency: 1 today, falling to 0.1 at a year and staying there. */
export function recencyOf(ts: number, now: number): number {
  if (!ts) return 0.5;
  const days = Math.max(0, (now - ts) / 86_400_000);
  return Math.max(0.1, Math.min(1, 1 - days / 365));
}

/** How close an item is to the middle of an asked-for time window: 1 at the middle, 0 at the edges or outside. */
export function temporalProximity(ts: number, window: { start: number; end: number } | null): number {
  if (!window || !ts) return 0.5;
  const mid = (window.start + window.end) / 2;
  const half = Math.max(1, (window.end - window.start) / 2);
  return 1 - Math.min(Math.abs(ts - mid) / half, 1);
}

/**
 * Hindsight's combined score:
 *   relevance × (1 + 0.2(recency − 0.5)) × (1 + 0.2(temporal − 0.5)) × (1 + 0.1(evidence − 0.5))
 * Each factor is in [0, 1]; pass 0.5 (neutral) where it does not apply (e.g. no recency for facts).
 */
export function combinedScore(input: {
  relevance: number;
  recency?: number;
  temporal?: number;
  evidence?: number;
}): number {
  const factor = (value: number | undefined, weight: number): number => 1 + weight * ((value ?? 0.5) - 0.5);
  return input.relevance * factor(input.recency, 0.2) * factor(input.temporal, 0.2) * factor(input.evidence, 0.1);
}

/** Relevance from the fused rank when no reranker ran (Hindsight): 1 for the first, 0.1 for the last. */
export function rankSeed(rank: number, count: number): number {
  return count > 1 ? 1 - (0.9 * rank) / (count - 1) : 1;
}

/** The distinct words of a text, for overlap checks. Compute once per item, not per comparison. */
export function wordSet(text: string): Set<string> {
  return new Set(text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u).filter((word) => word.length > 1));
}

/** Overlap of two word sets (|A ∩ B| / |A ∪ B|). */
export function setJaccard(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared++;
  return shared / (left.size + right.size - shared);
}

/** Word-set overlap of two texts, for near-duplicate checks when no vectors are at hand. */
export function jaccard(a: string, b: string): number {
  return setJaccard(wordSet(a), wordSet(b));
}

/**
 * Greedy MMR over items already in relevance order: each pick maximises
 * λ·relevance − (1 − λ)·max similarity to what is already picked.
 */
export function mmr<T>(
  items: T[],
  relevance: (item: T) => number,
  similarity: (a: T, b: T) => number,
  limit: number,
  lambda = 0.7
): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length && picked.length < limit) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i]!;
      const redundancy = picked.length ? Math.max(...picked.map((chosen) => similarity(candidate, chosen))) : 0;
      const score = lambda * relevance(candidate) - (1 - lambda) * redundancy;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    picked.push(pool.splice(best, 1)[0]!);
  }
  return picked;
}

/** Items in rank order that fit `budget` tokens; one that does not fit is skipped, the top one is always kept. */
export function fillByBudget<T>(items: T[], tokens: (item: T) => number, budget: number): T[] {
  const kept: T[] = [];
  let used = 0;
  for (const item of items) {
    const cost = tokens(item);
    if (used + cost > budget && kept.length) continue;
    kept.push(item);
    used += cost;
  }
  return kept;
}
