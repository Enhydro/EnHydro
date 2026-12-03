// Tokenization + sentence segmentation. Pure. All spans are char offsets into the
// original string so an Issue can map straight back to the source text.

/** Escape a string so it can be embedded literally inside a RegExp. Pure. */
export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export interface Token {
  text: string
  start: number
  /** exclusive end offset */
  end: number
}

// A "word" is letters with internal apostrophes/hyphens (don't, well-known, café).
// Unicode letters via \p{L}; requires the 'u' flag.
const WORD_RE = /\p{L}[\p{L}\p{M}]*(?:['’-][\p{L}\p{M}]+)*/gu

/** All word tokens with their offsets. Punctuation/whitespace are skipped. */
export function tokenizeWords(text: string): Token[] {
  const out: Token[] = []
  for (const m of text.matchAll(WORD_RE)) {
    const start = m.index ?? 0
    out.push({ text: m[0], start, end: start + m[0].length })
  }
  return out
}

export interface Sentence {
  text: string
  start: number
  end: number
}

// Split on sentence-final punctuation followed by whitespace, while not breaking
// on common abbreviations. Deliberately simple + dependency-free; good enough to
// scope rules like "capitalize the first word" without a full NLP segmenter.
const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'e.g',
  'i.e',
  'a.m',
  'p.m',
  'inc',
  'ltd',
  'co',
  'no',
  'fig',
  'al'
])

export function segmentSentences(text: string): Sentence[] {
  const out: Sentence[] = []
  let start = 0
  const n = text.length

  for (let i = 0; i < n; i++) {
    const ch = text[i]
    if (ch !== '.' && ch !== '!' && ch !== '?') continue

    // Consume a run of terminators (e.g. "?!", "...").
    let j = i
    while (j + 1 < n && (text[j + 1] === '.' || text[j + 1] === '!' || text[j + 1] === '?')) j++

    // Must be followed by end-of-text or whitespace to count as a boundary.
    const after = j + 1
    if (after < n && !/\s/.test(text[after] as string)) {
      i = j
      continue
    }

    // Skip if the token before a single '.' is a known abbreviation.
    if (ch === '.' && j === i) {
      const wordStart = lastWordStart(text, i)
      const prev = text.slice(wordStart, i).toLowerCase()
      if (ABBREVIATIONS.has(prev)) continue
    }

    const end = after // include the terminator(s)
    const slice = text.slice(start, end)
    if (slice.trim().length > 0) out.push({ text: slice, start, end })
    // Advance past following whitespace to the next sentence start.
    let k = after
    while (k < n && /\s/.test(text[k] as string)) k++
    start = k
    i = j
  }

  if (start < n) {
    const slice = text.slice(start, n)
    if (slice.trim().length > 0) out.push({ text: slice, start, end: n })
  }
  return out
}

function lastWordStart(text: string, dotIndex: number): number {
  let s = dotIndex
  while (s > 0 && /[\p{L}\p{M}.]/u.test(text[s - 1] as string)) s--
  return s
}
