// Scribe rule catalog — our own style/clarity rules (write-good / proselint techniques,
// reimplemented as data). Focus: help the writer say it shorter and clearer.
import type { Issue } from '../types'
import type { Rule, RuleContext } from './types'
import { segmentSentences, escapeRegExp } from '../segment'
import { STANDARD_RULES } from './standard'
import { CONFUSABLE_RULES } from './confusables'

/** `build` returns null to skip a match. */
function scan(
  text: string,
  re: RegExp,
  build: (m: RegExpMatchArray) => Omit<Issue, 'span' | 'source'> | null
): Issue[] {
  const out: Issue[] = []
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0
    const issue = build(m)
    if (issue) out.push({ ...issue, span: [start, start + m[0].length], source: 'rules' })
  }
  return out
}

/** The line holding `at` is a Markdown table row. */
function isTableLine(text: string, at: number): boolean {
  const start = text.lastIndexOf('\n', at - 1) + 1
  const line = text.slice(start, at + 1)
  return /^\s*\|/.test(line) || /^(?: {4}|\t)/.test(line)
}

function capitalizeLike(sample: string, word: string): string {
  return sample[0] && sample[0] === sample[0].toUpperCase()
    ? word.charAt(0).toUpperCase() + word.slice(1)
    : word
}

// Say it shorter: wordy phrase -> tight replacement.
const WORDY: Record<string, string> = {
  'in order to': 'to',
  'due to the fact that': 'because',
  'in spite of the fact that': 'although',
  'at this point in time': 'now',
  'at the present time': 'now',
  'a large number of': 'many',
  'the majority of': 'most',
  'in the event that': 'if',
  'has the ability to': 'can',
  'is able to': 'can',
  'with regard to': 'about',
  'in the near future': 'soon',
  'a number of': 'several',
  'for the purpose of': 'to',
  'in the process of': '',
  'it is important to note that': ''
}

const FILLER = [
  'very',
  'really',
  'quite',
  'actually',
  'basically',
  'simply',
  'just',
  'extremely',
  'totally',
  'completely',
  'literally',
  'rather',
  'somewhat'
]

const CLICHES = [
  'at the end of the day',
  'think outside the box',
  'low-hanging fruit',
  'needle in a haystack',
  'back to the drawing board',
  'the fact of the matter is',
  'when all is said and done',
  'in this day and age'
]

