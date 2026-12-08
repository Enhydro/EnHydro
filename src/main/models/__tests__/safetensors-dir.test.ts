import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { isValidSafetensorsFile } from '../download-verify'
import {
  safeModelChildPath,
  validateSafetensorsManifest,
  verifyAndPromoteSafetensorsDir,
  type SafetensorsDirManifest
} from '../safetensors-dir'

const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

function makeSafetensorsBuffer(headerObj: Record<string, unknown>, payloadSize = 16): Buffer {
  const headerJson = Buffer.from(JSON.stringify(headerObj), 'utf8')
  const lenBuf = Buffer.alloc(8)
  lenBuf.writeBigUInt64LE(BigInt(headerJson.length), 0)
  return Buffer.concat([lenBuf, headerJson, Buffer.alloc(payloadSize)])
}

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex')
}

describe('safetensors-dir', () => {
  it('blocks path traversal and non-HuggingFace origins', () => {
    expect(safeModelChildPath('/models/qwen4', '../escape.safetensors')).toBeNull()
    expect(safeModelChildPath('/models/qwen4', '/abs/file.safetensors')).toBeNull()
    expect(safeModelChildPath('/models/qwen4', 'model-00001.safetensors')).not.toBeNull()

    const badManifest: SafetensorsDirManifest = {
      modelId: 'qwen4-35b-a3b-nvfp4',
      revision: '0123456789abcdef0123456789abcdef01234567',
      files: [
        {
          relativePath: 'config.json',
          bytes: 2,
          sha256: 'a'.repeat(64),
          url: 'https://evil.example.com/config.json'
        },
        {
          relativePath: 'model.safetensors',
          bytes: 32,
          sha256: 'b'.repeat(64),
          url: 'https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/main/model.safetensors'
        }
      ]
    }
    expect(validateSafetensorsManifest(badManifest)).toMatch(/Disallowed download origin/i)
  })

  it('requires a pinned 40-char commit SHA revision', () => {
    const unpinned: SafetensorsDirManifest = {
      modelId: 'qwen4-35b-a3b-nvfp4',
      revision: 'main',
      files: [
        {
          relativePath: 'config.json',
          bytes: 2,
          sha256: 'a'.repeat(64),
          url: 'https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/main/config.json'
        },
        {
          relativePath: 'model.safetensors',
          bytes: 32,
          sha256: 'b'.repeat(64),
          url: 'https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/main/model.safetensors'
        }
      ]
    }
    expect(validateSafetensorsManifest(unpinned)).toMatch(/40-character/i)
  })

  it('validates safetensors headers and promotes verified staging directories atomically', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'safetensors-dir-test-'))
    tempDirs.push(root)
    const staging = path.join(root, '.staging', 'qwen4')
    const finalDir = path.join(root, 'qwen4')
    fs.mkdirSync(staging, { recursive: true })

    const configBuf = Buffer.from(JSON.stringify({ architectures: ['Qwen4MoeForCausalLM'] }))
    const shardBuf = makeSafetensorsBuffer({
      weight: { dtype: 'F16', shape: [2, 4], data_offsets: [0, 16] }
    })

    fs.writeFileSync(path.join(staging, 'config.json'), configBuf)
    fs.writeFileSync(path.join(staging, 'model.safetensors'), shardBuf)
    expect(isValidSafetensorsFile(path.join(staging, 'model.safetensors'))).toBe(true)

    const rev = '0123456789abcdef0123456789abcdef01234567'
    const manifest: SafetensorsDirManifest = {
      modelId: 'qwen4',
      revision: rev,
      files: [
        {
          relativePath: 'config.json',
          bytes: configBuf.length,
          sha256: sha256(configBuf),
          url: `https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/${rev}/config.json`
        },
        {
          relativePath: 'model.safetensors',
          bytes: shardBuf.length,
          sha256: sha256(shardBuf),
          url: `https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/${rev}/model.safetensors`
        }
      ]
    }

    const err = await verifyAndPromoteSafetensorsDir(manifest, staging, finalDir)
    expect(err).toBeNull()
    expect(fs.existsSync(path.join(finalDir, '.extensa-verified.json'))).toBe(true)
    expect(fs.existsSync(staging)).toBe(false)
  })
})
