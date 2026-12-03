// Remote recommended-model catalog: a JSON file each app keeps in its own public GitHub repo
// (OGAD → catalog/models.json, OGAM → catalog/models.json). A new curated model ships by editing
// that file, not by releasing the app. The bundled lists stay as the offline fallback: the remote
// catalog only adds models or replaces bundled ones by key, never removes one, so an installed
// model always keeps its entry.
//
// Each app's catalog has its own sections and entry shapes. This file owns everything the two
// share: the envelope, the fetch with a cache port, per-entry validation, and the merge rule.

import { deriveKind } from './capabilities'
import type { ModelEntry, ModelFile, ModelKind } from './types'

/** The highest catalog schema this build understands. A newer file is ignored, not misread. */
export const REMOTE_CATALOG_SCHEMA_VERSION = 1

const FETCH_TIMEOUT_MS = 15_000

export const DESKTOP_CATALOG_URL =
  'https://raw.githubusercontent.com/off-grid-ai/OGAD/main/catalog/models.json'
export const MOBILE_CATALOG_URL =
  'https://raw.githubusercontent.com/off-grid-ai/OGAM/main/catalog/models.json'

export type CatalogFetch = (
  url: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> }
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>

/** Where an app keeps the last good catalog file (a file on desktop, AsyncStorage on mobile). */
export interface CatalogCache {
  read(): Promise<string | null>
  write(raw: string): Promise<void>
}

export interface RemoteCatalogEnvelope<S> {
  schemaVersion: number
  updatedAt: string
  sections: S
}

export interface CachedCatalog<S> extends RemoteCatalogEnvelope<S> {
  /** When this device last fetched the file (ms since epoch). */
  fetchedAt: number
}

export type CatalogRefreshResult<S> =
  | { status: 'updated' | 'unchanged'; catalog: CachedCatalog<S> }
  | { status: 'failed'; error: string; catalog: CachedCatalog<S> | null }

export interface RemoteCatalogSource<S> {
  url: string
  fetch: CatalogFetch
  cache: CatalogCache
  /** Turns the raw `sections` object into valid sections, dropping malformed entries. */
  parseSections(raw: unknown): S
  now?: () => number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads a catalog file. Null when it is not a catalog or needs a newer app. */
export function parseCatalogEnvelope<S>(
  raw: unknown,
  parseSections: (raw: unknown) => S
): RemoteCatalogEnvelope<S> | null {
  if (!isRecord(raw)) return null
  const version = raw.schemaVersion
  if (typeof version !== 'number' || version < 1 || version > REMOTE_CATALOG_SCHEMA_VERSION) {
    return null
  }
  if (typeof raw.updatedAt !== 'string') return null
  return { schemaVersion: version, updatedAt: raw.updatedAt, sections: parseSections(raw.sections) }
}

/** The last good catalog this device fetched, or null. */
export async function loadCachedCatalog<S>(
  source: Pick<RemoteCatalogSource<S>, 'cache' | 'parseSections'>
): Promise<CachedCatalog<S> | null> {
  let raw: string | null
  try {
    raw = await source.cache.read()
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    const envelope = parseCatalogEnvelope(parsed, source.parseSections)
    if (!envelope || !isRecord(parsed) || typeof parsed.fetchedAt !== 'number') return null
    return { ...envelope, fetchedAt: parsed.fetchedAt }
  } catch {
    return null
  }
}

/**
 * Fetches the catalog, validates it and caches it. On any failure the last good cached catalog
 * is returned with the error, so a bad push or no network never takes models away.
 */
export async function refreshRemoteCatalog<S>(
  source: RemoteCatalogSource<S>
): Promise<CatalogRefreshResult<S>> {
  const now = source.now ?? Date.now
  const previous = await loadCachedCatalog(source)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await source.fetch(source.url, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' }
    })
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
    const envelope = parseCatalogEnvelope(JSON.parse(await response.text()), source.parseSections)
    if (!envelope) throw new Error('Catalog file is not readable by this version')
    const catalog: CachedCatalog<S> = { ...envelope, fetchedAt: now() }
    await source.cache.write(JSON.stringify(catalog))
    // With no cached copy the person sees the bundled lists, which is what an empty catalog
    // gives too: compare what each copy adds to them, not whether a copy existed.
    const unchanged =
      stableJson(effectiveSections(previous?.sections)) ===
      stableJson(effectiveSections(catalog.sections))
    return { status: unchanged ? 'unchanged' : 'updated', catalog }
  } catch (error) {
    const message = controller.signal.aborted
      ? 'Catalog request timed out'
      : error instanceof Error
        ? error.message
        : String(error)
    return { status: 'failed', error: message, catalog: previous }
  } finally {
    clearTimeout(timer)
  }
}

