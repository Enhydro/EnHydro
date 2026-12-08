import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import {
  extensaBinaryName,
  installedExtensaBin,
  verifyExtensaBinaryIntegrity
} from '../extensa-pack'
import {
  cachedNvidiaDriverVersion,
  hasLinuxNvidiaDriver,
  hasWindowsNvidiaDriver
} from '../nvidia-driver'

export const MIN_EXTENSA_SYSTEM_RAM_BYTES = 30 * 1024 ** 3 // ~32 GB physical RAM (allowing OS/BIOS reserve)

export interface ExtensaSupportReport {
  supportedPlatform: boolean
  hasNvidiaDriver: boolean
  driverVersion: string | null
  packInstalled: boolean
  binDir: string | null
  systemRamBytes: number
  lowSystemRam: boolean
}

export interface ExtensaLaunchOptions {
  modelDir: string
  drafterDir?: string
  port: number
  ctx?: number
  idleSleepSec?: number
  apiKeyFile: string
  modelName?: string
  bufferedPle?: boolean
}

export interface ExtensaHealthState {
  ok: boolean
  sleeping: boolean
}

/** Evaluate whether this host meets the OS, NVIDIA driver, RAM, and pack prerequisites for Extensa. */
export function evaluateExtensaSupport(): ExtensaSupportReport {
  const supportedPlatform =
    process.arch === 'x64' && (process.platform === 'win32' || process.platform === 'linux')
  const hasNvidia =
    process.platform === 'win32'
      ? hasWindowsNvidiaDriver()
      : process.platform === 'linux' && hasLinuxNvidiaDriver()
  const binDir = supportedPlatform ? installedExtensaBin() : null
  const systemRamBytes = os.totalmem()
  return {
    supportedPlatform,
    hasNvidiaDriver: hasNvidia,
    driverVersion: cachedNvidiaDriverVersion(),
    packInstalled: binDir !== null,
    binDir,
    systemRamBytes,
    lowSystemRam: systemRamBytes < MIN_EXTENSA_SYSTEM_RAM_BYTES
  }
}

/** Write a per-session random bearer token to `keyFilePath` with owner-only permissions (0600). */
export function writeExtensaApiKeyFile(keyFilePath: string): string {
  const token = crypto.randomBytes(32).toString('hex')
  fs.mkdirSync(path.dirname(keyFilePath), { recursive: true })
  fs.writeFileSync(keyFilePath, `${token}\n`, { encoding: 'utf8', mode: 0o600 })
  return token
}

/** Build validated argv for `extensa serve`, keeping all networking bound strictly to 127.0.0.1. */
export function buildExtensaLaunchArgs(opts: ExtensaLaunchOptions): string[] {
  if (!opts.modelDir) throw new Error('Extensa modelDir is required')
  if (!opts.apiKeyFile) throw new Error('Extensa apiKeyFile is required')
  if (!Number.isInteger(opts.port) || opts.port < 1 || opts.port > 65535) {
    throw new Error(`Invalid Extensa port: ${opts.port}`)
  }
  const ctx = Math.min(131072, Math.max(4096, Math.trunc(opts.ctx ?? 131072)))
  const idleSleep = Math.max(0, Math.trunc(opts.idleSleepSec ?? 300))

  const args = ['serve', path.resolve(opts.modelDir)]
  if (opts.drafterDir) {
    args.push('--dflash', path.resolve(opts.drafterDir))
  }
  args.push(
    '--host',
    '127.0.0.1',
    '--port',
    String(opts.port),
    '--ctx',
    String(ctx),
    '--idle-sleep',
    String(idleSleep),
    '--api-key-file',
    path.resolve(opts.apiKeyFile)
  )
  if (opts.modelName) {
    args.push('--model-name', opts.modelName)
  }
  if (opts.bufferedPle) {
    args.push('--buffered-ple')
  }
  return args
}

/** Resolve and integrity-verify the Extensa executable before spawning. */
export async function resolveVerifiedExtensaExecutable(): Promise<string | null> {
  const binDir = installedExtensaBin()
  if (!binDir) return null
  const exePath = path.join(binDir, extensaBinaryName())
  if (!fs.existsSync(exePath)) return null
  const valid = await verifyExtensaBinaryIntegrity(exePath)
  return valid ? exePath : null
}

/** Parse `/health` response from `extensa serve`, including `{"sleeping": true}` idle state. */
export function parseExtensaHealthResponse(status: number, bodyText: string): ExtensaHealthState {
  if (status !== 200) return { ok: false, sleeping: false }
  try {
    const parsed = JSON.parse(bodyText) as { sleeping?: unknown }
    return { ok: true, sleeping: parsed.sleeping === true }
  } catch {
    return { ok: true, sleeping: false }
  }
}

/** Seconds of inactivity after which `extensa serve` unloads its weights. */
export const EXTENSA_IDLE_SLEEP_SEC = 300

/** A server used within this window cannot have slept yet. Shorter than the idle-sleep time so
 *  the clock skew between our last request and the server's idle timer never hides a sleep. */
const EXTENSA_AWAKE_WINDOW_MS = (EXTENSA_IDLE_SLEEP_SEC - 60) * 1000

/** Whether the server may have gone to sleep since `lastUseAt` (epoch ms, null if never used). */
export function extensaMayBeAsleep(lastUseAt: number | null, now: number): boolean {
  return lastUseAt === null || now - lastUseAt >= EXTENSA_AWAKE_WINDOW_MS
}

/** Extra time a request gets when the server was asleep: it reloads weights before answering. */
export const EXTENSA_WAKE_ALLOWANCE_MS = 180_000

/** A request's timeout, lengthened by the wake allowance when the server is sleeping. A request
 *  with no timeout stays without one. */
export function timeoutWithWakeAllowance(
  timeoutMs: number | undefined,
  sleeping: boolean
): number | undefined {
  if (timeoutMs === undefined || !sleeping) return timeoutMs
  return timeoutMs + EXTENSA_WAKE_ALLOWANCE_MS
}

/** Classify Extensa startup/runtime errors into actionable hints (e.g. --buffered-ple or driver/VRAM). */
export function classifyExtensaError(output: string): {
  code: 'o-direct-unsupported' | 'cuda-oom' | 'unsupported-gpu' | 'unknown'
  suggestBufferedPle: boolean
  message: string
} {
  if (/O_DIRECT|FILE_FLAG_NO_BUFFERING|EINVAL.*ple|pread.*EINVAL/i.test(output)) {
    return {
      code: 'o-direct-unsupported',
      suggestBufferedPle: true,
      message: 'Unbuffered NVMe I/O is not supported on this filesystem. Retrying with --buffered-ple.'
    }
  }
  if (/out of memory|cudaErrorMemoryAllocation|insufficient VRAM/i.test(output)) {
    return {
      code: 'cuda-oom',
      suggestBufferedPle: false,
      message: 'Not enough GPU VRAM available for Extensa. Close other GPU workloads or lower context.'
    }
  }
  if (/no kernel image is available|unsupported compute capability|sm_\d+/i.test(output)) {
    return {
      code: 'unsupported-gpu',
      suggestBufferedPle: false,
      message: 'Your GPU or NVIDIA driver does not support this Extensa CUDA build.'
    }
  }
  return {
    code: 'unknown',
    suggestBufferedPle: false,
    message: 'Extensa exited unexpectedly.'
  }
}