// Passive voice where the agent is named ("was written by Sam"): the active form is shorter and
// says who acted. A passive with no agent ("the build was cancelled") often has no better form.
export const passiveVoice: Rule = {
  id: 'passive-voice',
  group: 'style',
  check: ({ text }) =>
    scan(
      text,
      /\b(is|are|was|were|be|been|being|am)\s+(\w+ed|\w+en|done|made|sent|built|written|shown|taken|given|known|seen|kept|held|told|found|paid|put|set|led|met|felt)\b(?=[^.!?\n]{0,40}?\bby\s+(?!(?:step|hand|default|design|far|then|now|mistake|accident|chance|itself|themselves|himself|herself|myself|yourself|ourselves|email|phone|mail|name|heart|night|day|the\s+way)\b)((?:the\s+|a\s+|an\s+|our\s+|your\s+|their\s+|my\s+)?[\w'-]+))/gi,
      (m) => ({
        category: 'style',
        severity: 'suggestion',
        message: `Passive voice. Start with "${m[3]}" and say what they did.`,
        replacements: [],
        ruleId: 'passive-voice'
      })
    )
}

export const fillerWords: Rule = {
  id: 'filler-words',
  group: 'clarity',
  check: ({ text }) =>
    scan(text, new RegExp(`\\b(${FILLER.join('|')})\\b`, 'gi'), (m) => ({
      category: 'clarity',
      severity: 'suggestion',
      message: `"${m[0]}" adds little. Consider removing it.`,
      replacements: [],
      ruleId: 'filler-words'
    }))
}

export const wordyPhrases: Rule = {
  id: 'wordy-phrases',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const [phrase, short] of Object.entries(WORDY)) {
      const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi')
      out.push(
        ...scan(text, re, (m) => ({
          category: 'clarity',
          severity: 'suggestion',
          message: short ? `Wordy. Try "${short}".` : 'Wordy. Consider cutting this.',
          replacements: short ? [capitalizeLike(m[0], short)] : [''],
          ruleId: 'wordy-phrases'
        }))
      )
    }
    return out
  }
}

export const repeatedWord: Rule = {
  id: 'repeated-word',
  group: 'punctuation',
  check: ({ text }) =>
    scan(text, /\b(\w+)\s+\1\b/gi, (m) => ({
      category: 'punctuation',
      severity: 'warning',
      message: 'Repeated word.',
      replacements: [m[1] as string],
      ruleId: 'repeated-word'
    }))
}

// Two or more spaces between words. Not indentation, not trailing spaces (a Markdown line break),
// not a table row and not an indented (code) line, where spaces align columns.
export const multipleSpaces: Rule = {
  id: 'multiple-spaces',
  group: 'punctuation',
  check: ({ text }) =>
    scan(text, /(?<=[^\s|]) {2,}(?=[^\s|])/g, (m) => isTableLine(text, m.index ?? 0) ? null : ({
      category: 'punctuation',
      severity: 'suggestion',
      message: 'Multiple spaces.',
      replacements: [' '],
      ruleId: 'multiple-spaces'
    }))
}

export const cliches: Rule = {
  id: 'cliches',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const c of CLICHES) {
      const re = new RegExp(`\\b${escapeRegExp(c)}\\b`, 'gi')
      out.push(
        ...scan(text, re, () => ({
          category: 'style',
          severity: 'suggestion',
          message: 'Cliché. Say it plainly.',
          replacements: [],
          ruleId: 'cliches'
        }))
      )
    }
    return out
  }
}

// "There is/are ..." openings are usually wordy. Only flag at the start of a sentence.
export const thereIs: Rule = {
  id: 'there-is',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const s of segmentSentences(text)) {
      const m = /^\s*(there\s+(?:is|are|was|were))\b/i.exec(s.text)
      if (!m) continue
      const start = s.start + (m.index ?? 0) + (m[0].length - (m[1] as string).length)
      out.push({
        span: [start, start + (m[1] as string).length],
        category: 'clarity',
        severity: 'suggestion',
        message: 'Wordy opening. Lead with the subject.',
        replacements: [],
        source: 'rules',
        ruleId: 'there-is'
      })
    }
    return out
  }
}

// a/an agreement. Heuristic: "an" before a consonant sound, "a" before a vowel sound.
// Uses spelling as a proxy with the well-known exceptions (silent h; vowel letters that
// sound like consonants: university=you, hour=silent h). High precision on the common cases.
const VOWEL_SOUND_EXCEPTIONS = /^(hour|honest|honou?r|heir)/i // written vowel? no — consonant-letter but VOWEL sound
const CONSONANT_SOUND_EXCEPTIONS = /^(uni|use|user|usual|usa|uti|euro|one|once|ubi|eu|ewe)/i // vowel letter, consonant sound

function startsWithVowelSound(word: string): boolean {
  if (CONSONANT_SOUND_EXCEPTIONS.test(word)) return false
  if (VOWEL_SOUND_EXCEPTIONS.test(word)) return true
  return /^[aeiou]/i.test(word)
}

export const aAn: Rule = {
  id: 'a-an',
  group: 'grammar',
  check: ({ text }) => {
    const out: Issue[] = []
    // Not after '/', '.', '-' (N/A, e.g. a.m.), and not a word glued to a digit ("an f16").
    for (const m of text.matchAll(/(?<![\w/.-])(a|an)(\s+)([A-Za-z]+)(?![\w-])/gi)) {
      const article = m[1] as string
      const next = m[3] as string
      // A capital "A" mid-sentence is a label ("conversation A"), not an article.
      if (article[0] === 'A' && !/(?:^|[.!?:]\s+|\n\s*)$/.test(text.slice(0, m.index ?? 0))) continue
      if (next.length === 1) continue // a letter: "a b c", "plan B"
      // An acronym or a letter may be read letter by letter ("an LLM", "a URL") or as a word
      // ("a SHA"); there's no way to tell, so never flag one.
      if (next === next.toUpperCase()) continue
      const wantAn = startsWithVowelSound(next)
      const isAn = article.toLowerCase() === 'an'
      if (wantAn === isAn) continue // already correct
      const fixed = wantAn ? 'an' : 'a'
      const start = m.index ?? 0
      out.push({
        span: [start, start + article.length],
        category: 'grammar',
        severity: 'warning',
        message: `Use "${fixed}" before "${next}".`,
        replacements: [capitalizeLike(article, fixed)],
        source: 'rules',
        ruleId: 'a-an'
      })
    }
    return out
  }
}

