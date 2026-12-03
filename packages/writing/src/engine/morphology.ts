// Lightweight morphology: plausible base forms of a word. A dictionary that lists
// only lemmas (like the macOS web2 list) is missing most inflections — "note" is in
// it but "notes"/"noted"/"noting" are not. Rather than flag every plural as a typo,
// we accept a word if IT or any of these stems is valid. Pure + rule-based (no data),
// so it lives in the engine and both desktop and mobile reuse it.

/**
 * Candidate lemmas for an inflected English word, most-specific first. Always includes
 * the word itself. Deliberately over-generates a little (cheap) — the caller intersects
 * these with a real dictionary, so a bogus stem that isn't a word does no harm.
 */
export function candidateStems(word: string): string[] {
  const w = word.toLowerCase()
  const out = new Set<string>([w])
  const add = (s: string): void => {
    if (s.length >= 2) out.add(s)
  }

  // plural / 3rd-person: cats->cat, boxes->box, tries->try, uses->use
  if (w.endsWith('es')) {
    add(w.slice(0, -2)) // boxes->box
    if (w.endsWith('ies')) add(w.slice(0, -3) + 'y') // tries->try
    add(w.slice(0, -1)) // uses->use
  } else if (w.endsWith('s') && !w.endsWith('ss')) {
    add(w.slice(0, -1)) // cats->cat
  }

  // past tense: walked->walk, used->use, tried->try, stopped->stop
  if (w.endsWith('ed')) {
    add(w.slice(0, -2)) // walked->walk
    add(w.slice(0, -1)) // used->use
    if (w.endsWith('ied')) add(w.slice(0, -3) + 'y') // tried->try
    if (w.length >= 5 && w[w.length - 3] === w[w.length - 4]) add(w.slice(0, -3)) // stopped->stop
  }

  // gerund: walking->walk, using->use (use+ing), running->run
  if (w.endsWith('ing')) {
    add(w.slice(0, -3)) // walking->walk
    add(w.slice(0, -3) + 'e') // using->use
    if (w.length >= 6 && w[w.length - 4] === w[w.length - 5]) add(w.slice(0, -4)) // running->run
  }

  // adverb / comparative / superlative
  if (w.endsWith('ly')) add(w.slice(0, -2)) // quickly->quick
  if (w.endsWith('er')) {
    add(w.slice(0, -2)) // faster->fast
    add(w.slice(0, -1)) // wider->wide
  }
  if (w.endsWith('est')) {
    add(w.slice(0, -3)) // fastest->fast
    add(w.slice(0, -2)) // widest->wide
  }

  return [...out]
}

const PREFIXES = [
  'counter', 'inter', 'multi', 'over', 'under', 'super', 'auto', 'post', 'semi', 'anti', 'self',
  'non', 'pre', 'sub', 'mis', 'dis', 'out', 'un', 're', 'de', 'co', 'in', 'im'
]

/** Derivational suffixes and the stem endings they may have replaced ("swappable" ← "swap"). */
const SUFFIXES = [
  'ability', 'ibility', 'ization', 'isation', 'ations', 'ation', 'ments', 'ment', 'ness', 'able', 'ible',
  'less', 'ful', 'ize', 'ise', 'ity', 'ive', 'ist', 'ism', 'ish', 'ers', 'er', 'al', 'ly', 'ed', 'ing', 'es', 's'
]

/**
 * True when `word` is built from known words: an inflection (candidateStems), a known prefix or
 * derivational suffix on a known word ("reimplement", "swappable", "unshipped"), or two known
 * words joined ("filesystem", "loopback"). Used before flagging a word the dictionary lacks and
 * has no close correction for, so a real derived word is not called unknown. Stems are at least
 * three letters; depth is bounded.
 */
export function isDerivedWord(word: string, isWord: (w: string) => boolean, depth = 2): boolean {
  const w = word.toLowerCase()
  const known = (s: string): boolean => s.length >= 3 && (isWord(s) || candidateStems(s).some((c) => c.length >= 3 && isWord(c)))
  if (known(w)) return true
  if (depth <= 0) return false
  const derived = (s: string): boolean => known(s) || isDerivedWord(s, isWord, depth - 1)
  for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 3 && derived(w.slice(p.length))) return true
  for (const sfx of SUFFIXES) {
    if (!w.endsWith(sfx) || w.length - sfx.length < 3) continue
    const stem = w.slice(0, -sfx.length)
    const last = stem[stem.length - 1]
    const forms = [stem, `${stem}e`, `${stem}y`, stem.endsWith('i') ? `${stem.slice(0, -1)}y` : '']
    if (last && last === stem[stem.length - 2]) forms.push(stem.slice(0, -1)) // swappable ← swap
    if (forms.some((f) => f && derived(f))) return true
  }
  for (let i = 3; i <= w.length - 3; i++) if (known(w.slice(0, i)) && derived(w.slice(i))) return true
  return false
}
