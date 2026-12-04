import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const electronBoundary = vi.hoisted(() => ({
  appData: '',
  isPackaged: false,
  setName: vi.fn(),
  setPath: vi.fn(),
  exit: vi.fn(),
  getPath: vi.fn((name: string) => {
    if (name !== 'appData') throw new Error(`Unexpected Electron path: ${name}`)
    return electronBoundary.appData
  })
}))

vi.mock('electron', () => ({
  app: {
    get isPackaged() {
      return electronBoundary.isPackaged
    },
    getPath: electronBoundary.getPath,
    setName: electronBoundary.setName,
    setPath: electronBoundary.setPath,
    exit: electronBoundary.exit
  }
}))

let root = ''
const originalOverride = process.env.OFFGRID_USER_DATA

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-user-data-'))
  electronBoundary.appData = root
  electronBoundary.isPackaged = false
  delete process.env.OFFGRID_USER_DATA
})

afterEach(() => {
  if (originalOverride === undefined) delete process.env.OFFGRID_USER_DATA
  else process.env.OFFGRID_USER_DATA = originalOverride
  fs.rmSync(root, { recursive: true, force: true })
})

describe('user-data bootstrap', () => {
  // The visible product name is EnHydro Desktop (src/shared/product-identity.ts). A profile
  // created under the product's earlier name stays where it is; a new install gets the new name.
  it('uses an explicit profile and restores the visible product name', async () => {
    const profile = path.join(root, 'explicit-profile')
    process.env.OFFGRID_USER_DATA = profile

    const bootstrap = await import('../bootstrap/user-data')

    expect(fs.statSync(profile).isDirectory()).toBe(true)
    expect(electronBoundary.setPath).toHaveBeenCalledWith('userData', profile)
    bootstrap.restoreCanonicalProductName()
    expect(electronBoundary.setName).toHaveBeenLastCalledWith('EnHydro Desktop')
  })

  it('gives a dev build its own profile and leaves the real one untouched', async () => {
    await import('../bootstrap/user-data')

    const dev = path.join(root, 'EnHydro Desktop Dev')
    expect(fs.statSync(dev).isDirectory()).toBe(true)
    expect(electronBoundary.setPath).toHaveBeenCalledWith('userData', dev)
    expect(fs.existsSync(path.join(root, 'EnHydro Desktop'))).toBe(false)
  })

  it('keeps using a released profile saved under the earlier product name', async () => {
    electronBoundary.isPackaged = true
    const earlier = path.join(root, 'Off Grid AI Desktop')
    fs.mkdirSync(earlier, { recursive: true })
    fs.writeFileSync(path.join(earlier, 'memories.db'), 'database')

    await import('../bootstrap/user-data')

    expect(electronBoundary.setPath).toHaveBeenCalledWith('userData', earlier)
    expect(fs.readFileSync(path.join(earlier, 'memories.db'), 'utf8')).toBe('database')
    expect(fs.existsSync(path.join(root, 'EnHydro Desktop'))).toBe(false)
  })

  it('moves legacy model and database data into the canonical profile', async () => {
    // The real profile: only a released build owns it and carries old data forward.
    electronBoundary.isPackaged = true
    const legacyModels = path.join(root, 'My Memories', 'models')
    const legacyDatabase = path.join(root, 'my-memories', 'memories.db')
    fs.mkdirSync(legacyModels, { recursive: true })
    fs.mkdirSync(path.dirname(legacyDatabase), { recursive: true })
    fs.writeFileSync(path.join(legacyModels, 'model.gguf'), 'model')
    fs.writeFileSync(legacyDatabase, 'database')

    await import('../bootstrap/user-data')

    const canonical = path.join(root, 'EnHydro Desktop')
    expect(fs.readFileSync(path.join(canonical, 'models', 'model.gguf'), 'utf8')).toBe('model')
    expect(fs.readFileSync(path.join(canonical, 'memories.db'), 'utf8')).toBe('database')
    expect(electronBoundary.setPath).toHaveBeenCalledWith('userData', canonical)
  })
})
