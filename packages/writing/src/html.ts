// Rich text in and out. A host that reads a formatted field (Gmail, Notion, Google Docs' clipboard,
// a contenteditable) sends its HTML; Scribe works on Markdown (see ./markdown.ts), so lists, lead
// labels, emphasis and links survive the rewrite. The result goes back as HTML the same way. Pure:
// no DOM, so it runs in a content script, a Web Worker, Node and Hermes.

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  bull: '•'
}

function decodeEntities(t: string): string {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}

const BLOCK = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'table', 'tr', 'hr'])
const SKIP = new Set(['script', 'style', 'head', 'title', 'template', 'noscript'])

interface Tag {
  name: string
  attrs: string
}

function attr(attrs: string, name: string): string | undefined {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(attrs)
  return m ? decodeEntities((m[1] ?? m[2] ?? m[3]) as string) : undefined
}

/** Emphasis a span carries through inline style (Google Docs writes bold and italic this way). */
function styleMarks(attrs: string): string {
  const style = (attr(attrs, 'style') ?? '').toLowerCase()
  const bold = /font-weight\s*:\s*(?:bold|[6-9]00)/.test(style)
  const italic = /font-style\s*:\s*italic/.test(style)
  return `${bold ? '**' : ''}${italic ? '*' : ''}`
}

/**
 * HTML to Markdown: paragraphs and line breaks, bulleted and numbered lists (nested by two spaces),
 * bold, italic, links, inline code, headings, quotes and rules. Emphasis keeps its spaces outside
 * the markers (`<i>Label: </i>` becomes `*Label:* `), so lead labels read as labels. Unknown tags
 * keep their text.
 */
