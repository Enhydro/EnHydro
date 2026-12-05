import { describe, expect, it, vi, type Mock } from 'vitest'
import { BoardModelRelay } from '../board/board-model-relay'

type Dependencies = NonNullable<ConstructorParameters<typeof BoardModelRelay>[0]>
type Reply = ReturnType<Dependencies['stream']>
interface Fixture {
  relay: BoardModelRelay
  create: Mock<Dependencies['create']>
  stream: Mock<Dependencies['stream']>
  events: string[]
  run(model: string, cap?: number): Reply
}

function fixture(availableMemory = 8 * 1024 ** 3, gpuMemory = 0): Fixture {
  const events: string[] = []
  const create = vi.fn<Dependencies['create']>(async ({ id }) => {
    let running = false
    return {
      port: 10 + events.length,
      get isRunning() {
        return running
      },
      async start() {
        events.push(`start ${id}`)
        running = true
      },
      async stop() {
        events.push(`stop ${id}`)
        running = false
      },
      recordRequest() {}
    }
  })
  const stream = vi.fn<Dependencies['stream']>(async () => ({
    content: 'Local answer.',
    toolCalls: [],
    finishReason: 'stop'
  }))
  const relay = new BoardModelRelay({
    resolve: async (id) => ({ id, primaryPath: `${id}.gguf`, bytes: 1_000_000 }),
    create,
    stream,
    availableMemory: () => availableMemory,
    availableGpuMemory: async () => gpuMemory
  })
  const signal = new AbortController().signal
  const run = (model: string, cap = 24): Reply =>
    relay.withModel(
      model,
      signal,
      () => {},
      (llm) =>
        llm.streamChat([{ role: 'user', content: 'Compare.' }], () => {}, {
          signal,
          maxTokens: cap
        })
    )
  return { relay, create, stream, events, run }
}

describe('Board model relay', () => {
  it('sends the temperature a turn asks for, and none otherwise', async () => {
    const { relay, run, stream } = fixture()
    try {
      await run('scout-model')
      await relay.withModel(
        'scout-model',
        new AbortController().signal,
        () => {},
        (llm) => llm.streamChat([], () => {}, { temperature: 1 })
      )
    } finally {
      await relay.shutdown()
    }
    expect(stream.mock.calls.map(([, body]) => JSON.parse(body).temperature)).toEqual([
      undefined,
      1
    ])
  })

  it('keeps the temperature of a one-off question', async () => {
    const { relay, stream } = fixture()
    try {
      await relay.withModel(
        'scout-model',
        new AbortController().signal,
        () => {},
        (llm) => llm.chatMessages([], undefined, 24, { temperature: 0 })
      )
    } finally {
      await relay.shutdown()
    }
    expect(JSON.parse(stream.mock.calls[0]![1]).temperature).toBe(0)
  })

  it('penalises repetition, so a small model does not loop one line to the limit', async () => {
    const { relay, run, stream } = fixture()
    try {
      await run('scout-model')
    } finally {
      await relay.shutdown()
    }
    expect(JSON.parse(stream.mock.calls[0]![1]).repeat_penalty).toBe(1.1)
  })

  it('reuses a loaded model, then frees it before swapping to the next agent model', async () => {
    const { relay, run, stream, events } = fixture()
    try {
      await run('scout-model')
      await run('scout-model')
      await run('moderator-model', 10)
    } finally {
      await relay.shutdown()
    }
    expect(events).toEqual([
      'start scout-model',
      'stop scout-model',
      'start moderator-model',
      'stop moderator-model'
    ])
    expect(stream.mock.calls.map(([port, body]) => [port, JSON.parse(body).max_tokens])).toEqual([
      [10, 24],
      [10, 24],
      [12, 10]
    ])
  })

  it('loads a model the graphics card can hold even when RAM is short', async () => {
    const { relay, run, create } = fixture(1_000_000, 8 * 1024 ** 3)
    try {
      await expect(run('large-model')).resolves.toMatchObject({ content: 'Local answer.' })
      expect(create).toHaveBeenCalledTimes(1)
    } finally {
      await relay.shutdown()
    }
  })

  it('reports when the chosen local model will not fit and sends no inference request', async () => {
    const { relay, run, create, stream } = fixture(1_000_000)
    try {
      await expect(run('large-model')).rejects.toThrow('Choose a smaller local model')
      expect(create).not.toHaveBeenCalled()
      expect(stream).not.toHaveBeenCalled()
    } finally {
      await relay.shutdown()
    }
  })

  it('stops the dedicated process when a board is stopped during model load', async () => {
    const { relay, create, stream } = fixture()
    const controller = new AbortController()
    const ready = vi.fn()
    let finishLoad: () => void = () => {}
    const start = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishLoad = resolve
        })
    )
    const stop = vi.fn(async () => {
      finishLoad()
    })
    create.mockResolvedValueOnce({
      port: 10,
      isRunning: false,
      start,
      stop,
      recordRequest: vi.fn()
    })

    try {
      const turn = relay.withModel('local-model', controller.signal, ready, async (llm) =>
        llm.streamChat([], () => {})
      )
      const stopped = expect(turn).rejects.toMatchObject({ name: 'AbortError' })
      await vi.waitFor(() => expect(start).toHaveBeenCalled())
      controller.abort()
      await stopped
      expect(stop).toHaveBeenCalled()
      expect(ready).not.toHaveBeenCalled()
      expect(stream).not.toHaveBeenCalled()
    } finally {
      await relay.shutdown()
    }
  })
})