// Standalone lowercase "i" should be capitalized ("i think" -> "I think").
export const lowercaseI: Rule = {
  id: 'lowercase-i',
  group: 'grammar',
  check: ({ text }) =>
    scan(text, /(?<![A-Za-z'])i(?![A-Za-z'])/g, () => ({
      category: 'grammar',
      severity: 'warning',
      message: 'Capitalize "I".',
      replacements: ['I'],
      ruleId: 'lowercase-i'
    }))
}

// Repeated end punctuation (!!!, ??, ..) — collapse to one (… is intentional, allow it).
export const repeatedPunctuation: Rule = {
  id: 'repeated-punctuation',
  group: 'punctuation',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(/([!?,])\1+/g)) {
      const start = m.index ?? 0
      out.push({
        span: [start, start + m[0].length],
        category: 'punctuation',
        severity: 'suggestion',
        message: 'Repeated punctuation.',
        replacements: [m[1] as string],
        source: 'rules',
        ruleId: 'repeated-punctuation'
      })
    }
    return out
  }
}

// A space before a comma/period/!/?/; /: is a typo ("word ." -> "word.").
export const spaceBeforePunctuation: Rule = {
  id: 'space-before-punctuation',
  group: 'punctuation',
  check: ({ text }) =>
    // Not an ellipsis (" ...") and not punctuation that starts a token (" .env", " :root").
    scan(text, / +([,.!?;:])(?![.\w=])/g, (m) => ({
      category: 'punctuation',
      severity: 'suggestion',
      message: 'Remove the space before punctuation.',
      replacements: [m[1] as string],
      ruleId: 'space-before-punctuation'
    }))
}

// Missing space AFTER sentence punctuation ("done.Next" -> "done. Next"). Skips
// decimals/URLs by requiring a letter on both sides and a lowercase-then-uppercase or
// letter boundary; conservative to avoid flagging "e.g." or "3.5".
export const missingSpaceAfterPunctuation: Rule = {
  id: 'missing-space-after-punctuation',
  group: 'punctuation',
  check: ({ text }) =>
    scan(text, /\b([a-z]{2,})([.!?])([A-Z][a-z])/g, (m) => ({
      category: 'punctuation',
      severity: 'suggestion',
      message: 'Add a space after the punctuation.',
      replacements: [`${m[1]}${m[2]} ${m[3]}`],
      ruleId: 'missing-space-after-punctuation'
    }))
}

