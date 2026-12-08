// Rewrites work on Markdown blocks, never flattened text. A host passes the selection as Markdown
// (lists, emphasis, links, line breaks); the rewrite must come back with the same blocks: the same
// list items in the same order, each lead label kept word for word, every link kept. This module
// reads that shape and compares two texts by it, so hosts, the rewriter and tests agree.

export type MdBlockKind = 'paragraph' | 'heading' | 'list' | 'quote' | 'code' | 'table' | 'rule'

export interface MdListItem {
  /** The marker as written: '-', '*', '+', '•' (pasted or read from a page), '1.', '2)'. */
  marker: string
  /** Leading spaces before the marker (nesting). */
  indent: string
  /** A lead label with its emphasis, e.g. '*Discovery & use cases:*' or '**Pricing**:'. '' when none. */
  label: string
  /** The item's text after the marker and label (continuation lines joined with '\n'). */
  body: string
}

export interface MdBlock {
  kind: MdBlockKind
  /** The block's source text, exactly. */
  raw: string
  /** Offset of `raw` in the text. */
  start: number
  /** Lists only. */
  ordered?: boolean
  items?: MdListItem[]
  /** Headings only. */
  level?: number
}

const ITEM_MARKER_RE = /^([-*+•◦▪‣]|\d+[.)])[ \t]+/

function parseListItem(line: string): { indent: string; marker: string; rest: string } | null {
  const trimmed = line.trimStart()
  const m = ITEM_MARKER_RE.exec(trimmed)
  if (!m) return null
  return {
    indent: line.slice(0, line.length - trimmed.length),
    marker: m[1]!,
    rest: trimmed.slice(m[0].length)
  }
}
// A lead label: emphasised text ending in a colon (inside or right after the emphasis), or up to
// six plain words and a colon.
const LABEL_RE =
  /^((?:\*\*|__)[^*_\n]{1,80}?:?(?:\*\*|__):?|(?:\*|_)(?![*_\s])[^*_\n]{1,80}?:?(?:\*|_):?|(?:[^\s:*_][^:\n]{0,60}?):(?!\/\/))(?=\s|$)/

function labelOf(text: string): { label: string; body: string } {
  const m = LABEL_RE.exec(text)
  if (!m) return { label: '', body: text }
  const label = m[1] as string
  // A plain label counts only when short; an emphasised one must end in a colon to be a label.
  const plain = !/^[*_]/.test(label)
  if (plain && label.split(/\s+/).length > 6) return { label: '', body: text }
  if (!plain && !label.includes(':')) return { label: '', body: text }
  return { label, body: text.slice(label.length).replace(/^[ \t]/, '') }
}

