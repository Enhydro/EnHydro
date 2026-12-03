// Rule-based proofreading: spelling (SymSpell) + the style/clarity catalog. Pure and
// synchronous — cheap enough to run on every keystroke, no model, fully offline.
import { CHAT_SHORTHAND } from '../standard'
import type { Issue } from './types'
import type { CheckToggles } from './settings'
import { ALL_CHECKS_ON, isRuleEnabled } from './settings'
import type { Speller } from '../dictionary'
import { tokenizeWords, segmentSentences } from './segment'
import { DEFAULT_RULES, runRules } from './rules/catalog'
import { LOWERCASE_ACRONYM } from './rules/confusables'
import type { Rule } from './rules/types'
import { mergeIssues } from './merge'
import { isDerivedWord } from './morphology'
import { protectedRanges } from '../protect'

// Standard English contraction clitics (the part after the apostrophe). Covers I'll, I've, you're,
// they'd, it's, I'm, don't/can't (n't), o'clock, and possessives (James's).
const CLITICS = new Set(['ll', 've', 're', 'd', 's', 'm', 't', 'clock'])
// Pronoun/aux heads that are shorter than the spell wordlist's 3-char floor but form valid
// contractions (i'll, i'm, i've, i'd, we're…). Lets us accept them without a full lexicon hit.
const CONTRACTION_HEADS = new Set(['i', 'we', 'he', 'she', 'it', 'you', 'they', 'who', 'that', 'do', 'ca', 'wo', 'ai', 'let', 'y', 'o'])

/** True if `lc` (lowercased) is a real contraction: a known head + a standard clitic. `headOk`
 *  validates the pre-apostrophe part against the spell dict / broad lexicon. Pure + exported. */
