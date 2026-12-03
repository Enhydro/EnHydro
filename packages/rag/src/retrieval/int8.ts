// An in-memory vector index that keeps 1 byte per dimension instead of 4. Float vectors stay in the
// host's encrypted store; this index answers "which keys are closest" and the host rescoring step
// reads the exact floats for the shortlist.
//
// Quantisation ports sentence-transformers `util/quantization.py`: per-dimension min/max calibrated
// on a sample, step = (max − min) / 255, q = clip(floor((x − min) / step), 0, 255) − 128. Search
// scores the float query against the dequantised rows (asymmetric), oversamples ×4 and rescores with
// the exact floats: ~99% of float quality at a quarter of the memory (HF "Embedding Quantization").

export interface Int8Calibration {
  min: Float32Array;
  step: Float32Array;
}

/** Per-dimension ranges from a sample of vectors (use a few hundred or more). */
export function calibrate(sample: ArrayLike<number>[], dimensions: number): Int8Calibration {
  const min = new Float32Array(dimensions).fill(Infinity);
  const max = new Float32Array(dimensions).fill(-Infinity);
  for (const vector of sample) {
    for (let i = 0; i < dimensions; i++) {
      const value = vector[i] ?? 0;
      if (value < min[i]!) min[i] = value;
      if (value > max[i]!) max[i] = value;
    }
  }
  const step = new Float32Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    if (!Number.isFinite(min[i]!)) {
      // No sample: normalised embeddings stay within [-1, 1] (sqlite-vec's 'unit' range).
      min[i] = -1;
      max[i] = 1;
    }
    step[i] = (max[i]! - min[i]!) / 255 || 1;
  }
  return { min, step };
}

export function quantize(vector: ArrayLike<number>, calibration: Int8Calibration): Int8Array {
  const { min, step } = calibration;
  const out = new Int8Array(min.length);
  for (let i = 0; i < min.length; i++) {
    const level = Math.floor(((vector[i] ?? 0) - min[i]!) / step[i]!);
    out[i] = Math.max(0, Math.min(255, level)) - 128;
  }
  return out;
}

export interface VectorHit {
  key: string;
  score: number;
}

/** Keys and their int8 rows. Scoring a query costs one pass over `size × dimensions` bytes. */
export class Int8Index {
  private readonly keys: string[] = [];
  private readonly slots = new Map<string, number>();
  private rows: Int8Array;
  private free: number[] = [];

  constructor(
    readonly dimensions: number,
    private readonly calibration: Int8Calibration,
    capacity = 1024
  ) {
    this.rows = new Int8Array(capacity * dimensions);
  }

  get size(): number {
    return this.slots.size;
  }

  has(key: string): boolean {
    return this.slots.has(key);
  }

  add(key: string, vector: ArrayLike<number>): void {
    if (vector.length !== this.dimensions) return;
    let slot = this.slots.get(key);
    if (slot === undefined) {
      slot = this.free.pop() ?? this.keys.length;
      if ((slot + 1) * this.dimensions > this.rows.length) {
        const grown = new Int8Array(Math.max(this.rows.length * 2, (slot + 1) * this.dimensions));
        grown.set(this.rows);
        this.rows = grown;
      }
      this.keys[slot] = key;
      this.slots.set(key, slot);
    }
    this.rows.set(quantize(vector, this.calibration), slot * this.dimensions);
  }

  remove(key: string): void {
    const slot = this.slots.get(key);
    if (slot === undefined) return;
    this.slots.delete(key);
    this.keys[slot] = '';
    this.free.push(slot);
  }

  /**
   * The `limit` closest keys by dot product (vectors are normalised, so this is cosine). `accept`
   * filters keys (kind, time); `rescore` returns exact float vectors for a shortlist of keys, and the
   * shortlist (limit × oversample) is re-ranked with them.
   */
  search(
    query: ArrayLike<number>,
    limit: number,
    options: {
      accept?: (key: string) => boolean;
      rescore?: (keys: string[]) => Map<string, ArrayLike<number>>;
      oversample?: number;
    } = {}
  ): VectorHit[] {
    const d = this.dimensions;
    const { min, step } = this.calibration;
    // Fold the dequantisation into the query: q·deq(row) = Σ q_i·((r_i + 128)·step_i + min_i)
    //   = Σ (q_i·step_i)·r_i + Σ q_i·(128·step_i + min_i).
    const scaled = new Float32Array(d);
    let offset = 0;
    for (let i = 0; i < d; i++) {
      const q = query[i] ?? 0;
      scaled[i] = q * step[i]!;
      offset += q * (128 * step[i]! + min[i]!);
    }
    const shortlist = Math.max(limit, limit * (options.oversample ?? 4));
    const slots: number[] = [];
    const scores = new Float32Array(this.keys.length);
    for (let slot = 0; slot < this.keys.length; slot++) {
      const key = this.keys[slot];
      if (!key || (options.accept && !options.accept(key))) continue;
      let dot = offset;
      const base = slot * d;
      for (let i = 0; i < d; i++) dot += scaled[i]! * this.rows[base + i]!;
      scores[slot] = dot;
      slots.push(slot);
    }
    slots.sort((a, b) => scores[b]! - scores[a]!);
    const best: VectorHit[] = slots
      .slice(0, shortlist)
      .map((slot) => ({ key: this.keys[slot]!, score: scores[slot]! }));
    if (!options.rescore || !best.length) return best.slice(0, limit);
    const exact = options.rescore(best.map((hit) => hit.key));
    const rescored = best.map((hit) => {
      const vector = exact.get(hit.key);
      if (!vector) return hit;
      let dot = 0;
      for (let i = 0; i < d; i++) dot += (query[i] ?? 0) * (vector[i] ?? 0);
      return { key: hit.key, score: dot };
    });
    return rescored.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