/** Split Markdown into blocks. Blank lines separate blocks; `raw` is exact. Pure. */
export function markdownBlocks(md: string): MdBlock[] {
  const blocks: MdBlock[] = []
  const lines = md.split('\n')
  let i = 0
  let pos = 0
  const offsets: number[] = []
  for (const l of lines) {
    offsets.push(pos)
    pos += l.length + 1
  }
  const blank = (k: number): boolean => (lines[k] ?? '').trim() === ''
  const push = (kind: MdBlockKind, from: number, to: number, extra: Partial<MdBlock> = {}): void => {
    const raw = lines.slice(from, to + 1).join('\n')
    blocks.push({ kind, raw, start: offsets[from] as number, ...extra })
  }
  while (i < lines.length) {
    if (blank(i)) {
      i++
      continue
    }
    const line = lines[i] as string
    const t = line.trimStart()
    if (/^(`{3,}|~{3,})/.test(t)) {
      const fence = /^(`{3,}|~{3,})/.exec(t)![1]!
      let j = i + 1
      while (j < lines.length && !(lines[j] as string).trimStart().startsWith(fence)) j++
      push('code', i, Math.min(j, lines.length - 1))
      i = j + 1
      continue
    }
    if (/^#{1,6}\s/.test(t)) {
      push('heading', i, i, { level: /^#+/.exec(t)![0].length })
      i++
      continue
    }
    if (/^(?:[-*_][ \t]*){3,}$/.test(t)) {
      push('rule', i, i)
      i++
      continue
    }
    let j = i
    if (parseListItem(line)) {
      // A list runs over item lines and their indented or lazy continuations, until a blank line
      // followed by a non-item, or a structure change.
      const items: MdListItem[] = []
      const ordered = /^\s*\d/.test(line)
      while (j < lines.length) {
        const l = lines[j] as string
        const m = parseListItem(l)
        if (m) {
          const { label, body } = labelOf(m.rest)
          items.push({ indent: m.indent, marker: m.marker, label, body })
        } else if (!blank(j) && items.length) {
          const last = items[items.length - 1] as MdListItem
          last.body += `\n${l.trim()}`
        } else if (blank(j)) {
          if (j + 1 < lines.length && parseListItem(lines[j + 1] as string)) {
            j++
            continue
          }
          break
        }
        j++
      }
      push('list', i, j - 1, { ordered, items })
      i = j
      continue
    }
    const kind: MdBlockKind = t.startsWith('>') ? 'quote' : t.startsWith('|') ? 'table' : 'paragraph'
    while (j + 1 < lines.length && !blank(j + 1)) {
      const next = (lines[j + 1] as string).trimStart()
      if (kind === 'paragraph' && (parseListItem(lines[j + 1] as string) || /^#{1,6}\s/.test(next) || /^(`{3,}|~{3,})/.test(next))) break
      j++
    }
    push(kind, i, j)
    i = j + 1
  }
  return blocks
}

/** Every link target in the text (Markdown links, autolinks, bare URLs), in order. */
export function linkTargets(md: string): string[] {
  const targets: string[] = []
  let i = 0
  while (i < md.length) {
    if (md.startsWith('](', i)) {
      let j = i + 2
      while (j < md.length && !/[\s)]/.test(md[j]!)) j++
      if (j > i + 2) {
        if (md[j] === ')') {
          targets.push(md.slice(i + 2, j))
          i = j + 1
          continue
        }
        if (j < md.length && /\s/.test(md[j]!)) {
          let k = j
          while (k < md.length && /\s/.test(md[k]!)) k++
          if (md[k] === '"') {
            const q = md.indexOf('"', k + 1)
            if (q !== -1 && md[q + 1] === ')') {
              targets.push(md.slice(i + 2, j))
              i = q + 2
              continue
            }
          }
        }
      }
    } else if (md[i] === '<' && (md.startsWith('<http://', i) || md.startsWith('<https://', i))) {
      let j = i + 1
      while (j < md.length && !/[\s>]/.test(md[j]!)) j++
      const minLen = md.startsWith('<https://', i) ? 9 : 8
      if (md[j] === '>' && j > i + minLen) {
        targets.push(md.slice(i + 1, j))
        i = j + 1
        continue
      }
    } else if ((md.startsWith('http://', i) || md.startsWith('https://', i)) && (i === 0 || !/[(\w<]/.test(md[i - 1]!))) {
      let j = i
      while (j < md.length && !/[\s)>\]]/.test(md[j]!)) j++
      const minLen = md.startsWith('https://', i) ? 8 : 7
      if (j > i + minLen) {
        targets.push(md.slice(i, j))
        i = j
        continue
      }
    }
    i++
  }
  return targets
}

export interface BlockShape {
  /** Block kinds in order. */
  kinds: MdBlockKind[]
  /** Per list: ordered, item count, labels in order. */
  lists: { ordered: boolean; count: number; labels: string[] }[]
  links: string[]
}

export function blockShape(md: string): BlockShape {
  const blocks = markdownBlocks(md)
  return {
    kinds: blocks.map((b) => b.kind),
    lists: blocks
      .filter((b) => b.kind === 'list')
      .map((b) => ({ ordered: Boolean(b.ordered), count: b.items!.length, labels: b.items!.map((it) => it.label) })),
    links: linkTargets(md)
  }
}

/**
 * Does `rewritten` keep the parts of `source` a rewrite must never reshape? Lists: the same number
 * of lists, each with the same type (numbered or bulleted), item count and lead labels in order
 * (verbatim, emphasis included). Links: every source link still present. Prose is free: sentences
 * may move, and paragraphs may split or merge (Persuasive and Structure need that, and judging
 * prose made good rewrites retry). `differences` names what changed, for the stricter retry and
 * for logs.
 */
export function compareShape(
  source: string,
  rewritten: string,
  /** `labels: false` for Translate, where a label is translated too. */
  opts: { labels?: boolean } = {}
): { same: boolean; differences: string[] } {
  const a = blockShape(source)
  const b = blockShape(rewritten)
  const differences: string[] = []
  if (b.lists.length < a.lists.length) differences.push(`${a.lists.length - b.lists.length} of ${a.lists.length} lists are gone`)
  else if (b.lists.length > a.lists.length) differences.push(`${b.lists.length - a.lists.length} new lists appeared`)
  a.lists.forEach((l, k) => {
    const o = b.lists[k]
    if (!o) return
    if (o.ordered !== l.ordered) differences.push(`list ${k + 1} changed between numbered and bulleted`)
    if (o.count !== l.count) differences.push(`list ${k + 1} has ${o.count} items, not ${l.count}`)
    if (opts.labels !== false) l.labels.forEach((label, n) => {
      if (label && o.labels[n] !== label) differences.push(`list ${k + 1} item ${n + 1} lost its label "${label}"`)
    })
  })
  for (const link of a.links) if (!b.links.includes(link)) differences.push(`link ${link} is missing`)
  return { same: differences.length === 0, differences }
}

/**
 * Put rewritten list-item bodies back into the source list, keeping each item's indent, marker
 * and label byte for byte. `bodies` aligns with `block.items`.
 */
export function rebuildList(block: MdBlock, bodies: string[]): string {
  return (block.items ?? [])
    .map((it, k) => {
      const body = (bodies[k] ?? it.body).trim().replace(/\n/g, `\n${it.indent}  `)
      return `${it.indent}${it.marker} ${it.label ? `${it.label} ` : ''}${body}`
    })
    .join('\n')
}

/** Replace blocks' raw text by index, keeping everything between blocks exactly. */
export function replaceBlocks(md: string, blocks: MdBlock[], replacements: Map<number, string>): string {
  let out = ''
  let at = 0
  blocks.forEach((b, k) => {
    out += md.slice(at, b.start)
    out += replacements.get(k) ?? b.raw
    at = b.start + b.raw.length
  })
  return out + md.slice(at)
}

/** A list item as a sentence: emphasis off, capitalised, ending in a full stop. */
function itemSentence(item: MdListItem): string {
  const plain = `${item.label ? `${item.label} ` : ''}${item.body}`
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(?<![\w*])([*_])(?!\s)(.+?)\1(?![\w*])/g, '$2')
    .replace(/\s*\n\s*/g, ' ')
    .trim()
  if (!plain) return ''
  const cap = plain[0]!.toUpperCase() + plain.slice(1)
  return /[.!?…:]$/.test(cap) ? cap : `${cap}.`
}

/**
 * Undo layout a rewrite added that the source never had: lists become sentences in one paragraph,
 * headings become sentences, bold comes off. Only for structure the source lacks (a source with
 * lists keeps its lists; that is compareShape's job). Returns the text unchanged when nothing was
 * added. Pure; the fix is local, so no model retry is needed for it.
 */
export function undoAddedStructure(source: string, rewritten: string): { text: string; undone: string[] } {
  const src = markdownBlocks(source)
  const undone: string[] = []
  let text = rewritten
  if (!src.some((b) => b.kind === 'list')) {
    const out = markdownBlocks(text)
    const lists = out.filter((b) => b.kind === 'list')
    if (lists.length) {
      const map = new Map<number, string>()
      out.forEach((b, k) => {
        if (b.kind === 'list') map.set(k, (b.items ?? []).map(itemSentence).filter(Boolean).join(' '))
      })
      text = replaceBlocks(text, out, map)
      undone.push(`${lists.length} added list${lists.length > 1 ? 's' : ''} turned back into prose`)
    }
  }
  if (!src.some((b) => b.kind === 'heading')) {
    const before = text
    text = text
      .split('\n')
      .map((line) => {
        const m = /^ {0,3}#{1,6}[ \t]+/.exec(line)
        if (!m) return line
        const rest = line.slice(m[0].length)
        if (!rest) return line
        let end = rest.length
        while (end > 1 && (rest[end - 1] === ' ' || rest[end - 1] === '\t')) end--
        while (end > 1 && rest[end - 1] === '#') end--
        while (end > 1 && (rest[end - 1] === ' ' || rest[end - 1] === '\t')) end--
        const h = rest.slice(0, end)
        return /[.!?…:]$/.test(h) ? h : `${h}.`
      })
      .join('\n')
    if (text !== before) undone.push('added headings turned into sentences')
  }
  if (!/(\*\*|__)\S/.test(source)) {
    const before = text
    text = stripBoldRuns(text, true)
    if (text !== before) undone.push('added bold removed')
  }
  return { text, undone }
}

/** "and" / "or" may go when an inline list becomes bullets; nothing else may. */
const LIST_JOINERS = new Set(['and', 'or'])

/** The words of a text in order, lower case, with list markers, link targets and punctuation left out. */
export function wordsOf(md: string): string[] {
  return (md
    .replace(/^[ \t]*(?:[-*+•◦▪‣]|\d+[.)])[ \t]+/gm, '')
    .replace(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, ']')
    .replace(/[’‘]/g, "'").toLowerCase().match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [])
}

