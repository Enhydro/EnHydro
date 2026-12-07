import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildLaunchArgs, launchArgsChanged } from '../llm/settings-math'
import {
  deleteTextLora,
  importTextLoraFile,
  listTextLoras,
  resolveTextLoraPath
} from '../llm/text-loras'
import { configureRuntime } from '../runtime-env'

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'enhydro-text-lora-test-'))

function makeFakeGguf(filePath: string): void {
  const buf = Buffer.alloc(2048)
  buf.write('GGUF', 0, 'ascii')
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, buf)
}

describe('text-loras', () => {
  beforeEach(() => {
    fs.mkdirSync(tmpRoot, { recursive: true })
    configureRuntime({ modelsDir: tmpRoot })
  })

  afterEach(() => {
    configureRuntime({ modelsDir: undefined })
    const loraFolder = path.join(tmpRoot, 'text-loras')
    if (fs.existsSync(loraFolder)) {
      fs.rmSync(loraFolder, { recursive: true, force: true })
    }
  })

  it('adds --lora and --lora-scaled flags to llama-server launch args', () => {
    const args = buildLaunchArgs({
      modelPath: '/models/base.gguf',
      mmProjPath: '',
      port: 8439,
      effectiveCtxSize: 8192,
      flashAttn: true,
      kvCacheType: 'f16',
      threads: undefined,
      batchSize: undefined,
      textLoras: [
        { path: '/loras/Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf', scale: 1 },
        { path: '/loras/style.gguf', scale: 0.75 }
      ]
    })

    expect(args).toContain('--lora')
    expect(args).toContain('/loras/Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf')
    expect(args).toContain('--lora-scaled')
    expect(args).toContain('/loras/style.gguf')
    expect(args).toContain('0.75')
  })

  it('triggers server respawn when textLoras change', () => {
    const baseState = {
      ctxSize: 8192,
      kvCacheType: 'f16' as const,
      flashAttn: true,
      gpuLayers: 99,
      threads: undefined,
      batchSize: undefined,
      textLoras: [{ path: 'a.gguf', scale: 1 }]
    }

    expect(launchArgsChanged({ textLoras: [{ path: 'a.gguf', scale: 1 }] }, baseState, false)).toBe(
      false
    )
    expect(
      launchArgsChanged({ textLoras: [{ path: 'a.gguf', scale: 0.5 }] }, baseState, false)
    ).toBe(true)
    expect(launchArgsChanged({ textLoras: [] }, baseState, false)).toBe(true)
  })

  it('imports, lists, resolves, and deletes valid GGUF LoRAs while blocking traversal', () => {
    const src = path.join(tmpRoot, 'Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf')
    makeFakeGguf(src)

    const imported = importTextLoraFile(src)
    expect(imported.filename).toBe('Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf')

    const listed = listTextLoras()
    expect(listed).toHaveLength(1)
    expect(listed[0]?.name).toBe('Ternary-Bonsai-2.5-27B-Uncensored-LoRA')

    expect(resolveTextLoraPath('Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf')).toBe(imported.path)
    expect(resolveTextLoraPath('../evil.gguf')).toBeNull()

    expect(deleteTextLora('Ternary-Bonsai-2.5-27B-Uncensored-LoRA.gguf')).toBe(true)
    expect(listTextLoras()).toHaveLength(0)
  })
})
