// The block change map: how Page view saves without rewriting the note. The note is split into
// blocks (frontmatter, headings, paragraphs, lists, quotes, code, tables...). On save, a block the
// person didn't change is written back from the original bytes; only changed blocks take the
// editor's Markdown. Untouched text, blank lines and line endings stay byte-for-byte.
import { splitFrontmatter } from './frontmatter'
import { WIKI_INNER } from './parse'

export type BlockKind =
  | 'frontmatter'
  | 'heading'
  | 'paragraph'
  | 'list'
  | 'quote'
  | 'callout'
  | 'code'
  | 'math'
  | 'table'
  | 'rule'
  | 'html'
  | 'embed'

export interface Block {
  /** Index in the original note. */
  id: number
  kind: BlockKind
  /** [start, end) of the block's content (no trailing line break). */
  start: number
  end: number
  /** The line breaks and blank lines after the block, up to the next block (or the end). */
  gap: string
}

export interface BlockMap {
  source: string
  /** Blank lines before the first block. */
  lead: string
  blocks: Block[]
}

function kindOf(line: string): BlockKind {
  const t = line.replace(/^ {0,3}/, '')
  if (/^#{1,6}(?:[ \t]|$)/.test(t)) return 'heading'
  if (/^(?:`{3,}|~{3,})/.test(t)) return 'code'
  if (/^\$\$/.test(t)) return 'math'
  if (/^>\s*\[![\w-]+\]/.test(t)) return 'callout'
  if (/^>/.test(t)) return 'quote'
  if (/^(?:[-*+]|\d+[.)])(?:[ \t]|$)/.test(t)) return /^(?:[-*_][ \t]*){3,}$/.test(t) ? 'rule' : 'list'
  if (/^(?:[-*_][ \t]*){3,}$/.test(t)) return 'rule'
  if (/^\|/.test(t)) return 'table'
  if (/^<[a-zA-Z!/]/.test(t)) return 'html'
  if (new RegExp(String.raw`^!\[\[${WIKI_INNER}*\]\]\s*$`).test(t)) return 'embed'
  return 'paragraph'
}

/** Split a note into blocks. `source === lead + Σ(content + gap)` always. */
export function splitBlocks(source: string): BlockMap {
  const blocks: Block[] = []
  const fm = splitFrontmatter(source)
  // Lines with their start offsets and line-break text.
  const lines: { start: number; text: string; eol: string }[] = []
  for (const m of source.slice(fm.bodyStart).matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g)) {
    const start = fm.bodyStart + (m.index ?? 0)
    if (start >= source.length && m[0] === '') break
    lines.push({ start, text: m[1] ?? '', eol: m[2] ?? '' })
    if (m[0] === '') break
  }
  if (fm.frontmatter) {
    const content = fm.frontmatter.replace(/(?:\r\n|\n|\r)$/, '')
    blocks.push({ id: 0, kind: 'frontmatter', start: 0, end: content.length, gap: '' })
  }

  const blank = (i: number): boolean => (lines[i]?.text ?? '').trim() === ''
  let i = 0
  let leadEnd = fm.bodyStart
  // Leading blank lines belong to the lead (or to the frontmatter's gap).
  while (i < lines.length && blank(i)) i++
  if (!fm.frontmatter) leadEnd = i < lines.length ? (lines[i] as { start: number }).start : source.length
  while (i < lines.length) {
    const first = lines[i]!
    const kind = kindOf(first.text)
    let j = i
    if (kind === 'code' || kind === 'math') {
      const fence = kind === 'code' ? /^ {0,3}(`{3,}|~{3,})/.exec(first.text)![1]! : '$$'
      const oneLine = kind === 'math' && first.text.trim().length > 2 && first.text.trim().endsWith('$$')
      if (!oneLine) {
        j++
        while (j < lines.length && !lines[j]!.text.replace(/^ {0,3}/, '').startsWith(fence)) j++
        if (j >= lines.length) j = lines.length - 1
      }
    } else if (kind === 'heading' || kind === 'rule' || kind === 'embed') {
      // one line
    } else {
      // Run to the next blank line, or to a line that starts a different structure.
      while (j + 1 < lines.length && !blank(j + 1)) {
        const nk = kindOf(lines[j + 1]!.text)
        if (nk === 'heading' || nk === 'code' || nk === 'math' || nk === 'rule') break
        if (kind === 'paragraph' && (nk === 'list' || nk === 'quote' || nk === 'callout' || nk === 'table')) break
        if ((kind === 'quote' || kind === 'callout') && !/^ {0,3}>/.test(lines[j + 1]!.text)) break
        if (kind === 'table' && nk !== 'table') break
        j++
      }
    }
    const start = first.start
    const end = lines[j]!.start + lines[j]!.text.length
    // The gap: this block's last line break plus any blank lines after it.
    let k = j + 1
    while (k < lines.length && blank(k)) k++
    const gapEnd = k < lines.length ? lines[k]!.start : source.length
    blocks.push({ id: blocks.length, kind, start, end, gap: source.slice(end, gapEnd) })
    i = k
  }

  if (fm.frontmatter) {
    // The frontmatter's gap: its own line break plus blank lines up to the first body block.
    const fmBlock = blocks[0]!
    const next = blocks[1]
    fmBlock.gap = source.slice(fmBlock.end, next ? next.start : source.length)
    return { source, lead: '', blocks }
  }
  return { source, lead: source.slice(0, leadEnd), blocks }
}

