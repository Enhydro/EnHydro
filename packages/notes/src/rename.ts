// Rename and move: the plan of link rewrites that keeps every link pointing at the same file. The
// plan changes only the target part of each link (`[[old|alias]]` → `[[new|alias]]`); headings,
// block refs, aliases and every other byte stay as they were.
import type { LinkIndex } from './link-index'
import type { ParsedLink } from './parse'
import { basename, dirname, encodeLinkPath, isNote, linkName, normalize, relative, join } from './paths'

export interface Move {
  from: string
  to: string
}

export interface TextChange {
  /** [start, end) in the file's current text. */
  span: [number, number]
  text: string
}

export interface FileEdit {
  /** The file's path BEFORE the moves. Apply the edits, then move the files. */
  path: string
  changes: TextChange[]
}

export interface RenamePlan {
  moves: Move[]
  edits: FileEdit[]
  /** How many links the plan rewrites. */
  linkCount: number
}

/** Apply non-overlapping changes to a text. Pure. */
export function applyTextChanges(text: string, changes: TextChange[]): string {
  let out = text
  for (const c of [...changes].sort((a, b) => b.span[0] - a.span[0])) {
    out = out.slice(0, c.span[0]) + c.text + out.slice(c.span[1])
  }
  return out
}

/**
 * Expand a folder move into one move per file inside it. A file move passes through unchanged.
 */
export function expandMoves(index: LinkIndex, moves: Move[]): Move[] {
  const out: Move[] = []
  for (const m of moves) {
    const from = normalize(m.from)
    const to = normalize(m.to)
    if (index.has(from)) {
      out.push({ from, to })
      continue
    }
    for (const p of index.paths()) {
      if (p.startsWith(`${from}/`)) out.push({ from: p, to: to + p.slice(from.length) })
    }
  }
  return out
}

/**
 * Plan the link rewrites for moving or renaming files or folders. Pure: reads the index, changes
 * nothing. The host applies `edits` to the files (each against its current text), then moves them,
 * then updates the index.
 */
export function planRename(index: LinkIndex, movesIn: Move[]): RenamePlan {
  const moves = expandMoves(index, movesIn)
  const moved = new Map(moves.map((m) => [m.from, m.to]))
  const newPathOf = (p: string): string => moved.get(p) ?? p
  // Names in the vault after the moves, to decide whether a bare name is still unique.
  const nameCount = new Map<string, number>()
  for (const p of index.paths()) {
    const k = linkName(newPathOf(p)).toLowerCase()
    nameCount.set(k, (nameCount.get(k) ?? 0) + 1)
  }

  const edits = new Map<string, TextChange[]>()
  let linkCount = 0
  const add = (path: string, c: TextChange): void => {
    const list = edits.get(path) ?? []
    if (!list.some((x) => x.span[0] === c.span[0])) {
      list.push(c)
      linkCount++
    }
    edits.set(path, list)
  }

  // 1. Links into a moved file, from anywhere.
  for (const m of moves) {
    for (const r of index.backlinks(m.from)) {
      const src = r.source
      const text = rewriteTarget(r.link, m.to, newPathOf(src), nameCount)
      if (text !== null) add(src, { span: r.link.targetSpan, text })
    }
  }
  // 2. Relative Markdown links out of a moved note: their base folder changed.
  for (const m of moves) {
    if (!isNote(m.from) || dirname(m.from) === dirname(m.to)) continue
    for (const r of index.outgoing(m.from)) {
      if (r.link.kind !== 'markdown' || r.path === null || !r.link.target) continue
      const text = rewriteTarget(r.link, newPathOf(r.path), m.to, nameCount)
      if (text !== null) add(m.from, { span: r.link.targetSpan, text })
    }
  }

  return {
    moves,
    edits: [...edits.entries()].map(([path, changes]) => ({
      path,
      changes: changes.sort((a, b) => a.span[0] - b.span[0])
    })),
    linkCount
  }
}

/** The new target text for a link to `newTarget`, written from a note at `newSource`. Null when unchanged. */
function rewriteTarget(
  link: ParsedLink,
  newTarget: string,
  newSource: string,
  nameCount: Map<string, number>
): string | null {
  const old = link.target
  if (!old) return null
  let next: string
  if (link.kind === 'markdown') {
    const keepExt = isNote(old) || !isNote(newTarget)
    let rel = old.startsWith('/') ? newTarget : relative(dirname(newSource), newTarget)
    if (!keepExt && isNote(rel)) rel = rel.slice(0, -3)
    if (old.startsWith('./') && !rel.startsWith('.')) rel = `./${rel}`
    next = link.encoding === 'angle' ? rel : encodeLinkPath(rel)
    // Keep a link that already resolves the same way unchanged (e.g. a vault-absolute one).
    if (normalize(join(dirname(newSource), old)) === newTarget && !old.startsWith('/')) return null
  } else {
    const hadExt = /\.md$/i.test(old)
    const name = linkName(newTarget)
    const unique = (nameCount.get(name.toLowerCase()) ?? 0) <= 1
    if (!old.includes('/') && unique) {
      next = isNote(newTarget) ? (hadExt ? basename(newTarget) : name) : basename(newTarget)
    } else {
      next = isNote(newTarget) && !hadExt ? newTarget.slice(0, -3) : newTarget
    }
  }
  return next === old ? null : next
}
