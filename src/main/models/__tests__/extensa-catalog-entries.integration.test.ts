import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  EXTENSA_CATALOG_ENTRIES,
  QWEN4_35B_DFLASH2_MANIFEST,
  QWEN4_35B_NVFP4_MANIFEST,
  isExtensaCompanionId,
  isExtensaModelId
} from '../extensa-catalog'

const support = vi.hoisted(() => ({
  report: {
    supportedPlatform: true,
    hasNvidiaDriver: true,
    driverVersion: null as string | null,
    packInstalled: false,
    binDir: null as string | null,
    systemRamBytes: 64 * 1024 ** 3,
    lowSystemRam: false
  }
}))
vi.mock('../../llm/extensa-runtime', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../llm/extensa-runtime')>()),
  evaluateExtensaSupport: () => support.report
}))

// Deleting also clears per-task role picks, which live in the encrypted SQLite settings store.
vi.mock('../../task-role-models', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../task-role-models')>()),
  clearTaskRolesFor: vi.fn()
}))

const originalDataDir = process.env.OFFGRID_DATA_DIR
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-extensa-entries-'))
process.env.OFFGRID_DATA_DIR = dataDir
const modelsDir = path.join(dataDir, 'models')

const manager = await import('../../models-manager')

const MAIN_ID = QWEN4_35B_NVFP4_MANIFEST.modelId
const DRAFTER_ID = QWEN4_35B_DFLASH2_MANIFEST.modelId

function installDir(manifest: { modelId: string; files: { relativePath: string }[] }): void {
  for (const file of manifest.files) {
    const target = path.join(modelsDir, manifest.modelId, ...file.relativePath.split('/'))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, 'x')
  }
  fs.writeFileSync(path.join(modelsDir, manifest.modelId, '.extensa-verified.json'), '{}')
}

type CatalogRow = { id: string; appOnly?: boolean; availabilityNote?: string }
const listed = async (): Promise<CatalogRow[]> => (await manager.getCatalog()).models as CatalogRow[]

beforeAll(() => fs.mkdirSync(modelsDir, { recursive: true }))
beforeEach(() => {
  support.report.supportedPlatform = true
  support.report.hasNvidiaDriver = true
  fs.rmSync(path.join(modelsDir, MAIN_ID), { recursive: true, force: true })
  fs.rmSync(path.join(modelsDir, DRAFTER_ID), { recursive: true, force: true })
  fs.rmSync(path.join(modelsDir, 'active-model.json'), { force: true })
})
afterAll(() => {
  if (originalDataDir === undefined) delete process.env.OFFGRID_DATA_DIR
  else process.env.OFFGRID_DATA_DIR = originalDataDir
  fs.rmSync(dataDir, { recursive: true, force: true })
})

describe('Extensa catalog entries', () => {
  it('derive every file from the pinned manifests', () => {
    for (const [id, manifest] of [
      [MAIN_ID, QWEN4_35B_NVFP4_MANIFEST],
      [DRAFTER_ID, QWEN4_35B_DFLASH2_MANIFEST]
    ] as const) {
      const entry = EXTENSA_CATALOG_ENTRIES.find((model) => model.id === id)!
      expect(entry.files).toEqual(
        manifest.files.map((file) => ({
          name: `${id}/${file.relativePath}`,
          url: file.url,
          sizeBytes: file.bytes,
          sha256: file.sha256,
          role: 'aux'
        }))
      )
      expect(entry.tags).toContain('Extensa')
      expect(entry.availabilityNote).toMatch(/Extensa CUDA runtime pack/)
    }
    const main = EXTENSA_CATALOG_ENTRIES.find((model) => model.id === MAIN_ID)!
    expect(main.minRamGb).toBeGreaterThanOrEqual(32)
    expect(isExtensaModelId(MAIN_ID)).toBe(true)
    expect(isExtensaCompanionId(DRAFTER_ID)).toBe(true)
    expect(isExtensaCompanionId(MAIN_ID)).toBe(false)
  })

  it('are offered on a supported NVIDIA host even without the runtime pack', async () => {
    const ids = (await listed()).map((model) => model.id)
    expect(ids).toEqual(expect.arrayContaining([MAIN_ID, DRAFTER_ID]))
    expect((await listed()).find((model) => model.id === MAIN_ID)?.appOnly).toBe(true)
  })

  it('are hidden without an NVIDIA driver or on an unsupported platform, unless installed', async () => {
    support.report.hasNvidiaDriver = false
    expect((await listed()).map((model) => model.id)).not.toContain(MAIN_ID)
    support.report.hasNvidiaDriver = true
    support.report.supportedPlatform = false
    expect((await listed()).map((model) => model.id)).not.toContain(DRAFTER_ID)

    installDir(QWEN4_35B_NVFP4_MANIFEST)
    expect((await listed()).map((model) => model.id)).toContain(MAIN_ID)
    expect((await listed()).map((model) => model.id)).not.toContain(DRAFTER_ID)
  })

  it('count as installed only when every manifest file is on disk', async () => {
    installDir(QWEN4_35B_NVFP4_MANIFEST)
    expect(await manager.listInstalled()).toContain(MAIN_ID)
    expect(await manager.listInstalled()).not.toContain(DRAFTER_ID)
    fs.rmSync(path.join(modelsDir, MAIN_ID, 'model-00011-of-00011.safetensors'))
    expect(await manager.listInstalled()).not.toContain(MAIN_ID)
  })

  it('select the model directory as the chat model path and refuse the drafter', async () => {
    installDir(QWEN4_35B_NVFP4_MANIFEST)
    installDir(QWEN4_35B_DFLASH2_MANIFEST)
    expect(await manager.setActiveModel(MAIN_ID)).toEqual({ success: true })
    const active = JSON.parse(fs.readFileSync(path.join(modelsDir, 'active-model.json'), 'utf8'))
    expect(active).toEqual({ id: MAIN_ID, primary: MAIN_ID, mmproj: null })
    expect(fs.statSync(path.join(modelsDir, active.primary)).isDirectory()).toBe(true)
    expect(await manager.setActiveModel(DRAFTER_ID)).toMatchObject({ success: false })
  })

  it('delete removes the whole directory, marker included', async () => {
    installDir(QWEN4_35B_NVFP4_MANIFEST)
    const result = await manager.deleteModel(MAIN_ID)
    expect(result.success).toBe(true)
    expect(fs.existsSync(path.join(modelsDir, MAIN_ID))).toBe(false)
  })
})
