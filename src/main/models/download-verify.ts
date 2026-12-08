// Integrity gate run before a finished download is promoted from `<file>.part` to
// its final name (and recorded as installed). Isolated + testable so the check that
// keeps a broken model off disk isn't buried in the download I/O.
//
// D2: the download loop renamed .part -> final with NO verification. A server that
// closed the connection early (flaky CDN / HF mirror), or any short read, left a
// TRUNCATED file that was marked installed + activatable — then llama-server died
// on load with a blank "Chat model Down" (the exact class CLAUDE.md warns about).
import fs from 'fs'
import crypto from 'crypto'
import { isValidGgufFile } from './gguf'

/** Reason a just-downloaded file must NOT be promoted to installed, or null if it
 *  passes. Checks the byte count (when the server reported a length) and, for a
 *  GGUF, the magic header + minimum size. */
export function downloadIntegrityError(
  name: string,
  written: number,
  total: number,
  partPath: string
): string | null {
  if (total > 0 && written < total) {
    return `${name}: incomplete download (${written}/${total} bytes) — the connection closed early`
  }
  if (/\.gguf$/i.test(name) && !isValidGgufFile(partPath, fs)) {
    return `${name}: downloaded file is not a valid GGUF (corrupt or truncated)`
  }
  if (/\.safetensors$/i.test(name) && !isValidSafetensorsFile(partPath)) {
    return `${name}: downloaded file is not a valid safetensors shard (corrupt or truncated)`
  }
  return null
}

const MAX_SAFETENSORS_HEADER_BYTES = 100 * 1024 * 1024

/** Verify the 8-byte little-endian header length and JSON header of a .safetensors file. */
export function isValidSafetensorsFile(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath)
    if (stat.size < 10) return false
    const fd = fs.openSync(filePath, 'r')
    try {
      const lenBuf = Buffer.alloc(8)
      if (fs.readSync(fd, lenBuf, 0, 8, 0) !== 8) return false
      const headerLenBig = lenBuf.readBigUInt64LE(0)
      if (headerLenBig < 2n || headerLenBig > BigInt(MAX_SAFETENSORS_HEADER_BYTES)) return false
      const headerLen = Number(headerLenBig)
      if (8 + headerLen > stat.size) return false
      const headerBuf = Buffer.alloc(headerLen)
      if (fs.readSync(fd, headerBuf, 0, headerLen, 8) !== headerLen) return false
      const parsed: unknown = JSON.parse(headerBuf.toString('utf8'))
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    } finally {
      fs.closeSync(fd)
    }
  } catch {
    return false
  }
}

/** Verify a downloaded JSON file parses cleanly. */
export function isValidJsonFile(filePath: string): boolean {
  try {
    JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return true
  } catch {
    return false
  }
}

/** Stream a file through SHA-256 and return the lowercase hex digest. */
export async function sha256File(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(path)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/** Content-integrity check: when an expected SHA-256 is known (e.g. HuggingFace's
 *  lfs oid), verify the downloaded bytes match it — catches silent corruption a
 *  byte-count + magic-header check can't (a mirror serving the right length of the
 *  wrong/garbled bytes). Returns null when no hash is known (skip) or it matches;
 *  an error string on mismatch. Case-insensitive compare. */
export async function sha256IntegrityError(
  name: string,
  partPath: string,
  expectedSha256: string | undefined
): Promise<string | null> {
  if (!expectedSha256) {
    return null // no known hash → nothing to verify against
  }
  let actual: string
  try {
    actual = await sha256File(partPath)
  } catch (e) {
    return `${name}: could not read the file to verify its checksum (${(e as Error).message})`
  }
  if (actual.toLowerCase() !== expectedSha256.toLowerCase()) {
    return `${name}: checksum mismatch — the download is corrupt (expected ${expectedSha256.slice(0, 12)}…, got ${actual.slice(0, 12)}…)`
  }
  return null
}
