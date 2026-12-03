import { describe, expect, it } from 'vitest'
import {
  deviceListArg,
  hasGpuDevice,
  listedGpuDevices,
  listedGpuMemoryMB,
  offloadedGpuLayers,
  offloadedLayerShare,
  selectedGpuDevices,
  tensorSplitArg,
  totalGpuMemoryMB
} from '../gpu-device-probe'

describe('hasGpuDevice', () => {
  it('accepts an enumerated Vulkan GPU', () => {
    expect(hasGpuDevice('Available devices:\n  Vulkan0: NVIDIA GeForce RTX 4060', 'Vulkan')).toBe(true)
    expect(hasGpuDevice('Available devices:\n  Vulkan1: AMD Radeon', 'Vulkan')).toBe(true)
  })

  it('accepts CUDA only when a CUDA device is listed', () => {
    expect(hasGpuDevice('Available devices:\n  CUDA0: NVIDIA GeForce RTX 4060', 'CUDA')).toBe(true)
    expect(hasGpuDevice('Available devices:\n  Vulkan0: NVIDIA GeForce RTX 4060', 'CUDA')).toBe(false)
  })

  it('rejects a binary that can only run on the CPU', () => {
    expect(hasGpuDevice('Available devices:\n  (none)', 'Vulkan')).toBe(false)
    expect(hasGpuDevice('Available devices:\n  CPU0: x86_64', 'CUDA')).toBe(false)
    expect(hasGpuDevice('failed to list devices', 'CUDA')).toBe(false)
    expect(hasGpuDevice('Available devices:\n  Vulkan0: llvmpipe (LLVM 15.0.7)', 'Vulkan')).toBe(false)
    expect(hasGpuDevice('Available devices:\n  Vulkan0: Microsoft Basic Render Driver', 'Vulkan')).toBe(false)
  })
})

describe('offloadedGpuLayers', () => {
  it('reads the engine confirmation after a model load', () => {
    expect(offloadedGpuLayers('llama_model_load_tensors: offloaded 25/25 layers to GPU')).toBe(25)
    expect(offloadedGpuLayers('offloaded 0/25 layers to GPU')).toBe(0)
  })

  it('does not infer offload from a device list or requested layer count', () => {
    expect(offloadedGpuLayers('Available devices:\n  CUDA0: NVIDIA RTX 4060')).toBeNull()
    expect(offloadedGpuLayers('n_gpu_layers = 99')).toBeNull()
  })
})

describe('listedGpuMemoryMB', () => {
  it('reads the largest card of the backend from llama.cpp\'s device list', () => {
    const listing =
      'Available devices:\n  Vulkan0: NVIDIA GeForce RTX 3060 (Rev 1) (12288 MiB, 11800 MiB free)\n  Vulkan1: Intel UHD (4096 MiB, 4000 MiB free)'
    expect(listedGpuMemoryMB(listing, 'Vulkan')).toBe(12288)
    expect(listedGpuMemoryMB(listing, 'CUDA')).toBeNull()
    expect(listedGpuMemoryMB('failed to list devices', 'Vulkan')).toBeNull()
  })

  it('never reads a software Vulkan device, which reports host RAM, as GPU memory', () => {
    const listing =
      'Available devices:\n  Vulkan0: NVIDIA GeForce RTX 3060 (12288 MiB, 11800 MiB free)\n  Vulkan1: llvmpipe (LLVM 17.0.6, 256 bits) (64000 MiB, 64000 MiB free)'
    expect(listedGpuMemoryMB(listing, 'Vulkan')).toBe(12288)
    expect(
      listedGpuMemoryMB('Available devices:\n  Vulkan0: llvmpipe (32000 MiB, 32000 MiB free)', 'Vulkan')
    ).toBeNull()
  })
})

