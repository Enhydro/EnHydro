import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { validateArchiveEntries, verifyExtensaBinaryIntegrity } from '../extensa-pack'

const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('validateArchiveEntries', () => {
  it('accepts safe relative tar entries', () => {
    expect(
      validateArchiveEntries(
        ['bin/', 'bin/extensa.exe', 'LICENSE'],
        ['drwxr-xr-x 0/0 0 2026-12-08 00:00 bin/', '-rwxr-xr-x 0/0 123 2026-12-08 00:00 bin/extensa.exe']
      )
    ).toBeNull()
  })

  it('rejects Zip-Slip traversal, absolute paths, and symlinks/hardlinks even in verbose tar output', () => {
    expect(validateArchiveEntries(['bin/../../evil.dll'])).toMatch(/unsafe path/i)
    expect(
      validateArchiveEntries(
        ['/etc/passwd'],
        ['-rw-r--r-- root/root 100 2026-12-08 00:00 /etc/passwd']
      )
    ).toMatch(/unsafe path/i)
    expect(validateArchiveEntries(['C:\\Windows\\System32\\cmd.exe'])).toMatch(/unsafe path/i)
    expect(
      validateArchiveEntries(
        ['bin/extensa'],
        ['lrwxrwxrwx 0/0 0 2026-12-08 00:00 bin/extensa -> /bin/sh']
      )
    ).toMatch(/disallowed link/i)
  })
})

describe('verifyExtensaBinaryIntegrity', () => {
  it('returns true only when binary.sha256 matches the executable bytes', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extensa-pack-test-'))
    tempDirs.push(root)
    const bin = path.join(root, 'bin')
    fs.mkdirSync(bin, { recursive: true })
    const exe = path.join(bin, 'extensa.exe')
    const payload = Buffer.from('extensa-binary-payload')
    fs.writeFileSync(exe, payload)
    const digest = createHash('sha256').update(payload).digest('hex')
    fs.writeFileSync(path.join(root, 'binary.sha256'), `${digest}\n`)

    expect(await verifyExtensaBinaryIntegrity(exe)).toBe(true)

    fs.writeFileSync(exe, Buffer.from('tampered-payload'))
    expect(await verifyExtensaBinaryIntegrity(exe)).toBe(false)
  })
})
