// The English word list: membership for every word, suggestions from SymSpell. The data is its
// own chunk, imported on first use, so a surface that never spell-checks never loads it. The
// SymSpell delete index is the expensive part; it is built on the first suggestion, not on load.
import { SymSpell } from './engine/spell/symspell'

export interface Speller {
  /** True when the word is in the list. Case-insensitive. */
  has(word: string): boolean
  /** Corrections, best first (edit distance, then frequency). Empty when none are close. */
  suggest(word: string, max?: number): string[]
}

export interface SpellerOptions {
  /** Index only the N most frequent words for suggestions. Membership still covers every word. */
  suggestTop?: number
  /** Max edit distance for suggestions. Default 2. */
  maxEdit?: number
  /** SymSpell prefix length. Default 5: 22 MB and ~80 ms to build over the full list, with the same top corrections as 7. */
  prefixLength?: number
  /** Deletes indexed per word. Default 1: a quarter of the memory of 2, and a query's own
   *  deletes still reach nearly every word within `maxEdit`. */
  indexDepth?: number
}

/** The word without its vowels: what a typist who drops vowels still types ("because" → "bcs"). */
const consonants = (w: string): string => w.replace(/[aeiou]/g, '')

/**
 * A speller over `words`, most frequent first. Rank stands in for frequency. Words added later
 * (`add`) are known and suggested.
 */
export function createSpeller(
  words: readonly string[],
  opts: SpellerOptions = {}
): Speller & { add(word: string): void; readonly size: number } {
  const set = new Set<string>()
  for (const w of words) set.add(w.toLowerCase())
  const top = Math.min(opts.suggestTop ?? words.length, words.length)
  const extra: string[] = []
  let index: SymSpell | null = null

  const build = (): SymSpell => {
    const s = new SymSpell(opts.maxEdit ?? 2, opts.prefixLength ?? 5, opts.indexDepth ?? 1)
    for (let i = 0; i < top; i++) s.add(words[i] as string, words.length - i)
    for (const w of extra) s.add(w, 1)
    return s
  }

  return {
    get size() {
      return set.size
    },
    has: (w) => set.has(w.toLowerCase()),
    suggest(w, max = 3) {
      index ??= build()
      const lc = w.toLowerCase()
      const skeleton = consonants(lc)
      // lookup() is edit distance, then frequency. On top of that: a word that only puts back the
      // dropped vowels comes first ("abt" → "about", not "at"), and at equal distance a word at
      // least as long as the typo beats a shorter one. Never a single letter but "a" and "I".
      const ranked = index
        .lookup(w)
        .filter((s) => s.distance > 0 && (s.term.length >= 2 || s.term === 'a' || s.term === 'i'))
        .map((s, order) => ({
          term: s.term,
          order,
          rank: [consonants(s.term) === skeleton && s.term.length > lc.length ? 0 : 1, s.distance, s.term.length >= lc.length ? 0 : 1]
        }))
        .sort((a, b) => a.rank[0]! - b.rank[0]! || a.rank[1]! - b.rank[1]! || a.rank[2]! - b.rank[2]! || a.order - b.order)
      return ranked.slice(0, max).map((s) => s.term)
    },
    add(w) {
      const lc = w.toLowerCase()
      if (set.has(lc)) return
      set.add(lc)
      extra.push(lc)
      index?.add(lc, 1)
    }
  }
}

let english: Promise<Speller & { readonly size: number }> | null = null
let source: (() => Promise<string>) | null = null

/**
 * Where the word list comes from, for hosts that can't load the bundled chunk with `import()`
 * (a content script). The loader returns the text of `dist/english-words.txt`, e.g.
 * `() => fetch(chrome.runtime.getURL('english-words.txt')).then((r) => r.text())`.
 * Call before the first check.
 */
export function setEnglishDictionarySource(loader: () => Promise<string>): void {
  source = loader
  english = null
}

/** A speller from the text of `english-words.txt` (words most frequent first, space-separated). */
export function spellerFromWordList(text: string, opts: SpellerOptions = {}): Speller & { readonly size: number } {
  return createSpeller(text.trim().split(/\s+/), opts)
}

/**
 * The English dictionary (SymSpell's frequency_dictionary_en_82_765, MIT): from the source set by
 * `setEnglishDictionarySource`, else the bundled chunk. Loaded once per runtime; later calls share it.
 */
export function loadEnglishDictionary(
  opts: SpellerOptions = {}
): Promise<Speller & { readonly size: number }> {
  english ??= source
    ? source().then((t) => spellerFromWordList(t, opts))
    : import('./dictionary-data').then((m) => createSpeller(m.WORDS.split(' '), opts))
  english.catch(() => {
    english = null // a failed load may be retried
  })
  return english
}
