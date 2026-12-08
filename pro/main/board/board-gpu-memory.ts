import { selectLocalEngines } from '@offgrid/core/main/llm/select-local-engine'
import { gpuDeviceAvailable, probedGpuDevices } from '@offgrid/core/main/llm/gpu-device-probe'

/** Free memory, in bytes, on the cards the next local model would load onto. Zero when the
 *  engine choice is CPU, or on a Mac, where graphics memory is the same pool as RAM. */
export async function freeGpuMemory(): Promise<number> {
  const [engine] = await selectLocalEngines('llm')
  if (!engine || engine.cpuOnly) return 0
  if (engine.backend !== 'cuda' && engine.backend !== 'vulkan') return 0
  const backend = engine.backend === 'cuda' ? 'CUDA' : 'Vulkan'
  // Lists the cards again, so the free figures are current.
  if (!(await gpuDeviceAvailable(engine.path, backend, process.platform))) return 0
  const freeMB = probedGpuDevices(engine.path, backend).reduce(
    (sum, device) => sum + (device.freeMB ?? 0),
    0
  )
  return freeMB * 1024 ** 2
}
