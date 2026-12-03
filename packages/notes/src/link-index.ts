// The link index: every note's links, tags, headings and block ids, kept current one file at a
// time. A save reparses only that file; nothing ever rescans the vault. Link resolution follows
// Obsidian: a path when the link has one, else the note's name, nearest folder first.
import { parseNote, headingKey, type ParsedLink, type ParsedNote } from './parse'
import { basename, dirname, isNote, join, linkName, normalize } from './paths'

export interface ResolvedLink {
  source: string
  link: ParsedLink
  /** The vault path it points to, or null when no such file exists. */
  path: string | null
  /** For `#heading` / `#^block`: whether the target note has it. Undefined when not asked or unresolved. */
  anchorFound?: boolean
}

export interface Mention {
  source: string
  /** Offsets of the mention in the source note. */
  span: [number, number]
  /** The name or alias it matched, as written in the source. */
  text: string
  /** The line it is on, for display. */
  line: string
}

export interface TagCount {
  /** As first written (case kept). */
  tag: string
  count: number
  paths: string[]
}

export interface Completion {
  path: string
  /** The note's name, or the alias that matched. */
  label: string
  alias?: string
}

interface Entry {
  path: string
  text: string | null
  note: ParsedNote | null
}

const keyOf = (target: string): string => linkName(basename(normalize(target))).toLowerCase()

export class LinkIndex {
  private readonly files = new Map<string, Entry>()
  /** Lowercased path → path. */
  private readonly byPath = new Map<string, string>()
  /** Lowercased link name → paths with that name. */
  private readonly byName = new Map<string, Set<string>>()
  /** Lowercased link key of a target → notes that link to something by that key. */
  private readonly linkers = new Map<string, Set<string>>()
  /** Lowercased tag → (path → count). */
  private readonly tagIndex = new Map<string, Map<string, number>>()
  private readonly tagCase = new Map<string, string>()
  private namesCache: Map<string, Completion[]> | null = null
  private version = 0

  /** Bumps on every change, so a view can tell whether to redraw. */
  get revision(): number {
    return this.version
  }

  /** Add or update a file. Pass the text for notes; other files (attachments) need none. */
  set(path: string, text?: string): void {
    const p = normalize(path)
    this.drop(p)
    const note = text !== undefined && isNote(p) ? parseNote(text) : null
    const entry: Entry = { path: p, text: note ? (text as string) : null, note }
    this.files.set(p, entry)
    this.byPath.set(p.toLowerCase(), p)
    const name = linkName(p).toLowerCase()
    let set = this.byName.get(name)
    if (!set) this.byName.set(name, (set = new Set()))
    set.add(p)
    if (note) {
      for (const l of note.links) {
        if (!l.target) continue
        const k = keyOf(l.target)
        let s = this.linkers.get(k)
        if (!s) this.linkers.set(k, (s = new Set()))
        s.add(p)
      }
      for (const t of note.tags) {
        const lc = t.tag.toLowerCase()
        if (!this.tagCase.has(lc)) this.tagCase.set(lc, t.tag)
        let m = this.tagIndex.get(lc)
        if (!m) this.tagIndex.set(lc, (m = new Map()))
        m.set(p, (m.get(p) ?? 0) + 1)
      }
    }
    this.namesCache = null
    this.version++
  }

  remove(path: string): void {
    if (this.drop(normalize(path))) {
      this.namesCache = null
      this.version++
    }
  }

  /** Move a file in the index (the text is unchanged). Links in other notes are not rewritten; see planRename. */
  move(from: string, to: string): void {
    const e = this.files.get(normalize(from))
    if (!e) return
    this.remove(from)
    this.set(to, e.text ?? undefined)
  }

  private drop(p: string): boolean {
    const e = this.files.get(p)
    if (!e) return false
    this.files.delete(p)
    this.byPath.delete(p.toLowerCase())
    const name = linkName(p).toLowerCase()
    const set = this.byName.get(name)
    set?.delete(p)
    if (set && set.size === 0) this.byName.delete(name)
    if (e.note) {
      for (const l of e.note.links) {
        if (!l.target) continue
        const k = keyOf(l.target)
        const s = this.linkers.get(k)
        s?.delete(p)
        if (s && s.size === 0) this.linkers.delete(k)
      }
      for (const t of e.note.tags) {
        const lc = t.tag.toLowerCase()
        const m = this.tagIndex.get(lc)
        m?.delete(p)
        if (m && m.size === 0) {
          this.tagIndex.delete(lc)
          this.tagCase.delete(lc)
        }
      }
    }
    return true
  }

  has(path: string): boolean {
    return this.files.has(normalize(path))
  }

  /** Every indexed path. */
  paths(): string[] {
    return [...this.files.keys()]
  }

  notes(): string[] {
    return [...this.files.values()].filter((e) => e.note).map((e) => e.path)
  }

  text(path: string): string | null {
    return this.files.get(normalize(path))?.text ?? null
  }