// Lowercase start of a sentence ("...done. next up" -> "Next"). Uses the segmenter so
// it only fires at true sentence boundaries, and skips known-term first words.
export const sentenceCapitalization: Rule = {
  id: 'sentence-capitalization',
  group: 'grammar',
  check: ({ text, isKnownTerm }) => {
    const out: Issue[] = []
    for (const s of segmentSentences(text)) {
      const m = /^(\s*)([a-z])/.exec(s.text)
      if (!m) continue
      const wordMatch = /^[A-Za-z']+/.exec(s.text.slice((m[1] as string).length))
      const word = wordMatch ? wordMatch[0] : ''
      if (word && isKnownTerm(word)) continue // e.g. a product name like "iPhone"
      if (/[A-Z]/.test(word.slice(1))) continue // mixed case: a product name (iOS, macOS, eBay)
      const at = s.start + (m[1] as string).length
      // A list item ("1. exact state", "- item") may start in lower case.
      const lineStart = text.lastIndexOf('\n', at - 1) + 1
      if (/^\s*(?:\d+[.)]|[-*+])\s*$/.test(text.slice(lineStart, at))) continue
      // A line that is one fragment with no end punctuation ("vision", "speech to text") is a list
      // item or label whose marker the editor kept back (a Notes Page view sends items bare).
      const lineEnd = text.indexOf('\n', at) === -1 ? text.length : text.indexOf('\n', at)
      const line = text.slice(lineStart, lineEnd)
      if (/^\s*$/.test(text.slice(lineStart, at)) && !/[.!?…]/.test(line)) continue
      // The whole first word, so the card offers "How", never a lone "H".
      const first = word || (m[2] as string)
      out.push({
        span: [at, at + first.length],
        category: 'grammar',
        severity: 'suggestion',
        message: 'Start the sentence with a capital letter.',
        replacements: [first.charAt(0).toUpperCase() + first.slice(1)],
        source: 'rules',
        ruleId: 'sentence-capitalization'
      })
    }
    return out
  }
}

// High-precision fixed corrections — phrases that are essentially always an error, so
// they can be corrected with no context (the safe core of what Grammarly catches).
// key = wrong (matched case-insensitively, whole-word), value = right.
const COMMON_MISTAKES: Record<string, string> = {
  'should of': 'should have',
  'could of': 'could have',
  'would of': 'would have',
  'must of': 'must have',
  'might of': 'might have',
  alot: 'a lot',
  aswell: 'as well',
  infront: 'in front',
  irregardless: 'regardless',
  'could care less': "couldn't care less",
  'for all intensive purposes': 'for all intents and purposes',
  'each and every': 'every',
  'less items': 'fewer items',
  'more better': 'better',
  'most unique': 'unique',
  'very unique': 'unique'
}

export const commonMistakes: Rule = {
  id: 'common-mistakes',
  group: 'grammar',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const [wrong, right] of Object.entries(COMMON_MISTAKES)) {
      const re = new RegExp(`\\b${escapeRegExp(wrong)}\\b`, 'gi')
      out.push(
        ...scan(text, re, (m) => ({
          category: 'grammar',
          severity: 'warning',
          message: `Did you mean "${right}"?`,
          replacements: [capitalizeLike(m[0], right)],
          ruleId: 'common-mistakes'
        }))
      )
    }
    return out
  }
}

// its/it's — only the UNAMBIGUOUS direction: "its" + article/verb-be is almost always
// the contraction "it's" ("its a good day", "its been"). The reverse (it's -> its) needs
// possession context, so it is left to the LLM pass to avoid false positives.
export const itsItis: Rule = {
  id: 'its-contraction',
  group: 'grammar',
  check: ({ text }) =>
    scan(text, /\bits(?=\s+(?:a|an|the|been|going|not|only|now|just|so|too|very)\b)/gi, (m) => ({
      category: 'grammar',
      severity: 'warning',
      message: 'Did you mean "it\'s" (it is / it has)?',
      replacements: [capitalizeLike(m[0], "it's")],
      ruleId: 'its-contraction'
    }))
}

// your/you're — only "your" + a clear predicate ("your welcome", "your right", "your
// going") flips to "you're". The reverse needs possession context (LLM pass).
export const yourYoure: Rule = {
  id: 'your-contraction',
  group: 'grammar',
  check: ({ text }) =>
    scan(
      text,
      /\byour(?=\s+(?:welcome|right|wrong|correct|going|gonna|getting|being|about to|not|so|very|really)\b)/gi,
      (m) => ({
        category: 'grammar',
        severity: 'warning',
        message: 'Did you mean "you\'re" (you are)?',
        replacements: [capitalizeLike(m[0], "you're")],
        ruleId: 'your-contraction'
      })
    )
}

