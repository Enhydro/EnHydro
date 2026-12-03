// Formatted dictation: speech comes out as structured text. Spoken lists become bullets or
// numbers, quoted speech becomes a quote, a topic change starts a paragraph, sub-points indent,
// and spoken corrections ("no, I meant Tuesday") change the text. Pure and rule-based: it runs on
// the transcript before Scribe's checks, without a model.

export type DictationTarget = 'markdown' | 'plain'

/**
 * Format a raw transcript for the app it lands in. `markdown` emits `- `, `1. ` and `> `; `plain`
 * uses `•`, `1.` and quotation marks. Both put a blank line between paragraphs and blocks.
 */
export function formatDictation(text: string, target: DictationTarget): string {
  const corrected = applySpokenCorrections(text)
  const blocks = toBlocks(corrected)
  return render(blocks, target)
}

// ---- spoken corrections ------------------------------------------------------

// "<cue> <replacement>": the replacement takes the place of the last word(s) it can stand for.
const CORRECTION_RE =
  /[,.;]?\s*\b(?:no,?\s+(?:wait,?\s+)?I\s+meant|sorry,?\s+I\s+meant|I\s+mean|scratch\s+that,?\s+(?:make\s+it|I\s+meant)|actually,?\s+make\s+(?:it|that)|no,?\s+make\s+(?:it|that)|correction,?)\s+([^,.;!?\n]+)/gi

/**
 * Apply spoken corrections. "Meet on Monday, no, I meant Tuesday" → "Meet on Tuesday". The
 * replacement replaces the run of words before the cue that matches it best: the same number of
 * words, preferring a word of the same kind (a day for a day, a number for a number, a capitalised
 * name for a name). When nothing fits, the cue is removed and the replacement kept.
 */
export function applySpokenCorrections(text: string): string {
  let out = text
  let guard = 0
  for (;;) {
    CORRECTION_RE.lastIndex = 0
    const m = CORRECTION_RE.exec(out)
    if (!m || guard++ > 20) break
    const before = out.slice(0, m.index)
    const repl = m[1].trim().replace(/\s+(?:instead|then)$/i, '')
    const after = out.slice(m.index + m[0].length)
    out = replaceTail(before, repl) + after
  }
  return out
}

const DAYS = /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|tonight|yesterday)$/i
const MONTHS = /^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/i
const NUMBERISH = /^(?:\d[\d:.,]*(?:am|pm)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)$/i

function kind(w: string): string {
  const c = w.replace(/[^\p{L}\p{N}:.]/gu, '')
  if (DAYS.test(c)) return 'day'
  if (MONTHS.test(c)) return 'month'
  if (NUMBERISH.test(c)) return 'number'
  if (/^\p{Lu}/u.test(c)) return 'name'
  return 'word'
}

function replaceTail(before: string, repl: string): string {
  const words = [...before.matchAll(/\S+/g)]
  const rw = repl.split(/\s+/).filter(Boolean)
  if (words.length === 0) return repl
  const n = Math.min(rw.length, words.length)
  const firstKind = kind(rw[0] as string)
  // Look back up to 8 words for a run of n words whose first word is of the same kind.
  if (firstKind !== 'word') {
    for (let i = words.length - n; i >= Math.max(0, words.length - 8); i--) {
      if (kind(words[i]![0]) === firstKind) {
        const start = words[i]!.index ?? 0
        const endWord = words[i + n - 1]!
        const end = (endWord.index ?? 0) + endWord[0].length
        const trailing = before.slice(end).replace(/[\s,]+$/, '')
        const punct = /[^\p{L}\p{N}]+$/u.exec(endWord[0])?.[0] ?? ''
        return before.slice(0, start) + repl + (punct && !/^[,]$/.test(punct) ? punct : '') + trailing
      }
    }
  }
  // Same-length tail replacement.
  const start = words[words.length - n]!.index ?? 0
  return before.slice(0, start) + repl
}

// ---- structure ---------------------------------------------------------------

type Block =
  | { type: 'para'; text: string }
  | { type: 'list'; ordered: boolean; items: { text: string; depth: number }[] }
  | { type: 'quote'; text: string; who?: string }