  parsed(path: string): ParsedNote | null {
    return this.files.get(normalize(path))?.note ?? null
  }

  /** Paths whose link name is `name` (case-insensitive). */
  pathsNamed(name: string): string[] {
    return [...(this.byName.get(linkName(name).toLowerCase()) ?? [])]
  }

  private exact(p: string): string | null {
    const lc = normalize(p).toLowerCase()
    return this.byPath.get(lc) ?? (lc.endsWith('.md') ? null : this.byPath.get(`${lc}.md`) ?? null)
  }

  /**
   * The path a link target points to from `from`, or null. `kind` matters only for Markdown
   * links, which are relative to the source folder first.
   */
  resolve(target: string, from: string, kind: ParsedLink['kind'] = 'wikilink'): string | null {
    const t = target.replace(/\\/g, '/').trim()
    if (!t) return this.files.has(normalize(from)) ? normalize(from) : null
    const fromDir = dirname(normalize(from))
    if (kind === 'markdown' || t.startsWith('./') || t.startsWith('../')) {
      const rel = this.exact(join(fromDir, t))
      if (rel) return rel
    }
    if (t.includes('/')) {
      const abs = this.exact(t.replace(/^\/+/, ''))
      if (abs) return abs
      if (kind !== 'markdown') {
        const rel = this.exact(join(fromDir, t))
        if (rel) return rel
      }
      // A partial path: the shortest file whose path ends with it.
      const tail = `/${normalize(t).toLowerCase()}`
      let best: string | null = null
      for (const p of this.byName.get(keyOf(t)) ?? []) {
        const lc = `/${p.toLowerCase()}`
        if ((lc.endsWith(tail) || lc.endsWith(`${tail}.md`)) && (!best || p.length < best.length)) best = p
      }
      return best
    }
    const candidates = this.byName.get(keyOf(t))
    if (!candidates || candidates.size === 0) return null
    // `[[Note.md]]` and `[[Note]]` both name Note.md; `[[image.png]]` names only image.png.
    return pickNearest([...candidates], fromDir)
  }

  /** Resolve a parsed link, checking its #heading or #^block in the target. */
  resolveLink(link: ParsedLink, source: string): ResolvedLink {
    const path = this.resolve(link.target, source, link.kind)
    const out: ResolvedLink = { source, link, path }
    if (path && (link.heading !== undefined || link.block !== undefined)) {
      const n = this.parsed(path)
      if (n) {
        out.anchorFound =
          link.block !== undefined
            ? n.blockIds.some((b) => b.id === link.block)
            : headingMatches(n, link.heading as string)
      }
    }
    return out
  }

  /** Links out of a note, resolved. */
  outgoing(path: string): ResolvedLink[] {
    const p = normalize(path)
    const n = this.parsed(p)
    return n ? n.links.map((l) => this.resolveLink(l, p)) : []
  }

  /** Links into a note from other notes (and from itself, by name). */
  backlinks(path: string): ResolvedLink[] {
    const p = normalize(path)
    const out: ResolvedLink[] = []
    for (const source of this.linkers.get(linkName(p).toLowerCase()) ?? []) {
      const n = this.parsed(source)
      if (!n) continue
      for (const l of n.links) {
        if (!l.target || keyOf(l.target) !== linkName(p).toLowerCase()) continue
        const r = this.resolveLink(l, source)
        if (r.path === p) out.push(r)
      }
    }
    return out.sort((a, b) => a.source.localeCompare(b.source) || a.link.span[0] - b.link.span[0])
  }

  /** Links whose target doesn't exist. */
  unresolved(): ResolvedLink[] {
    const out: ResolvedLink[] = []
    for (const e of this.files.values()) {
      if (!e.note) continue
      for (const l of e.note.links) {
        if (!l.target) continue
        const r = this.resolveLink(l, e.path)
        if (r.path === null) out.push(r)
      }
    }
    return out
  }

  /**
   * Plain-text mentions of a note's name or aliases in other notes, outside links, code and
   * frontmatter. Whole words, case-insensitive. Scans the notes' text: call it for the open note,
   * not for the whole vault.
   */
  unlinkedMentions(path: string): Mention[] {
    const p = normalize(path)
    const names = this.namesOf(p).filter((n) => n.length >= 2)
    if (names.length === 0) return []
    const re = namesRegex(names)
    const out: Mention[] = []
    for (const e of this.files.values()) {
      if (!e.note || !e.text || e.path === p) continue
      const blocked = [...e.note.skipped, ...e.note.links.map((l) => l.span)]
      for (const m of e.text.matchAll(re)) {
        const s = m.index ?? 0
        const end = s + m[0].length
        if (blocked.some(([a, b]) => s < b && end > a)) continue
        out.push({ source: e.path, span: [s, end], text: m[0], line: lineAt(e.text, s) })
      }
    }
    return out
  }

