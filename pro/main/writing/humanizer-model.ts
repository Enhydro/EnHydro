import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { BrowserWindow } from 'electron'
import { nativeLadder } from '@offgrid/core/main/backend-facts'
import { pickFreePort } from '@offgrid/core/main/free-port'
import { engineSpawnEnv } from '@offgrid/core/main/llm/spawn-env'
import { pumpToFile } from '@offgrid/core/main/models/download-pump'
import { isValidGgufFile } from '@offgrid/core/main/models/gguf'
import { modelsDir } from '@offgrid/core/main/runtime-env'

export type HumanizerModelVariant = 'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'

export interface HumanizerVariantSpec {
  id: HumanizerModelVariant
  label: string
  filename: string
  sizeLabel: string
  approxBytes: number
  url: string
}

export const HUMANIZER_REPO_URL = 'https://huggingface.co/jialinyyzz/humanizer-GGUF'

export const HUMANIZER_VARIANTS: Record<HumanizerModelVariant, HumanizerVariantSpec> = {
  Q4_K_M: {
    id: 'Q4_K_M',
    label: 'Q4_K_M (Recommended)',
    filename: 'humanizer-12b-Q4_K_M.gguf',
    sizeLabel: '7.1 GB',
    approxBytes: 7_623_565_312,
    url: 'https://huggingface.co/jialinyyzz/humanizer-GGUF/resolve/main/humanizer-12b-Q4_K_M.gguf'
  },
  'IQ3_XXS-QAT': {
    id: 'IQ3_XXS-QAT',
    label: 'IQ3_XXS-QAT (Balanced)',
    filename: 'humanizer-12b-IQ3_XXS-QAT.gguf',
    sizeLabel: '5.2 GB',
    approxBytes: 5_583_457_485,
    url: 'https://huggingface.co/jialinyyzz/humanizer-GGUF/resolve/main/humanizer-12b-IQ3_XXS-QAT.gguf'
  },
  'IQ2_XS-QAT': {
    id: 'IQ2_XS-QAT',
    label: 'IQ2_XS-QAT (Compact)',
    filename: 'humanizer-12b-IQ2_XS-QAT.gguf',
    sizeLabel: '3.63 GB',
    approxBytes: 3_897_682_985,
    url: 'https://huggingface.co/jialinyyzz/humanizer-GGUF/resolve/main/humanizer-12b-IQ2_XS-QAT.gguf'
  }
}

// Byte-for-byte prompt format from jialinyyzz/humanizer prompt_format.json (chat: false).
export const HUMANIZER_PROMPT_INSTR =
  'Rewrite the text below so it reads like a person wrote it, not a language model.\n\nReorganize it as you see fit. Vary sentence length on purpose. Cut hedging,\nthroat-clearing, and any sentence that only announces what comes next.\nPrefer the concrete word over the abstract one. It is fine to sound uneven.\n\nEvery fact, number, unit, date, name and quotation must survive unchanged.'
export const HUMANIZER_PROMPT_SEP = '\n\n### Rewritten:\n\n'

export interface HumanizerModelStatus {
  downloaded: boolean
  downloading: boolean
  activeVariant: HumanizerModelVariant
  installedVariants: HumanizerModelVariant[]
  modelPath: string | null
  bytesDownloaded: number
  totalBytes: number
  progress: number
  error: string | null
  repoUrl: string
}

let activeVariant: HumanizerModelVariant = 'Q4_K_M'
let downloadAbort: AbortController | null = null
let downloadInFlight: Promise<HumanizerModelStatus> | null = null
let bytesDownloaded = 0
let totalBytes = 0
let lastError: string | null = null

let serverProc: ChildProcess | null = null
let serverPort: number | null = null
let serverModelPath: string | null = null
let serverStartPromise: Promise<number> | null = null
let idleTimer: ReturnType<typeof setTimeout> | null = null
let completionChain: Promise<unknown> = Promise.resolve()

const IDLE_SHUTDOWN_MS = 5 * 60 * 1000

export function humanizerModelsFolder(): string {
  return path.join(modelsDir(), 'humanizer')
}

export function buildHumanizerPrompt(draft: string): string {
  return `${HUMANIZER_PROMPT_INSTR}\n\n${draft.trim()}${HUMANIZER_PROMPT_SEP}`
}

function variantPath(variant: HumanizerModelVariant): string {
  return path.join(humanizerModelsFolder(), HUMANIZER_VARIANTS[variant].filename)
}

function listInstalledVariants(): HumanizerModelVariant[] {
  const order: HumanizerModelVariant[] = ['Q4_K_M', 'IQ3_XXS-QAT', 'IQ2_XS-QAT']
  return order.filter((v) => isValidGgufFile(variantPath(v), fs))
}

