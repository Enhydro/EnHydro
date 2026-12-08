import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { NVIDIA_DRIVER_FLOORS, nvidiaDriverMeets } from '@offgrid/models'
import {
  parsePerformancePackAsset,
  type PerformancePackAsset,
  type PerformancePackManifest,
  type PerformancePackStatus
} from '../shared/performance-pack'
import { dataDir, resourceFile } from './runtime-env'
import { PRODUCT_NAME } from '../shared/product-identity'
import {
  cachedNvidiaDriverVersion,
  hasLinuxNvidiaDriver,
  hasWindowsNvidiaDriver
} from './nvidia-driver'
import { engineSpawnEnv } from './llm/spawn-env'
import { pumpToFile } from './models/download-pump'

const execFileAsync = promisify(execFile)
const STALL_MS = 60_000
const SPACE_MARGIN_BYTES = 1024 ** 3
const LIVE_FILE = 'live-extensa.json'

let controller: AbortController | null = null
let task: Promise<void> | null = null
let phase: PerformancePackStatus['phase'] | null = null
let downloadedBytes = 0
let errorMessage: string | undefined
let notify: ((status: PerformancePackStatus) => void) | undefined

class StalledDownload extends Error {
  constructor() {
    super('The download stalled. Resume it to continue.')
  }
}

/** Validate raw archive entry paths and verbose tar listing lines against Zip-Slip, absolute paths, and links. */
export function validateArchiveEntries(paths: string[], verboseLines: string[] = []): string | null {
  for (const raw of verboseLines) {
    const line = raw.trim()
    if (!line) continue
    // In `tar -tvzf`, symlinks start with 'l' and hardlinks/devices with 'h'/'c'/'b'.
    if (/^[lhcb]/i.test(line) && /\s/.test(line)) {
      return `Archive contains a disallowed link or device entry: ${line}`
    }
  }
  for (const raw of paths) {
    const entry = raw.trim()
    if (!entry) continue
    if (/^[lhcb]/i.test(entry) && /\s/.test(entry)) {
      return `Archive contains a disallowed link or device entry: ${entry}`
    }
    const normalized = entry.replace(/\\/g, '/')
    if (
      normalized.startsWith('/') ||
      /^[A-Za-z]:/.test(normalized) ||
      normalized.split('/').includes('..')
    ) {
      return `Archive contains an unsafe path: ${entry}`
    }
  }
  return null
}

function packPlatform(): 'win32' | 'linux' | null {
  if (process.arch !== 'x64') return null
  return process.platform === 'win32' || process.platform === 'linux' ? process.platform : null
}

function liveFile(): string {
  return path.join(dataDir(), 'performance-packs', LIVE_FILE)
}

function liveAsset(): PerformancePackAsset | null {
  const platform = packPlatform()
  if (!platform) return null
  try {
    return parsePerformancePackAsset(JSON.parse(fs.readFileSync(liveFile(), 'utf8')), platform, 'extensa')
  } catch {
    return null
  }
}

function bundledAsset(): PerformancePackAsset | null {
  const platform = packPlatform()
  const manifestPath = resourceFile('performance-packs.json')
  if (!platform || !manifestPath) return null
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Partial<PerformancePackManifest>
    if (manifest.schemaVersion !== 1 || !manifest.extensa) return null
    return parsePerformancePackAsset(manifest.extensa[platform], platform, 'extensa')
  } catch {
    return null
  }
}

function manifestAsset(): PerformancePackAsset | null {
  return liveAsset() ?? bundledAsset()
}

function hasNvidiaDriver(): boolean {
  return process.platform === 'win32'
    ? hasWindowsNvidiaDriver()
    : process.platform === 'linux' && hasLinuxNvidiaDriver()
}

function minDriver(asset: PerformancePackAsset): string {
  return asset.minDriver ?? NVIDIA_DRIVER_FLOORS.cuda12[process.platform as 'win32' | 'linux']
}

