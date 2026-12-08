// One place that turns any model reference into the name a person reads.
//
// Model references arrive in many shapes: a catalog id ("unsloth/Qwen3.5-2B-GGUF"), a
// file name ("ggml-large-v3-turbo.bin"), an absolute path, an imported id ("local:..."),
// a discovered id ("external:..."), a remote server id ("remote-vision:<server>:<model>"),
// a raw provider id ("decider-0.8b-q8_0", "qwen3:8b") or an engine token ("whisper").
// Every screen asks this resolver. None of them parses an id on its own.

import { CATALOG } from './catalog'

/** A catalog-shaped entry the resolver can match: by id, or by any of its files. */
export interface ModelNameCatalogEntry {
  id: string
  name?: string
  kind?: string
  /** For a downloaded quant: the catalog model it belongs to. */
  sourceModelId?: string
  files?: ReadonlyArray<{ name: string; role?: string }>
}

/** A free-form Hugging Face download, as the app's download registry records it. */
export interface ModelNameDownloadedEntry {
  id: string
  name?: string
  familyId?: string
  kind?: string
  files: readonly string[]
}

/** An imported ("local:") or discovered ("external:") model file. */
export interface ModelNameLocalEntry {
  id: string
  name?: string
  kind?: string
  primary: string
  mmproj?: string
}

/** One remote server's advertised models. */
export interface ModelNameRemoteServer {
  serverId: string
  models: ReadonlyArray<{ id: string; name?: string; kind?: string }>
}

export interface ModelNameSources {
  /** Extra catalog entries (an app's own catalog, or a merged list). The shared catalog is always included. */
  catalog?: readonly ModelNameCatalogEntry[]
  downloaded?: readonly ModelNameDownloadedEntry[]
  locals?: readonly ModelNameLocalEntry[]
  remote?: readonly ModelNameRemoteServer[]
}

export interface ModelDescription {
  /** The reference as given. */
  id: string
  /** The name to show. Never a file name, a path or an "org/repo" id. */
  displayName: string
  kind?: string
  /** The catalog entry the reference resolved to, when there is one. */
  catalogId?: string
}

const REMOTE_PREFIX = 'remote-vision:'
const MTP_SUFFIX = '+MTP'

const ENGINE_NAMES: Record<string, string> = {
  whisper: 'Whisper',
  'whisper-cli': 'Whisper',
  'whisper.cpp': 'Whisper',
  parakeet: 'Parakeet',
  'sherpa-onnx': 'Parakeet',
  'qwen3-asr': 'Qwen3-ASR',
  kokoro: 'Kokoro',
  piper: 'Piper',
  'llama-server': 'Chat model',
  'sd-cli': 'Image model',
  'sd-server': 'Image model',
  mflux: 'Image model'
}

const MODEL_FILE_EXTENSION = /\.(?:gguf|bin|onnx|safetensors|ckpt|pt|pth|mlpackage|mlmodelc|json|txt)$/i
const SPLIT_SUFFIX = /-\d{5}-of-\d{5}$/i
const FORMAT_SUFFIX = /[-_.](?:gguf|ggml|onnx|mlx|awq|gptq|exl2)$/i

const FIXED_QUANT_TOKENS = new Set([
  'f16',
  'f32',
  'bf16',
  'fp16',
  'fp32',
  'fp8',
  'fp4',
  'nvfp4',
  'mxfp4',
  'int8',
  'int4',
  'q4f16'
])

function isAsciiAlnum(code: number): boolean {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
}

function isQuantPrefixSep(ch: string): boolean {
  return ch === '-' || ch === '_' || ch === '.'
}

/** Strip a trailing quantization tag (e.g. "-q4_k_m", "_ud-q4_0", ".bf16") in linear time. */
function stripQuantSuffix(value: string): string {
  let cutAt: number | null = null
  let segEnd = value.length
  let i = value.length - 1
  if (i < 0 || !isAsciiAlnum(value.charCodeAt(i))) return value

  while (i >= 0) {
    while (i >= 0 && isAsciiAlnum(value.charCodeAt(i))) i--
    const segStart = i + 1
    if (segStart === segEnd) break
    const seg = value.slice(segStart, segEnd).toLowerCase()
    if (i < 0) break

    const sep = value[i]!
    if (!isQuantPrefixSep(sep)) break

    if (segEnd === value.length && FIXED_QUANT_TOKENS.has(seg)) {
      cutAt = i
    }

    if (/^i?q\d$/.test(seg)) {
      cutAt = i
      if (
        i >= 4 &&
        (sep === '-' || sep === '_') &&
        value.slice(i - 2, i).toLowerCase() === 'ud' &&
        isQuantPrefixSep(value[i - 3]!)
      ) {
        cutAt = i - 3
      }
    }

    if (sep !== '_') break
    segEnd = i
    i--
  }

  return cutAt === null ? value : value.slice(0, cutAt)
}