/**
 * Does a laid-out text keep the source's words? The same words in the same order (case aside). Only
 * an "and" / "or" may go, and only as many as `joinersMayGo` (one per list item the layout made, the
 * joiner before a last item); default none. Returns the first difference.
 */
export function keepsWords(source: string, laidOut: string, joinersMayGo = 0): { same: boolean; difference?: string } {
  const all = wordsOf(source)
  const got = wordsOf(laidOut)
  const a = all.filter((w) => !LIST_JOINERS.has(w))
  const b = got.filter((w) => !LIST_JOINERS.has(w))
  const n = Math.min(a.length, b.length)
  for (let k = 0; k < n; k++) {
    if (a[k] !== b[k]) {
      const near = a.slice(Math.max(0, k - 3), k + 1).join(' ')
      return { same: false, difference: `words changed at "${near}" (got "${b.slice(Math.max(0, k - 3), k + 1).join(' ')}")` }
    }
  }
  if (b.length < a.length) return { same: false, difference: `${a.length - b.length} words dropped from "${a.slice(n, n + 4).join(' ')}"` }
  if (b.length > a.length) return { same: false, difference: `${b.length - a.length} words added: "${b.slice(n, n + 4).join(' ')}"` }
  const dropped = all.length - a.length - (got.length - b.length)
  if (dropped > joinersMayGo) return { same: false, difference: `dropped ${dropped} "and"/"or" outside a new list` }
  if (dropped < 0) return { same: false, difference: `added ${-dropped} "and"/"or"` }
  return { same: true }
}

