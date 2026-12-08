import { describe, expect, it } from 'vitest'
import {
  getExtensaModelManifest,
  QWEN4_35B_DFLASH2_MANIFEST,
  QWEN4_35B_NVFP4_MANIFEST
} from '../extensa-catalog'
import { validateSafetensorsManifest } from '../safetensors-dir'

describe('extensa-catalog', () => {
  it('validates the pinned Qwen4-35B-A3B-NVFP4 and Dflash2 manifests', () => {
    expect(validateSafetensorsManifest(QWEN4_35B_NVFP4_MANIFEST)).toBeNull()
    expect(validateSafetensorsManifest(QWEN4_35B_DFLASH2_MANIFEST)).toBeNull()
    expect(
      QWEN4_35B_NVFP4_MANIFEST.files.some((f) => f.relativePath.endsWith('.py'))
    ).toBe(false)
    expect(getExtensaModelManifest('qwen4-35b-a3b-nvfp4')).toBe(QWEN4_35B_NVFP4_MANIFEST)
    expect(getExtensaModelManifest('qwen4-35b-a3b-dflash2')).toBe(QWEN4_35B_DFLASH2_MANIFEST)
  })
})