function driverTooOld(asset: PerformancePackAsset): string | null {
  const driver = cachedNvidiaDriverVersion()
  if (!driver || driver === 'unknown') return null
  return nvidiaDriverMeets(driver, minDriver(asset)) ? null : driver
}

function packParents(): string[] {
  const legacy = path.join(dataDir(), 'performance-packs')
  const localAppData = process.platform === 'win32' ? process.env.LOCALAPPDATA : undefined
  if (!localAppData) return [legacy]
  const local = path.join(localAppData, PRODUCT_NAME, 'performance-packs')
  return [...new Set([local, legacy])]
}

function packName(asset: PerformancePackAsset): string {
  return `extensa-${asset.version}-${asset.sha256.slice(0, 12)}`
}

export function extensaBinaryName(): string {
  return process.platform === 'win32' ? 'extensa.exe' : 'extensa'
}

function installedBin(asset: PerformancePackAsset): string | null {
  for (const parent of packParents()) {
    const root = path.join(parent, packName(asset))
    try {
      if (
        fs.readFileSync(path.join(root, 'verified.sha256'), 'utf8').trim() !==
        asset.sha256.toLowerCase()
      ) {
        continue
      }
      const bin = path.join(root, 'bin')
      const exePath = path.join(bin, extensaBinaryName())
      if (fs.statSync(bin).isDirectory() && fs.statSync(exePath).isFile()) return bin
    } catch {
      // Not installed here.
    }
  }
  return null
}

/** The active verified Extensa binary directory, or null if not installed/unsupported. */
export function installedExtensaBin(): string | null {
  if (!packPlatform()) return null
  const asset = manifestAsset()
  return asset ? installedBin(asset) : null
}

/** Verify the Extensa executable matches its recorded receipt digest before spawning. */
export async function verifyExtensaBinaryIntegrity(exePath: string): Promise<boolean> {
  const binDir = path.dirname(exePath)
  const root = path.dirname(binDir)
  const receiptPath = path.join(root, 'binary.sha256')
  try {
    if (!fs.existsSync(receiptPath)) return false
    const expected = fs.readFileSync(receiptPath, 'utf8').trim().toLowerCase()
    if (!/^[a-f0-9]{64}$/.test(expected)) return false
    const actual = await digest(exePath)
    return actual === expected
  } catch {
    return false
  }
}

export function offerExtensaPack(asset: PerformancePackAsset): void {
  if (!packPlatform()) return
  const parsed = parsePerformancePackAsset(asset, packPlatform()!, 'extensa')
  if (!parsed) return
  if (liveAsset()?.sha256 !== parsed.sha256) {
    fs.mkdirSync(path.dirname(liveFile()), { recursive: true })
    const file = liveFile()
    fs.writeFileSync(`${file}.partial`, `${JSON.stringify(parsed, null, 2)}\n`)
    fs.renameSync(`${file}.partial`, file)
    publish()
  }
}

export function extensaPackStatus(): PerformancePackStatus {
  const asset = manifestAsset()
  if (!asset) return { phase: 'unavailable', bytes: 0, downloadedBytes: 0 }
  if (!hasNvidiaDriver()) return { phase: 'not-needed', bytes: 0, downloadedBytes: 0 }
  const driver = cachedNvidiaDriverVersion() ?? undefined
  if (installedBin(asset)) {
    return {
      phase: 'installed',
      bytes: asset.bytes,
      downloadedBytes: asset.bytes,
      version: asset.version,
      ...(driver ? { driver } : {})
    }
  }
  const tooOld = driverTooOld(asset)
  if (tooOld) {
    return {
      phase: 'driver-too-old',
      bytes: asset.bytes,
      downloadedBytes: 0,
      version: asset.version,
      driver: tooOld,
      minDriver: minDriver(asset)
    }
  }
  const parent = packParents()[0]!
  const root = path.join(parent, packName(asset))
  const archive = `${root}.tar.gz.part`
  const free = freeBytes(existingAncestor(parent))
  const onDisk =
    phase === null && fs.existsSync(archive) ? Math.min(fs.statSync(archive).size, asset.bytes) : 0
  return {
    phase: phase ?? (onDisk > 0 ? 'paused' : 'available'),
    bytes: asset.bytes,
    downloadedBytes: phase === null ? onDisk : downloadedBytes,
    version: asset.version,
    needBytes: neededBytes(asset, archive),
    ...(free === null ? {} : { freeBytes: free }),
    ...(driver ? { driver } : {}),
    ...(errorMessage ? { error: errorMessage } : {})
  }
}

