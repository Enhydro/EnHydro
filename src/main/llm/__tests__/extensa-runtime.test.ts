import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildExtensaLaunchArgs,
  classifyExtensaError,
  EXTENSA_IDLE_SLEEP_SEC,
  EXTENSA_WAKE_ALLOWANCE_MS,
  extensaMayBeAsleep,
  parseExtensaHealthResponse,
  timeoutWithWakeAllowance,
  writeExtensaApiKeyFile
} from '../extensa-runtime'

const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('extensa-runtime', () => {
  it('builds loopback-bound argv with api-key-file, ctx clamping, and optional dflash/buffered-ple', () => {
    const args = buildExtensaLaunchArgs({
      modelDir: '/models/qwen4',
      drafterDir: '/models/dflash2',
      port: 8087,
      ctx: 200000,
      idleSleepSec: 300,
      apiKeyFile: '/tmp/extensa.key',
      modelName: 'extensa-qwen4',
      bufferedPle: true
    })

    expect(args).toContain('serve')
    expect(args).toContain('--dflash')
    expect(args).toContain('--host')
    expect(args[args.indexOf('--host') + 1]).toBe('127.0.0.1')
    expect(args[args.indexOf('--ctx') + 1]).toBe('131072')
    expect(args).toContain('--api-key-file')
    expect(args).toContain('--buffered-ple')
  })

  it('writes a 64-char random hex token to the API key file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'extensa-key-test-'))
    tempDirs.push(dir)
    const keyPath = path.join(dir, 'extensa-api.key')
    const token = writeExtensaApiKeyFile(keyPath)
    expect(token).toMatch(/^[a-f0-9]{64}$/)
    expect(fs.readFileSync(keyPath, 'utf8').trim()).toBe(token)
  })

  it('parses sleeping health state and classifies O_DIRECT/OOM errors', () => {
    expect(parseExtensaHealthResponse(200, '{"sleeping":true}')).toEqual({
      ok: true,
      sleeping: true
    })
    expect(parseExtensaHealthResponse(503, '')).toEqual({ ok: false, sleeping: false })

    expect(classifyExtensaError('pread failed with EINVAL on O_DIRECT')).toMatchObject({
      code: 'o-direct-unsupported',
      suggestBufferedPle: true
    })
    expect(classifyExtensaError('cudaErrorMemoryAllocation: out of memory')).toMatchObject({
      code: 'cuda-oom',
      suggestBufferedPle: false
    })
  })
})

describe('timeoutWithWakeAllowance', () => {
  it('adds the wake allowance only when the server is asleep', () => {
    expect(timeoutWithWakeAllowance(60_000, true)).toBe(60_000 + EXTENSA_WAKE_ALLOWANCE_MS)
    expect(timeoutWithWakeAllowance(60_000, false)).toBe(60_000)
  })

  it('leaves a request with no timeout without one', () => {
    expect(timeoutWithWakeAllowance(undefined, true)).toBeUndefined()
  })
})

describe('extensaMayBeAsleep', () => {
  const now = 1_000_000_000

  it('treats a server that was never used as possibly asleep', () => {
    expect(extensaMayBeAsleep(null, now)).toBe(true)
  })

  it('knows a server used a moment ago cannot have slept', () => {
    expect(extensaMayBeAsleep(now - 10_000, now)).toBe(false)
  })

  it('probes again before the idle-sleep time has fully passed', () => {
    const idleMs = EXTENSA_IDLE_SLEEP_SEC * 1000
    expect(extensaMayBeAsleep(now - idleMs, now)).toBe(true)
    expect(extensaMayBeAsleep(now - (idleMs - 30_000), now)).toBe(true)
  })
})