export function getHumanizerModelStatus(): HumanizerModelStatus {
  const installedVariants = listInstalledVariants()
  if (!installedVariants.includes(activeVariant) && installedVariants.length > 0) {
    activeVariant = installedVariants[0]!
  }
  const activePath = variantPath(activeVariant)
  const downloaded = isValidGgufFile(activePath, fs)
  const progress =
    totalBytes > 0 ? Math.min(100, Math.round((bytesDownloaded / totalBytes) * 100)) : 0
  return {
    downloaded,
    downloading: downloadInFlight !== null,
    activeVariant,
    installedVariants,
    modelPath: downloaded ? activePath : null,
    bytesDownloaded,
    totalBytes,
    progress: downloaded && downloadInFlight === null ? 100 : progress,
    error: lastError,
    repoUrl: HUMANIZER_REPO_URL
  }
}

export function setActiveHumanizerVariant(variant: HumanizerModelVariant): HumanizerModelStatus {
  if (variant in HUMANIZER_VARIANTS) {
    activeVariant = variant
  }
  return getHumanizerModelStatus()
}

function broadcastStatus(status: HumanizerModelStatus): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('scribe:humanizer:download-progress', status)
    }
  }
}

export function cancelHumanizerDownload(): HumanizerModelStatus {
  if (downloadAbort) {
    downloadAbort.abort()
  }
  return getHumanizerModelStatus()
}

export async function downloadHumanizerModel(
  variant: HumanizerModelVariant = activeVariant
): Promise<HumanizerModelStatus> {
  if (!(variant in HUMANIZER_VARIANTS)) {
    throw new Error(`Unknown humanizer model variant: ${String(variant)}`)
  }
  activeVariant = variant

  if (isValidGgufFile(variantPath(variant), fs)) return getHumanizerModelStatus()
  if (downloadInFlight) return downloadInFlight

  const spec = HUMANIZER_VARIANTS[variant]
  const folder = humanizerModelsFolder()
  const destPath = path.join(folder, spec.filename)
  const partPath = `${destPath}.part`

  fs.mkdirSync(folder, { recursive: true })
  lastError = null
  bytesDownloaded = 0
  totalBytes = spec.approxBytes
  const controller = new AbortController()
  downloadAbort = controller

  downloadInFlight = (async () => {
    try {
      const response = await fetch(spec.url, {
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'EnHydro-Humanizer/1.0' }
      })
      if (!response.ok || !response.body) {
        throw new Error(`Hugging Face download failed (HTTP ${response.status})`)
      }
      const headerLen = Number(response.headers.get('content-length') ?? 0)
      if (Number.isFinite(headerLen) && headerLen > 0) {
        totalBytes = headerLen
      }

      const out = fs.createWriteStream(partPath)
      const reader = Readable.toWeb(Readable.fromWeb(response.body as never))
      const byteReader = (reader as ReadableStream<Uint8Array>).getReader()
      let lastEmit = 0

      await pumpToFile(byteReader, out, (n) => {
        bytesDownloaded += n
        const now = Date.now()
        if (now - lastEmit >= 200) {
          lastEmit = now
          broadcastStatus(getHumanizerModelStatus())
        }
      })

      if (!isValidGgufFile(partPath, fs)) {
        try {
          fs.unlinkSync(partPath)
        } catch {
          // ignore cleanup failure
        }
        throw new Error('Downloaded file is not a valid GGUF model.')
      }

      fs.renameSync(partPath, destPath)
      bytesDownloaded = totalBytes
      lastError = null
      return getHumanizerModelStatus()
    } catch (err) {
      try {
        if (fs.existsSync(partPath)) fs.unlinkSync(partPath)
      } catch {
        // ignore cleanup failure
      }
      const aborted = controller.signal.aborted
      lastError = aborted
        ? 'Download cancelled.'
        : err instanceof Error
          ? err.message
          : String(err)
      return getHumanizerModelStatus()
    } finally {
      downloadAbort = null
      downloadInFlight = null
      broadcastStatus(getHumanizerModelStatus())
    }
  })()

  broadcastStatus(getHumanizerModelStatus())
  return downloadInFlight
}

function resetIdleTimer(): void {
  if (idleTimer) clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    void stopHumanizerServer()
  }, IDLE_SHUTDOWN_MS)
}