const TIGHT_ITEM_RE = /^[ \t]*(?:[-*+•◦▪‣]|\d+[.)])[ \t]+/

/** Blank lines between the items of one list come out: a list someone wrote tight stays tight. */
export function tightenLists(md: string): string {
  const lines = md.split('\n')
  const out: string[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    out.push(line)
    if (TIGHT_ITEM_RE.test(line)) {
      let j = i + 1
      while (j < lines.length && /^[ \t]*$/.test(lines[j]!)) j++
      if (j > i + 1 && j < lines.length && TIGHT_ITEM_RE.test(lines[j]!)) {
        i = j
        continue
      }
    }
    i++
  }
  return out.join('\n')
}

/** A label's text without its emphasis: '*Pilot:*' and 'Pilot:' read the same. */
const plainLabel = (label: string): string => label.replace(/[*_]/g, '').trim()

/**
 * Is `laidOut` a faithful layout of `source`? The words kept in order (see keepsWords); every
 * source list still a list with at least its items and every lead label kept (verbatim with its
 * emphasis, or as plain text when `plain` and the source had none); every link kept; no heading
 * added. `differences` names what broke, for the retry and the host's log.
 */
export function compareLayout(source: string, laidOut: string): { same: boolean; differences: string[] } {
  const differences: string[] = []
  const a = blockShape(source)
  const b = blockShape(laidOut)
  const items = (s: BlockShape): number => s.lists.reduce((sum, l) => sum + l.count, 0)
  const words = keepsWords(source, laidOut, Math.max(0, items(b) - items(a)))
  if (!words.same) differences.push(words.difference as string)
  const outLabels = b.lists.flatMap((l) => l.labels)
  const outText = laidOut
  a.lists.forEach((l, k) => {
    const o = b.lists.find((x) => x.labels.join('|') === l.labels.join('|')) ?? b.lists[k]
    if (!o) {
      differences.push(`list ${k + 1} is no longer a list`)
      return
    }
    if (o.count < l.count) differences.push(`list ${k + 1} has ${o.count} items, not ${l.count}`)
  })
  for (const label of a.lists.flatMap((l) => l.labels).filter(Boolean)) {
    if (!outLabels.includes(label) && !outText.includes(label)) differences.push(`lost the label "${plainLabel(label)}" or its emphasis`)
  }
  for (const link of a.links) if (!b.links.includes(link)) differences.push(`link ${link} is missing`)
  const headings = (md: string): number => markdownBlocks(md).filter((x) => x.kind === 'heading').length
  if (headings(laidOut) > headings(source)) differences.push('added a heading')
  return { same: differences.length === 0, differences }
}