/** A block's original text. */
export function blockText(map: BlockMap, b: Block): string {
  return map.source.slice(b.start, b.end)
}

/** One block of the note being saved: an original block kept as-is, or new Markdown. */
export type BlockEdit =
  | { keep: number }
  /** `replaces`: the original block this one edits (its gap is reused). */
  | { text: string; replaces?: number }

const DEFAULT_GAP = '\n\n'

function eolOf(source: string): string {
  return /\r\n/.test(source) ? '\r\n' : '\n'
}

/**
 * Compose the note from `edits`, in order. Kept blocks are copied byte-for-byte with their gaps.
 * With `edits` = every block kept, the result is the source exactly.
 */
export function applyBlockEdits(map: BlockMap, edits: BlockEdit[]): string {
  const eol = eolOf(map.source)
  const lastOrig = map.blocks[map.blocks.length - 1]
  const finalGap = lastOrig ? lastOrig.gap : ''
  const parts: string[] = [map.lead]
  edits.forEach((e, i) => {
    const isLast = i === edits.length - 1
    let content: string
    let gap: string
    // The block this one stands in for: kept, or edited in place.
    let from: number | undefined
    if ('keep' in e) {
      const b = map.blocks[e.keep]
      if (!b) return
      content = blockText(map, b)
      gap = b.gap
      from = e.keep
    } else {
      let end = e.text.length
      while (end > 0 && e.text[end - 1] === '\n') {
        end--
        if (end > 0 && e.text[end - 1] === '\r') end--
      }
      content = end === e.text.length ? e.text : e.text.slice(0, end)
      if (eol === '\r\n') content = content.replace(/\r?\n/g, '\r\n')
      const r = e.replaces !== undefined ? map.blocks[e.replaces] : undefined
      gap = r ? r.gap : DEFAULT_GAP.replace(/\n/g, eol)
      from = e.replaces
    }
    if (isLast) gap = finalGap
    else if (!/[\r\n]/.test(gap)) gap = DEFAULT_GAP.replace(/\n/g, eol)
    // The note's old last block carries only the file's final newline. With a block now after it,
    // that would join the two into one paragraph: it takes a blank line unless it already has one.
    else if (from === map.blocks.length - 1 && !/\r?\n[ \t]*\r?\n/.test(gap)) {
      gap = DEFAULT_GAP.replace(/\n/g, eol)
    }
    parts.push(content, gap)
  })
  return parts.join('')
}

/**
 * Save from an editor that only gives Markdown per block. `loaded[i]` is what the editor's
 * serializer produced for original block i when the note was opened; `current` is what it
 * produces now. A current block equal to a loaded one (matched in order, LCS) is unchanged and
 * written from the original bytes; the rest take the editor's Markdown. Serializer quirks on
 * untouched blocks (bullet style, escaping, frontmatter) therefore never reach the file.
 */
export function saveChangedBlocks(map: BlockMap, loaded: string[], current: string[]): string {
  const n = loaded.length
  const m = current.length
  // LCS table over exact string equality.
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i]![j] = loaded[i] === current[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    }
  }
  const edits: BlockEdit[] = []
  let i = 0
  let j = 0
  // Unmatched current blocks between two matches edit the unmatched originals in that stretch.
  let pendingOrig: number[] = []
  while (j < m) {
    if (i < n && loaded[i] === current[j]) {
      edits.push({ keep: i })
      pendingOrig = []
      i++
      j++
    } else if (i < n && dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      pendingOrig.push(i) // original block i was deleted or edited
      i++
    } else {
      const replaces = pendingOrig.shift()
      edits.push(replaces !== undefined ? { text: current[j] as string, replaces } : { text: current[j] as string })
      j++
    }
  }
  return applyBlockEdits(map, edits)
}

/**
 * Can Page view hold this note without losing anything? Notes with syntax the rich editor can't
 * represent open in Markdown view instead, with the reason. The editor passes the kinds of syntax
 * it supports; the default is what the Tiptap nodes in the plan cover.
 */
export function pageViewBlockers(
  source: string,
  supported: ReadonlySet<string> = DEFAULT_PAGE_VIEW_SUPPORT
): string[] {
  const out = new Set<string>()
  // Frontmatter is its own node; its `key: value` lines above `---` are not a setext heading.
  const body = source.slice(splitFrontmatter(source).bodyStart)
  const checks: [string, RegExp][] = [
    ['html', /^ {0,3}<(?!!--)[a-zA-Z/][^>]*>/m],
    ['footnotes', /\[\^[^\]]+\](?!\()/],
    ['math', /\$\$|(?<![\\$])\$[^$\n]+\$(?!\$)/],
    ['comments', /%%[\s\S]*?%%/],
    ['dataview', /^```(?:dataview|dataviewjs|tasks|query)\b/m],
    ['setext-headings', /^[^\n]+\n(?:=+|-+)[ \t]*$/m],
    ['reference-links', /^ {0,3}\[(?!\^)[^\]]+\]:\s*\S+/m],
    ['indented-code', /(?:^|\n\n)(?: {4}|\t)(?![-*+]|\d+[.)])\S/]
  ]
  for (const [name, re] of checks) if (!supported.has(name) && re.test(body)) out.add(name)
  return [...out]
}

export const DEFAULT_PAGE_VIEW_SUPPORT: ReadonlySet<string> = new Set(['comments'])