const NEW_PARAGRAPH = /\b(?:new paragraph|next paragraph)\b[.,]?\s*/gi
const NEW_LINE = /\b(?:new line|next line)\b[.,]?\s*/gi
const TOPIC_SHIFT = /^(?:anyway|moving on|on another note|separately|also,? on|next,? about|one more thing|another thing|switching gears|by the way)\b/i
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']
const ORDINAL_RE = new RegExp(`^(?:${ORDINALS.join('|')}|firstly|secondly|thirdly|lastly|finally|next|then|and then)\\b,?\\s*`, 'i')
const NUMBER_ITEM_RE = /^(?:number\s+(\w+)|(\d+)[.)])[,:.]?\s+/i
const BULLET_CUE = /^(?:bullet(?: point)?|point|dash|item)[,:.]?\s+/i
const SUB_CUE = /^(?:sub[- ]?point|sub[- ]?bullet|sub[- ]?item)[,:.]?\s+/i
const LIST_HEAD = /\b(?:following|things|items|points|steps|reasons|options|questions|list|agenda|checklist|to-?dos?)\b[^:]*:\s*\S/i
const LIST_INTRO = /\b(?:(?:the )?following|a few things|these things|(?:a|my|the) (?:list|to-?do list|checklist|agenda)|(?:two|three|four|five|six|seven|eight|nine|ten|\d+) (?:things|items|points|steps|reasons|options|questions))\b[^.:!?]*[:.]\s*$/i
const QUOTE_RE = /^(.*?\b(\p{Lu}[\p{L}'-]*|she|he|they|I|you|we)\s+(?:said|says|wrote|writes|asked|asks|told me|replied))[,:]?\s+(?:quote[,:]?\s+)?(.+?)(?:[,.]?\s+(?:end quote|unquote|close quote))?[.!?]?$/iu

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=\S)/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function cap(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s
}

function cleanItem(s: string): string {
  return cap(s.replace(/\s*(?:and|,)\s*$/i, '').replace(/[.;,]\s*$/, '').trim())
}

/** `spoken`: dictation (spoken cues like "new paragraph", reported speech as quotes). Typed text: false. */
function toBlocks(text: string, spoken = true): Block[] {
  const blocks: Block[] = []
  const paragraphs = (spoken ? text.replace(NEW_PARAGRAPH, '\n\n').replace(NEW_LINE, '\n') : text).split(/\n{2,}/)
  for (const para of paragraphs) {
    let current: string[] = []
    const flush = (): void => {
      if (current.length) blocks.push({ type: 'para', text: current.join(' ') })
      current = []
    }
    let list: Extract<Block, { type: 'list' }> | null = null
    let expectList = false
    for (const raw of para.split('\n').flatMap(splitSentences)) {
      const s = raw.trim()
      if (!s) continue
      const sub = SUB_CUE.exec(s)
      const num = NUMBER_ITEM_RE.exec(s)
      const ord = ORDINAL_RE.exec(s)
      const bullet = BULLET_CUE.exec(s)
      const isItem = sub || num || bullet || (ord && (list || expectList || /^(?:first|firstly)\b/i.test(s)))
      if (isItem) {
        flush()
        const ordered = Boolean(num || ord)
        if (!list) {
          list = { type: 'list', ordered, items: [] }
          blocks.push(list)
        }
        const m = sub ?? num ?? ord ?? bullet
        const rest = s.slice(m![0].length)
        list.items.push({ text: cleanItem(rest), depth: sub ? 1 : 0 })
        expectList = false
        continue
      }
      if (list && /^(?:and|also|plus)\b/i.test(s) && s.length < 80) {
        list.items.push({ text: cleanItem(s.replace(/^(?:and|also|plus)\b,?\s*/i, '')), depth: 0 })
        continue
      }
      list = null
      const q = spoken ? QUOTE_RE.exec(s) : null
      if (q && q[3] && q[3].split(/\s+/).length >= 2) {
        flush()
        const lead = q[1]!.trim()
        if (lead) blocks.push({ type: 'para', text: cap(lead) + ':' })
        blocks.push({ type: 'quote', text: cap(q[3].trim()) })
        continue
      }
      if (TOPIC_SHIFT.test(s) && current.length) flush()
      current.push(s)
      // "I need three things: milk, eggs and bread." → a lead line and a list.
      const inline = LIST_HEAD.test(s) ? inlineList(s) : null
      if (inline) {
        current[current.length - 1] = inline.lead
        flush()
        blocks.push({ type: 'list', ordered: false, items: inline.items.map((t) => ({ text: t, depth: 0 })) })
      } else if (LIST_INTRO.test(s)) {
        // A sentence that introduces a list ("I need three things.") makes the next sentences items.
        expectList = true
      }
    }
    flush()
  }
  return blocks
}

/** "I need three things: milk, eggs and bread." → lead + items. */
function inlineList(s: string): { lead: string; items: string[] } | null {
  const colon = s.indexOf(':')
  if (colon < 0) return null
  const tail = s.slice(colon + 1).trim()
  const parts = tail
    .replace(/[.!]$/, '')
    .split(/,\s*(?:and\s+|or\s+)?|\s+and\s+|\s+or\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length < 2) return null
  return { lead: s.slice(0, colon + 1), items: parts.map(cleanItem) }
}

function render(blocks: Block[], target: DictationTarget, plainBullet = '•'): string {
  const md = target === 'markdown'
  const out: string[] = []
  for (const b of blocks) {
    if (b.type === 'para') out.push(b.text)
    else if (b.type === 'quote') out.push(md ? `> ${b.text}` : `“${b.text.replace(/[.]$/, '')}.”`)
    else {
      let n = 0
      const lines = b.items.map((it) => {
        const indent = (md ? '  ' : '    ').repeat(it.depth)
        if (b.ordered && it.depth === 0) return `${indent}${++n}. ${it.text}`
        return `${indent}${md ? '-' : plainBullet} ${it.text}`
      })
      out.push(lines.join('\n'))
    }
  }
  return out.join('\n\n').trim()
}

// ---- Structure without a model -----------------------------------------------

/** Paragraphs longer than this many sentences are split. */
const MAX_SENTENCES = 4

/** Split a long paragraph into runs of up to 3 sentences, starting a new one at a topic change. */
function chunk(text: string): string[] {
  const sentences = splitSentences(text)
  if (sentences.length <= MAX_SENTENCES) return [text]
  const out: string[][] = [[]]
  for (const s of sentences) {
    const cur = out[out.length - 1] as string[]
    if (cur.length >= 3 || (cur.length >= 2 && TOPIC_SHIFT.test(s))) out.push([s])
    else cur.push(s)
  }
  return out.map((c) => c.join(' '))
}

/**
 * The Structure layout by rules, for when no model is loaded and for typed text in general: walls
 * of text become paragraphs of up to 4 sentences, inline and ordinal lists become bullets or
 * numbers. Existing lists, headings, quotes, code and tables are kept as written. Words are kept;
 * only ordinal lead-ins ("First,") give way to numbers. Plain targets use "- " bullets.
 */
export function structureText(text: string, target: DictationTarget): string {
  const out: string[] = []
  for (const block of text.split(/\n\s*\n/)) {
    const t = block.trim()
    if (!t) continue
    // Anything already structured stays as it is: lists, headings and the like, and lines the
    // writer broke themselves (one item per line).
    if (/^\s*(?:[-*+•] |\d+[.)] |#|>|\||```|~~~)/m.test(t) || t.includes('\n')) {
      out.push(t)
      continue
    }
    const blocks = toBlocks(t.replace(/\s*\n\s*/g, ' '), false).flatMap((b): Block[] =>
      b.type === 'para' ? chunk(b.text).map((c) => ({ type: 'para', text: c })) : [b]
    )
    out.push(render(blocks, target, '-'))
  }
  return out.join('\n\n')
}

/** Spoken text as it lands in a field: the speaker's own corrections first, then the format. One order everywhere. */
export function formatSpoken(text: string, target: DictationTarget): string {
  return formatDictation(applySpokenCorrections(text), target)
}
