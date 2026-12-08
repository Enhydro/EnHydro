import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import type { BoardVerifyMode } from '../../shared/board'

const execAsync = promisify(exec)

export interface BoardVerificationResult {
  passed: boolean
  command: string
  exitCode: number | null
  outputTail: string
}

export type VerifyCommandRunner = (
  command: string,
  options: { cwd: string; timeoutMs: number; signal?: AbortSignal }
) => Promise<{ exitCode: number; stdout: string; stderr: string }>

export function resolveVerifyCommand(
  mode: BoardVerifyMode,
  customCommand?: string,
  platform: NodeJS.Platform = process.platform
): string | null {
  if (mode === 'off') return null
  const npmBin = platform === 'win32' ? 'npm.cmd' : 'npm'
  if (mode === 'typecheck') return `${npmBin} run typecheck`
  if (mode === 'tests') return `${npmBin} test`
  const trimmed = (customCommand ?? '').trim()
  if (!trimmed) throw new Error('Custom verification requires a command.')
  return trimmed
}

export function formatVerifyTail(output: string, maxLines = 80): string {
  const lines = output.replace(/\r\n/g, '\n').trim().split('\n')
  if (lines.length <= maxLines) return lines.join('\n')
  return lines.slice(lines.length - maxLines).join('\n')
}

async function defaultRunner(
  command: string,
  options: { cwd: string; timeoutMs: number; signal?: AbortSignal }
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: options.cwd,
      timeout: options.timeoutMs,
      signal: options.signal,
      maxBuffer: 1024 * 1024
    })
    return { exitCode: 0, stdout, stderr }
  } catch (error) {
    const err = error as {
      code?: number | string
      stdout?: string | Buffer
      stderr?: string | Buffer
      message?: string
    }
    return {
      exitCode: typeof err.code === 'number' ? err.code : 1,
      stdout: String(err.stdout ?? ''),
      stderr: String(err.stderr ?? err.message ?? '')
    }
  }
}

export async function runBoardVerification(options: {
  mode: BoardVerifyMode
  customCommand?: string
  cwd?: string
  timeoutMs?: number
  signal?: AbortSignal
  runner?: VerifyCommandRunner
}): Promise<BoardVerificationResult | null> {
  const command = resolveVerifyCommand(options.mode, options.customCommand)
  if (!command) return null

  const runner = options.runner ?? defaultRunner
  const result = await runner(command, {
    cwd: options.cwd ?? process.cwd(),
    timeoutMs: options.timeoutMs ?? 60_000,
    signal: options.signal
  })
  const combined = [result.stdout, result.stderr].filter((s) => s.trim().length > 0).join('\n')
  return {
    passed: result.exitCode === 0,
    command,
    exitCode: result.exitCode,
    outputTail: formatVerifyTail(combined, 80)
  }
}
