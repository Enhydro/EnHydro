// The note parser: links, embeds, tags, headings and block ids, with offsets into the whole note.
// Code (fenced and inline) and HTML comments are skipped, as Obsidian does. Pure.
import { frontmatterAliases, frontmatterTags, parseFrontmatter, splitFrontmatter, type YamlValue } from './frontmatter'

export type LinkKind = 'wikilink' | 'markdown'

export interface ParsedLink {
  kind: LinkKind
  /** `![[x]]` or `![](x)`. */
  embed: boolean
  /** The note or file as written, without `#heading`, `#^block` or `|alias`. '' for `[[#heading]]` (this note). */
  target: string
  heading?: string
  block?: string
  /** `[[note|alias]]`, or the text of a Markdown link. */
  alias?: string
  /** The whole link, `[[` to `]]` (or `![` to `)`). */
  span: [number, number]
  /** The `target` part only: what a rename rewrites. */
  targetSpan: [number, number]
  /** Markdown links only: the target was percent-encoded or wrapped in `<>`. */
  encoding?: 'percent' | 'angle' | 'plain'
  /** Inside YAML frontmatter (a property value). */
  inFrontmatter: boolean
}

export interface ParsedTag {
  /** Without '#', as written (case kept). Nested tags keep their '/'. */
  tag: string
  /** Null for a frontmatter tag. */
  span: [number, number] | null
}

export interface ParsedHeading {
  level: number
  text: string
  span: [number, number]
}

export interface ParsedBlockId {
  id: string
  /** The `^id` marker. */
  span: [number, number]
  /** The block (line or paragraph) it names. */
  blockSpan: [number, number]
}

export interface ParsedNote {
  frontmatter: string
  properties: Record<string, YamlValue>
  aliases: string[]
  links: ParsedLink[]
  tags: ParsedTag[]
  headings: ParsedHeading[]
  blockIds: ParsedBlockId[]
  /** Spans never treated as prose: code, comments, frontmatter. */
  skipped: [number, number][]
}

