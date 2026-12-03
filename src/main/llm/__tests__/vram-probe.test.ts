import { describe, expect, it } from 'vitest'
import { nvidiaSmiPath, parseCudaVramDevices } from '../vram-probe'

// The filesystem is the boundary: which driver files exist on this machine.
const installed =
  (...files: string[]) =>
  (file: string): boolean =>
    files.includes(file)

describe('nvidiaSmiPath', () => {
  it('runs nvidia-smi from where the driver installs it, never from PATH', () => {
    expect(nvidiaSmiPath('linux', installed('/usr/bin/nvidia-smi'))).toBe('/usr/bin/nvidia-smi')
    expect(nvidiaSmiPath('linux', installed('/usr/local/nvidia/bin/nvidia-smi'))).toBe(
      '/usr/local/nvidia/bin/nvidia-smi'
    )
    expect(
      nvidiaSmiPath(
        'win32',
        installed('C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe')
      )
    ).toBe('C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe')
  })

  it('finds none where no driver is installed, or on a Mac', () => {
    expect(nvidiaSmiPath('linux', installed())).toBeNull()
    expect(nvidiaSmiPath('darwin', installed('/usr/bin/nvidia-smi'))).toBeNull()
  })
})

describe('parseCudaVramDevices', () => {
  it('reads every card, keeping nvidia-smi\'s own index and name', () => {
    expect(
      parseCudaVramDevices(
        '0, GeForce GTX 1070, 7561, 8192\n1, GeForce RTX 3070, 14548, 16384\n'
      )
    ).toEqual([
      { index: 0, name: 'GeForce GTX 1070', freeMB: 7561, totalMB: 8192 },
      { index: 1, name: 'GeForce RTX 3070', freeMB: 14548, totalMB: 16384 }
    ])
  })

  it('drops a card whose memory the driver does not report', () => {
    // The driver on this machine answers [N/A] for both memory fields.
    expect(parseCudaVramDevices('0, GeForce GTX 1070, [N/A], [N/A]')).toEqual([])
    expect(parseCudaVramDevices('')).toEqual([])
  })
})
