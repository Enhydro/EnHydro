// The incremental checker: what every surface calls on each keystroke. It splits the text into
// paragraphs and rechecks only the ones that changed; an unchanged paragraph reuses its cached
// issues even when it moved. Offsets in the result are into the whole text.
import type { CheckMode, DictionaryProvider, GrammarChecker, Issue } from './engine/types'
import { MODE_CATEGORIES } from './engine/types'
import { ALL_CHECKS_ON, type CheckToggles } from './engine/settings'
import { RuleProofreader } from './engine/proofread'
import { mergeIssues } from './engine/merge'
import { protectedBlocks, protectedRanges } from './protect'
import { detectLanguage } from './language'
import { loadEnglishDictionary, type Speller } from './dictionary'

export interface CheckerOptions {
  /** Default 'live'. */
  mode?: CheckMode
  /** Names and terms never flagged. */
  dictionary?: DictionaryProvider
  /**
   * The word list. Default: the bundled English dictionary, loaded lazily on first check. Until it
   * is ready, spelling is skipped and rules still run; `ready()` resolves when it is loaded.
   */
  speller?: Speller | (() => Promise<Speller>)
  /** Per-group toggles from the user's settings. Mode filtering applies on top. */
  checks?: CheckToggles
  /** Paragraph cache size. Default 512. */
  cacheSize?: number
}

export interface Paragraph {
  text: string
  start: number
  end: number
}

export interface IncrementalChecker {
  /** Sync, model-free. Safe on every keystroke. */
  check(text: string): Issue[]
  /**
   * `check`, plus the grammar model on the paragraphs whose sentences are finished. Model issues
   * are cached per paragraph like rule issues.
   */
  checkWithModel(text: string, model: GrammarChecker): Promise<Issue[]>
  /** Resolves when the dictionary is loaded. Recheck then: spelling was skipped before. */
  ready(): Promise<void>
  readonly mode: CheckMode
  setMode(mode: CheckMode): void
  setChecks(checks: CheckToggles): void
  /** Drop every cached result (e.g. after the user teaches a word). */
  clear(): void
}

/**
 * Paragraphs are separated by a blank line or a single newline: a chat box or an email uses single
 * newlines between lines, and a line is the unit people edit. Offsets are into `text`.
 */
export function splitParagraphs(text: string): Paragraph[] {
  const out: Paragraph[] = []
  const re = /[^\n]+/g
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0
    if (m[0].trim()) out.push({ text: m[0], start, end: start + m[0].length })
  }
  return out
}

/** The paragraphs to check: those outside frontmatter, code fences and math blocks. */
function checkable(text: string): Paragraph[] {
  const blocks = protectedBlocks(text)
  const ps = splitParagraphs(text)
  if (blocks.length === 0) return ps
  return ps.filter((p) => !blocks.some(([s, e]) => p.start < e && p.end > s))
}

function leadingSpace(s: string): number {
  return s.length - s.trimStart().length
}

/**
 * A hard-wrapped line: the line right before it (no blank line between) didn't end a sentence and
 * this one isn't a list item, heading, quote or table row. Its first word is mid-sentence.
 */
