import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pumpToFile } from '../models/download-pump'
import { isValidGgufFile } from '../models/gguf'
import { modelsDir } from '../runtime-env'

export interface TextLoraInfo {
  id: string
  name: string
  filename: string
  path: string
  sizeBytes: number
}

export interface TextLoraDownloadProgress {
  filename: string
  bytesDownloaded: number
  totalBytes: number
  progress: number
  done: boolean
  error?: string
}

export function textLoraDir(): string {
  return path.join(modelsDir(), 'text-loras')
}

export function ensureTextLoraDir(): string {
  const dir = textLoraDir()
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function sanitizeFilename(name: string): string {
  const base = path.basename(name.trim()).replace(/[^a-zA-Z0-9._-]/g, '_')
  if (!base || base === '.' || base === '..') {
    throw new Error('Invalid LoRA filename.')
  }
  return base.toLowerCase().endsWith('.gguf') ? base : `${base}.gguf`
}

export function listTextLoras(): TextLoraInfo[] {
  const dir = textLoraDir()
  if (!fs.existsSync(dir)) return []
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const out: TextLoraInfo[] = []
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.gguf')) continue
    const full = path.join(dir, entry.name)
    if (!isValidGgufFile(full, fs)) continue
    try {
      const stat = fs.statSync(full)
      out.push({
        id: entry.name,
        name: entry.name.replace(/\.gguf$/i, ''),
        filename: entry.name,
        path: full,
        sizeBytes: stat.size
      })
    } catch {
      // skip unreadable entry
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export function resolveTextLoraPath(ref: string): string | null {
  const raw = ref.trim()
  if (!raw || raw.includes('\0')) return null

  if (path.isAbsolute(raw)) {
    return raw.toLowerCase().endsWith('.gguf') && isValidGgufFile(raw, fs) ? raw : null
  }

  if (raw.split(/[\\/]/).some((part) => part === '..')) return null
  const candidate = path.join(textLoraDir(), path.basename(raw))
  return isValidGgufFile(candidate, fs) ? candidate : null
}

export function importTextLoraFile(sourcePath: string): TextLoraInfo {
  const resolved = path.resolve(sourcePath)
  if (!resolved.toLowerCase().endsWith('.gguf')) {
    throw new Error('Text LoRA must be a .gguf file.')
  }
  if (!isValidGgufFile(resolved, fs)) {
    throw new Error('Selected file is not a valid GGUF LoRA adapter.')
  }
  const dir = ensureTextLoraDir()
  const baseFilename = sanitizeFilename(path.basename(resolved))
  let filename = baseFilename
  let dest = path.join(dir, filename)
  if (path.resolve(dest) !== resolved) {
    if (fs.existsSync(dest)) {
      const stem = baseFilename.replace(/\.gguf$/i, '')
      let counter = 1
      do {
        filename = `${stem}-${counter}.gguf`
        dest = path.join(dir, filename)
        counter += 1
      } while (fs.existsSync(dest))
    }
    fs.copyFileSync(resolved, dest)
  }
  const stat = fs.statSync(dest)
  return {
    id: filename,
    name: filename.replace(/\.gguf$/i, ''),
    filename,
    path: dest,
    sizeBytes: stat.size
  }
}

export function deleteTextLora(filename: string): boolean {
  const clean = path.basename(filename.trim())
  if (!clean || clean === '.' || clean === '..') return false
  const target = path.join(textLoraDir(), clean)
  if (!fs.existsSync(target)) return false
  fs.unlinkSync(target)
  return true
}

function parseHfRepoInput(input: string): { repo?: string; directUrl?: string } {
  const trimmed = input.trim()
  if (!trimmed) throw new Error('Enter a Hugging Face repo or .gguf URL.')
  if (/^https?:\/\//i.test(trimmed)) {
    const parsed = new URL(trimmed)
    if (
      (parsed.hostname === 'huggingface.co' || parsed.hostname === 'www.huggingface.co') &&
      !parsed.pathname.toLowerCase().endsWith('.gguf')
    ) {
      const parts = parsed.pathname.split('/').filter(Boolean)
      if (parts.length >= 2) {
        return { repo: `${parts[0]}/${parts[1]}` }
      }
    }
    return { directUrl: trimmed }
  }
  let start = 0
  let end = trimmed.length
  while (start < end && trimmed[start] === '/') start++
  while (end > start && trimmed[end - 1] === '/') end--
  const cleanRepo = trimmed.slice(start, end)
  if (/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(cleanRepo)) {
    return { repo: cleanRepo }
  }
  throw new Error('Enter a Hugging Face repo (owner/name) or a direct .gguf URL.')
}

async function resolveDownloadUrl(
  input: string,
  preferredFilename?: string
): Promise<{ url: string; filename: string }> {
  const parsed = parseHfRepoInput(input)
  if (parsed.directUrl) {
    const urlObj = new URL(parsed.directUrl)
    const rawName = preferredFilename || path.basename(urlObj.pathname)
    return { url: parsed.directUrl, filename: sanitizeFilename(rawName) }
  }

  const repo = parsed.repo!
  const apiUrl = `https://huggingface.co/api/models/${repo}`
  const metaRes = await fetch(apiUrl, {
    headers: { 'User-Agent': 'EnHydro-LoRA/1.0' }
  })
  if (!metaRes.ok) {
    throw new Error(`Could not inspect Hugging Face repo ${repo} (HTTP ${metaRes.status}).`)
  }
  const meta = (await metaRes.json()) as { siblings?: Array<{ rfilename?: string }> }
  const ggufs = (meta.siblings ?? [])
    .map((s) => s.rfilename ?? '')
    .filter((f) => f.toLowerCase().endsWith('.gguf'))
  if (ggufs.length === 0) {
    throw new Error(`No .gguf LoRA files found in ${repo}.`)
  }
  const chosen =
    (preferredFilename && ggufs.find((f) => path.basename(f) === preferredFilename)) || ggufs[0]!
  return {
    url: `https://huggingface.co/${repo}/resolve/main/${chosen}`,
    filename: sanitizeFilename(path.basename(chosen))
  }
}

export async function downloadTextLoraFromUrl(
  urlOrRepo: string,
  preferredFilename?: string,
  onProgress?: (progress: TextLoraDownloadProgress) => void
): Promise<TextLoraInfo> {
  const { url, filename } = await resolveDownloadUrl(urlOrRepo, preferredFilename)
  const dir = ensureTextLoraDir()
  const dest = path.join(dir, filename)
  const part = `${dest}.${crypto.randomUUID()}.part`

  let bytesDownloaded = 0
  let totalBytes = 0

  try {
    const response = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'EnHydro-LoRA/1.0' }
    })
    if (!response.ok || !response.body) {
      throw new Error(`LoRA download failed (HTTP ${response.status}).`)
    }
    const len = Number(response.headers.get('content-length') ?? 0)
    if (Number.isFinite(len) && len > 0) totalBytes = len

    const out = fs.createWriteStream(part)
    const reader = Readable.toWeb(Readable.fromWeb(response.body as never))
    const byteReader = (reader as ReadableStream<Uint8Array>).getReader()
    let lastEmit = 0

    await pumpToFile(byteReader, out, (n) => {
      bytesDownloaded += n
      const now = Date.now()
      if (now - lastEmit >= 150) {
        lastEmit = now
        onProgress?.({
          filename,
          bytesDownloaded,
          totalBytes,
          progress: totalBytes > 0 ? Math.min(100, Math.round((bytesDownloaded / totalBytes) * 100)) : 0,
          done: false
        })
      }
    })

    if (!isValidGgufFile(part, fs)) {
      throw new Error('Downloaded file is not a valid GGUF LoRA adapter.')
    }

    fs.renameSync(part, dest)
    const stat = fs.statSync(dest)
    onProgress?.({
      filename,
      bytesDownloaded: stat.size,
      totalBytes: stat.size,
      progress: 100,
      done: true
    })

    return {
      id: filename,
      name: filename.replace(/\.gguf$/i, ''),
      filename,
      path: dest,
      sizeBytes: stat.size
    }
  } catch (err) {
    try {
      if (fs.existsSync(part)) fs.unlinkSync(part)
    } catch {
      // ignore cleanup failure
    }
    const msg = err instanceof Error ? err.message : String(err)
    onProgress?.({
      filename,
      bytesDownloaded,
      totalBytes,
      progress: 0,
      done: true,
      error: msg
    })
    throw err
  }
}