/** JSON with object keys sorted, so two equal values always serialize the same. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    isRecord(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v
  )
}

/** The sections that add anything: an empty or missing list merges to the bundled list alone. */
function effectiveSections(sections: unknown): Record<string, unknown> {
  if (!isRecord(sections)) return {}
  return Object.fromEntries(
    Object.entries(sections).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0))
  )
}

export interface MergedCatalogChanges<T> {
  /** Entries whose key the earlier list did not have. */
  added: T[]
  /** Entries with a key the earlier list had, but different contents. */
  changed: T[]
  /** Entries of the earlier list whose key is gone. */
  removed: T[]
}

/**
 * What a check did to one merged list the person sees: compare the list before the check with
 * the list after it (both from mergeCatalogEntries, so the bundled list is the baseline when no
 * catalog was cached). Nothing added, changed or removed means the list is up to date.
 */
export function diffMergedCatalog<T>(
  before: readonly T[],
  after: readonly T[],
  key: (entry: T) => string
): MergedCatalogChanges<T> {
  const earlier = new Map(before.map((entry) => [key(entry), stableJson(entry)]))
  const later = new Set(after.map(key))
  const added: T[] = []
  const changed: T[] = []
  for (const entry of after) {
    const previous = earlier.get(key(entry))
    if (previous === undefined) added.push(entry)
    else if (previous !== stableJson(entry)) changed.push(entry)
  }
  const removed = before.filter((entry) => !later.has(key(entry)))
  return { added, changed, removed }
}

/**
 * Bundled list + remote list → one list. Remote entries come first, in the catalog's order, and
 * replace a bundled entry with the same key. Bundled entries the catalog does not name follow.
 */
export function mergeCatalogEntries<T>(
  bundled: readonly T[],
  remote: readonly T[] | undefined,
  key: (entry: T) => string
): T[] {
  if (!remote || remote.length === 0) return [...bundled]
  const seen = new Set<string>()
  const merged: T[] = []
  for (const entry of remote) {
    const k = key(entry)
    if (seen.has(k)) continue
    seen.add(k)
    merged.push(entry)
  }
  for (const entry of bundled) {
    if (!seen.has(key(entry))) merged.push(entry)
  }
  return merged
}

// ── Field readers: an entry with a wrong required field is dropped, a wrong optional one is unset.

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)
const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined
const bool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined)
const https = (v: unknown): string | undefined => {
  const s = str(v)
  return s && s.startsWith('https://') ? s : undefined
}
const strList = (v: unknown): string[] | undefined =>
  Array.isArray(v) && v.every((x) => typeof x === 'string') ? (v as string[]) : undefined
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined =>
  allowed.includes(v as T) ? (v as T) : undefined

function withoutUndefined<T extends object>(entry: T): T {
  return Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)) as T
}

function parseList<T>(raw: unknown, parse: (entry: Record<string, unknown>) => T | null): T[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: T[] = []
  for (const entry of raw) {
    if (!isRecord(entry)) continue
    const parsed = parse(entry)
    if (parsed) out.push(withoutUndefined(parsed as object) as T)
  }
  return out
}

// ── Desktop (OGAD): full ModelEntry records, every kind, file URLs included.

export interface DesktopCatalogSections {
  models?: ModelEntry[]
}

const MODEL_KINDS: readonly ModelKind[] = [
  'text',
  'vision',
  'computer_use',
  'image',
  'video',
  'voice',
  'transcription'
]
const FILE_ROLES = ['primary', 'mmproj', 'tokenizer', 'aux'] as const

