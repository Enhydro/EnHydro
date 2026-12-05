import { freemem } from 'node:os'
import { Mutex } from 'async-mutex'
import { recordAIRequest } from '@offgrid/core/main/ai-request-log'
import { runExclusiveAbortable } from '@offgrid/core/main/llm/abortable-exclusive'
import { thinkingPayload } from '@offgrid/core/main/llm/chat-payload'
import { streamCompletion } from '@offgrid/core/main/llm/stream'
import type { BoardLlm } from './board-model'
import { BoardModelUnavailableError } from './board-run'

const CONTEXT_TOKENS = 4_096
const BOARD_PORT = 8_519
const MIN_FREE_HEADROOM = 512 * 1024 ** 2
const IDLE_RELEASE_MS = 10_000
const LOAD_TIMEOUT_MS = 5 * 60_000
/** Without it a small model can repeat one line until the output limit. */
const REPEAT_PENALTY = 1.1

type InstalledModel = { id: string; primaryPath: string; bytes: number }
type RelayProcess = {
  port: number
  isRunning: boolean
  start(): Promise<void>
  stop(): Promise<void>
  recordRequest(): void
}
type RelayDependencies = {
  resolve(model: string): Promise<InstalledModel>
  create(model: InstalledModel): Promise<RelayProcess>
  stream: typeof streamCompletion
  availableMemory(): number
  availableGpuMemory(): Promise<number>
}

const defaultDependencies: RelayDependencies = {
  async resolve(model) {
    const { resolveInstalledChatModel } = await import('@offgrid/core/main/models-manager')
    return resolveInstalledChatModel(model)
  },
  async create(model) {
    const { DedicatedLlamaRuntime } = await import('@offgrid/core/main/llm/dedicated-llama-runtime')
    return new DedicatedLlamaRuntime({
      id: 'board',
      label: 'Board model',
      modality: 'llm',
      port: BOARD_PORT,
      readyTimeoutMs: LOAD_TIMEOUT_MS,
      modelPaths: async () => ({ model: model.id, modelPath: model.primaryPath, mmProjPath: '' }),
      extraArgs: () => ({
        effectiveCtxSize: CONTEXT_TOKENS,
        flashAttn: false,
        kvCacheType: 'f16',
        speculativeDecoding: 'off',
        threads: undefined,
        batchSize: 256
      }),
      argv: ['--cache-ram', '0']
    })
  },
  stream: streamCompletion,
  availableMemory: freemem,
  async availableGpuMemory() {
    const { freeGpuMemory } = await import('./board-gpu-memory')
    return freeGpuMemory()
  }
}

/** One slot for explicitly picked local models, on the graphics card when there is one.
 *  It never calls the Chat runtime. */
export class BoardModelRelay {
  private readonly lock = new Mutex()
  private current: { model: string; process: RelayProcess } | null = null
  private idleTimer: NodeJS.Timeout | undefined
  private closed = false

  constructor(private readonly deps: RelayDependencies = defaultDependencies) {}

  private async release(): Promise<void> {
    const current = this.current
    this.current = null
    await current?.process.stop()
  }

  /** Whether free RAM or free graphics memory can hold this much. */
  private async fits(bytes: number): Promise<boolean> {
    return bytes <= this.deps.availableMemory() || bytes <= (await this.deps.availableGpuMemory())
  }

  private async load(model: string, signal: AbortSignal): Promise<RelayProcess> {
    signal.throwIfAborted()
    if (this.current?.model === model && this.current.process.isRunning) {
      return this.current.process
    }
    await this.release()
    const artifact = await this.deps.resolve(model)
    signal.throwIfAborted()
    if (!(await this.fits(artifact.bytes + MIN_FREE_HEADROOM))) {
      throw new BoardModelUnavailableError(
        'The selected model needs more free memory. Choose a smaller local model or use the active Chat model.'
      )
    }
    signal.throwIfAborted()
    const process = await this.deps.create(artifact)
    this.current = { model, process }
    try {
      const abort = (): void => {
        void process
          .stop()
          .catch((error) => console.error('[board] could not stop model load', error))
      }
      signal.addEventListener('abort', abort, { once: true })
      try {
        signal.throwIfAborted()
        await process.start()
        signal.throwIfAborted()
      } finally {
        signal.removeEventListener('abort', abort)
      }
      return process
    } catch (error) {
      await this.release()
      throw error
    }
  }

  async withModel<T>(
    model: string,
    signal: AbortSignal,
    onReady: () => void,
    use: (llm: BoardLlm) => Promise<T>
  ): Promise<T> {
    return runExclusiveAbortable(
      this.lock,
      async () => {
        if (this.closed) throw new Error('The Board model is shutting down.')
        clearTimeout(this.idleTimer)
        try {
          const process = await this.load(model, signal)
          onReady()
          return await use(this.adapter(model, process))
        } finally {
          if (signal.aborted) await this.release()
          else {
            this.idleTimer = setTimeout(() => {
              void this.lock
                .runExclusive(() => this.release())
                .catch((error) => console.error('[board] could not release the idle model', error))
            }, IDLE_RELEASE_MS)
            this.idleTimer.unref()
          }
        }
      },
      signal
    )
  }

  private adapter(model: string, process: RelayProcess): BoardLlm {
    const streamChat: BoardLlm['streamChat'] = async (messages, onDelta, options, timeoutMs) => {
      const body = {
        messages,
        stream: true,
        stream_options: { include_usage: true },
        max_tokens: options?.maxTokens ?? 128,
        repeat_penalty: REPEAT_PENALTY,
        ...thinkingPayload(options?.thinking ?? false),
        ...(options?.temperature === undefined ? {} : { temperature: options.temperature }),
        ...(options?.tools?.length ? { tools: options.tools, tool_choice: 'auto' } : {})
      }
      return recordAIRequest(
        { source: 'Board relay', modality: 'text', model, request: body, signal: options?.signal },
        () => {
          process.recordRequest()
          return this.deps.stream(process.port, JSON.stringify(body), onDelta, {
            signal: options?.signal,
            timeoutMs
          })
        }
      )
    }
    return {
      contextWindowReport: async () => ({ tokens: CONTEXT_TOKENS, remote: false, reported: true }),
      streamChat,
      chatMessages: async (messages, timeoutMs, maxTokens, options) => {
        const asked = { maxTokens, temperature: options?.temperature, signal: options?.signal }
        return (await streamChat(messages, () => {}, asked, timeoutMs)).content
      }
    }
  }

  async shutdown(): Promise<void> {
    this.closed = true
    await this.lock.runExclusive(async () => {
      clearTimeout(this.idleTimer)
      await this.release()
    })
  }
}
