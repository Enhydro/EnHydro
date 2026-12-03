// Review rules from the writing standard (../../standard.ts). Style and clarity only, so the live
// check (correctness) never shows them; the review panel does. Each gives a message and, where a
// mechanical fix exists, the replacement.
import type { Issue } from '../types'
import type { Rule } from './types'
import { segmentSentences, tokenizeWords, escapeRegExp } from '../segment'
import {
  CHAT_SHORTHAND,
  EMPTY_PHRASES,
  ING_ANALYSIS,
  SLOP_VERBS,
  SLOP_WORDS,
  STANDARD_LIMITS,
  SUMMARY_OPENERS,
  WEASEL_PHRASES
} from '../../standard'

type Category = 'style' | 'clarity'

function issue(
  start: number,
  end: number,
  category: Category,
  ruleId: string,
  message: string,
  replacements: string[] = []
): Issue {
  return { span: [start, end], category, severity: 'suggestion', message, replacements, source: 'rules', ruleId }
}

function capitalizeLike(sample: string, word: string): string {
  return sample[0] && sample[0] !== sample[0].toLowerCase() && word
    ? word.charAt(0).toUpperCase() + word.slice(1)
    : word
}

/** Paragraphs (blank-line separated) with their offsets. Table rows are left out. */
function paragraphs(text: string): { text: string; start: number }[] {
  const out: { text: string; start: number }[] = []
  for (const m of text.matchAll(/[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g)) {
    if (!/^\s*\|/.test(m[0])) out.push({ text: m[0], start: m.index ?? 0 })
  }
  return out
}

// ---- inflection, for banned verbs and their plain replacements --------------------------------

type Form = 'base' | 's' | 'ed' | 'ing'

const IRREGULAR: Record<string, Partial<Record<Form, string>>> = {
  dig: { ed: 'dug', ing: 'digging' },
  build: { ed: 'built' },
  let: { ed: 'let', ing: 'letting' },
  rethink: { ed: 'rethought' },
  speed: { ed: 'sped' },
  show: { ed: 'showed' },
  open: { ed: 'opened' }
}

function inflect(word: string, form: Form): string {
  if (form === 'base') return word
  const irregular = IRREGULAR[word]?.[form]
  if (irregular) return irregular
  const consonantY = /[^aeiou]y$/.test(word)
  if (form === 's') return consonantY ? `${word.slice(0, -1)}ies` : /(?:s|sh|ch|x)$/.test(word) ? `${word}es` : `${word}s`
  if (form === 'ed') return consonantY ? `${word.slice(0, -1)}ied` : word.endsWith('e') ? `${word}d` : `${word}ed`
  return word.endsWith('e') && !word.endsWith('ee') ? `${word.slice(0, -1)}ing` : `${word}ing`
}

/** Inflect the first word of a fix ("dig into" → "dug into"). */
function inflectFix(fix: string, form: Form): string {
  if (!fix) return fix
  const [head, ...rest] = fix.split(' ')
  return [inflect(head as string, form), ...rest].join(' ')
}

const SLOP_FORMS: Map<string, { base: string; fix: string }> = (() => {
  const m = new Map<string, { base: string; fix: string }>()
  for (const [base, fix] of Object.entries(SLOP_WORDS)) {
    if (SLOP_VERBS.has(base)) {
      for (const form of ['base', 's', 'ed', 'ing'] as Form[]) m.set(inflect(base, form), { base, fix: inflectFix(fix, form) })
    } else {
      m.set(base, { base, fix })
      // Nouns: their plurals too ('vitals' and 'cruciaIs' are not plurals of the adjectives).
      if (['tapestry', 'realm', 'beacon', 'testament', 'landscape', 'game changer'].includes(base)) {
        m.set(inflect(base, 's'), { base, fix: fix ? inflect(fix, 's') : '' })
      }
    }
  }
  return m
})()

const SLOP_RE = new RegExp(
  `(?<![\\w-])(${[...SLOP_FORMS.keys()]
    .sort((a, b) => b.length - a.length)
    .map((w) => escapeRegExp(w).replace(/ /g, '\\s+'))
    .join('|')})(?![\\w-])`,
  'gi'
)

const NOUN_TOO: ReadonlySet<string> = new Set(['harness', 'showcase'])
const VERB_BEFORE = /\b(?:to|will|would|can|could|should|must|we|you|they|I|let's|and|or|it|that|which|who)\s+$/i

export const slopWords: Rule = {
  id: 'slop-words',
  group: 'style',
  check: ({ text, isKnownTerm }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(SLOP_RE)) {
      const word = m[0]
      if (isKnownTerm(word)) continue // a product named "Harness"
      const hit = SLOP_FORMS.get(word.toLowerCase().replace(/\s+/g, ' '))
      if (!hit) continue
      const start = m.index ?? 0
      // "harness" and "showcase" are nouns too ("the test harness"): flag the base and -s forms
      // only in verb position.
      if (NOUN_TOO.has(hit.base) && !/(?:ed|ing)$/i.test(word) && !VERB_BEFORE.test(text.slice(Math.max(0, start - 12), start))) {
        continue
      }
      const message = hit.fix
        ? `"${word}" reads as filler. Try "${hit.fix}".`
        : `"${word}" says nothing. Cut it and say what happens.`
      out.push(issue(start, start + word.length, 'style', 'slop-words', message, hit.fix ? [capitalizeLike(word, hit.fix)] : []))
    }
    return out
  }
}

const EMPTY_RES = EMPTY_PHRASES.map((p) => ({
  ...p,
  re: new RegExp(`(?<![\\w'])(?:${p.pattern})(?![\\w'])${p.fix === '' ? ',?[ \\t]?' : ''}`, 'gi')
}))

export const emptyPhrases: Rule = {
  id: 'empty-phrases',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const p of EMPTY_RES) {
      for (const m of text.matchAll(p.re)) {
        const start = m.index ?? 0
        const fix = p.fix === null ? [] : [capitalizeLike(m[0], p.fix)]
        out.push(issue(start, start + m[0].length, 'clarity', 'empty-phrases', p.message, fix))
      }
    }
    return out
  }
}

