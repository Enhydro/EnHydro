import { describe, expect, it } from 'vitest'
import {
  formatVerifyTail,
  resolveVerifyCommand,
  runBoardVerification
} from '../board/board-verifier'

describe('board-verifier', () => {
  it('resolves verify commands by mode and platform', () => {
    expect(resolveVerifyCommand('off', '', 'win32')).toBeNull()
    expect(resolveVerifyCommand('typecheck', '', 'win32')).toBe('npm.cmd run typecheck')
    expect(resolveVerifyCommand('tests', '', 'linux')).toBe('npm test')
    expect(resolveVerifyCommand('custom', '  npx vitest run  ', 'win32')).toBe('npx vitest run')
    expect(() => resolveVerifyCommand('custom', '   ', 'win32')).toThrow(
      'Custom verification requires a command.'
    )
  })

  it('truncates long output to last N lines', () => {
    const lines = Array.from({ length: 120 }, (_, i) => `line-${i + 1}`).join('\n')
    const tail = formatVerifyTail(lines, 80)
    const split = tail.split('\n')
    expect(split).toHaveLength(80)
    expect(split[0]).toBe('line-41')
    expect(split[79]).toBe('line-120')
  })

  it('returns pass and failure results from runner', async () => {
    const ok = await runBoardVerification({
      mode: 'typecheck',
      runner: async () => ({ exitCode: 0, stdout: '0 errors', stderr: '' })
    })
    expect(ok?.passed).toBe(true)
    expect(ok?.exitCode).toBe(0)

    const fail = await runBoardVerification({
      mode: 'custom',
      customCommand: 'npm run lint',
      runner: async () => ({ exitCode: 2, stdout: '', stderr: 'Lint error on line 4' })
    })
    expect(fail?.passed).toBe(false)
    expect(fail?.exitCode).toBe(2)
    expect(fail?.outputTail).toContain('Lint error on line 4')
  })
})
