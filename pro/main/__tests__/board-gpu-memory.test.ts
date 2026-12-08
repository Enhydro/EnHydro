/** The free graphics memory the Board counts on before it loads its own model. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const engine = vi.hoisted(() => ({ steps: [] as unknown[], listed: true }))

vi.mock('@offgrid/core/main/llm/select-local-engine', () => ({
  selectLocalEngines: async () => engine.steps
}))
vi.mock('@offgrid/core/main/llm/gpu-device-probe', () => ({
  gpuDeviceAvailable: async () => engine.listed,
  probedGpuDevices: () => [{ freeMB: 8000 }, { freeMB: 6000 }, { freeMB: null }]
}))

import { freeGpuMemory } from '../board/board-gpu-memory'

const gpu = { path: 'llama-server', backend: 'vulkan', cpuOnly: false }

describe('freeGpuMemory', () => {
  beforeEach(() => {
    engine.steps = [gpu]
    engine.listed = true
  })

  it('adds up the free memory of every card', async () => {
    await expect(freeGpuMemory()).resolves.toBe(14_000 * 1024 ** 2)
  })

  it.each([
    ['the engine choice is CPU', [{ ...gpu, backend: 'cpu', cpuOnly: true }]],
    ['the card shares the RAM', [{ ...gpu, backend: 'metal' }]],
    ['no engine is installed', []]
  ])('counts none when %s', async (_why, steps) => {
    engine.steps = steps
    await expect(freeGpuMemory()).resolves.toBe(0)
  })

  it('counts none when the engine cannot list a card', async () => {
    engine.listed = false
    await expect(freeGpuMemory()).resolves.toBe(0)
  })
})
