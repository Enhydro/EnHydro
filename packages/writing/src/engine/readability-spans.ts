// Sentence-level readability spans (Hemingway-style). Pure + dependency-free
// (only ./segment). Every span is a [start, end) char offset into the ORIGINAL
// `text` so the UI can highlight hard-to-read sentences and weakening adverbs
// straight back onto the source.
import { segmentSentences, tokenizeWords } from './segment'
import { countSyllables } from './syllables'

export interface ReadabilitySpan {
  /** [start, end) character offsets into the ORIGINAL text. */
  span: [number, number]
  kind: 'hard' | 'very-hard' | 'adverb'
  note: string
}

// Common -ly words that are NOT adverbs (nouns, verbs, adjectives) — excluded so
// we only flag genuine adverbs that tend to weaken a sentence.
const NON_ADVERB_LY = new Set([
  'family',
  'reply',
  'apply',
  'supply',
  'imply',
  'comply',
  'multiply',
  'only',
  'early',
  'holy',
  'italy',
  'ally',
  'rely',
  'fly',
  'ugly',
  'jelly',
  'belly',
  'rally',
  'bully',
  'lily',
  'lonely',
  'likely',
  'lovely',
  'friendly',
  'daily',
  'silly',
  'deadly',
  'homely',
  'costly',
  'orderly',
  'elderly',
  'monopoly',
  'melancholy',
  'anomaly',
  'assembly',
  'butterfly',
  'gully',
  'rally',
  'tally',
  'folly',
  'dolly',
  'gravely' // (kept out to avoid ambiguity; rare enough)
])

/**
 * Find sentence-level readability spans plus weakening -ly adverbs.
 * Hemingway's model: long/dense sentences are hard to read; -ly adverbs often
 * weaken a sentence. All returned spans are absolute [start, end) offsets.
 */
export function readabilitySpans(text: string): ReadabilitySpan[] {
  const out: ReadabilitySpan[] = []

  for (const sentence of segmentSentences(text)) {
    const words = tokenizeWords(sentence.text).map((t) => t.text)
    const wordCount = words.length
    if (wordCount === 0) continue

    const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
    const avgSyllables = totalSyllables / wordCount

    const veryHard = wordCount >= 25 || (wordCount >= 14 && avgSyllables >= 1.9)
    const hard = wordCount >= 18 || (wordCount >= 10 && avgSyllables >= 1.8)

    if (veryHard) {
      out.push({
        span: [sentence.start, sentence.end],
        kind: 'very-hard',
        note: 'Very hard to read - split this up.'
      })
    } else if (hard) {
      out.push({
        span: [sentence.start, sentence.end],
        kind: 'hard',
        note: 'Hard to read - consider shortening or splitting.'
      })
    }
  }

  // Adverbs: real -ly adverbs across the whole text, with absolute offsets.
  for (const tok of tokenizeWords(text)) {
    const word = tok.text
    const lc = word.toLowerCase()
    if (lc.length < 4) continue
    if (!lc.endsWith('ly')) continue
    if (NON_ADVERB_LY.has(lc)) continue
    out.push({
      span: [tok.start, tok.end],
      kind: 'adverb',
      note: `"${word}" - an adverb often weakens the sentence.`
    })
  }

  return out
}