/** Code fences, inline code and HTML comments in `text`, from `from` on. */
export function codeRanges(text: string, from = 0): [number, number][] {
  const out: [number, number][] = []
  let open: { start: number; fence: string } | null = null
  let pos = from
  const lines = text.slice(from).split('\n')
  for (const line of lines) {
    const end = pos + line.length
    const t = line.replace(/^ {0,3}/, '')
    if (open) {
      if (t.startsWith(open.fence) && /^[`~]*\s*$/.test(t)) {
        out.push([open.start, end])
        open = null
      }
    } else {
      const m = /^(`{3,}|~{3,})/.exec(t)
      if (m) open = { start: pos, fence: m[1] as string }
      else if (/^\$\$\s*$/.test(t)) open = { start: pos, fence: '$$' }
    }
    pos = end + 1
  }
  if (open) out.push([open.start, text.length])
  const inFence = (i: number): boolean => out.some(([s, e]) => i >= s && i < e)
  for (let i = from; i < text.length; ) {
    if (text[i] !== '`') { i++; continue }
    let ticks = 0
    while (i + ticks < text.length && text[i + ticks] === '`') ticks++
    const close = '`'.repeat(ticks)
    let j = i + ticks
    let matched = -1
    while (j < text.length) {
      const k = text.indexOf(close, j)
      if (k < 0) break
      if (text[k - 1] !== '`' && text[k + ticks] !== '`') {
        matched = k + ticks
        break
      }
      j = k + 1
    }
    if (matched >= 0) {
      if (!inFence(i) && !text.slice(i, matched).includes('\n\n')) out.push([i, matched])
      i = matched
    } else {
      i += ticks
    }
  }
  for (const m of text.slice(from).matchAll(/<!--[\s\S]*?(?:-->|$)|%%[\s\S]*?(?:%%|$)/g)) {
    const s = from + (m.index ?? 0)
    if (!inFence(s)) out.push([s, s + m[0].length])
  }
  return out.sort((a, b) => a[0] - b[0])
}

const inside = (ranges: [number, number][], i: number): boolean => ranges.some(([s, e]) => i >= s && i < e)

/**
 * One character of a `[[link]]` target: anything but a bracket or a line break, or a whole
 * `[bracketed]` part of a note's name (`[[[draft] Plan]]`). Obsidian cannot link such names; we can,
 * and every parser of a link (here, Page view, the pickers) is built from this one pattern.
 */
export const WIKI_INNER = String.raw`(?:[^[\]\n]|\[[^[\]\n]*\])`
const WIKI_RE = new RegExp(String.raw`(!?)\[\[(${WIKI_INNER}*?)\]\]`, 'g')
const TAG_RE = /(?<![\p{L}\p{N}_/&#\])`])#([\p{L}\p{N}_\-/]+)/gu
const HEADING_RE = /^ {0,3}(#{1,6})[ \t]+([^\r\n \t][^\r\n]*)?$/gm
const BLOCK_ID_RE = /(?:^|[ \t])\^([a-zA-Z0-9-]+)[ \t]*$/gm
const EXTERNAL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i

interface RawMdLinkMatch {
  index: number
  fullLength: number
  bang: string
  alias: string
  rawTarget: string
  rawStartOffset: number
}

function findMarkdownLinks(text: string): RawMdLinkMatch[] {
  const out: RawMdLinkMatch[] = []
  let i = 0
  while (i < text.length) {
    const lineEndRaw = text.indexOf('\n', i)
    const lineEnd = lineEndRaw === -1 ? text.length : lineEndRaw
    const closeParenCheck = text.indexOf(')', i)
    if (closeParenCheck === -1 || closeParenCheck >= lineEnd) {
      i = lineEnd + 1
      continue
    }
    const open = text.indexOf('[', i)
    if (open === -1 || open >= lineEnd) {
      i = lineEnd + 1
      continue
    }
    const start = open > 0 && text[open - 1] === '!' ? open - 1 : open
    const bang = start < open ? '!' : ''
    let j = open + 1
    let matchedClose = -1
    while (j < lineEnd) {
      const ch = text[j]!
      if (ch === ']') {
        matchedClose = j
        break
      }
      if (ch === '[') {
        const innerClose = text.indexOf(']', j + 1)
        const nextOpen = text.indexOf('[', j + 1)
        if (innerClose === -1 || innerClose >= lineEnd || (nextOpen !== -1 && nextOpen < innerClose)) {
          break
        }
        j = innerClose + 1
        continue
      }
      j += 1
    }
    if (matchedClose === -1 || text[matchedClose + 1] !== '(') {
      i = open + 1
      continue
    }
    const alias = text.slice(open + 1, matchedClose)
    let p = matchedClose + 2
    while (p < lineEnd && (text[p] === ' ' || text[p] === '\t')) p += 1
    const rawStartOffset = p - start
    let rawTarget = ''
    if (text[p] === '<') {
      const gt = text.indexOf('>', p + 1)
      if (gt === -1 || gt >= lineEnd) {
        i = open + 1
        continue
      }
      rawTarget = text.slice(p, gt + 1)
      p = gt + 1
    } else {
      const tStart = p
      while (p < lineEnd && text[p] !== ')' && !/\s/.test(text[p]!)) p += 1
      if (p === tStart) {
        i = open + 1
        continue
      }
      rawTarget = text.slice(tStart, p)
    }
    let afterWs = p
    while (afterWs < lineEnd && (text[afterWs] === ' ' || text[afterWs] === '\t')) afterWs += 1
    if (afterWs > p && text[afterWs] === '"') {
      const endQuote = text.indexOf('"', afterWs + 1)
      if (endQuote === -1 || endQuote >= lineEnd) {
        i = open + 1
        continue
      }
      p = endQuote + 1
      while (p < lineEnd && (text[p] === ' ' || text[p] === '\t')) p += 1
    } else {
      p = afterWs
    }
    if (text[p] !== ')') {
      i = open + 1
      continue
    }
    out.push({
      index: start,
      fullLength: p + 1 - start,
      bang,
      alias,
      rawTarget,
      rawStartOffset
    })
    i = p + 1
  }
  return out
}

function parseWikiInner(inner: string, innerStart: number): Omit<ParsedLink, 'kind' | 'embed' | 'span' | 'inFrontmatter'> {
  // `|` splits the alias; in a table it is written `\|`.
  let pipe = -1
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '|') {
      pipe = i
      break
    }
  }
  let left = pipe >= 0 ? inner.slice(0, pipe) : inner
  const alias = pipe >= 0 ? inner.slice(pipe + 1) : undefined
  if (left.endsWith('\\')) left = left.slice(0, -1)
  const hash = left.indexOf('#')
  const target = (hash >= 0 ? left.slice(0, hash) : left)
  const rest = hash >= 0 ? left.slice(hash + 1) : undefined
  const lead = target.length - target.trimStart().length
  const t = target.trim()
  const out: Omit<ParsedLink, 'kind' | 'embed' | 'span' | 'inFrontmatter'> = {
    target: t,
    targetSpan: [innerStart + lead, innerStart + lead + t.length]
  }
  if (rest !== undefined) {
    if (rest.startsWith('^')) out.block = rest.slice(1).trim()
    else out.heading = rest.trim()
  }
  if (alias !== undefined) out.alias = alias
  return out
}

function safeDecode(s: string): string {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}

/** Parse every link, tag, heading and block id in a note. */
export function parseNote(text: string): ParsedNote {
  const fm = splitFrontmatter(text)
  const properties = fm.frontmatter ? parseFrontmatter(fm.yaml) : {}
  const code = codeRanges(text, fm.bodyStart)
  const skipped: [number, number][] = fm.frontmatter ? [[0, fm.bodyStart], ...code] : code
  const inFm = (i: number): boolean => i < fm.bodyStart

  const links: ParsedLink[] = []
  const linkSpans: [number, number][] = []
  for (const m of text.matchAll(WIKI_RE)) {
    const start = m.index ?? 0
    if (inside(code, start)) continue
    const embed = m[1] === '!'
    const innerStart = start + (embed ? 3 : 2)
    const parsed = parseWikiInner(m[2] ?? '', innerStart)
    if (!parsed.target && parsed.heading === undefined && parsed.block === undefined) continue
    links.push({ kind: 'wikilink', embed, ...parsed, span: [start, start + m[0].length], inFrontmatter: inFm(start) })
    linkSpans.push([start, start + m[0].length])
  }
  for (const m of findMarkdownLinks(text)) {
    const start = m.index
    if (start < fm.bodyStart || inside(code, start) || inside(linkSpans, start)) continue
    let raw = m.rawTarget
    const angle = raw.startsWith('<')
    if (angle) raw = raw.slice(1, -1)
    if (EXTERNAL_RE.test(raw) && !raw.startsWith('#')) continue
    const embed = m.bang === '!'
    const rawStart = start + m.rawStartOffset + (angle ? 1 : 0)
    const hash = raw.indexOf('#')
    const pathPart = hash >= 0 ? raw.slice(0, hash) : raw
    const frag = hash >= 0 ? safeDecode(raw.slice(hash + 1)) : undefined
    const link: ParsedLink = {
      kind: 'markdown',
      embed,
      target: safeDecode(pathPart),
      targetSpan: [rawStart, rawStart + pathPart.length],
      span: [start, start + m.fullLength],
      alias: m.alias,
      encoding: angle ? 'angle' : /%[0-9a-f]{2}/i.test(pathPart) ? 'percent' : 'plain',
      inFrontmatter: false
    }
    if (frag !== undefined) {
      if (frag.startsWith('^')) link.block = frag.slice(1)
      else link.heading = frag
    }
    links.push(link)
    linkSpans.push(link.span)
  }
  links.sort((a, b) => a.span[0] - b.span[0])

  const tags: ParsedTag[] = frontmatterTags(properties).map((tag) => ({ tag, span: null }))
  for (const m of text.matchAll(TAG_RE)) {
    const start = m.index ?? 0
    let tag = m[1] ?? ''
    while (tag.endsWith('/')) tag = tag.slice(0, -1)
    if (start < fm.bodyStart || inside(code, start) || inside(linkSpans, start)) continue
    if (!/[^\d/]/u.test(tag)) continue // all digits: an issue number, not a tag
    // A heading line starts with '#' + space, which never matches. A URL fragment is preceded by '/'.
    tags.push({ tag, span: [start, start + 1 + tag.length] })
  }

  const headings: ParsedHeading[] = []
  for (const m of text.matchAll(HEADING_RE)) {
    const start = m.index ?? 0
    if (start < fm.bodyStart || inside(code, start)) continue
    let hText = (m[2] ?? '').trimEnd()
    let trailEnd = hText.length
    while (trailEnd > 0 && hText[trailEnd - 1] === '#') trailEnd -= 1
    if (trailEnd < hText.length && trailEnd > 0 && (hText[trailEnd - 1] === ' ' || hText[trailEnd - 1] === '\t')) {
      hText = hText.slice(0, trailEnd).trimEnd()
    }
    headings.push({ level: (m[1] ?? '').length, text: hText.trimStart(), span: [start, start + m[0].length] })
  }

  const blockIds: ParsedBlockId[] = []
  for (const m of text.matchAll(BLOCK_ID_RE)) {
    const at = (m.index ?? 0) + m[0].indexOf('^')
    if (at < fm.bodyStart || inside(code, at)) continue
    const id = m[1] as string
    // The block is the paragraph (lines up to a blank line) that ends with the marker; a marker
    // alone on its line names the block above it.
    const lineStart = text.lastIndexOf('\n', at - 1) + 1
    let blockEnd = at
    let blockStart: number
    if (text.slice(lineStart, at).trim() === '') {
      // Back over the blank lines between the block and its marker.
      blockEnd = lineStart
      while (blockEnd > fm.bodyStart && /\s/.test(text[blockEnd - 1] as string)) blockEnd--
      blockStart = text.lastIndexOf('\n\n', blockEnd - 1)
      blockStart = blockStart < fm.bodyStart ? fm.bodyStart : blockStart + 2
    } else {
      const para = text.lastIndexOf('\n\n', lineStart)
      blockStart = para < fm.bodyStart ? fm.bodyStart : para + 2
    }
    blockIds.push({ id, span: [at, at + 1 + id.length], blockSpan: [blockStart, blockEnd] })
  }

  return {
    frontmatter: fm.frontmatter,
    properties,
    aliases: frontmatterAliases(properties),
    links,
    tags,
    headings,
    blockIds,
    skipped
  }
}

/** A heading's text as Obsidian matches it in `[[note#heading]]`: case-insensitive, spaces collapsed. */
export function headingKey(h: string): string {
  return h
    .replace(/[[\]#|^:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
