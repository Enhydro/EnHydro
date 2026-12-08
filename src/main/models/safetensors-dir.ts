import fs from 'node:fs'
import path from 'node:path'
import {
  downloadIntegrityError,
  isValidJsonFile,
  isValidSafetensorsFile,
  sha256IntegrityError
} from './download-verify'

export interface SafetensorsFileEntry {
  /** Relative POSIX-style path within the model directory (e.g. "config.json" or "model-00001-of-00010.safetensors"). */
  relativePath: string
  /** Pinned byte size from the catalog manifest. */
  bytes: number
  /** Pinned lowercase/uppercase hex SHA-256 (HuggingFace LFS OID or file digest). */
  sha256: string
  /** Pinned HTTPS download URL (must be https://huggingface.co/...). */
  url: string
}

export interface SafetensorsDirManifest {
  modelId: string
  revision: string
  files: SafetensorsFileEntry[]
}

const ALLOWED_HF_ORIGINS = new Set(['https://huggingface.co'])
const SHA256_RE = /^[a-f0-9]{64}$/i

/** Resolve a manifest relativePath safely inside `rootDir`, returning null on traversal or absolute paths. */
export function safeModelChildPath(rootDir: string, relativePath: string): string | null {
  if (!relativePath || relativePath.includes('\0')) return null
  const normalized = relativePath.replace(/\\/g, '/')
  if (
    normalized.startsWith('/') ||
    /^[A-Za-z]:/.test(normalized) ||
    normalized.split('/').some((seg) => seg === '..' || seg === '.' || seg === '')
  ) {
    return null
  }
  const resolvedRoot = path.resolve(rootDir)
  const resolvedTarget = path.resolve(resolvedRoot, ...normalized.split('/'))
  const rel = path.relative(resolvedRoot, resolvedTarget)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null
  return resolvedTarget
}

/** Validate every file entry in a safetensors-dir manifest before any network request is made. */
export function validateSafetensorsManifest(manifest: SafetensorsDirManifest): string | null {
  if (!manifest.modelId || !/^[a-zA-Z0-9._-]+$/.test(manifest.modelId)) {
    return 'Invalid modelId in safetensors manifest'
  }
  if (!manifest.revision || !/^[a-f0-9]{40}$/i.test(manifest.revision)) {
    return 'Safetensors manifest must pin a 40-character Hugging Face commit SHA revision'
  }
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
    return 'Safetensors manifest has no files'
  }
  const hasConfig = manifest.files.some((f) => f.relativePath === 'config.json')
  const hasWeights = manifest.files.some((f) => /\.safetensors$/i.test(f.relativePath))
  if (!hasConfig || !hasWeights) {
    return 'Safetensors manifest must include config.json and at least one .safetensors shard'
  }
  for (const file of manifest.files) {
    if (!SHA256_RE.test(file.sha256)) {
      return `Invalid SHA-256 for ${file.relativePath}`
    }
    if (!Number.isSafeInteger(file.bytes) || file.bytes <= 0) {
      return `Invalid byte size for ${file.relativePath}`
    }
    if (!safeModelChildPath('/model-root', file.relativePath)) {
      return `Unsafe relativePath in manifest: ${file.relativePath}`
    }
    try {
      const parsed = new URL(file.url)
      if (!ALLOWED_HF_ORIGINS.has(parsed.origin)) {
        return `Disallowed download origin for ${file.relativePath}: ${parsed.origin}`
      }
    } catch {
      return `Invalid download URL for ${file.relativePath}`
    }
  }
  return null
}

/** Verify all staged files in `stagingDir` and atomically promote `stagingDir` -> `finalDir`. */
export async function verifyAndPromoteSafetensorsDir(
  manifest: SafetensorsDirManifest,
  stagingDir: string,
  finalDir: string
): Promise<string | null> {
  const manifestError = validateSafetensorsManifest(manifest)
  if (manifestError) return manifestError

  for (const file of manifest.files) {
    const target = safeModelChildPath(stagingDir, file.relativePath)
    if (!target) return `Unsafe path: ${file.relativePath}`
    if (!fs.existsSync(target)) return `Missing downloaded file: ${file.relativePath}`
    const size = fs.statSync(target).size
    const basicErr = downloadIntegrityError(file.relativePath, size, file.bytes, target)
    if (basicErr) return basicErr
    if (/\.safetensors$/i.test(file.relativePath) && !isValidSafetensorsFile(target)) {
      return `${file.relativePath}: downloaded file is not a valid safetensors shard (corrupt or truncated)`
    }
    if (/\.json$/i.test(file.relativePath) && !isValidJsonFile(target)) {
      return `${file.relativePath}: downloaded JSON metadata is invalid or truncated`
    }
    const hashErr = await sha256IntegrityError(file.relativePath, target, file.sha256)
    if (hashErr) return hashErr
  }

  fs.writeFileSync(
    path.join(stagingDir, '.extensa-verified.json'),
    `${JSON.stringify({ modelId: manifest.modelId, revision: manifest.revision, files: manifest.files.length })}\n`
  )
  fs.rmSync(finalDir, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(finalDir), { recursive: true })
  fs.renameSync(stagingDir, finalDir)
  return null
}