// Subject-verb agreement for auxiliaries only — the unambiguous cases. Restricted to a
// fixed set of pronoun subjects and specific auxiliary/verb mismatches so there are
// effectively no false positives. "I was" / "he has" (correct) are never touched, and
// "have to" (modal-ish) is skipped so we don't flag "he have to go" incorrectly beyond
// the plain "he have" case.
interface SvaFix {
  re: RegExp
  fix: string
}
const SVA_FIXES: SvaFix[] = [
  // was -> were for plural/second-person subjects
  { re: /\b(we|they|you)\s+(was)\b/gi, fix: 'were' },
  // is -> are for plural/second-person subjects
  { re: /\b(we|they|you)\s+(is)\b/gi, fix: 'are' },
  // is -> am for "I"
  { re: /\b(I)\s+(is)\b/g, fix: 'am' },
  // are -> is for third-person singular
  { re: /\b(he|she|it)\s+(are)\b/gi, fix: 'is' },
  // don't -> doesn't for third-person singular
  { re: /\b(he|she|it)\s+(don't)\b/gi, fix: "doesn't" },
  // have -> has for third-person singular, but NOT "have to" (leave that alone)
  { re: /\b(he|she|it)\s+(have)\b(?!\s+to\b)/gi, fix: 'has' }
]

export const subjectVerbAgreement: Rule = {
  id: 'subject-verb-agreement',
  group: 'grammar',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const { re, fix } of SVA_FIXES) {
      for (const m of text.matchAll(re)) {
        const verb = m[2] as string
        const verbStart = (m.index ?? 0) + m[0].length - verb.length
        out.push({
          span: [verbStart, verbStart + verb.length],
          category: 'grammar',
          severity: 'warning',
          message: `Subject-verb agreement: did you mean "${fix}"?`,
          replacements: [capitalizeLike(verb, fix)],
          source: 'rules',
          ruleId: 'subject-verb-agreement'
        })
      }
    }
    return out
  }
}

// Double negatives — a fixed set of near-certain patterns. Where a safe positive rewrite
// exists we offer it; otherwise we message only (empty replacements) rather than guess.
interface NegFix {
  re: RegExp
  fix: (m: RegExpMatchArray) => string[]
}
const DOUBLE_NEGATIVES: NegFix[] = [
  // "don't/doesn't/didn't have no X" -> "... have any X" (replace trailing "no" with "any")
  {
    re: /\b(do|does|did)n't\s+have\s+no\b/gi,
    fix: (m) => [`${m[0].slice(0, m[0].length - 2)}any`]
  },
  // "can't/couldn't get no X" -> "... get any X"
  { re: /\b(ca|could)n't\s+get\s+no\b/gi, fix: (m) => [`${m[0].slice(0, m[0].length - 2)}any`] },
  // "didn't do nothing" -> "didn't do anything"
  {
    re: /\b(do|does|did)n't\s+do\s+nothing\b/gi,
    fix: (m) => [`${m[0].slice(0, m[0].length - 'nothing'.length)}anything`]
  }
]

export const doubleNegatives: Rule = {
  id: 'double-negatives',
  group: 'grammar',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const { re, fix } of DOUBLE_NEGATIVES) {
      for (const m of text.matchAll(re)) {
        const start = m.index ?? 0
        const replacements = fix(m).map((r) => capitalizeLike(m[0], r))
        out.push({
          span: [start, start + m[0].length],
          category: 'grammar',
          severity: 'warning',
          message: 'Double negative. Consider the positive form.',
          replacements,
          source: 'rules',
          ruleId: 'double-negatives'
        })
      }
    }
    return out
  }
}

// Comma splice — two independent clauses joined by only a comma. VERY conservative: the
// left of the comma must contain a subject+auxiliary/verb pair, and the right must be a
// subject pronoun followed by a verb-like word. No auto-fix (empty replacements). Left OUT
// of DEFAULT_RULES for now to keep precision high; kept here and tested for opt-in use.
const COMMA_SPLICE_RIGHT = /,\s+(I|he|she|we|they|you|it)\s+([a-z]+)\b/g
const CLAUSE_VERBS = new Set([
  'is',
  'was',
  'are',
  'were',
  'am',
  'has',
  'have',
  'had',
  'do',
  'does',
  'did',
  'will',
  'would',
  'can',
  'could',
  'went',
  'said',
  'saw',
  'got',
  'made',
  'came',
  'took',
  'left',
  'ran',
  'ate',
  'slept',
  'wrote',
  'read',
  'found',
  'felt',
  'knew',
  'thought'
])
const LEFT_SUBJECT = /\b(I|he|she|we|they|you|it|the|a|an)\s+\w+/i