export function htmlToMarkdown(html: string): string {
  const out: string[] = []
  let line = ''
  const lists: { ordered: boolean; n: number }[] = []
  // Emphasis and links open while text is collected; closed in reverse.
  const inline: { name: string; mark: string; href?: string; at: number }[] = []
  let skip = 0
  let pre = 0
  let blankPending = false

  const flushLine = (): void => {
    const t = line.replace(/[ \t]+$/g, '')
    if (t.trim()) {
      if (blankPending && out.length) out.push('')
      out.push(t)
      blankPending = false
    }
    line = ''
  }
  const blockBreak = (): void => {
    flushLine()
    if (lists.length === 0) blankPending = true
  }
  const text = (raw: string): void => {
    if (skip) return
    let t = decodeEntities(raw)
    if (!pre) t = t.replace(/\s+/g, ' ')
    if (!line.trim()) t = t.replace(/^ +/, '')
    line += t
  }
  const open = (tag: Tag): void => {
    const n = tag.name
    if (SKIP.has(n)) {
      skip++
      return
    }
    if (skip) return
    if (n === 'br') {
      flushLine()
      return
    }
    if (n === 'ul' || n === 'ol') {
      flushLine()
      if (lists.length === 0) blankPending = true
      lists.push({ ordered: n === 'ol', n: 0 })
      return
    }
    if (n === 'li') {
      flushLine()
      const l = lists[lists.length - 1] ?? { ordered: false, n: 0 }
      l.n++
      if (lists.length === 0) lists.push(l)
      if (blankPending && out.length) out.push('')
      blankPending = false
      line = `${'  '.repeat(Math.max(0, lists.length - 1))}${l.ordered ? `${l.n}.` : '-'} `
      return
    }
    if (n === 'hr') {
      blockBreak()
      out.push('---')
      blankPending = true
      return
    }
    if (BLOCK.has(n)) {
      blockBreak()
      if (/^h[1-6]$/.test(n)) line = `${'#'.repeat(Number(n[1]))} `
      else if (n === 'blockquote') line = '> '
      else if (n === 'pre') pre++
      return
    }
    const mark =
      n === 'b' || n === 'strong' ? '**' : n === 'i' || n === 'em' ? '*' : n === 'code' && !pre ? '`' : n === 'span' ? styleMarks(tag.attrs) : ''
    if (n === 'a') {
      inline.push({ name: n, mark: '[', href: attr(tag.attrs, 'href'), at: line.length })
      line += '['
      return
    }
    inline.push({ name: n, mark, at: line.length })
    line += mark
  }
  const close = (name: string): void => {
    if (SKIP.has(name)) {
      skip = Math.max(0, skip - 1)
      return
    }
    if (skip) return
    if (name === 'ul' || name === 'ol') {
      flushLine()
      lists.pop()
      if (lists.length === 0) blankPending = true
      return
    }
    if (name === 'li') {
      flushLine()
      return
    }
    if (BLOCK.has(name)) {
      if (name === 'pre') pre = Math.max(0, pre - 1)
      blockBreak()
      return
    }
    let k = inline.length - 1
    while (k >= 0 && inline[k]!.name !== name) k--
    if (k < 0) return
    const [entry] = inline.splice(k, 1) as [{ name: string; mark: string; href?: string; at: number }]
    const inner = line.slice(entry.at + entry.mark.length)
    if (entry.name === 'a') {
      const label = inner.trim()
      const href = entry.href
      line =
        line.slice(0, entry.at) +
        (href && /^(?:https?:|mailto:)/i.test(href) ? (label === href ? href : `[${label}](${href})`) : label) +
        (/\s$/.test(inner) ? ' ' : '')
      return
    }
    if (!entry.mark) return
    // Spaces sit outside the markers; empty emphasis disappears.
    if (!inner.trim()) {
      line = line.slice(0, entry.at) + inner
      return
    }
    const lead = /^\s*/.exec(inner)![0]
    const trail = /\s*$/.exec(inner)![0]
    const marks = entry.mark
    const closing = marks.split('').reverse().join('')
    line = `${line.slice(0, entry.at)}${lead}${marks}${inner.trim()}${closing}${trail}`
  }

  let i = 0
  while (i < html.length) {
    const lt = html.indexOf('<', i)
    if (lt === -1) {
      text(html.slice(i))
      break
    }
    if (lt > i) text(html.slice(i, lt))
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4)
      if (end !== -1) {
        i = end + 3
        continue
      }
    }
    const gt = html.indexOf('>', lt + 1)
    if (gt !== -1) {
      const m = /^<(\/?)([a-zA-Z][\w-]*)([\s\S]*)$/.exec(html.slice(lt, gt))
      if (m) {
        const name = m[2]!.toLowerCase()
        if (m[1]) close(name)
        else open({ name, attrs: m[3] ?? '' })
        i = gt + 1
        continue
      }
    }
    text('<')
    i = lt + 1
  }
  flushLine()
  // Emphasis that ends where the next begins ("**a****b**") reads as one run.
  return out.join('\n').replace(/\*\*\*\*/g, '').replace(/\n{3,}/g, '\n\n').trim()
}