function parseModelFile(raw: unknown): ModelFile | null {
  if (!isRecord(raw)) return null
  const name = str(raw.name)
  const url = https(raw.url)
  // A file name is a path on disk: no directories, no traversal.
  if (!name || !url || /[\\/]|^\.\.?$/.test(name)) return null
  return withoutUndefined({
    name,
    url,
    sizeBytes: num(raw.sizeBytes),
    sha256: str(raw.sha256),
    role: oneOf(raw.role, FILE_ROLES)
  })
}

export function parseDesktopModelEntry(raw: Record<string, unknown>): ModelEntry | null {
  const id = str(raw.id)
  const name = str(raw.name)
  const kind = oneOf(raw.kind, MODEL_KINDS)
  if (!id || !name || !kind || !Array.isArray(raw.files)) return null
  const files = raw.files.map(parseModelFile)
  if (files.length === 0 || files.some((f) => f === null)) return null
  const valid = files as ModelFile[]
  return {
    id,
    sourceModelId: str(raw.sourceModelId),
    name,
    kind: deriveKind(valid, kind),
    org: str(raw.org),
    description: str(raw.description),
    params: num(raw.params),
    minRamGb: num(raw.minRamGb),
    quant: str(raw.quant),
    quantOf: str(raw.quantOf),
    quantLabel: str(raw.quantLabel),
    files: valid,
    imageModes: strList(raw.imageModes)?.filter((m): m is 'txt2img' | 'img2img' =>
      m === 'txt2img' || m === 'img2img'
    ),
    videoModes: strList(raw.videoModes)?.filter((m): m is 'text-to-video' => m === 'text-to-video'),
    isNew: bool(raw.isNew),
    grounder: bool(raw.grounder),
    availability: oneOf(raw.availability, ['ready', 'coming_soon'] as const),
    availabilityNote: str(raw.availabilityNote),
    tags: strList(raw.tags),
    runtime: oneOf(raw.runtime, ['sd-cli', 'mflux'] as const),
    engine: oneOf(raw.engine, ['whisper', 'parakeet', 'qwen3-asr'] as const),
    releaseDate: str(raw.releaseDate),
    quality: num(raw.quality),
    activeParams: num(raw.activeParams),
    supersededBy: str(raw.supersededBy),
    minLlamaBuild: num(raw.minLlamaBuild),
    nonCommercial: bool(raw.nonCommercial)
  }
}

export function parseDesktopCatalogSections(raw: unknown): DesktopCatalogSections {
  if (!isRecord(raw)) return {}
  return withoutUndefined({ models: parseList(raw.models, parseDesktopModelEntry) })
}

// ── Mobile (OGAM): the shapes the phone app already uses for each modality.

/** A recommended GGUF chat/vision repo. Files are resolved live from Hugging Face. */
export interface MobileTextCatalogModel {
  id: string
  name: string
  params: number
  description: string
  minRam: number
  maxRam?: number
  type: 'text' | 'vision'
  org: string
  isNew?: boolean
  /** Active parameters (billions) of a mixture-of-experts model. */
  activeParams?: number
  /** Research-only licence. */
  nonCommercial?: boolean
}

/** A whisper.cpp ggml speech-to-text model. `size` is in MB. */
export interface MobileWhisperCatalogModel {
  id: string
  name: string
  size: number
  lang: 'en' | 'multi'
  url: string
  description: string
}

/** An Apple Core ML Stable Diffusion repo (iOS image generation). */
export interface MobileCoreMLCatalogRepo {
  repo: string
  name: string
  description: string
  /** 'split_einsum' (default, ANE) or 'original' (CPU/GPU, lower peak memory). */
  variant?: 'original'
}

/** A pinned LiteRT-LM model file (Android GPU chat). */
export interface MobileLiteRTCatalogEntry {
  fileName: string
  hfRepoId: string
  commitHash: string
  sizeBytes: number
  displayName: string
  highlight: string
  liteRTVision: boolean
  liteRTAudio: boolean
  maxContextTokens?: number
  confirmDownload?: { title: string; message: string }
}