export const commaSplice: Rule = {
  id: 'comma-splice',
  group: 'grammar',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(COMMA_SPLICE_RIGHT)) {
      const secondVerb = (m[2] as string).toLowerCase()
      if (!CLAUSE_VERBS.has(secondVerb)) continue
      const commaAt = m.index ?? 0
      const left = text.slice(0, commaAt)
      // Left side must itself look like an independent clause (subject + a following word).
      if (!LEFT_SUBJECT.test(left)) continue
      out.push({
        span: [commaAt, commaAt + 1],
        category: 'grammar',
        severity: 'suggestion',
        message: "Possible comma splice. Use a period, or join with 'and'.",
        replacements: [],
        source: 'rules',
        ruleId: 'comma-splice'
      })
    }
    return out
  }
}

// Signs of AI writing (per Wikipedia:Signs of AI writing) — flag the tells in the user's OWN text
// so they can strip them. Single AI-vocab words + a few multi-word tells. Category 'style' so it's
// gated by the style toggle and drawn in the suggestion (emerald) color, not error red.
const AI_VOCAB = [
  'delve', 'delves', 'delving', 'tapestry', 'testament', 'underscore', 'underscores',
  'boasts', 'pivotal', 'vibrant', 'multifaceted', 'nuanced', 'realm', 'showcase', 'showcases',
  'showcasing', 'foster', 'fostering', 'leverage', 'leveraging', 'garner', 'garnered',
  'meticulous', 'meticulously', 'intricate', 'intricacies', 'seamless', 'seamlessly',
  'robust', 'commendable', 'noteworthy', 'paramount'
]
const AI_PHRASES = [
  'it is important to note',
  "it's important to note",
  'it is worth noting',
  'plays a (?:vital|key|crucial|significant|pivotal) role',
  'stands as a',
  'serves as a',
  'a testament to',
  'in the ever-evolving',
  'in the realm of',
  'when it comes to',
  'not only [^,.]{1,40} but also',
  "it's not just [^,.]{1,40} it's",
  'navigating the'
]

export const aiTells: Rule = {
  id: 'ai-tells',
  group: 'style',
  check: ({ text, isKnownTerm }) => {
    const out: Issue[] = []
    out.push(
      ...scan(text, new RegExp(`\\b(${AI_VOCAB.join('|')})\\b`, 'gi'), (m) => ({
        category: 'style',
        severity: 'suggestion',
        message: `"${m[0]}" is a common AI tell. Prefer a plainer word.`,
        replacements: [],
        ruleId: 'ai-tells'
      })).filter((i) => !isKnownTerm(text.slice(i.span[0], i.span[1])))
    )
    out.push(
      ...scan(text, new RegExp(`\\b(${AI_PHRASES.join('|')})`, 'gi'), (_m) => ({
        category: 'style',
        severity: 'suggestion',
        message: 'Reads like AI writing. Say it plainly.',
        replacements: [],
        ruleId: 'ai-tells'
      }))
    )
    return out
  }
}

export const DEFAULT_RULES: Rule[] = [
  // The writing standard first: it wins an overlap with ai-tells and gives a fix.
  ...STANDARD_RULES,
  ...CONFUSABLE_RULES,
  aiTells,
  passiveVoice,
  fillerWords,
  wordyPhrases,
  repeatedWord,
  multipleSpaces,
  cliches,
  thereIs,
  aAn,
  lowercaseI,
  repeatedPunctuation,
  spaceBeforePunctuation,
  missingSpaceAfterPunctuation,
  sentenceCapitalization,
  commonMistakes,
  itsItis,
  yourYoure,
  subjectVerbAgreement,
  doubleNegatives
]

export function runRules(ctx: RuleContext, rules: Rule[] = DEFAULT_RULES): Issue[] {
  const out: Issue[] = []
  for (const r of rules) out.push(...r.check(ctx))
  return out
}