const CONTRAST_RES = [
  /\b(?:it's|it is|this is|that's|that is|this isn't|it isn't)\s+not\s+(?:just\s+|only\s+|about\s+)?[^.,;:!?\n]{1,40}[,.;]\s*(?:it's|it is|this is|but)\b/gi,
  /\b(?:isn't|is not|wasn't|was not|aren't|are not)\s+[^.,;:!?\n]{1,40}[,.;]\s*(?:it's|it is|they're|they are|it was)\b/gi,
  /\bnot\s+(?:just|only|merely)\s+[^.,;:!?\n]{1,40}?,?\s+but(?:\s+also)?\b/gi
]

export const notXButY: Rule = {
  id: 'not-x-but-y',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const re of CONTRAST_RES) {
      for (const m of text.matchAll(re)) {
        const start = m.index ?? 0
        out.push(issue(start, start + m[0].length, 'style', 'not-x-but-y', 'Contrast setup ("not X, it\'s Y"). State the second half directly.'))
      }
    }
    return out
  }
}

const SERVES_AS: Record<string, string> = { serves: 'is', served: 'was', serve: 'are', stands: 'is', stood: 'was', stand: 'are' }

export const servesAs: Rule = {
  id: 'serves-as',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(/\b(serves|served|serve|stands|stood|stand)\s+as\b/gi)) {
      const start = m.index ?? 0
      const verb = (m[1] as string).toLowerCase()
      // "will serve as" → "will be"; "to serve as" → "to be".
      const modal = /\b(?:will|would|can|could|should|may|might|must|to)\s+$/i.test(text.slice(Math.max(0, start - 8), start))
      const fix = modal ? 'be' : (SERVES_AS[verb] as string)
      out.push(issue(start, start + m[0].length, 'style', 'serves-as', `Fake-strong verb. Use "${fix}".`, [capitalizeLike(m[0], fix)]))
    }
    return out
  }
}

const WEASEL_RE = new RegExp(`\\b(?:${WEASEL_PHRASES.join('|')})\\b`, 'gi')

export const weaselAttribution: Rule = {
  id: 'weasel-attribution',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const s of segmentSentences(text)) {
      // A sentence that cites something (a link, a bracket, a reference) names its source.
      if (/\(|\[|https?:\/\/|\baccording to\b/i.test(s.text)) continue
      for (const m of s.text.matchAll(WEASEL_RE)) {
        const start = s.start + (m.index ?? 0)
        out.push(issue(start, start + m[0].length, 'clarity', 'weasel-attribution', 'Who says so? Name the source, or cut the claim.'))
      }
    }
    return out
  }
}

const ING_RE = new RegExp(`,\\s+(?:${ING_ANALYSIS.join('|')})\\b[^.!?\\n]*`, 'gi')

export const trailingIngAnalysis: Rule = {
  id: 'trailing-ing-analysis',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(ING_RE)) {
      const start = m.index ?? 0
      out.push(
        issue(start, start + m[0].length, 'style', 'trailing-ing-analysis', 'Trailing commentary. Cut it, or say what it means for the reader.', [''])
      )
    }
    return out
  }
}

