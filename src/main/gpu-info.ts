import { nativeLadder, type NativeStep } from './backend-facts'
import {
  probedGpuDevices,
  totalGpuMemoryMB,
  type GpuDeviceInfo
} from './llm/gpu-device-probe'
import { cudaVramDevices } from './llm/vram-probe'
import type { GpuInfoContract } from '../shared/ipc-contracts'

/** How long a read is reused: the device list rarely changes, and the free memory shown to a
 *  person is a moment's figure anyway. Short enough that closing a game or plugging a card in
 *  still shows up in the same session. */
const CACHE_MS = 30_000

let cached: { at: number; info: Promise<GpuInfoContract> } | null = null

const NONE: GpuInfoContract = { backend: null, devices: [], totalMemoryMB: null }

/** The engine whose devices this machine would use: the first GPU engine of the Auto ladder, the
 *  same one chat loads. Null on a Mac (Metal is not a device list) or a CPU-only machine. */
async function chatEngine(): Promise<{ step: NativeStep; backend: 'CUDA' | 'Vulkan' } | null> {
  if (process.platform === 'darwin') return null
  const step = (await nativeLadder('llm', undefined, 'auto')).find((candidate) => !candidate.cpuOnly)
  if (step?.backend === 'cuda') return { step, backend: 'CUDA' }
  if (step?.backend === 'vulkan') return { step, backend: 'Vulkan' }
  return null
}

async function readGpuInfo(): Promise<GpuInfoContract> {
  try {
    const engine = await chatEngine()
    if (!engine) return NONE
    const listed = probedGpuDevices(engine.step.path, engine.backend)
    if (listed.length > 0) {
      return {
        backend: engine.backend,
        devices: listed,
        totalMemoryMB: totalGpuMemoryMB(listed)
      }
    }
    // The pack's engine may be present but not probed yet: nvidia-smi still knows the cards, and
    // the ids it implies (CUDA0, CUDA1) are the ones `--device` uses.
    if (engine.backend === 'CUDA') {
      const cards: GpuDeviceInfo[] = cudaVramDevices().map((card) => ({
        id: `CUDA${card.index}`,
        name: card.name,
        totalMB: card.totalMB,
        freeMB: card.freeMB
      }))
      if (cards.length > 0) {
        return {
          backend: 'CUDA',
          devices: cards,
          totalMemoryMB: totalGpuMemoryMB(cards)
        }
      }
    }
    return { backend: engine.backend, devices: [], totalMemoryMB: null }
  } catch (error) {
    console.warn('[gpu-info] could not read the GPU list:', error)
    return NONE
  }
}

/** The GPUs chat can use, as the engine enumerates them, with the memory they add up to. The
 *  renderer shows this in model settings and in the model browser; it is one pool, not one card. */
export function gpuInfo(force = false): Promise<GpuInfoContract> {
  if (!force && cached && Date.now() - cached.at < CACHE_MS) return cached.info
  const info = readGpuInfo()
  cached = { at: Date.now(), info }
  // A failed read must not be remembered as "no GPU" for the whole cache window.
  void info.catch(() => {
    cached = null
  })
  return info
}