export function isContraction(lc: string, headOk: (base: string) => boolean): boolean {
  const m = lc.match(/^(.+?)['’]([a-z]+)$/)
  if (!m) return false
  const head = m[1]
  const clitic = m[2]
  if (!CLITICS.has(clitic)) return false
  return CONTRACTION_HEADS.has(head) || headOk(head)
}

/** Misspellings whose fix is two words ("alot" → "a lot", not "lot"). */
const RUN_TOGETHER: Record<string, string> = {
  alot: 'a lot',
  aswell: 'as well',
  infront: 'in front',
  inspite: 'in spite',
  eachother: 'each other',
  everytime: 'every time',
  incase: 'in case',
  atleast: 'at least',
  thankyou: 'thank you',
  noone: 'no one'
}

/**
 * Shorthand with the vowels dropped, and one right answer the speller can't reach: two-letter
 * words are never spell-checked (too many are abbreviations: Mr, km, vs), and "about" is two
 * insertions from "abt".
 */
const SHORTHAND: Record<string, string> = {
  hw: 'how',
  abt: 'about'
}

/** The message on a word with no close dictionary word: no fix, only "Add to dictionary". */
export const UNKNOWN_WORD_MESSAGE = 'Not a word Scribe knows.'

/** The consonant clusters an English word may start with. */
const ENGLISH_ONSET = /^(?:bl|br|ch|chr|cl|cr|dr|dw|fl|fr|gl|gn|gr|kl|kn|kr|ph|phr|pl|pr|ps|sc|sch|scr|sh|shr|sk|sl|sm|sn|sp|sph|spl|spr|sq|st|str|sw|th|thr|tr|tw|wh|wr)$/

/**
 * A word with no close dictionary word is flagged only when it reads like a plain lowercase English
 * word in prose: ASCII letters only, no tripled letter ("hmmm", "sooo"), spelled like English, and not
 * glued to code, a path, a file name, a number or a handle ("zorb_init", "src/zorb", "zorb.ts", "v2zorb").
 */
function unknownWordCandidate(text: string, start: number, end: number): boolean {
  const w = text.slice(start, end)
  // Hyphenated compounds and possessives are mostly names and jargon ("sqlite-vec", "ggml's").
  if (!/^[a-z]+$/.test(w)) return false
  if (/([a-z])\1\1/.test(w)) return false
  // Tool and library names rarely spell like English: an onset no English word starts with
  // ("ffmpeg", "mmproj", "pgvector") or four consonants in a row ("onnxruntime").
  const onset = /^[^aeiouy]{2,}/.exec(w)?.[0]
  if (onset && !ENGLISH_ONSET.test(onset)) return false
  if (/[^aeiouy]{4}/.test(w)) return false
  const before = text[start - 1] ?? ''
  const after = text[end] ?? ''
  if (/[\d_/\\@#$%^&=+<>{}|~`]/.test(before) || /[\d_/\\@#$%^&=+<>{}|~`]/.test(after)) return false
  // A dot or colon joining two names (zorb.ts, example.zorb, zorb::new, zorb:value) is code or a path.
  if (/[.:]/.test(before) && /[\p{L}\d:]/u.test(text[start - 2] ?? '')) return false
  if (/[.:]/.test(after) && /[\p{L}\d:]/u.test(text[end + 1] ?? '')) return false
  return true
}

function unknownWord(start: number, end: number): Issue {
  return {
    span: [start, end],
    category: 'spelling',
    severity: 'warning',
    message: UNKNOWN_WORD_MESSAGE,
    replacements: [],
    source: 'rules',
    ruleId: 'unknown-word'
  }
}

export interface ProofreadOptions {
  /** Known names/terms (entities + custom dictionary) — never flagged as misspellings. */
  isKnownTerm?: (word: string) => boolean
  /**
   * Broad validity check — a large lexicon (OS dictionary on desktop, a bundled list
   * on mobile). A word that IS valid here is never flagged, even if it's absent from
   * the compact frequency list used to RANK suggestions. Injected so the engine stays
   * portable; without it, only the frequency list gates spelling (more false positives).
   */
  isValidWord?: (word: string) => boolean
  checks?: CheckToggles
  /**
   * Upper bound on returned issues — a guard for very large documents where thousands
   * of flags would jank the live-squiggle render. mergeIssues already sorts by position,
   * so capping keeps the earliest N by position. Under the cap, behavior is unchanged.
   */
  maxIssues?: number
}

const DEFAULT_MAX_ISSUES = 500

export class RuleProofreader {
  private readonly spell: Speller | null
  private readonly rules: Rule[]

  /** `spell` null: rules only, no spelling (the dictionary is still loading). */
  constructor(spell: Speller | null, rules: Rule[] = DEFAULT_RULES) {
    this.spell = spell
    this.rules = rules
  }

  check(text: string, opts: ProofreadOptions = {}): Issue[] {
    const known = opts.isKnownTerm ?? (() => false)
    const isValid = opts.isValidWord ?? ((): boolean => false)
    const checks = opts.checks ?? ALL_CHECKS_ON

    const issues: Issue[] = []
    if (checks.spelling && this.spell) issues.push(...this.spelling(this.spell, text, known, isValid))

    const activeRules = this.rules.filter((r) => isRuleEnabled(r.group, checks))
    if (activeRules.length) issues.push(...runRules({ text, isKnownTerm: known }, activeRules))

    const merged = mergeIssues(issues)
    const cap = opts.maxIssues ?? DEFAULT_MAX_ISSUES
    return merged.length > cap ? merged.slice(0, cap) : merged
  }

  private spelling(
    spell: Speller,
    text: string,
    known: (w: string) => boolean,
    isValid: (w: string) => boolean
  ): Issue[] {
    const sentenceStarts = new Set<number>()
    for (const s of segmentSentences(text)) {
      const first = tokenizeWords(s.text)[0]
      if (first) sentenceStarts.add(s.start + first.start)
    }

    const out: Issue[] = []
    const protray = protectedRanges(text) // URLs/emails/@mentions/#tags/`code` — never spell-checked
    const inProtected = (s: number, e: number): boolean =>
      protray.some(([ps, pe]) => s < pe && e > ps)
    for (const tok of tokenizeWords(text)) {
      const w = tok.text
      const short = SHORTHAND[w.toLowerCase()]
      if (w.length < 3 && !short) continue
      if (/\d/.test(w)) continue // skip alphanumerics
      if (inProtected(tok.start, tok.end)) continue // part of a URL/email/mention/tag/code
      if (known(w)) continue
      if (LOWERCASE_ACRONYM.test(w)) continue // "tts": acronym-capitals offers "TTS" instead

      const lc = w.toLowerCase()
      if (lc in CHAT_SHORTHAND) continue // a word, not a typo; the review may suggest spelling it out
      if (spell.has(lc)) continue
      if (isValid(lc)) continue // valid per the broad lexicon, just not in the frequency list
      // Hyphenated compounds (well-known, on-device, end-to-end) are one token that's not in the
      // wordlist. Accept when EVERY part is itself a valid word — so real compounds aren't flagged.
      if (lc.includes('-')) {
        const parts = lc.split('-').filter(Boolean)
        const wordOk = (p: string): boolean =>
          p.length < 3 || spell.has(p) || isValid(p) || known(p)
        if (parts.length > 1 && parts.every(wordOk)) continue
      }
      // Contractions (I'll, I've, don't, you're, it's, o'clock) tokenize as one word that's not in
      // the wordlist. Accept when the part before the apostrophe is a known word/pronoun and the
      // clitic after it is a standard English one — so real contractions aren't flagged.
      if (isContraction(lc, (base) => spell.has(base) || isValid(base))) continue

      const capitalized = w[0] !== w[0]?.toLowerCase()
      const isSentenceStart = sentenceStarts.has(tok.start)
      if (capitalized && !isSentenceStart) continue // likely a proper noun
      if (w.length > 1 && w === w.toUpperCase()) continue // acronym
      if (/\p{Lu}/u.test(w.slice(1))) continue // mixed case: a product or brand (macOS, iPhone, PostHog)

      // Run-together words have one right answer, which the nearest dictionary word isn't.
      const together = RUN_TOGETHER[lc]
      const fixed = together ?? short
      const sugg = fixed ? [fixed] : spell.suggest(lc, 3)
      if (sugg.length === 0) {
        // No close word: flag it with no fix, so the person can teach it ("Add to dictionary").
        const isWord = (p: string): boolean => spell.has(p) || isValid(p) || known(p)
        if (!capitalized && unknownWordCandidate(text, tok.start, tok.end) && !isDerivedWord(lc, isWord)) {
          out.push(unknownWord(tok.start, tok.end))
        }
        continue
      }
      const replacements = sugg.map((s) => (capitalized ? s.charAt(0).toUpperCase() + s.slice(1) : s))

      out.push({
        span: [tok.start, tok.end],
        category: 'spelling',
        severity: 'error',
        message: `"${w}" may be misspelled.`,
        replacements,
        source: 'rules',
        ruleId: 'spelling'
      })
    }
    return out
  }
}
