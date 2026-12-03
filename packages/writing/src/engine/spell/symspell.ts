// SymSpell — Symmetric Delete spelling correction. Built from scratch (algorithm
// is public domain; reference: Wolf Garbe's SymSpell). Pure, no deps.
//
// Idea: precompute delete-only variants of every dictionary word into an index
// (delete -> words). At query time, generate the same deletes from the input and
// hash-lookup candidates, then verify true Damerau-Levenshtein distance. Turning
// expensive inserts/replaces/transposes into cheap symmetric deletes is what makes
// it ~orders of magnitude faster than generating edits of the query.

export interface SpellSuggestion {
  term: string
  distance: number
  count: number
}

export class SymSpell {
  private readonly maxEdit: number
  private readonly prefixLength: number
  /** How many deletes are indexed per word. Below maxEdit, the index is far smaller and lookups
   *  still find nearly every candidate within maxEdit: a query delete meets a word delete. */
  private readonly indexDepth: number
  private readonly words = new Map<string, number>()
  /** delete -> word, or words when several share it (most deletes have one word). */
  private readonly deletes = new Map<string, string | string[]>()
  private maxWordLen = 0

  constructor(maxEdit = 2, prefixLength = 7, indexDepth = maxEdit) {
    this.maxEdit = maxEdit
    this.prefixLength = prefixLength
    this.indexDepth = Math.min(indexDepth, maxEdit)
  }

  get size(): number {
    return this.words.size
  }

  has(word: string): boolean {
    return this.words.has(word.toLowerCase())
  }

  add(word: string, count = 1): void {
    const w = word.toLowerCase()
    const existing = this.words.get(w)
    if (existing !== undefined) {
      this.words.set(w, existing + count)
      return // deletes already indexed
    }
    this.words.set(w, count)
    if (w.length > this.maxWordLen) this.maxWordLen = w.length
    for (const d of this.editsPrefix(w, this.indexDepth)) this.index(d, w)
    this.index(this.prefix(w), w)
  }

  load(entries: Iterable<readonly [string, number]>): void {
    for (const [w, c] of entries) this.add(w, c)
  }

  /** Suggestions for a term, best-first (distance asc, then frequency desc). */
  lookup(term: string, maxEdit = this.maxEdit): SpellSuggestion[] {
    const input = term.toLowerCase()
    const edit = Math.min(maxEdit, this.maxEdit)

    if (this.words.has(input)) {
      return [{ term: input, distance: 0, count: this.words.get(input) as number }]
    }
    if (input.length - this.maxWordLen > edit) return []

    const considered = new Set<string>()
    const candidates = this.editsPrefix(input, edit)
    candidates.add(this.prefix(input))
    for (const d of candidates) {
      const bucket = this.deletes.get(d)
      if (bucket === undefined) continue
      if (typeof bucket === 'string') considered.add(bucket)
      else for (const w of bucket) considered.add(w)
    }

    const results: SpellSuggestion[] = []
    for (const w of considered) {
      if (Math.abs(w.length - input.length) > edit) continue
      const dist = damerauLevenshtein(input, w, edit)
      if (dist >= 0 && dist <= edit) {
        results.push({ term: w, distance: dist, count: this.words.get(w) as number })
      }
    }

    results.sort(
      (a, b) => a.distance - b.distance || b.count - a.count || (a.term < b.term ? -1 : 1)
    )
    return results
  }

  private prefix(word: string): string {
    return word.length <= this.prefixLength ? word : word.slice(0, this.prefixLength)
  }

  private index(d: string, w: string): void {
    const bucket = this.deletes.get(d)
    if (bucket === undefined) this.deletes.set(d, w)
    else if (typeof bucket === 'string') {
      if (bucket !== w) this.deletes.set(d, [bucket, w])
    } else if (bucket[bucket.length - 1] !== w) bucket.push(w)
  }

  /** All delete-variants of `word` up to `depth`, over its prefix (SymSpell prefix optimization). */
  private editsPrefix(word: string, depth: number): Set<string> {
    const out = new Set<string>()
    this.editsRec(this.prefix(word), depth, out)
    return out
  }

  private editsRec(word: string, depth: number, acc: Set<string>): void {
    if (depth <= 0 || word.length === 0) return
    for (let i = 0; i < word.length; i++) {
      const deleted = word.slice(0, i) + word.slice(i + 1)
      if (!acc.has(deleted)) {
        acc.add(deleted)
        this.editsRec(deleted, depth - 1, acc)
      }
    }
  }
}

/**
 * Damerau-Levenshtein (optimal string alignment) with an early-exit ceiling.
 * Returns the distance, or -1 if it provably exceeds `max`.
 */
export function damerauLevenshtein(a: string, b: string, max = Infinity): number {
  const la = a.length
  const lb = b.length
  if (la === 0) return lb <= max ? lb : -1
  if (lb === 0) return la <= max ? la : -1
  if (Math.abs(la - lb) > max) return -1

  let prevPrev = new Array<number>(lb + 1).fill(0)
  let prev = new Array<number>(lb + 1)
  let curr = new Array<number>(lb + 1)
  for (let j = 0; j <= lb; j++) prev[j] = j

  for (let i = 1; i <= la; i++) {
    curr[0] = i
    let rowMin = curr[0]
    const ai = a[i - 1]
    for (let j = 1; j <= lb; j++) {
      const cost = ai === b[j - 1] ? 0 : 1
      let v = Math.min(
        (prev[j] as number) + 1, // deletion
        (curr[j - 1] as number) + 1, // insertion
        (prev[j - 1] as number) + cost // substitution
      )
      if (i > 1 && j > 1 && ai === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, (prevPrev[j - 2] as number) + 1) // transposition
      }
      curr[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return -1
    const tmp = prevPrev
    prevPrev = prev
    prev = curr
    curr = tmp
  }
  const d = prev[lb] as number
  return d <= max ? d : -1
}
