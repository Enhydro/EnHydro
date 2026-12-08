/** The Board's own model goes where the engine ladder puts it: graphics card first. */
import { describe, expect, it, vi } from 'vitest'

const options = vi.hoisted(() => [] as { cpuOnly?: boolean }[])

vi.mock('@offgrid/core/main/llm/dedicated-llama-runtime', () => ({
  DedicatedLlamaRuntime: class {
    readonly port = 1
    isRunning = false
    constructor(given: { cpuOnly?: boolean }) {
      options.push(given)
    }
    async start(): Promise<void> {
      this.isRunning = true
    }
    async stop(): Promise<void> {
      this.isRunning = false
    }
    recordRequest(): void {}
  }
}))
vi.mock('@offgrid/core/main/models-manager', () => ({
  resolveInstalledChatModel: async (id: string) => ({ id, primaryPath: `${id}.gguf`, bytes: 1 })
}))

// The load must not depend on how much RAM the machine running the test has free.
vi.mock('../board/board-gpu-memory', () => ({ freeGpuMemory: async () => 8 * 1024 ** 3 }))

import { BoardModelRelay } from '../board/board-model-relay'

describe('Board model placement', () => {
  it('does not force its own model onto the CPU', async () => {
    const relay = new BoardModelRelay()
    try {
      await relay.withModel(
        'scout-model',
        new AbortController().signal,
        () => {},
        async () => undefined
      )
    } finally {
      await relay.shutdown()
    }
    expect(options).toHaveLength(1)
    expect(options[0]?.cpuOnly).toBeFalsy()
  })
})
