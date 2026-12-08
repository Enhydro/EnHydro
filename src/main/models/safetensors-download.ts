import fs from 'node:fs'
import path from 'node:path'
import { pumpToFile } from './download-pump'
import {
  downloadIntegrityError,
  isValidJsonFile,
  isValidSafetensorsFile,
  sha256IntegrityError
} from './download-verify'
import {
  safeModelChildPath,
  validateSafetensorsManifest,
  verifyAndPromoteSafetensorsDir,
  type SafetensorsDirManifest
} from './safetensors-dir'

const STALL_MS = 60_000
const SPACE_MARGIN_BYTES = 1024 ** 3

export interface SafetensorsDownloadProgress {
  downloadedBytes: number
  totalBytes: number
  currentFile: string
  completedFiles: number
  totalFiles: number
}

function freeBytes(dir: string): number | null {
  try {
    let current = dir
    while (!fs.existsSync(current) && path.dirname(current) !== current) {
      current = path.dirname(current)
    }
    const stat = fs.statfsSync(current)
    return Number(stat.bavail) * Number(stat.bsize)
  } catch {
    return null
  }
}

async function readWithStall<T>(read: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      read,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Download stalled. Retry to resume.')), STALL_MS)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Download, verify (bytes + SHA-256 + header/JSON), and atomically promote a pinned
 * `safetensors-dir` manifest into `<modelsDir>/<manifest.modelId>`.
 */
export async function downloadSafetensorsDir(
  manifest: SafetensorsDirManifest,
  modelsDir: string,
  onProgress: (progress: SafetensorsDownloadProgress) => void,
  signal: AbortSignal
): Promise<void> {
  const manifestError = validateSafetensorsManifest(manifest)
  if (manifestError) throw new Error(manifestError)

  const stagingDir = path.join(modelsDir, '.staging', manifest.modelId)
  const finalDir = path.join(modelsDir, manifest.modelId)
  fs.mkdirSync(stagingDir, { recursive: true })

  const totalBytes = manifest.files.reduce((sum, f) => sum + f.bytes, 0)
  let alreadyDoneBytes = 0
  for (const file of manifest.files) {
    const target = safeModelChildPath(stagingDir, file.relativePath)!
    if (fs.existsSync(target)) {
      alreadyDoneBytes += fs.statSync(target).size
    } else if (fs.existsSync(`${target}.part`)) {
      alreadyDoneBytes += Math.min(fs.statSync(`${target}.part`).size, file.bytes)
    }
  }

  const free = freeBytes(modelsDir)
  const remaining = Math.max(0, totalBytes - alreadyDoneBytes) + SPACE_MARGIN_BYTES
  if (free !== null && free < remaining) {
    const gb = (b: number): string => (b / 1024 ** 3).toFixed(1)
    throw new Error(`Needs ${gb(remaining)} GB free on this drive; it has ${gb(free)} GB.`)
  }

  let completedBytes = 0
  for (let i = 0; i < manifest.files.length; i++) {
    signal.throwIfAborted()
    const file = manifest.files[i]!
    const target = safeModelChildPath(stagingDir, file.relativePath)
    if (!target) throw new Error(`Unsafe path: ${file.relativePath}`)
    fs.mkdirSync(path.dirname(target), { recursive: true })

    if (fs.existsSync(target) && fs.statSync(target).size === file.bytes) {
      const hashErr = await sha256IntegrityError(file.relativePath, target, file.sha256)
      if (!hashErr) {
        completedBytes += file.bytes
        onProgress({
          downloadedBytes: completedBytes,
          totalBytes,
          currentFile: file.relativePath,
          completedFiles: i + 1,
          totalFiles: manifest.files.length
        })
        continue
      }
      fs.rmSync(target, { force: true })
    }

    const partPath = `${target}.part`
    let existing = fs.existsSync(partPath) ? fs.statSync(partPath).size : 0
    if (existing > file.bytes) {
      fs.rmSync(partPath, { force: true })
      existing = 0
    }

    if (existing < file.bytes) {
      let response = await fetch(file.url, {
        signal,
        headers: existing > 0 ? { Range: `bytes=${existing}-` } : undefined
      })
      if (response.status === 416) {
        await response.body?.cancel()
        fs.rmSync(partPath, { force: true })
        existing = 0
        response = await fetch(file.url, { signal })
      }
      if (!response.ok || !response.body) {
        throw new Error(`Failed to download ${file.relativePath} (HTTP ${response.status})`)
      }
      const append = existing > 0 && response.status === 206
      if (!append && existing > 0) existing = 0

      let fileBytes = existing
      let lastReport = Date.now()
      const reader = response.body.getReader()
      try {
        await pumpToFile(
          {
            async read() {
              signal.throwIfAborted()
              return await readWithStall(reader.read())
            }
          },
          fs.createWriteStream(partPath, { flags: append ? 'a' : 'w' }),
          (chunkBytes) => {
            if (fileBytes + chunkBytes > file.bytes) {
              throw new Error(`${file.relativePath}: download exceeded expected size`)
            }
            fileBytes += chunkBytes
            const now = Date.now()
            if (now - lastReport >= 250 || fileBytes === file.bytes) {
              onProgress({
                downloadedBytes: completedBytes + fileBytes,
                totalBytes,
                currentFile: file.relativePath,
                completedFiles: i,
                totalFiles: manifest.files.length
              })
              lastReport = now
            }
          }
        )
      } finally {
        void reader.cancel().catch(() => {})
      }
    }

    const written = fs.existsSync(partPath) ? fs.statSync(partPath).size : 0
    const basicErr = downloadIntegrityError(file.relativePath, written, file.bytes, partPath)
    if (basicErr) {
      fs.rmSync(partPath, { force: true })
      throw new Error(basicErr)
    }
    if (/\.safetensors$/i.test(file.relativePath) && !isValidSafetensorsFile(partPath)) {
      fs.rmSync(partPath, { force: true })
      throw new Error(`${file.relativePath}: downloaded file is not a valid safetensors shard (corrupt or truncated)`)
    }
    if (/\.json$/i.test(file.relativePath) && !isValidJsonFile(partPath)) {
      fs.rmSync(partPath, { force: true })
      throw new Error(`${file.relativePath}: invalid JSON metadata`)
    }
    const hashErr = await sha256IntegrityError(file.relativePath, partPath, file.sha256)
    if (hashErr) {
      fs.rmSync(partPath, { force: true })
      throw new Error(hashErr)
    }

    fs.renameSync(partPath, target)
    completedBytes += file.bytes
    onProgress({
      downloadedBytes: completedBytes,
      totalBytes,
      currentFile: file.relativePath,
      completedFiles: i + 1,
      totalFiles: manifest.files.length
    })
  }

  const promoteErr = await verifyAndPromoteSafetensorsDir(manifest, stagingDir, finalDir)
  if (promoteErr) throw new Error(promoteErr)
}