const SUMMARY_RE = new RegExp(
  `^(\\s*)((?:${SUMMARY_OPENERS.filter((o) => o !== 'overall' && o !== 'ultimately').join('|')}),?|(?:overall|ultimately),)\\s+(\\S)`,
  'i'
)

export const summaryOpener: Rule = {
  id: 'summary-opener',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const s of segmentSentences(text)) {
      const m = SUMMARY_RE.exec(s.text)
      if (!m) continue
      const start = s.start + (m[1] as string).length
      const end = s.start + m[0].length
      // Cut the opener and capitalise what follows.
      const fix = (m[3] as string).toUpperCase()
      out.push(issue(start, end, 'style', 'summary-opener', `"${(m[2] as string).replace(/,$/, '')}" announces a summary. Cut it; end on the last point.`, [fix]))
    }
    return out
  }
}

export const dashCluster: Rule = {
  id: 'dash-cluster',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const p of paragraphs(text)) {
      const dashes = [...p.text.matchAll(/ ?— ?| – | -- /g)]
      if (dashes.length < STANDARD_LIMITS.dashCluster) continue
      for (const d of dashes) {
        const start = p.start + (d.index ?? 0)
        out.push(issue(start, start + d[0].length, 'style', 'dash-cluster', `${dashes.length} dashes in one paragraph. Use a comma or a period.`, [', ']))
      }
    }
    return out
  }
}

export const exclamationStack: Rule = {
  id: 'exclamation-stack',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const p of paragraphs(text)) {
      // Groups of "!" that end a sentence (not "!=" or an image "![").
      const groups = [...p.text.matchAll(/!+(?![=[])/g)]
      if (groups.length < 2) continue
      for (const g of groups.slice(1)) {
        const start = p.start + (g.index ?? 0)
        out.push(issue(start, start + g[0].length, 'style', 'exclamation-stack', 'One exclamation mark is plenty. Use a period.', ['.']))
      }
    }
    return out
  }
}

const words = (s: string): number => tokenizeWords(s).length

/**
 * A sentence-level issue is anchored on the sentence's first word: a span over the whole sentence
 * would lose every overlap in mergeIssues to the smaller issues inside it.
 */
function firstWord(sentence: string, offset: number): [number, number] | null {
  const t = tokenizeWords(sentence)[0]
  return t ? [offset + t.start, offset + t.end] : null
}

export const longSentence: Rule = {
  id: 'long-sentence',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const s of segmentSentences(text)) {
      const n = words(s.text)
      if (n <= STANDARD_LIMITS.longSentenceWords) continue
      const first = firstWord(s.text, s.start)
      if (!first) continue
      out.push(issue(first[0], first[1], 'clarity', 'long-sentence', `This sentence has ${n} words. Split it; most read best under 15.`))
    }
    return out
  }
}

export const longRun: Rule = {
  id: 'long-run',
  group: 'clarity',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const p of paragraphs(text)) {
      let run = 0
      for (const s of segmentSentences(p.text)) {
        run = words(s.text) > STANDARD_LIMITS.runSentenceWords ? run + 1 : 0
        if (run < STANDARD_LIMITS.longRun) continue
        const first = firstWord(s.text, p.start + s.start)
        if (first) out.push(issue(first[0], first[1], 'clarity', 'long-run', `${run} long sentences in a row. Make this one short.`))
      }
    }
    return out
  }
}

const SHORTHAND_RE = new RegExp(
  `\\b(${Object.keys(CHAT_SHORTHAND).filter((k) => CHAT_SHORTHAND[k]).join('|')})\\b`,
  'gi'
)

/** "pls", "thx", "u": fine in a chat, worth spelling out in work writing. A suggestion, review only. */
export const chatShorthand: Rule = {
  id: 'chat-shorthand',
  group: 'style',
  check: ({ text }) => {
    const out: Issue[] = []
    for (const m of text.matchAll(SHORTHAND_RE)) {
      const word = m[1] as string
      // "U" alone is a letter or a name ("U2", "Plan U"); only lower case is shorthand for "you".
      if (word.length <= 2 && word !== word.toLowerCase()) continue
      const full = CHAT_SHORTHAND[word.toLowerCase()] as string
      const start = m.index ?? 0
      out.push(issue(start, start + word.length, 'style', 'chat-shorthand', `Shorthand. Spell out "${full}" in work writing.`, [capitalizeLike(word, full)]))
    }
    return out
  }
}

/** The standard's review rules, in priority order (first wins an overlap). */
export const STANDARD_RULES: Rule[] = [
  slopWords,
  emptyPhrases,
  notXButY,
  servesAs,
  weaselAttribution,
  trailingIngAnalysis,
  summaryOpener,
  dashCluster,
  exclamationStack,
  longSentence,
  longRun,
  chatShorthand
]
