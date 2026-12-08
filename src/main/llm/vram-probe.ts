import { execFileSync } from 'child_process'
import fs from 'fs'

/**
 * Where the NVIDIA driver installs nvidia-smi. The probe runs it from one of these fixed places,
 * never from a PATH lookup, so a writable directory early on PATH cannot stand in for it.
 */
const NVIDIA_SMI_PATHS: Partial<Record<NodeJS.Platform, readonly string[]>> = {
  win32: [
    'C:\\Windows\\System32\\nvidia-smi.exe',
    'C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe'
  ],
  // /usr/local/nvidia/bin is where GPU containers (RunPod, the NVIDIA container toolkit) mount it.
  linux: ['/usr/bin/nvidia-smi', '/usr/local/bin/nvidia-smi', '/usr/local/nvidia/bin/nvidia-smi']
}

/** One NVIDIA card as nvidia-smi numbers it. The index is CUDA's own order, which need not
 *  match the engine's Vulkan order, so this list is only a fallback for a CUDA engine. */
export interface CudaVramDevice {
  index: number
  name: string
  freeMB: number
  totalMB: number
}

/** The installed nvidia-smi for this platform, or null where the driver put none. */
export function nvidiaSmiPath(
  platform: NodeJS.Platform = process.platform,
  exists: (file: string) => boolean = fs.existsSync
): string | null {
  return (NVIDIA_SMI_PATHS[platform] ?? []).find((file) => exists(file)) ?? null
}

/** Parse `nvidia-smi --query-gpu=index,name,memory.free,memory.total --format=csv,noheader,nounits`.
 *  Pure so the CSV shape is testable: some drivers answer `[N/A]` for memory, and those cards
 *  are dropped rather than counted as 0 MiB. */
export function parseCudaVramDevices(stdout: string): CudaVramDevice[] {
  return stdout
    .split(/\r?\n/)
    .map((line) => line.split(',').map((part) => part.trim()))
    .flatMap((parts) => {
      const [index, name, free, total] = parts
      const device = {
        index: Number(index),
        name: name ?? '',
        freeMB: Number(free),
        totalMB: Number(total)
      }
      return Number.isFinite(device.index) &&
        Number.isFinite(device.freeMB) &&
        Number.isFinite(device.totalMB) &&
        device.totalMB > 0
        ? [device]
        : []
    })
}

/** Every NVIDIA card nvidia-smi reports, or an empty list when it is missing or fails. */
export function cudaVramDevices(): CudaVramDevice[] {
  const nvidiaSmi = nvidiaSmiPath()
  if (!nvidiaSmi) return []
  try {
    const out = execFileSync(
      nvidiaSmi,
      ['--query-gpu=index,name,memory.free,memory.total', '--format=csv,noheader,nounits'],
      { timeout: 2_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    )
    return parseCudaVramDevices(out)
  } catch {
    return []
  }
}

/**
 * Free and total VRAM of the emptiest NVIDIA GPU, in MB, or null when nvidia-smi is missing or fails. Read
 * once per team-mode launch on a CUDA machine to size llama-server's slots; never on a request.
 */
export function cudaVramMB(): { freeMB: number; totalMB: number } | null {
  const cards = cudaVramDevices().map(({ freeMB, totalMB }) => ({ freeMB, totalMB }))
  return cards.length ? cards.reduce((a, b) => (b.freeMB > a.freeMB ? b : a), cards[0]!) : null
}

/** Free and total VRAM across every NVIDIA card, in MB. A model spread over several cards may
 *  use the whole pool, so fit and slot math must see the sum, not the emptiest card. */
export function cudaVramSumMB(): { freeMB: number; totalMB: number } | null {
  const cards = cudaVramDevices()
  if (!cards.length) return null
  return cards.reduce(
    (sum, card) => ({ freeMB: sum.freeMB + card.freeMB, totalMB: sum.totalMB + card.totalMB }),
    { freeMB: 0, totalMB: 0 }
  )
}