export function onExtensaPackChanged(callback: (status: PerformancePackStatus) => void): void {
  notify = callback
}

function publish(): void {
  notify?.(extensaPackStatus())
}

function setPhase(next: PerformancePackStatus['phase']): void {
  phase = next
  publish()
}

function freeBytes(dir: string): number | null {
  try {
    const stat = fs.statfsSync(dir)
    return Number(stat.bavail) * Number(stat.bsize)
  } catch {
    return null
  }
}

function neededBytes(asset: PerformancePackAsset, archive: string): number {
  const partial = fs.existsSync(archive) ? Math.min(fs.statSync(archive).size, asset.bytes) : 0
  return asset.bytes - partial + (asset.extractedBytes ?? asset.bytes * 2) + SPACE_MARGIN_BYTES
}

function existingAncestor(dir: string): string {
  let current = dir
  while (!fs.existsSync(current) && path.dirname(current) !== current) current = path.dirname(current)
  return current
}

async function digest(file: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

function tarCommand(): string {
  if (process.platform !== 'win32') return 'tar'
  const system = path.join(
    process.env.SystemRoot ?? process.env.WINDIR ?? 'C:\\Windows',
    'System32',
    'tar.exe'
  )
  return fs.existsSync(system) ? system : 'tar'
}

async function smokeTest(exePath: string): Promise<boolean> {
  try {
    await execFileAsync(exePath, ['--help'], {
      timeout: 15_000,
      maxBuffer: 256 * 1024,
      windowsHide: true,
      env: {
        ...process.env,
        ...engineSpawnEnv({ platform: process.platform, binDir: path.dirname(exePath), currentEnv: process.env })
      }
    })
    return true
  } catch {
    return false
  }
}

async function fetchExtensaPack(asset: PerformancePackAsset, signal: AbortSignal): Promise<void> {
  const parent = packParents()[0]!
  const root = path.join(parent, packName(asset))
  const archive = `${root}.tar.gz.part`
  fs.mkdirSync(parent, { recursive: true })
  const free = freeBytes(parent)
  const need = neededBytes(asset, archive)
  if (free !== null && free < need) {
    const gb = (bytes: number): string => (bytes / 1024 ** 3).toFixed(1)
    throw new Error(`Needs ${gb(need)} GB free on this drive; it has ${gb(free)} GB.`)
  }

  let existing = fs.existsSync(archive) ? fs.statSync(archive).size : 0
  if (existing > asset.bytes) {
    fs.rmSync(archive, { force: true })
    existing = 0
  }
  downloadedBytes = existing
  if (existing < asset.bytes) {
    let response = await fetch(asset.url, {
      signal,
      headers: existing > 0 ? { Range: `bytes=${existing}-` } : undefined
    })
    if (response.status === 416) {
      await response.body?.cancel()
      fs.rmSync(archive, { force: true })
      existing = 0
      downloadedBytes = 0
      response = await fetch(asset.url, { signal })
    }
    if (!response.ok || !response.body) {
      throw new Error(`The download failed (HTTP ${response.status}). Try again.`)
    }
    const reader = response.body.getReader()
    const append = existing > 0 && response.status === 206
    if (!append && existing > 0) downloadedBytes = 0
    let lastProgressPublishedAt = Date.now()
    try {
      await pumpToFile(
        {
          async read() {
            signal.throwIfAborted()
            let timer: ReturnType<typeof setTimeout> | undefined
            try {
              return await Promise.race([
                reader.read(),
                new Promise<never>((_, reject) => {
                  timer = setTimeout(() => reject(new StalledDownload()), STALL_MS)
                })
              ])
            } finally {
              clearTimeout(timer)
            }
          }
        },
        fs.createWriteStream(archive, { flags: append ? 'a' : 'w' }),
        (bytes) => {
          if (downloadedBytes + bytes > asset.bytes) {
            throw new Error('The download is larger than expected.')
          }
          downloadedBytes += bytes
          const now = Date.now()
          if (now - lastProgressPublishedAt >= 250 || downloadedBytes === asset.bytes) {
            publish()
            lastProgressPublishedAt = now
          }
        }
      )
    } finally {
      void reader.cancel().catch(() => {})
    }
  }

  signal.throwIfAborted()
  setPhase('verifying')
  if (
    fs.statSync(archive).size !== asset.bytes ||
    (await digest(archive)) !== asset.sha256.toLowerCase()
  ) {
    fs.rmSync(archive, { force: true })
    downloadedBytes = 0
    throw new Error('The download was damaged. Download it again.')
  }

  const tar = tarCommand()
  const [{ stdout: pathOut }, { stdout: listOut }] = await Promise.all([
    execFileAsync(tar, ['-tzf', archive], {
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
      signal
    }),
    execFileAsync(tar, ['-tvzf', archive], {
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
      signal
    })
  ])
  const entryError = validateArchiveEntries(pathOut.split(/\r?\n/), listOut.split(/\r?\n/))
  if (entryError) {
    fs.rmSync(archive, { force: true })
    throw new Error(entryError)
  }

  signal.throwIfAborted()
  setPhase('installing')
  const staging = `${root}.staging`
  fs.rmSync(staging, { recursive: true, force: true })
  fs.mkdirSync(staging, { recursive: true })
  try {
    await execFileAsync(tar, ['--no-same-owner', '-xzf', archive, '-C', staging], {
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
      signal
    })
    const exePath = path.join(staging, 'bin', extensaBinaryName())
    if (!fs.statSync(exePath).isFile()) {
      throw new Error('The Extensa pack is missing its engine executable.')
    }
    const exeDigest = await digest(exePath)
    if (asset.binarySha256 && exeDigest !== asset.binarySha256.toLowerCase()) {
      throw new Error('The Extensa executable checksum did not match the signed manifest.')
    }

    signal.throwIfAborted()
    setPhase('testing')
    if (!(await smokeTest(exePath))) {
      throw new Error('Extensa failed its startup check on this machine.')
    }

    fs.writeFileSync(path.join(staging, 'verified.sha256'), `${asset.sha256.toLowerCase()}\n`)
    fs.writeFileSync(path.join(staging, 'binary.sha256'), `${exeDigest}\n`)
    fs.rmSync(root, { recursive: true, force: true })
    fs.renameSync(staging, root)
    fs.rmSync(archive, { force: true })
  } catch (error) {
    fs.rmSync(staging, { recursive: true, force: true })
    throw error
  }
}

export function startExtensaPack(): PerformancePackStatus {
  const asset = manifestAsset()
  if (!asset || !hasNvidiaDriver() || installedBin(asset) || driverTooOld(asset)) {
    return extensaPackStatus()
  }
  if (task !== null) return extensaPackStatus()
  phase = 'downloading'
  errorMessage = undefined
  controller = new AbortController()
  const signal = controller.signal
  publish()
  task = fetchExtensaPack(asset, signal)
    .then(() => {
      phase = 'installed'
    })
    .catch((error: unknown) => {
      if (signal.aborted) phase = 'paused'
      else if (error instanceof StalledDownload) {
        phase = 'paused'
        errorMessage = error.message
      } else {
        phase = 'failed'
        errorMessage = error instanceof Error ? error.message : String(error)
      }
    })
    .finally(() => {
      controller = null
      task = null
      publish()
    })
  return extensaPackStatus()
}

export function pauseExtensaPack(): PerformancePackStatus {
  controller?.abort(new Error('Download paused'))
  return extensaPackStatus()
}