export interface MobileCatalogSections {
  /** The pool each phone picks Fast, Balanced and Best from (and catalog search): full entries
   *  with file sizes and `quality`, the same shape as desktop's. Merged over the shared CATALOG. */
  models?: ModelEntry[]
  text?: MobileTextCatalogModel[]
  transcription?: MobileWhisperCatalogModel[]
  coreml?: MobileCoreMLCatalogRepo[]
  litert?: MobileLiteRTCatalogEntry[]
}

/** Merge keys, one per mobile section. */
export const mobileCatalogKey = {
  models: (m: ModelEntry) => m.id,
  text: (m: MobileTextCatalogModel) => m.id,
  transcription: (m: MobileWhisperCatalogModel) => m.id,
  coreml: (r: MobileCoreMLCatalogRepo) => `${r.repo}#${r.variant ?? 'split_einsum'}`,
  litert: (e: MobileLiteRTCatalogEntry) => e.fileName
}

function parseMobileText(raw: Record<string, unknown>): MobileTextCatalogModel | null {
  const id = str(raw.id)
  const name = str(raw.name)
  const params = num(raw.params)
  const minRam = num(raw.minRam)
  const type = oneOf(raw.type, ['text', 'vision'] as const)
  if (!id || !name || params === undefined || minRam === undefined || !type) return null
  return {
    id,
    name,
    params,
    description: str(raw.description) ?? '',
    minRam,
    maxRam: num(raw.maxRam),
    type,
    org: str(raw.org) ?? id.split('/')[0],
    isNew: bool(raw.isNew),
    activeParams: num(raw.activeParams),
    nonCommercial: bool(raw.nonCommercial)
  }
}

function parseMobileWhisper(raw: Record<string, unknown>): MobileWhisperCatalogModel | null {
  const id = str(raw.id)
  const name = str(raw.name)
  const size = num(raw.size)
  const lang = oneOf(raw.lang, ['en', 'multi'] as const)
  const url = https(raw.url)
  // The id becomes a file name (ggml-<id>.bin): plain names only.
  if (!id || !/^[\w.-]+$/.test(id) || id.startsWith('.') || !name || size === undefined || !lang || !url) {
    return null
  }
  return { id, name, size, lang, url, description: str(raw.description) ?? '' }
}

function parseMobileCoreML(raw: Record<string, unknown>): MobileCoreMLCatalogRepo | null {
  const repo = str(raw.repo)
  const name = str(raw.name)
  if (!repo || !name || !repo.includes('/')) return null
  return {
    repo,
    name,
    description: str(raw.description) ?? '',
    variant: oneOf(raw.variant, ['original'] as const)
  }
}

function parseMobileLiteRT(raw: Record<string, unknown>): MobileLiteRTCatalogEntry | null {
  const fileName = str(raw.fileName)
  const hfRepoId = str(raw.hfRepoId)
  const commitHash = str(raw.commitHash)
  const sizeBytes = num(raw.sizeBytes)
  const displayName = str(raw.displayName)
  if (!fileName || /[\\/]/.test(fileName) || !hfRepoId || !commitHash || !sizeBytes || !displayName) {
    return null
  }
  const confirm = isRecord(raw.confirmDownload) ? raw.confirmDownload : undefined
  const title = str(confirm?.title)
  const message = str(confirm?.message)
  return {
    fileName,
    hfRepoId,
    commitHash,
    sizeBytes,
    displayName,
    highlight: str(raw.highlight) ?? '',
    liteRTVision: bool(raw.liteRTVision) ?? false,
    liteRTAudio: bool(raw.liteRTAudio) ?? false,
    maxContextTokens: num(raw.maxContextTokens),
    confirmDownload: title && message ? { title, message } : undefined
  }
}

export function parseMobileCatalogSections(raw: unknown): MobileCatalogSections {
  if (!isRecord(raw)) return {}
  return withoutUndefined({
    models: parseList(raw.models, parseDesktopModelEntry),
    text: parseList(raw.text, parseMobileText),
    transcription: parseList(raw.transcription, parseMobileWhisper),
    coreml: parseList(raw.coreml, parseMobileCoreML),
    litert: parseList(raw.litert, parseMobileLiteRT)
  })
}