  /**
   * Known note names (and aliases) in `text` that aren't linked: what "typing a known name
   * suggests a link" needs. Longest match wins. Offsets into `text`.
   */
  linkableNames(text: string, exclude?: string): { span: [number, number]; path: string; text: string }[] {
    const parsed = parseNote(text)
    const blocked = [...parsed.skipped, ...parsed.links.map((l) => l.span)]
    const names = this.nameMap()
    const words = [...text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu)]
    const out: { span: [number, number]; path: string; text: string }[] = []
    for (let i = 0; i < words.length; i++) {
      for (let n = Math.min(6, words.length - i); n >= 1; n--) {
        const s = words[i]!.index ?? 0
        const last = words[i + n - 1]!
        const end = (last.index ?? 0) + last[0].length
        const phrase = text.slice(s, end)
        if (/\n/.test(phrase)) continue
        const hit = names.get(phrase.toLowerCase().replace(/\s+/g, ' '))
        const target = hit?.find((c) => c.path !== exclude)
        if (!target || blocked.some(([a, b]) => s < b && end > a)) continue
        out.push({ span: [s, end], path: target.path, text: phrase })
        i += n - 1
        break
      }
    }
    return out
  }

  /** Link autocomplete: notes and aliases matching `query`, best first. */
  complete(query: string, limit = 20): Completion[] {
    const q = query.trim().toLowerCase()
    const scored: { c: Completion; score: number }[] = []
    for (const [key, list] of this.nameMap()) {
      let score: number
      if (!q) score = 1
      else if (key === q) score = 4
      else if (key.startsWith(q)) score = 3
      else if (key.split(/[\s_-]+/).some((w) => w.startsWith(q))) score = 2
      else if (key.includes(q)) score = 1
      else continue
      for (const c of list) scored.push({ c, score: score - c.path.length / 10000 - (c.alias ? 0.1 : 0) })
    }
    return scored
      .sort((a, b) => b.score - a.score || a.c.label.localeCompare(b.c.label))
      .slice(0, limit)
      .map((s) => s.c)
  }

  /** Every tag with how many times it is used and where. Nested tags count only as themselves. */
  tags(): TagCount[] {
    return [...this.tagIndex.entries()]
      .map(([lc, m]) => ({
        tag: this.tagCase.get(lc) ?? lc,
        count: [...m.values()].reduce((a, b) => a + b, 0),
        paths: [...m.keys()].sort()
      }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  }

  /** Notes with `tag`; with `nested`, also its children (`#a` finds `#a/b`). */
  notesWithTag(tag: string, nested = true): string[] {
    const t = tag.replace(/^#/, '').toLowerCase()
    const out = new Set<string>()
    for (const [lc, m] of this.tagIndex) {
      if (lc === t || (nested && lc.startsWith(`${t}/`))) for (const p of m.keys()) out.add(p)
    }
    return [...out].sort()
  }

  private namesOf(p: string): string[] {
    return [linkName(p), ...(this.parsed(p)?.aliases ?? [])]
  }

  private nameMap(): Map<string, Completion[]> {
    if (this.namesCache) return this.namesCache
    const m = new Map<string, Completion[]>()
    const add = (k: string, c: Completion): void => {
      const key = k.toLowerCase().replace(/\s+/g, ' ').trim()
      if (!key) return
      const l = m.get(key)
      if (l) l.push(c)
      else m.set(key, [c])
    }
    for (const e of this.files.values()) {
      if (!e.note) continue
      const name = linkName(e.path)
      add(name, { path: e.path, label: name })
      for (const a of e.note.aliases) add(a, { path: e.path, label: a, alias: a })
    }
    this.namesCache = m
    return m
  }
}

/** Same folder first, then the shallowest path, then alphabetical. */
function pickNearest(candidates: string[], fromDir: string): string {
  return candidates.sort((a, b) => {
    const sa = dirname(a) === fromDir ? 0 : 1
    const sb = dirname(b) === fromDir ? 0 : 1
    if (sa !== sb) return sa - sb
    const da = a.split('/').length
    const db = b.split('/').length
    return da - db || a.localeCompare(b)
  })[0] as string
}

function headingMatches(n: ParsedNote, heading: string): boolean {
  // `[[note#A#B]]` names heading B under A; the last part must exist.
  const parts = heading.split('#').map(headingKey).filter(Boolean)
  const last = parts[parts.length - 1]
  if (!last) return true
  return n.headings.some((h) => headingKey(h.text) === last)
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function namesRegex(names: string[]): RegExp {
  const alts = [...new Set(names.map((n) => n.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((n) => escapeRe(n).replace(/\s+/g, '\\s+'))
  return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alts.join('|')})(?![\\p{L}\\p{N}_])`, 'giu')
}

function lineAt(text: string, i: number): string {
  const s = text.lastIndexOf('\n', i - 1) + 1
  const e = text.indexOf('\n', i)
  return text.slice(s, e < 0 ? text.length : e)
}
