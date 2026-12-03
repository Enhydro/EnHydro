// YAML frontmatter. The split is byte-preserving: `frontmatter + body === text` always, so a save
// that only touches the body writes the frontmatter back exactly as it was. The parser reads the
// small YAML subset notes use (scalars, inline and block lists) for indexing; it never writes.

export interface FrontmatterSplit {
  /** The fences and everything between them, plus the line break after the closing fence. '' when none. */
  frontmatter: string
  /** The YAML between the fences. */
  yaml: string
  /** Everything after `frontmatter`. */
  body: string
  /** Offset of `body` in the text (= frontmatter.length). */
  bodyStart: number
}

// Obsidian: the very first line is `---`, closed by a line `---` (or `...`).
const FM_RE = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/

export function splitFrontmatter(text: string): FrontmatterSplit {
  const m = FM_RE.exec(text)
  if (!m) return { frontmatter: '', yaml: '', body: text, bodyStart: 0 }
  return { frontmatter: m[0], yaml: m[1] ?? '', body: text.slice(m[0].length), bodyStart: m[0].length }
}

/** Put a frontmatter block back on a body. With an unchanged frontmatter this is the identity. */
export function joinFrontmatter(frontmatter: string, body: string): string {
  return frontmatter + body
}

export type YamlValue = string | number | boolean | null | YamlValue[]

function scalar(raw: string): YamlValue {
  const v = raw.trim()
  if (v === '' || v === '~' || v === 'null') return null
  if (v === 'true') return true
  if (v === 'false') return false
  if (/^-?\d+(?:\.\d+)?$/.test(v)) return Number(v)
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    const inner = v.slice(1, -1)
    return v[0] === '"' ? inner.replace(/\\"/g, '"').replace(/\\n/g, '\n') : inner.replace(/''/g, "'")
  }
  return v.replace(/\s+#.*$/, '')
}

function inlineList(raw: string): YamlValue[] {
  const inner = raw.trim().slice(1, -1)
  const out: YamlValue[] = []
  let cur = ''
  let quote = ''
  let depth = 0
  for (const ch of inner) {
    if (quote) {
      cur += ch
      if (ch === quote) quote = ''
    } else if (ch === '"' || ch === "'") {
      quote = ch
      cur += ch
    } else if (ch === '[') {
      depth++
      cur += ch
    } else if (ch === ']') {
      depth--
      cur += ch
    } else if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(scalar(cur))
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) out.push(scalar(cur))
  return out
}

/**
 * Read top-level keys: `key: value`, `key: [a, b]`, and `key:` followed by `- item` lines.
 * Nested maps and multi-line strings are kept as their raw text. Never throws.
 */
export function parseFrontmatter(yaml: string): Record<string, YamlValue> {
  const out: Record<string, YamlValue> = {}
  const lines = yaml.split(/\r?\n/)
  let key: string | null = null
  for (const line of lines) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const item = /^\s*-\s+(.*)$/.exec(line)
    if (item && key) {
      const cur = out[key]
      const list = Array.isArray(cur) ? cur : []
      list.push(scalar(item[1] ?? ''))
      out[key] = list
      continue
    }
    const kv = /^([^\s:#][^:]*?)\s*:(?:\s+(.*)|\s*)$/.exec(line)
    if (kv && !/^\s/.test(line)) {
      key = (kv[1] ?? '').trim()
      const raw = kv[2] ?? ''
      if (raw.trim().startsWith('[') && raw.trim().endsWith(']')) out[key] = inlineList(raw)
      else if (raw.trim() === '' || raw.trim() === '|' || raw.trim() === '>') out[key] = raw.trim() ? '' : null
      else out[key] = scalar(raw)
      continue
    }
    // Continuation of a block scalar or nested map: append the raw line.
    if (key && typeof out[key] === 'string') out[key] = `${out[key] as string}${out[key] ? '\n' : ''}${line.trim()}`
  }
  return out
}

function stringsOf(v: YamlValue | undefined): string[] {
  if (v === undefined || v === null) return []
  if (Array.isArray(v)) return v.flatMap((x) => stringsOf(x))
  return String(v)
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** `tags` / `tag` from frontmatter, without a leading '#'. */
export function frontmatterTags(data: Record<string, YamlValue>): string[] {
  return [...stringsOf(data.tags), ...stringsOf(data.tag)].map((t) => t.replace(/^#/, '')).filter(Boolean)
}

/** `aliases` / `alias` from frontmatter. Aliases may contain spaces, so only lists and commas split. */
export function frontmatterAliases(data: Record<string, YamlValue>): string[] {
  const out: string[] = []
  for (const k of ['aliases', 'alias'] as const) {
    const v = data[k]
    if (v === undefined || v === null) continue
    if (Array.isArray(v)) out.push(...v.filter((x) => x !== null).map(String))
    else out.push(...String(v).split(',').map((s) => s.trim()))
  }
  return out.filter(Boolean)
}