function continuesSentence(text: string, prev: Paragraph | null, p: Paragraph): boolean {
  if (!prev || text.slice(prev.end, p.start).split('\n').length - 1 !== 1) return false
  if (/[.!?:…]["'”’)\]*_`]*\s*$/.test(prev.text)) return false
  return !/^\s*(?:[-*+>|#]|\d+[.)])/.test(p.text)
}

/** True when the paragraph ends a sentence, i.e. the grammar model may read it. */
function sentenceFinished(p: string): boolean {
  return /[.!?…]["'”’)\]]*\s*$/.test(p)
}

interface Cached {
  issues: Issue[]
  /** Spelling ran (the dictionary was loaded). */
  spelled: boolean
  model?: Issue[]
}

class Checker implements IncrementalChecker {
  private _mode: CheckMode
  private checks: CheckToggles
  private readonly dictionary?: DictionaryProvider
  private dictVersion: number
  private readonly cacheSize: number
  private readonly cache = new Map<string, Cached>()
  private proof: RuleProofreader
  private speller: Speller | null = null
  private loading: Promise<void>

  constructor(opts: CheckerOptions) {
    this._mode = opts.mode ?? 'live'
    this.checks = opts.checks ?? ALL_CHECKS_ON
    this.dictionary = opts.dictionary
    this.dictVersion = opts.dictionary?.version ?? 0
    this.cacheSize = opts.cacheSize ?? 512
    this.proof = new RuleProofreader(null)
    const src = opts.speller ?? (() => loadEnglishDictionary())
    if (typeof src === 'function') {
      this.loading = src().then(
        (s) => this.useSpeller(s),
        () => undefined // no dictionary: rules only
      )
    } else {
      this.useSpeller(src)
      this.loading = Promise.resolve()
    }
  }

  private useSpeller(s: Speller): void {
    this.speller = s
    this.proof = new RuleProofreader(s)
  }

  get mode(): CheckMode {
    return this._mode
  }

  setMode(mode: CheckMode): void {
    if (mode !== this._mode) {
      this._mode = mode
      this.cache.clear()
    }
  }

  setChecks(checks: CheckToggles): void {
    this.checks = checks
    this.cache.clear()
  }

  clear(): void {
    this.cache.clear()
  }

  ready(): Promise<void> {
    return this.loading
  }

  private isKnown = (w: string): boolean => this.dictionary?.has(w) ?? false

  private paragraph(p: string): Cached {
    const hit = this.cache.get(p)
    if (hit && (hit.spelled || !this.speller)) {
      // refresh LRU position
      this.cache.delete(p)
      this.cache.set(p, hit)
      return hit
    }
    let issues: Issue[] = []
    if (detectLanguage(p) !== null) {
      const allowed = MODE_CATEGORIES[this._mode]
      const prot = protectedRanges(p)
      issues = this.proof
        .check(p, { isKnownTerm: this.isKnown, checks: this.checks })
        .filter((i) => allowed.has(i.category))
        .filter((i) => !prot.some(([s, e]) => i.span[0] < e && i.span[1] > s))
    }
    const entry: Cached = { issues, spelled: this.speller !== null }
    this.cache.set(p, entry)
    if (this.cache.size > this.cacheSize) {
      const first = this.cache.keys().next().value
      if (first !== undefined) this.cache.delete(first)
    }
    return entry
  }

  private syncDictionary(): void {
    const v = this.dictionary?.version ?? 0
    if (v !== this.dictVersion) {
      this.dictVersion = v
      this.cache.clear()
    }
  }

  check(text: string): Issue[] {
    this.syncDictionary()
    const out: Issue[] = []
    let prev: Paragraph | null = null
    for (const p of checkable(text)) {
      const wrapped = continuesSentence(text, prev, p)
      for (const i of this.paragraph(p.text).issues) {
        if (wrapped && i.span[0] === leadingSpace(p.text) && i.ruleId === 'sentence-capitalization') continue
        out.push(shift(i, p.start))
      }
      prev = p
    }
    return out
  }

  async checkWithModel(text: string, model: GrammarChecker): Promise<Issue[]> {
    this.syncDictionary()
    const out: Issue[] = []
    let prev: Paragraph | null = null
    const allowed = MODE_CATEGORIES[this._mode]
    for (const p of checkable(text)) {
      const entry = this.paragraph(p.text)
      if (entry.model === undefined && model.ready() && sentenceFinished(p.text) && detectLanguage(p.text) !== null) {
        try {
          const prot = protectedRanges(p.text)
          entry.model = (await model.check(p.text)).filter(
            (i) => allowed.has(i.category) && !prot.some(([s, e]) => i.span[0] < e && i.span[1] > s)
          )
        } catch {
          entry.model = undefined // retry next time
        }
      }
      const merged = entry.model ? mergeIssues([...entry.issues, ...entry.model]) : entry.issues
      const wrapped = continuesSentence(text, prev, p)
      for (const i of merged) {
        if (wrapped && i.span[0] === leadingSpace(p.text) && i.ruleId === 'sentence-capitalization') continue
        out.push(shift(i, p.start))
      }
      prev = p
    }
    return out
  }
}

function shift(i: Issue, by: number): Issue {
  return by === 0 ? i : { ...i, span: [i.span[0] + by, i.span[1] + by] }
}

export function createChecker(opts: CheckerOptions = {}): IncrementalChecker {
  return new Checker(opts)
}

/** A DictionaryProvider over a plain list, for hosts that hold the names in memory. */
export function createDictionaryProvider(words: Iterable<string> = []): DictionaryProvider & {
  add(word: string): void
  remove(word: string): void
  replace(words: Iterable<string>): void
} {
  let set = new Set([...words].map((w) => w.toLowerCase()))
  let version = 1
  return {
    has: (w) => set.has(w.toLowerCase()),
    get version() {
      return version
    },
    add(w) {
      set.add(w.toLowerCase())
      version++
    },
    remove(w) {
      set.delete(w.toLowerCase())
      version++
    },
    replace(ws) {
      set = new Set([...ws].map((w) => w.toLowerCase()))
      version++
    }
  }
}
