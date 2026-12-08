import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { excerptOf, titleOf } from '@offgrid/notes'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { getProKv } from '../crm/schema'

export const NOTES_DIR_KEY = 'notes:vault_dir'

export function listMarkdownFiles(rootDir: string, currentDir = rootDir): string[] {
  if (!fs.existsSync(currentDir)) return []
  const out: string[] = []
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(currentDir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listMarkdownFiles(rootDir, full))
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      out.push(path.relative(rootDir, full).split(path.sep).join('/'))
    }
  }
  return out
}

export function safeNotePath(rootDir: string, relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '')
  const rootResolved = path.resolve(rootDir)
  const resolved = path.resolve(rootResolved, normalized)
  if (resolved !== rootResolved && !resolved.startsWith(`${rootResolved}${path.sep}`)) {
    throw new Error('Note path escapes vault directory.')
  }
  const realRoot = fs.existsSync(rootResolved) ? fs.realpathSync(rootResolved) : rootResolved
  let cursor = resolved
  while (cursor !== rootResolved) {
    try {
      const st = fs.lstatSync(cursor)
      if (st.isSymbolicLink() && !fs.existsSync(cursor)) {
        throw new Error('Note path escapes vault directory via dangling symlink.')
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
    }
    const parent = path.dirname(cursor)
    if (parent === cursor) break
    cursor = parent
  }
  let ancestor = resolved
  while (!fs.existsSync(ancestor)) {
    const parent = path.dirname(ancestor)
    if (parent === ancestor) break
    ancestor = parent
  }
  if (fs.existsSync(ancestor)) {
    const realAncestor = fs.realpathSync(ancestor)
    if (realAncestor !== realRoot && !realAncestor.startsWith(`${realRoot}${path.sep}`)) {
      throw new Error('Note path escapes vault directory via symlink.')
    }
  }
  return resolved
}

export function getNotesRootDir(api: Pick<ProMainApi, 'getDB'>): string {
  const custom = getProKv<string>(api as ProMainApi, NOTES_DIR_KEY, '')
  const dir = custom && fs.existsSync(custom) ? custom : path.join(app.getPath('userData'), 'notes')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export interface NoteSearchMatch {
  path: string
  title: string
  excerpt: string
}

export function searchNotesInVault(
  api: Pick<ProMainApi, 'getDB'>,
  query: string,
  limit = 10
): NoteSearchMatch[] {
  const rootDir = getNotesRootDir(api)
  const q = query.trim().toLowerCase()
  const files = listMarkdownFiles(rootDir)
  const matches: NoteSearchMatch[] = []
  for (const rel of files) {
    const raw = fs.readFileSync(safeNotePath(rootDir, rel), 'utf8')
    const title = titleOf(raw)
    if (!q || rel.toLowerCase().includes(q) || title.toLowerCase().includes(q) || raw.toLowerCase().includes(q)) {
      matches.push({ path: rel, title, excerpt: excerptOf(raw, title, 160) })
      if (matches.length >= limit) break
    }
  }
  return matches
}

export function readNoteInVault(
  api: Pick<ProMainApi, 'getDB'>,
  relOrTitle: string
): { path: string; content: string } {
  const rootDir = getNotesRootDir(api)
  const trimmed = relOrTitle.trim()
  if (!trimmed) throw new Error('Provide a note path or title.')
  const files = listMarkdownFiles(rootDir)
  const direct = trimmed.endsWith('.md') ? trimmed : `${trimmed}.md`
  const matched =
    files.find((file) => file.toLowerCase() === trimmed.toLowerCase()) ??
    files.find((file) => file.toLowerCase() === direct.toLowerCase()) ??
    files.find((file) => {
      const raw = fs.readFileSync(safeNotePath(rootDir, file), 'utf8')
      return titleOf(raw).toLowerCase() === trimmed.toLowerCase()
    })
  if (!matched) throw new Error(`Note not found: ${trimmed}`)
  return {
    path: matched,
    content: fs.readFileSync(safeNotePath(rootDir, matched), 'utf8')
  }
}

export function appendNoteInVault(
  api: Pick<ProMainApi, 'getDB'>,
  relPath: string,
  addition: string
): { path: string } {
  const rootDir = getNotesRootDir(api)
  const trimmedPath = relPath.trim()
  if (!trimmedPath) throw new Error('Provide a note path.')
  const normalized = trimmedPath.toLowerCase().endsWith('.md') ? trimmedPath : `${trimmedPath}.md`
  const full = safeNotePath(rootDir, normalized)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  // Re-verify immediately before reading/writing to narrow any concurrent symlink swap.
  const verified = safeNotePath(rootDir, normalized)
  const existing = fs.existsSync(verified) ? fs.readFileSync(verified, 'utf8') : ''
  const separator = existing && !existing.endsWith('\n') ? '\n\n' : existing ? '\n' : ''
  fs.writeFileSync(verified, `${existing}${separator}${addition.trim()}\n`, 'utf8')
  return { path: path.relative(rootDir, verified).split(path.sep).join('/') }
}
