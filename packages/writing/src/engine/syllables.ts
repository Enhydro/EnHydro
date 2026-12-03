// Syllable estimation — the single canonical heuristic used by BOTH the document
// report (Flesch readability) and the sentence-level readability spans. Pure: no
// electron/react/node imports.

const VOWEL_GROUP_RE = /[aeiouy]+/g

/**
 * Estimate the number of syllables in a word by counting vowel groups, with a
 * couple of English tweaks: drop a silent trailing "e" (but never below one),
 * and never return below 1 for a word with at least one letter.
 *
 * A rough, well-known heuristic — good enough for a Flesch-style readability
 * estimate and to gauge word density. Not exact. A word with no letters yields 1
 * (callers that need a distinct empty count filter empties before calling).
 */
export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length === 0) return 1
  let groups = w.match(VOWEL_GROUP_RE)?.length ?? 0
  // Silent trailing "e" (e.g. "made" -> "mad"e, one syllable) but keep the "le"
  // ending ("readable") which still forms a syllable. Only drop when there is
  // more than one group so a bare "…e" never falls below one.
  if (w.endsWith('e') && !w.endsWith('le') && groups > 1) groups -= 1
  return Math.max(1, groups)
}
