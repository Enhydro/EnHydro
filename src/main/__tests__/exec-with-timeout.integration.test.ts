import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const RUNNER = path.resolve(import.meta.dirname, '../../../scripts/exec-with-timeout.mjs')

describe('bounded native command runner', () => {
  it('returns the child exit code when it completes', () => {
    const result = spawnSync(process.execPath, [RUNNER, '10000', process.execPath, '-e', ''], {
      encoding: 'utf8'
    })
    expect(result.status, result.stderr).toBe(0)
  })

  it('terminates a native command that exceeds its deadline', () => {
    const result = spawnSync(
      process.execPath,
      [RUNNER, '50', process.execPath, '-e', 'setTimeout(() => {}, 5000)'],
      {
        encoding: 'utf8',
        timeout: 2_000,
        killSignal: 'SIGKILL'
      }
    )
    expect(result.status).toBe(124)
    expect(result.stderr).toContain(`${process.execPath} exceeded 50ms`)
  })
})