describe('listedGpuDevices', () => {
  const listing =
    'Available devices:\n' +
    '  Vulkan0: NVIDIA GeForce RTX 3070 (16225 MiB, 14548 MiB free)\n' +
    '  Vulkan1: NVIDIA GeForce GTX 1070 (8334 MiB, 7561 MiB free)\n'

  it('reads every card of the backend, in the engine\'s own order', () => {
    expect(listedGpuDevices(listing, 'Vulkan')).toEqual([
      { id: 'Vulkan0', name: 'NVIDIA GeForce RTX 3070', totalMB: 16225, freeMB: 14548 },
      { id: 'Vulkan1', name: 'NVIDIA GeForce GTX 1070', totalMB: 8334, freeMB: 7561 }
    ])
    expect(listedGpuDevices(listing, 'CUDA')).toEqual([])
    expect(listedGpuDevices('failed to list devices', 'Vulkan')).toEqual([])
  })

  it('keeps a parenthesised model name and a total-only memory line', () => {
    expect(
      listedGpuDevices(
        'Available devices:\n  CUDA0: NVIDIA GeForce RTX 3060 (Rev 1) (12288 MiB)',
        'CUDA'
      )
    ).toEqual([{ id: 'CUDA0', name: 'NVIDIA GeForce RTX 3060 (Rev 1)', totalMB: 12288, freeMB: null }])
    expect(
      listedGpuDevices('Available devices:\n  CUDA0: NVIDIA RTX 4090', 'CUDA')
    ).toEqual([{ id: 'CUDA0', name: 'NVIDIA RTX 4090', totalMB: null, freeMB: null }])
  })

  it('drops a software Vulkan device, which reports host RAM', () => {
    expect(
      listedGpuDevices(
        'Available devices:\n  Vulkan0: NVIDIA GeForce RTX 3060 (12288 MiB, 11800 MiB free)\n  Vulkan1: llvmpipe (LLVM 17.0.6, 256 bits) (64000 MiB, 64000 MiB free)',
        'Vulkan'
      ).map((device) => device.id)
    ).toEqual(['Vulkan0'])
  })
})

describe('totalGpuMemoryMB', () => {
  it('adds the cards up, and stays null when none reports memory', () => {
    expect(
      totalGpuMemoryMB([
        { id: 'CUDA0', name: 'A', totalMB: 16225, freeMB: 14548 },
        { id: 'CUDA1', name: 'B', totalMB: 8334, freeMB: 7561 }
      ])
    ).toBe(24559)
    expect(totalGpuMemoryMB([])).toBeNull()
    expect(totalGpuMemoryMB([{ id: 'CUDA0', name: 'A', totalMB: null, freeMB: null }])).toBeNull()
  })
})

describe('selectedGpuDevices', () => {
  const two = [
    { id: 'CUDA0', name: 'RTX 3070', totalMB: 16225, freeMB: 14548 },
    { id: 'CUDA1', name: 'GTX 1070', totalMB: 8334, freeMB: 7561 }
  ]

  it('uses every card when nothing is chosen', () => {
    expect(selectedGpuDevices(two, [])).toEqual(two)
  })

  it('keeps only the cards the choice names, by id or by name', () => {
    expect(selectedGpuDevices(two, ['CUDA1'])).toEqual([two[1]])
    expect(selectedGpuDevices(two, ['RTX 3070'])).toEqual([two[0]])
    expect(selectedGpuDevices(two, ['CUDA0', 'CUDA1'])).toEqual(two)
  })

  it('falls back to every card when the choice names none of this backend', () => {
    // The person chose a Vulkan card; the engine now runs CUDA, whose ids differ.
    expect(selectedGpuDevices(two, ['Vulkan0'])).toEqual(two)
    expect(selectedGpuDevices(two, ['A card that left the machine'])).toEqual(two)
  })
})

describe('deviceListArg / tensorSplitArg', () => {
  const two = [
    { id: 'CUDA0', name: 'RTX 3070', totalMB: 16225, freeMB: 14548 },
    { id: 'CUDA1', name: 'GTX 1070', totalMB: 8334, freeMB: 7561 }
  ]

  it('names every card for --device and none for a single card', () => {
    expect(deviceListArg(two)).toBe('CUDA0,CUDA1')
    expect(deviceListArg(two.slice(0, 1))).toBeUndefined()
  })

  it('proportions the split by free memory, reduced to small integers', () => {
    // 14548 and 7561 share no factor; llama.cpp normalises the pair itself.
    expect(tensorSplitArg(two)).toBe('14548,7561')
    expect(
      tensorSplitArg([
        { id: 'CUDA0', name: 'A', totalMB: 16384, freeMB: 12288 },
        { id: 'CUDA1', name: 'B', totalMB: 8192, freeMB: 6144 }
      ])
    ).toBe('2,1')
  })

  it('falls back to total memory when free memory is not reported', () => {
    expect(
      tensorSplitArg([
        { id: 'Vulkan0', name: 'A', totalMB: 16000, freeMB: null },
        { id: 'Vulkan1', name: 'B', totalMB: 8000, freeMB: null }
      ])
    ).toBe('2,1')
    expect(tensorSplitArg(two.slice(0, 1))).toBeUndefined()
  })
})

describe('offloadedLayerShare', () => {
  it('reads the placed and total layers from the last load', () => {
    expect(offloadedLayerShare('load_tensors: offloaded 31/49 layers to GPU')).toEqual({
      layers: 31,
      total: 49
    })
    expect(offloadedLayerShare('Available devices:')).toBeNull()
  })
})
