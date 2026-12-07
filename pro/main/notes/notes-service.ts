import fs from 'node:fs'
import path from 'node:path'
import { LinkIndex, buildGraph, excerptOf, parseNote, titleOf } from '@offgrid/notes'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, setProKv } from '../crm/schema'
import {
  NOTES_DIR_KEY,
  getNotesRootDir,
  listMarkdownFiles,
  safeNotePath
} from './notes-vault'

export interface NoteSummary {
  path: string
  title: string
  excerpt: string
  tags: string[]
  updatedAt: number
}

export function registerNotesService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  const getRootDir = (): string => getNotesRootDir(api)

  api.registerIpcHandler('notes:vault-dir:get', () => getRootDir())

  api.registerIpcHandler('notes:vault-dir:set', (_e, dir: unknown) => {
    const str = String(dir ?? '').trim()
    if (!str) return getRootDir()
    fs.mkdirSync(str, { recursive: true })
    setProKv(api, NOTES_DIR_KEY, str)
    return str
  })

  api.registerIpcHandler('notes:list', (): NoteSummary[] => {
    const root = getRootDir()
    const files = listMarkdownFiles(root)
    return files
      .map((relPath) => {
        const full = safeNotePath(root, relPath)
        const stat = fs.statSync(full)
        const content = fs.readFileSync(full, 'utf8')
        const parsed = parseNote(content)
        const title = titleOf(content)
        return {
          path: relPath,
          title,
          excerpt: excerptOf(content, title),
          tags: parsed.tags.map((t) => t.tag),
          updatedAt: stat.mtimeMs
        }
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  })

  api.registerIpcHandler('notes:read', (_e, relPath: unknown) => {
    const root = getRootDir()
    const clean = String(relPath ?? '')
    const full = safeNotePath(root, clean)
    if (!fs.existsSync(full)) return null
    const content = fs.readFileSync(full, 'utf8')
    const stat = fs.statSync(full)
    return {
      path: clean,
      title: titleOf(content),
      content,
      updatedAt: stat.mtimeMs
    }
  })

  api.registerIpcHandler('notes:save', (_e, relPath: unknown, content: unknown) => {
    const root = getRootDir()
    let clean = String(relPath ?? '').trim()
    if (!clean) throw new Error('Note path is required.')
    if (!clean.toLowerCase().endsWith('.md')) clean = `${clean}.md`
    const full = safeNotePath(root, clean)
    fs.mkdirSync(path.dirname(full), { recursive: true })
    fs.writeFileSync(full, String(content ?? ''), 'utf8')
    return { ok: true, path: clean }
  })

  api.registerIpcHandler('notes:delete', (_e, relPath: unknown) => {
    const root = getRootDir()
    const full = safeNotePath(root, String(relPath ?? ''))
    if (fs.existsSync(full)) fs.unlinkSync(full)
    return { ok: true }
  })

  api.registerIpcHandler('notes:graph', () => {
    const root = getRootDir()
    const files = listMarkdownFiles(root)
    const index = new LinkIndex()
    for (const relPath of files) {
      const content = fs.readFileSync(safeNotePath(root, relPath), 'utf8')
      index.set(relPath, content)
    }
    return buildGraph(index)
  })
}