function escapeHtml(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Only these become links in a field; any other scheme (javascript:, data:, vbscript:) stays text. */
// eslint-disable-next-line no-control-regex -- a control character in an href is what this refuses
const SAFE_HREF = /^(?:https?:\/\/|mailto:)[^\s<>"'\u0000-\u001f]*$/i

/** A Markdown link at `at` ("[label](url)", the url read up to its matching ")"); null when it isn't one. */
function linkAt(md: string, at: number): { label: string; href: string; end: number } | null {
  if (md[at] !== '[') return null
  const close = md.indexOf('](', at + 1)
  if (close < 0 || md.slice(at + 1, close).includes(']')) return null
  let depth = 1
  let k = close + 2
  for (; k < md.length && depth > 0; k++) {
    const c = md[k] as string
    if (/\s/.test(c)) return null
    if (c === '(') depth++
    else if (c === ')') depth--
  }
  if (depth !== 0) return null
  return { label: md.slice(at + 1, close), href: md.slice(close + 2, k - 1), end: k }
}

/**
 * Inline Markdown to HTML: links, bold, italic, code. Escapes everything else. A link becomes <a>
 * only with an http(s) or mailto address; any other is written as its label alone, so a rewrite can
 * never put a script link into someone's email.
 */
function inlineHtml(md: string): string {
  const out: string[] = []
  let plain = ''
  const flush = (): void => {
    if (plain) out.push(emphasis(escapeHtml(plain)))
    plain = ''
  }
  let k = 0
  while (k < md.length) {
    const link = linkAt(md, k)
    if (link) {
      flush()
      const label = emphasis(escapeHtml(link.label))
      out.push(SAFE_HREF.test(link.href) ? `<a href="${escapeHtml(link.href)}">${label}</a>` : label)
      k = link.end
      continue
    }
    const bare = /^https?:\/\/[^\s<>"\]]+/.exec(md.slice(k))
    if (bare && !/[\w/]$/.test(plain)) {
      flush()
      // A sentence's closing punctuation is not part of the address.
      let end = bare[0].length
      while (end > 0 && '.,;:!?)'.includes(bare[0][end - 1]!)) end--
      const url = bare[0].slice(0, end)
      out.push(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`)
      k += url.length
      continue
    }
    plain += md[k]
    k++
  }
  flush()
  return out.join('')
}

function emphasis(t: string): string {
  return t
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(\*\*|__)(?=\S)(.+?\S)\1/g, '<strong>$2</strong>')
    .replace(/(?<![\w*])([*_])(?=\S)(.+?\S)\1(?![\w*])/g, '<em>$2</em>')
}

const ITEM_MARKER_RE = /^([-*+•◦▪‣]|\d+[.)])[ \t]+/

/**
 * Markdown to HTML for putting a result back into a formatted field: paragraphs (single line
 * breaks become <br>), bulleted and numbered lists (nested by indent), headings, quotes, bold,
 * italic, code and links. Text is escaped.
 */
export function markdownToHtml(md: string): string {
  const html: string[] = []
  const stack: { tag: 'ul' | 'ol'; indent: number }[] = []
  let para: string[] = []
  const flushPara = (): void => {
    if (para.length) html.push(`<p>${para.map(inlineHtml).join('<br>')}</p>`)
    para = []
  }
  const closeLists = (to = 0): void => {
    while (stack.length > to) html.push(`</li></${stack.pop()!.tag}>`)
  }
  for (const line of md.split('\n')) {
    const trimmed = line.trimStart()
    const item = ITEM_MARKER_RE.exec(trimmed)
    if (item) {
      flushPara()
      const indent = line.length - trimmed.length
      const tag = /\d/.test(item[1] as string) ? 'ol' : 'ul'
      while (stack.length && indent < stack[stack.length - 1]!.indent) html.push(`</li></${stack.pop()!.tag}>`)
      const top = stack[stack.length - 1]
      if (!top || indent > top.indent) {
        html.push(`<${tag}>`)
        stack.push({ tag, indent })
      } else if (top.tag !== tag) {
        html.push(`</li></${stack.pop()!.tag}><${tag}>`)
        stack.push({ tag, indent })
      } else html.push('</li>')
      html.push(`<li>${inlineHtml(trimmed.slice(item[0].length))}`)
      continue
    }
    if (!line.trim()) {
      flushPara()
      closeLists()
      continue
    }
    if (stack.length && /^\s+\S/.test(line)) {
      html.push(`<br>${inlineHtml(line.trim())}`)
      continue
    }
    closeLists()
    const h = /^(#{1,6})\s+/.exec(line)
    if (h) {
      flushPara()
      html.push(`<h${h[1]!.length}>${inlineHtml(line.slice(h[0].length))}</h${h[1]!.length}>`)
      continue
    }
    if (/^>\s?/.test(line)) {
      flushPara()
      html.push(`<blockquote>${inlineHtml(line.replace(/^>\s?/, ''))}</blockquote>`)
      continue
    }
    para.push(line)
  }
  flushPara()
  closeLists()
  return html.join('').replace(/<li><\/li>/g, '')
}
