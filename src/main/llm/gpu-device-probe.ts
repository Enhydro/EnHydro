import { execFile } from 'child_process'
import path from 'path'
import { promisify } from 'util'
import { engineSpawnEnv } from './spawn-env'

const execFileAsync = promisify(execFile)

/** A GPU candidate must name a device for its own backend before it outranks CPU. */
/** Software rasterizers that list as Vulkan devices but are not GPUs. */
const SOFTWARE_RENDERER = /llvmpipe|lavapipe|softpipe|swiftshader|basic render driver/i

export function hasGpuDevice(output: string, backend: 'CUDA' | 'Vulkan'): boolean {
  const devices = output.split(/Available devices:/i)[1]
  if (!devices) return false
  const deviceLine = new RegExp(`^\\s*${backend}\\d+\\s*:`)
  return devices.split(/\r?\n/).some((line) => {
    if (!deviceLine.test(line)) return false
    return (
      backend === 'CUDA' ||
      !SOFTWARE_RENDERER.test(line)
    )
  })
}

/** One GPU as the engine itself enumerated it. `id` is llama.cpp's own device name
 *  (`CUDA0`, `Vulkan1`, ...), which is the order `--device` and `--tensor-split` address:
 *  the host driver's numbering (nvidia-smi) can differ, so never mix the two. */
export interface GpuDeviceInfo {
  id: string
  name: string
  totalMB: number | null
  freeMB: number | null
}

/** Every GPU of this backend the engine lists, in the engine's own order.
 *  llama.cpp prints `Vulkan0: NAME (8188 MiB, 7800 MiB free)`; a name may itself carry
 *  parentheses (`NVIDIA GeForce RTX 3060 (Rev 1)`), so the memory is read from the LAST
 *  parenthesised group. A software Vulkan device reports host RAM, so it never counts. */
export function listedGpuDevices(output: string, backend: 'CUDA' | 'Vulkan'): GpuDeviceInfo[] {
  const devices = output.split(/Available devices:/i)[1]
  if (!devices) return []
  const line = new RegExp(`^\\s*(${backend}\\d+)\\s*:\\s*(.*)$`)
  const memory = /\((\d+)\s*MiB(?:\s*,\s*(\d+)\s*MiB free)?\)\s*$/
  const found: GpuDeviceInfo[] = []
  for (const entry of devices.split(/\r?\n/)) {
    const parsed = line.exec(entry)
    if (!parsed) continue
    if (backend === 'Vulkan' && SOFTWARE_RENDERER.test(entry)) continue
    const detail = parsed[2]!.trim()
    const sizes = memory.exec(detail)
    const name = (sizes ? detail.slice(0, sizes.index) : detail).trim()
    found.push({
      id: parsed[1]!,
      name: name || parsed[1]!,
      totalMB: sizes ? Number(sizes[1]) : null,
      freeMB: sizes?.[2] === undefined ? null : Number(sizes[2])
    })
  }
  return found
}

/** The largest memory, in MiB, that the device list reports for one of this backend's GPUs
 *  (llama.cpp prints `Vulkan0: NAME (8188 MiB, 7800 MiB free)`), or null when it names none.
 *  A software Vulkan device reports host RAM, so it never counts as GPU memory. */
export function listedGpuMemoryMB(output: string, backend: 'CUDA' | 'Vulkan'): number | null {
  const sizes = listedGpuDevices(output, backend)
    .map((device) => device.totalMB)
    .filter((size): size is number => size !== null)
  return sizes.length ? Math.max(...sizes) : null
}

/** The whole memory pool the devices add up to, in MiB. Fit and slot math use this: a model
 *  spread over several cards may use all of it, not only the largest one. */
export function totalGpuMemoryMB(devices: readonly GpuDeviceInfo[]): number | null {
  const sizes = devices
    .map((device) => device.totalMB)
    .filter((size): size is number => size !== null)
  return sizes.length ? sizes.reduce((sum, size) => sum + size, 0) : null
}

/** The cards a person's choice names, or every card when nothing (or nothing matching this
 *  backend) is chosen. A choice matches on the engine's id (`CUDA1`) and on the card's name, so
 *  it survives the same card being `CUDA1` under one engine and `Vulkan0` under another. */