// ---- typed bullets and plain text ----

const TYPED_BULLET = /^(\s*)([•◦▪▫‣⁃–—·])[ \t]+/

export interface BulletText {
  markdown: string
  /** The app's bullet, restored on the rewrite; null when the text had none. */
  bullet: string | null
}

/**
 * Text read from another app keeps its lists as typed bullets ("• Pricing: …"). A rewrite works on
 * Markdown blocks, so the bullets become "- " on the way in and go back to the app's own marker on
 * the way out (markdownToBullets): the list keeps its shape and looks as it did.
 */
export function bulletsToMarkdown(text: string): BulletText {
  let bullet: string | null = null
  const markdown = text
    .split('\n')
    .map((line) => {
      const m = TYPED_BULLET.exec(line)
      if (!m) return line
      bullet ??= m[2] as string
      return `${m[1]}- ${line.slice(m[0].length)}`
    })
    .join('\n')
  return { markdown, bullet }
}

export function markdownToBullets(markdown: string, bullet: string | null): string {
  if (!bullet) return markdown
  return markdown
    .split('\n')
    .map((line) => line.replace(/^(\s*)[-*+][ \t]+/, `$1${bullet} `))
    .join('\n')
}

function stripBoldRuns(text: string, requireNonSpaceEdges: boolean): string {
  let out = ''
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if ((ch === '*' || ch === '_') && text[i + 1] === ch) {
      const delim = ch === '*' ? '**' : '__'
      const next = text[i + 2]
      if (next !== undefined && (!requireNonSpaceEdges || !/\s/.test(next))) {
        const nl = text.indexOf('\n', i + 2)
        const lineEnd = nl === -1 ? text.length : nl
        let close = text.indexOf(delim, i + 3)
        if (requireNonSpaceEdges) {
          while (close !== -1 && close < lineEnd && /\s/.test(text[close - 1]!)) {
            close = text.indexOf(delim, close + 1)
          }
        }
        if (close !== -1 && close < lineEnd) {
          out += text.slice(i + 2, close)
          i = close + 2
          continue
        }
      }
    }
    out += ch
    i++
  }
  return out
}

const PLAIN_ITEM_RE = /^(?:([-*+•])|(\d+)[.)])[ \t]+/

/** Markdown read as plain text, for display and plain fields: "•" bullets, numbers kept, no markers. */
export function markdownPlain(md: string): string {
  return md
    .split('\n')
    .map((line) => {
      const trimmed = line.trimStart()
      const item = PLAIN_ITEM_RE.exec(trimmed)
      const indent = item ? line.slice(0, line.length - trimmed.length) : ''
      const body = item
        ? `${indent}${item[2] !== undefined ? `${item[2]}.` : '•'} ${trimmed.slice(item[0].length)}`
        : line.replace(/^#{1,6}\s+/, '').replace(/^>\s?/, '')
      return stripBoldRuns(body, false)
        .replace(/(?<![\w*])([*_])(?!\s)(.+?)\1(?![\w*])/g, '$2')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => (label === href ? href : `${label} (${href})`))
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\\([\\*_[\]`])/g, '$1')
    })
    .join('\n')
}
