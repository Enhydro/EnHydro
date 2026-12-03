// Document report — a pure, deterministic readability summary of the whole text.
// Reuses the same tokenizer + sentence segmenter as the rest of the engine so the
// counts match what the proofreader sees. No electron/react/node imports.
import { tokenizeWords, segmentSentences } from './segment'
import { countSyllables } from './syllables'

export interface RepeatedWord {
  word: string
  count: number
}

export interface LongSentence {
  text: string
  words: number
}

export interface DocumentReport {
  words: number
  sentences: number
  /** words / sentences (0 when there are no sentences). */
  averageSentenceLength: number
  /** Population stdev of per-sentence word counts. Low = monotonous rhythm. */
  sentenceLengthVariety: number
  /** Flesch Reading Ease, clamped 0-100. Higher = easier. 100 for empty text. */
  readingEase: number
  /** Flesch-Kincaid grade level. 0 for empty text. */
  readingGrade: number
  /** Content words used unusually often (stopwords excluded), most-frequent first. */
  repeatedWords: RepeatedWord[]
  /** Up to 3 sentences over the long-sentence threshold, longest first. */
  longestSentences: LongSentence[]
}

// Words carrying little meaning — skipped when hunting for over-used words.
const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'if',
  'then',
  'so',
  'as',
  'of',
  'to',
  'in',
  'on',
  'at',
  'by',
  'for',
  'with',
  'about',
  'from',
  'into',
  'over',
  'after',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'am',
  'do',
  'does',
  'did',
  'have',
  'has',
  'had',
  'this',
  'that',
  'these',
  'those',
  'i',
  'you',
  'he',
  'she',
  'it',
  'we',
  'they',
  'me',
  'him',
  'her',
  'us',
  'them',
  'my',
  'your',
  'his',
  'its',
  'our',
  'their',
  'not',
  'no',
  'yes',
  'can',
  'will',
  'would',
  'could',
  'should',
  'may',
  'might',
  'must',
  'shall',
  'up',
  'down',
  'out',
  'off',
  'than',
  'too',
  'very',
  'just',
  'also',
  'there',
  'here',
  'when',
  'where',
  'which',
  'who',
  'what',
  'how',
  'why'
])

const LONG_SENTENCE_WORDS = 30
const MAX_REPEATED = 4
const MAX_LONG_SENTENCES = 3
// A word must appear at least this often (and be a content word) to count as repeated.
const REPEAT_MIN_COUNT = 3

function stdev(values: number[]): number {
  if (values.length === 0) return 0
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length
  return Math.sqrt(variance)
}

function round(n: number, places = 2): number {
  const f = 10 ** places
  return Math.round(n * f) / f
}

export function analyzeDocument(text: string): DocumentReport {
  const allWords = tokenizeWords(text)
  const sentences = segmentSentences(text)
  const wordCount = allWords.length
  const sentenceCount = sentences.length

  const empty: DocumentReport = {
    words: wordCount,
    sentences: sentenceCount,
    averageSentenceLength: 0,
    sentenceLengthVariety: 0,
    readingEase: 100,
    readingGrade: 0,
    repeatedWords: [],
    longestSentences: []
  }
  if (wordCount === 0) return empty

  // Per-sentence word counts. If the segmenter found no sentence boundary but there
  // are words, treat the whole thing as one sentence so ratios stay finite.
  const perSentenceCounts =
    sentenceCount > 0 ? sentences.map((s) => tokenizeWords(s.text).length) : [wordCount]
  const effectiveSentences = perSentenceCounts.length

  const averageSentenceLength = round(wordCount / effectiveSentences)
  const sentenceLengthVariety = round(stdev(perSentenceCounts))

  const syllables = allWords.reduce((sum, t) => sum + countSyllables(t.text), 0)
  const wordsPerSentence = wordCount / effectiveSentences
  const syllablesPerWord = syllables / wordCount

  const rawEase = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord
  const readingEase = round(Math.max(0, Math.min(100, rawEase)))
  const readingGrade = round(0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59)

  // Over-used content words.
  const freq = new Map<string, number>()
  for (const t of allWords) {
    const key = t.text.toLowerCase()
    if (STOPWORDS.has(key) || key.length < 3) continue
    freq.set(key, (freq.get(key) ?? 0) + 1)
  }
  const repeatedWords: RepeatedWord[] = [...freq.entries()]
    .filter(([, count]) => count >= REPEAT_MIN_COUNT)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_REPEATED)
    .map(([word, count]) => ({ word, count }))

  // Longest sentences over the threshold.
  const longestSentences: LongSentence[] = sentences
    .map((s) => ({ text: s.text.trim(), words: tokenizeWords(s.text).length }))
    .filter((s) => s.words > LONG_SENTENCE_WORDS)
    .sort((a, b) => b.words - a.words)
    .slice(0, MAX_LONG_SENTENCES)

  return {
    words: wordCount,
    sentences: sentenceCount,
    averageSentenceLength,
    sentenceLengthVariety,
    readingEase,
    readingGrade,
    repeatedWords,
    longestSentences
  }
}