export function selectedGpuDevices(
  devices: readonly GpuDeviceInfo[],
  chosen: readonly string[]
): GpuDeviceInfo[] {
  if (chosen.length === 0) return [...devices]
  const picked = devices.filter(
    (device) => chosen.includes(device.id) || chosen.includes(device.name)
  )
  // The engine changed backend (or the card left the machine): the choice names nothing here,
  // so use every card rather than silently running on the CPU.
  return picked.length > 0 ? picked : [...devices]
}

/** llama.cpp's `--device` value, in the engine's own order. A single device returns undefined
 *  so a one-GPU machine keeps exactly the argv it had. */
export function deviceListArg(devices: readonly GpuDeviceInfo[]): string | undefined {
  return devices.length > 1 ? devices.map((device) => device.id).join(',') : undefined
}

/** llama.cpp's `--tensor-split` proportions for these devices: free memory when every card
 *  reports it, else total memory, reduced by their greatest common divisor so `3,1` and not
 *  `14548,7561`. Integers only (llama.cpp accepts floats too; integers stay exact). */
export function tensorSplitArg(devices: readonly GpuDeviceInfo[]): string | undefined {
  if (devices.length < 2) return undefined
  const freed = devices.map((device) => device.freeMB)
  const useFree = freed.every((free): free is number => free !== null && free > 0)
  const sizes = devices.map((device) => (useFree ? device.freeMB! : (device.totalMB ?? 0)))
  if (sizes.some((size) => !Number.isFinite(size) || size <= 0)) return undefined
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
  const divisor = sizes.reduce((a, b) => gcd(a, b), sizes[0]!)
  return sizes.map((size) => Math.max(1, Math.round(size / divisor))).join(',')
}

/** Each engine's last device listing, kept so a launch can read the GPU's memory without
 *  probing again. */
const deviceListings = new Map<string, string>()

/** The GPU memory, in MiB, the last probe of this engine reported, or null. */
export function probedGpuMemoryMB(serverPath: string, backend: 'CUDA' | 'Vulkan'): number | null {
  const listing = deviceListings.get(serverPath)
  return listing ? listedGpuMemoryMB(listing, backend) : null
}

/** Every GPU the last probe of this engine reported, in the engine's own order. */
export function probedGpuDevices(
  serverPath: string,
  backend: 'CUDA' | 'Vulkan'
): GpuDeviceInfo[] {
  const listing = deviceListings.get(serverPath)
  return listing ? listedGpuDevices(listing, backend) : []
}

/** The engine's own model-load log is the proof that layers reached a GPU. */
export function offloadedGpuLayers(output: string): number | null {
  const matches = [...output.matchAll(/\boffloaded\s+(\d+)\/\d+\s+layers to GPU\b/gi)]
  const count = matches.at(-1)?.[1]
  return count === undefined ? null : Number(count)
}

/** The layers the engine placed on the GPU out of the model's total, from its load log. */
export function offloadedLayerShare(output: string): { layers: number; total: number } | null {
  const match = [...output.matchAll(/\boffloaded\s+(\d+)\/(\d+)\s+layers to GPU\b/gi)].at(-1)
  return match ? { layers: Number(match[1]), total: Number(match[2]) } : null
}

export async function gpuDeviceAvailable(
  serverPath: string,
  backend: 'CUDA' | 'Vulkan',
  platform: NodeJS.Platform,
  inherited: NodeJS.ProcessEnv = process.env
): Promise<boolean> {
  const binDir = path.dirname(serverPath)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { stdout, stderr } = await execFileAsync(serverPath, ['--list-devices'], {
        timeout: 30_000,
        maxBuffer: 512 * 1024,
        env: { ...inherited, ...engineSpawnEnv({ platform, binDir, currentEnv: inherited }) }
      })
      const listing = `${stdout}\n${stderr}`
      deviceListings.set(serverPath, listing)
      return hasGpuDevice(listing, backend)
    } catch (error) {
      console.warn(`[LLMService] ${backend} device probe failed for ${serverPath}:`, error)
    }
  }
  return false
}