export async function stopHumanizerServer(): Promise<void> {
  if (idleTimer) {
    clearTimeout(idleTimer)
    idleTimer = null
  }
  const proc = serverProc
  serverProc = null
  serverPort = null
  serverModelPath = null
  serverStartPromise = null
  if (!proc || proc.killed) return
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      try {
        proc.kill('SIGKILL')
      } catch {
        // ignore
      }
      resolve()
    }, 3000)
    proc.once('exit', () => {
      clearTimeout(timer)
      resolve()
    })
    try {
      proc.kill('SIGTERM')
    } catch {
      clearTimeout(timer)
      resolve()
    }
  })
}

async function waitForHealth(port: number, proc: ChildProcess, stderrLines: string[]): Promise<void> {
  const deadline = Date.now() + 90_000
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      const tail = stderrLines.slice(-8).join('\n')
      throw new Error(`Humanizer model server exited early (${proc.exitCode})${tail ? `: ${tail}` : ''}`)
    }
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`)
      if (res.ok) return
    } catch {
      // server still starting
    }
    await new Promise((r) => setTimeout(r, 350))
  }
  throw new Error('Timed out waiting for Humanizer model server to load.')
}

async function ensureHumanizerServer(modelPath: string): Promise<number> {
  if (serverProc && serverProc.exitCode === null && serverPort && serverModelPath === modelPath) {
    resetIdleTimer()
    return serverPort
  }
  if (serverStartPromise && serverModelPath === modelPath) {
    return serverStartPromise
  }

  await stopHumanizerServer()
  serverModelPath = modelPath

  serverStartPromise = (async (): Promise<number> => {
    const ladder = await nativeLadder('llm')
    const step = ladder[0]
    if (!step || !fs.existsSync(step.path)) {
      throw new Error('Local llama-server engine binary not found.')
    }

    const port = await pickFreePort(8460)
    if (port === null) {
      throw new Error('No free local port available for Humanizer model server.')
    }
    const args = [
      '-m',
      modelPath,
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '-c',
      '4096',
      '--no-webui'
    ]
    if (step.cpuOnly) {
      args.push('--device', 'none')
    } else {
      args.push('--fit', 'on')
    }

    const stderrLines: string[] = []
    const proc = spawn(step.path, args, {
      env: {
        ...process.env,
        ...engineSpawnEnv({
          platform: process.platform,
          binDir: path.dirname(step.path),
          currentEnv: process.env
        })
      },
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true
    })
    let rejectSpawn: ((err: Error) => void) | null = null
    const spawnErrorPromise = new Promise<never>((_resolve, reject) => {
      rejectSpawn = reject
    })
    proc.once('error', (err) => {
      if (serverProc === proc) {
        serverProc = null
        serverPort = null
        serverModelPath = null
      }
      rejectSpawn?.(err instanceof Error ? err : new Error(String(err)))
    })
    proc.stderr.on('data', (chunk: Buffer) => {
      const lines = chunk.toString('utf8').split(/\r?\n/).filter(Boolean)
      stderrLines.push(...lines)
      if (stderrLines.length > 40) stderrLines.splice(0, stderrLines.length - 40)
    })
    proc.once('exit', () => {
      if (serverProc === proc) {
        serverProc = null
        serverPort = null
        serverModelPath = null
      }
    })

    serverProc = proc
    serverPort = port

    try {
      await Promise.race([waitForHealth(port, proc, stderrLines), spawnErrorPromise])
      resetIdleTimer()
      return port
    } catch (err) {
      await stopHumanizerServer()
      throw err
    } finally {
      serverStartPromise = null
    }
  })()

  return serverStartPromise
}

export async function runHumanizerCompletion(
  draft: string,
  options: { temperature?: number; maxTokens?: number } = {}
): Promise<string> {
  const status = getHumanizerModelStatus()
  if (!status.downloaded || !status.modelPath) {
    throw new Error('Humanizer model is not downloaded yet.')
  }
  const modelPath = status.modelPath

  const task = completionChain.then(async () => {
    const port = await ensureHumanizerServer(modelPath)
    const prompt = buildHumanizerPrompt(draft)
    const nPredict =
      options.maxTokens ?? Math.min(2048, Math.max(384, Math.ceil(draft.length * 0.65)))

    const res = await fetch(`http://127.0.0.1:${port}/completion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        n_predict: nPredict,
        temperature: options.temperature ?? 0.65,
        top_p: 0.92,
        repeat_penalty: 1.08,
        stop: ['### Rewritten:', '<end_of_turn>', '<eos>', '</s>']
      }),
      signal: AbortSignal.timeout(90_000)
    })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`Humanizer inference failed (HTTP ${res.status}): ${body.slice(0, 200)}`)
    }
    const data = (await res.json()) as { content?: string }
    resetIdleTimer()
    return String(data.content ?? '').trim()
  })

  completionChain = task.catch(() => {})
  return task
}
