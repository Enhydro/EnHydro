// A document map: passages that together represent the whole document, for questions about all of
// it. The cheap form of RAPTOR / Kamradt's clustering: k-means over the passage vectors, and the
// passage nearest each centre. Until vectors exist, passages spread evenly through the document.
// Pure and deterministic (seeded at evenly spaced positions).

const ITERATIONS = 8;
const MIN_CLUSTERS = 6;
const MAX_CLUSTERS = 24;

/** Indices spread evenly through 1..n-1 at any cut-off: n/2, n/4, 3n/4, n/8, … */
export function evenlySpread(n: number): number[] {
  const order: number[] = [];
  const seen = new Set<number>();
  for (let denominator = 2; order.length < n - 1 && denominator <= 2 * n; denominator *= 2) {
    for (let numerator = 1; numerator < denominator; numerator += 2) {
      const index = Math.floor((numerator / denominator) * n);
      if (index > 0 && index < n && !seen.has(index)) {
        seen.add(index);
        order.push(index);
      }
    }
  }
  for (let index = 1; index < n; index++) if (!seen.has(index)) order.push(index);
  return order;
}

function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) sum += a[i]! * b[i]!;
  return sum;
}

/**
 * Representative positions, biggest cluster first. `vectors` holds one normalised vector per
 * position in `positions` (same order).
 */
export function kmeansRepresentatives(positions: number[], vectors: Float32Array[]): number[] {
  const n = vectors.length;
  if (n === 0) return [];
  const k = Math.min(n, Math.max(MIN_CLUSTERS, Math.min(MAX_CLUSTERS, Math.round(Math.sqrt(n)))));
  const dim = vectors[0]!.length;
  let centres = Array.from({ length: k }, (_, i) => Float32Array.from(vectors[Math.floor(((i + 0.5) * n) / k)]!));
  const assignment = new Int32Array(n);
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestScore = -Infinity;
      for (let c = 0; c < k; c++) {
        const score = dot(vectors[i]!, centres[c]!);
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
      assignment[i] = best;
    }
    const sums = Array.from({ length: k }, () => new Float32Array(dim));
    const counts = new Int32Array(k);
    for (let i = 0; i < n; i++) {
      const c = assignment[i]!;
      counts[c]!++;
      const v = vectors[i]!;
      const s = sums[c]!;
      for (let d = 0; d < dim; d++) s[d]! += v[d]!;
    }
    centres = sums.map((sum, c) => {
      if (!counts[c]) return centres[c]!;
      let norm = 0;
      for (let d = 0; d < dim; d++) norm += sum[d]! * sum[d]!;
      norm = Math.sqrt(norm) || 1;
      for (let d = 0; d < dim; d++) sum[d]! /= norm;
      return sum;
    });
  }
  const representatives: { position: number; size: number }[] = [];
  for (let c = 0; c < k; c++) {
    let best = -1;
    let bestScore = -Infinity;
    let size = 0;
    for (let i = 0; i < n; i++) {
      if (assignment[i] !== c) continue;
      size++;
      const score = dot(vectors[i]!, centres[c]!);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best >= 0) representatives.push({ position: positions[best]!, size });
  }
  return representatives.sort((a, b) => b.size - a.size || a.position - b.position).map((r) => r.position);
}

/**
 * The map for one document: the opening passage, then representatives (or an even spread through
 * the document while vectors are missing).
 */
export function documentMap(positions: number[], vectors: Map<number, Float32Array>): number[] {
  if (!positions.length) return [];
  const sorted = [...positions].sort((a, b) => a - b);
  const withVectors = sorted.filter((position) => vectors.has(position));
  const order =
    withVectors.length === sorted.length && sorted.length > 1
      ? kmeansRepresentatives(withVectors, withVectors.map((position) => vectors.get(position)!))
      : evenlySpread(sorted.length).map((index) => sorted[index]!);
  return [sorted[0]!, ...order.filter((position) => position !== sorted[0])];
}