function basename(value: string): string {
  return value.split(/[\\/]/).filter(Boolean).pop() ?? value
}

/** Whether a name is still in a machine form: a path, a file name or an "org/repo" id. */
export function isRawModelName(name: string): boolean {
  const value = name.trim()
  if (!value) return true
  if (/[\\/]/.test(value) && !/\s/.test(value)) return true
  if (MODEL_FILE_EXTENSION.test(value)) return true
  if (value.startsWith(REMOTE_PREFIX) || /^(?:local|external):/.test(value)) return true
  return false
}

/**
 * Read a machine model name the way a person says it: "Qwen3.5-2B-GGUF" reads "Qwen3.5 2B",
 * "decider-0.8b-q8_0" reads "Decider 0.8B", "qwen3:8b" reads "Qwen3 8B". The quantization is
 * left out: it is shown on its own where it matters.
 */
export function cleanModelName(raw: string): string {
  let value = basename(raw.trim())
  let previous = ''
  while (previous !== value) {
    previous = value
    value = stripQuantSuffix(
      value
        .replace(MODEL_FILE_EXTENSION, '')
        .replace(SPLIT_SUFFIX, '')
        .replace(FORMAT_SUFFIX, '')
    )
  }
  value = value.replace(/^ggml-/i, '')
  value = value
    .replace(/[:_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  // Parameter counts read in capitals: "8b" -> "8B", "0.6b" -> "0.6B", "500m" -> "500M".
  value = value.replace(/\b(\d+(?:\.\d+)?)([bm])\b/gi, (_, n: string, unit: string) => `${n}${unit.toUpperCase()}`)
  if (!value) return basename(raw.trim()) || 'Model'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** A name a machine wrote: one token with separators, e.g. "Some-Model-7B-GGUF" or "qwen3:8b". */
function looksMachineMade(name: string): boolean {
  return !/\s/.test(name) && /[-_:]/.test(name)
}

/** For names the app derived from a file or repo (downloads, imports, remote ids): clean any machine token. */
function derivedName(name: string | undefined, fallback: string): string {
  const value = name?.trim()
  if (value && looksMachineMade(value)) return cleanModelName(value)
  return humanName(value, fallback)
}

function humanName(name: string | undefined, fallback: string): string {
  const value = name?.trim()
  if (!value) return cleanModelName(fallback)
  return isRawModelName(value) ? cleanModelName(value) : value
}

interface Index {
  catalog: readonly ModelNameCatalogEntry[]
  downloaded: readonly ModelNameDownloadedEntry[]
  locals: readonly ModelNameLocalEntry[]
  remote: readonly ModelNameRemoteServer[]
}

function indexFor(sources: ModelNameSources | undefined): Index {
  // App entries first: an app may rename or extend a shared entry, and its list also
  // carries the merged names of downloaded, imported and remote models.
  return {
    catalog: [...(sources?.catalog ?? []), ...CATALOG],
    downloaded: sources?.downloaded ?? [],
    locals: sources?.locals ?? [],
    remote: sources?.remote ?? []
  }
}

const isLocalId = (id: string): boolean => id.startsWith('local:') || id.startsWith('external:')

function isAuxFile(file: { name: string; role?: string }): boolean {
  return file.role === 'mmproj' || file.role === 'aux' || file.role === 'tokenizer'
}

/** The catalog entry that ships this file. Primary weights win over shared companions. */
function catalogByFile(index: Index, fileName: string): ModelNameCatalogEntry | undefined {
  const wanted = basename(fileName).toLowerCase()
  const real = index.catalog.filter((entry) => !isLocalId(entry.id) && !entry.id.startsWith(REMOTE_PREFIX))
  const ships = (entry: ModelNameCatalogEntry, aux: boolean): boolean =>
    (entry.files ?? []).some(
      (file) => isAuxFile(file) === aux && basename(file.name).toLowerCase() === wanted
    )
  return real.find((entry) => ships(entry, false)) ?? real.find((entry) => ships(entry, true))
}

function describeCatalogEntry(
  ref: string,
  entry: ModelNameCatalogEntry,
  index: Index,
  depth: number
): ModelDescription {
  if (isLocalId(entry.id)) {
    const primary = (entry.files ?? []).find((file) => !isAuxFile(file))?.name
    const known = primary ? catalogByFile(index, primary) : undefined
    if (known && depth < 2) return { ...describeCatalogEntry(ref, known, index, depth + 1), id: ref, kind: entry.kind ?? known.kind }
    return { id: ref, displayName: derivedName(entry.name, primary ?? entry.id), ...(entry.kind ? { kind: entry.kind } : {}) }
  }
  if (entry.sourceModelId && depth < 2 && (!entry.name || isRawModelName(entry.name))) {
    const family = index.catalog.find((candidate) => candidate.id === entry.sourceModelId)
    if (family) return { ...describeCatalogEntry(ref, family, index, depth + 1), id: ref }
  }
  // A listed entry still named after its file ("ggml-large-v3.bin") reads as the catalog model
  // that ships that file.
  const rawName = entry.name?.trim()
  if (rawName && isRawModelName(rawName) && depth < 2) {
    const known = catalogByFile(index, rawName)
    if (known && known.id !== entry.id)
      return { ...describeCatalogEntry(ref, known, index, depth + 1), id: ref, ...(entry.kind ? { kind: entry.kind } : {}) }
  }
  return {
    id: ref,
    displayName: humanName(entry.name, entry.id),
    ...(entry.kind ? { kind: entry.kind } : {}),
    ...(!entry.id.startsWith(REMOTE_PREFIX) ? { catalogId: entry.id } : {})
  }
}

function parseRemote(ref: string): { serverId: string; modelId: string } | null {
  if (!ref.startsWith(REMOTE_PREFIX)) return null
  const encoded = ref.slice(REMOTE_PREFIX.length)
  const separator = encoded.indexOf(':')
  if (separator < 1 || separator === encoded.length - 1) return null
  try {
    return {
      serverId: decodeURIComponent(encoded.slice(0, separator)),
      modelId: decodeURIComponent(encoded.slice(separator + 1))
    }
  } catch {
    return null
  }
}

function describeRemoteModel(ref: string, modelId: string, serverId: string | null, index: Index): ModelDescription {
  const servers = serverId ? index.remote.filter((server) => server.serverId === serverId) : index.remote
  const advertised = servers
    .flatMap((server) => server.models)
    .find((model) => model.id === modelId && model.name?.trim())
  const advertisedName = advertised?.name?.trim()
  if (advertised && advertisedName && !isRawModelName(advertisedName) && !looksMachineMade(advertisedName)) {
    return { id: ref, displayName: advertisedName, ...(advertised.kind ? { kind: advertised.kind } : {}) }
  }
  // A remote server can serve a model the catalog knows (an Off Grid peer serves catalog ids
  // and file names such as "ggml-large-v3.bin"). An advertised name that is only a file name
  // or an id loses to the catalog's name.
  const local = describeLocalRef(modelId, index, 1) ?? (advertisedName ? describeLocalRef(advertisedName, index, 1) : undefined)
  if (local) return { ...local, id: ref }
  if (advertisedName) return { id: ref, displayName: cleanModelName(advertisedName) }
  if (isLocalId(modelId))
    return { id: ref, displayName: modelId.startsWith('external:') ? 'External model' : 'Imported model' }
  return { id: ref, displayName: cleanModelName(modelId) }
}

function describeDownloaded(ref: string, entry: ModelNameDownloadedEntry, index: Index, depth: number): ModelDescription {
  const family = entry.familyId ? index.catalog.find((candidate) => candidate.id === entry.familyId) : undefined
  if (family && depth < 2) return { ...describeCatalogEntry(ref, family, index, depth + 1), id: ref }
  const primary = entry.files.find((file) => !/(?:^|[-_.])(?:mmproj|projector)(?:[-_.]|$)/i.test(basename(file)))
  const known = primary ? catalogByFile(index, primary) : undefined
  if (known && depth < 2) return { ...describeCatalogEntry(ref, known, index, depth + 1), id: ref }
  return {
    id: ref,
    displayName: derivedName(entry.name, entry.id),
    ...(entry.kind ? { kind: entry.kind } : {})
  }
}

/** Resolve without the remote and engine fallbacks. Undefined when nothing knows the reference. */
function describeLocalRef(ref: string, index: Index, depth: number): ModelDescription | undefined {
  const exact = index.catalog.find((entry) => entry.id === ref)
  if (exact) return describeCatalogEntry(ref, exact, index, depth)

  const downloaded = index.downloaded.find((entry) => entry.id === ref)
  if (downloaded) return describeDownloaded(ref, downloaded, index, depth)

  const local = index.locals.find((entry) => entry.id === ref)
  if (local) {
    const known = catalogByFile(index, local.primary)
    if (known) return { ...describeCatalogEntry(ref, known, index, depth + 1), id: ref, ...(local.kind ? { kind: local.kind } : {}) }
    return { id: ref, displayName: derivedName(local.name, local.primary), ...(local.kind ? { kind: local.kind } : {}) }
  }

  if (ref.endsWith(MTP_SUFFIX)) {
    const base = describeLocalRef(ref.slice(0, -MTP_SUFFIX.length), index, depth)
    if (base) return { ...base, id: ref, displayName: `${base.displayName} MTP` }
  }

  // A file name or a path: the catalog entry, download or import that ships it.
  const file = basename(ref)
  const byFile = catalogByFile(index, file)
  if (byFile) return { ...describeCatalogEntry(ref, byFile, index, depth), id: ref }
  const lowered = file.toLowerCase()
  const downloadedByFile = index.downloaded.find((entry) =>
    entry.files.some((name) => basename(name).toLowerCase() === lowered)
  )
  if (downloadedByFile) return describeDownloaded(ref, downloadedByFile, index, depth)
  const localByFile = index.locals.find((entry) => basename(entry.primary).toLowerCase() === lowered)
  if (localByFile) return { id: ref, displayName: derivedName(localByFile.name, localByFile.primary), ...(localByFile.kind ? { kind: localByFile.kind } : {}) }
  return undefined
}

/**
 * Describe any model reference. `displayName` is always a name a person reads: the catalog
 * name when the reference or one of its files is in a catalog, the family's name for a
 * downloaded quant, a remote server's advertised name, else a cleaned form of the reference.
 * A remote model's name never carries its server's name: screens show the server on its own.
 */
export function describeModel(ref: string, sources?: ModelNameSources): ModelDescription {
  const value = ref.trim()
  const index = indexFor(sources)
  if (!value) return { id: ref, displayName: 'Model' }

  const known = describeLocalRef(value, index, 0)
  if (known) return { ...known, id: ref }

  const remote = parseRemote(value)
  if (remote) return { ...describeRemoteModel(value, remote.modelId, remote.serverId, index), id: ref }

  if (isLocalId(value)) return { id: ref, displayName: value.startsWith('external:') ? 'External model' : 'Imported model' }

  const engine = ENGINE_NAMES[value.toLowerCase()]
  if (engine) return { id: ref, displayName: engine }

  // A raw provider id one of the remote servers advertises.
  if (index.remote.some((server) => server.models.some((model) => model.id === value))) {
    return { ...describeRemoteModel(value, value, null, index), id: ref }
  }

  return { id: ref, displayName: cleanModelName(value) }
}

/** The display name for a reference, or null when there is no reference. */
export function modelDisplayName(
  ref: string | null | undefined,
  sources?: ModelNameSources
): string | null {
  if (!ref?.trim()) return null
  return describeModel(ref, sources).displayName
}

/** The catalog id a reference stands for (an id, a file name or a path), or the reference itself. */
export function canonicalModelId(ref: string, sources?: ModelNameSources): string {
  const value = ref.trim()
  if (!MODEL_FILE_EXTENSION.test(value) && !/[\\/]/.test(value)) return ref
  const index = indexFor(sources)
  if (index.catalog.some((entry) => entry.id === value)) return ref
  return catalogByFile(index, value)?.id ?? ref
}

/**
 * The name a person reads for a remote server. Internal shorthand ("OGAD") reads as the product
 * name, and a server with no name reads "Remote server".
 */
export function remoteServerDisplayName(name: string | null | undefined): string {
  const value = (name ?? '').replace(/\bOGAD\b/g, 'Off Grid AI').replace(/\s+/g, ' ').trim()
  return value || 'Remote server'
}
