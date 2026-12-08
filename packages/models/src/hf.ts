// Hugging Face integration: search the GGUF model hub and resolve a repo into a
// downloadable ModelEntry (pick a Q4_K_M weight + matching mmproj for vision).
// fetch is injectable so this is unit-testable without the network.

import type { ModelEntry, ModelFile, ModelKind } from './types'
import { QUANTIZATION_INFO, extractQuantization, isMMProjFile } from './quant'
import { deriveKind } from './capabilities'
import { resolveModelFile } from './catalog-source'
import { determineCredibility, type Credibility } from './credibility'
import { getModelType } from './filters'
import { COMPUTER_USE_MODELS } from './catalog-computer-use'
import { isCompanionFile, projectorsFor } from './repo-files'
import {
  baseModelKey,
  namesDraftOnly,
  namesMtp,
  newerModelFor,
  parseMoeParams,
  trustRank
} from './search-rules'
import { VIDEO_MODELS } from './catalog-video'
import { isSupportedVideoWeight, videoVaeFilename } from './video-generation'

// HF pipeline_tag per Off Grid modality — so a tab's search only returns models
// of that kind (text-gen, VLM, diffusion, ASR, TTS) instead of everything.
/** HF tasks of models that never chat. */
const NON_CHAT_TASKS = new Set([
  'text-to-speech',
  'text-to-audio',
  'automatic-speech-recognition',
  'feature-extraction',
  'sentence-similarity',
  'text-ranking',
])

const KIND_PIPELINE: Record<ModelKind, string> = {
  text: 'text-generation',
  vision: 'image-text-to-text',
  computer_use: 'image-text-to-text',
  image: 'text-to-image',
  video: 'text-to-video',
  voice: 'text-to-speech',
  transcription: 'automatic-speech-recognition'
}
// Runtimes that consume GGUF (llama.cpp text/vision, sd.cpp image). Whisper (STT)
// is ggml .bin and Kokoro (TTS) is onnx, so we don't constrain those to gguf.
const GGUF_KINDS: ReadonlySet<ModelKind> = new Set([
  'text',
  'vision',
  'computer_use',
  'image'
])

const HF_API = 'https://huggingface.co/api'

type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string> }
) => Promise<{
  ok: boolean
  status: number
  json: () => Promise<unknown>
}>

function sanitizeRepoId(repoId: string): string {
  const trimmed = repoId.trim()
  const parts = trimmed.split('/')
  if (
    parts.length < 1 ||
    parts.length > 2 ||
    parts.some((part) => !part || part === '.' || part === '..' || !/^[a-zA-Z0-9._-]+$/.test(part))
  ) {
    throw new Error(`Invalid Hugging Face repository id: ${repoId}`)
  }
  return parts.map((part) => encodeURIComponent(part)).join('/')
}

const defaultFetch: FetchLike = (url, init) => {
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'huggingface.co') {
    throw new Error(`Disallowed Hugging Face URL: ${parsed.origin}`)
  }
  if (!parsed.pathname.startsWith('/api/') || parsed.pathname.includes('..')) {
    throw new Error(`Disallowed Hugging Face API path: ${parsed.pathname}`)
  }
  const safeTarget = new URL(`${parsed.pathname}${parsed.search}`, 'https://huggingface.co')
  return fetch(safeTarget.href, init) as unknown as ReturnType<FetchLike>
}

export interface HFSearchResult {
  id: string
  name: string
  org: string
  downloads?: number
  likes?: number
  lastModified?: string
  credibility: Credibility
  /** Other uploads of the same model, most trusted first. The card shows one model. */
  variants?: string[]
  /** An upload of this model carries an MTP head, so replies can come faster. */
  hasMtp?: boolean
  /** Total and active parameters, in billions, for a mixture-of-experts model. */
  params?: number
  activeParams?: number
  /** A newer model that does this one's job better. */
  newer?: string
  /** The repo ships a vision projector (or, with no file list, its name says vision). */
  readsImages?: boolean
}

/** A selectable quantization variant within a HF repo (for the file picker). */
export interface ModelFileVariant {
  fileName: string
  quant: string
  quality: string
  recommended: boolean
  sizeBytes: number
  downloadUrl: string
  sha256?: string
  /** Matched vision projector for this weight, when the repo is multimodal. */
  mmproj?: { fileName: string; url: string; sizeBytes?: number }
}

interface HFModel {
  id?: string
  modelId?: string
  downloads?: number
  likes?: number
  lastModified?: string
  pipeline_tag?: string
  tags?: string[]
  siblings?: { rfilename: string; size?: number; lfs?: { oid?: string; size?: number } }[]
}

type HFSibling = NonNullable<HFModel['siblings']>[number]

const isMmproj = (name: string): boolean => /mmproj|clip/i.test(name)
const baseName = (p: string): string => p.split('/').pop() ?? p

function modelFile(repoId: string, sibling: HFSibling, role: ModelFile['role']): ModelFile {
  return {
    name: baseName(sibling.rfilename),
    url: resolveModelFile(repoId, sibling.rfilename),
    sizeBytes: sibling.size ?? sibling.lfs?.size,
    ...(sibling.lfs?.oid && /^[a-f0-9]{64}$/i.test(sibling.lfs.oid)
      ? { sha256: sibling.lfs.oid }
      : {}),
    role
  }
}

function resolveGgmlModel(repoId: string, siblings: HFSibling[]): ModelEntry | null {
  const candidates = siblings.filter((file) => /ggml.*\.bin$/i.test(file.rfilename))
  if (candidates.length === 0) return null
  const primary =
    candidates.find((file) => /ggml-base\.bin$/i.test(file.rfilename)) ??
    [...candidates].sort((a, b) => (a.size ?? 0) - (b.size ?? 0))[0]
  return {
    id: repoId,
    name: baseName(repoId),
    kind: 'transcription',
    org: repoId.split('/')[0],
    files: [modelFile(repoId, primary, 'primary')]
  }
}

function resolveOnnxModel(repoId: string, siblings: HFSibling[]): ModelEntry | null {
  const candidates = siblings.filter((file) => /\.onnx$/i.test(file.rfilename))
  const hasGguf = siblings.some((file) => file.rfilename.endsWith('.gguf'))
  if (candidates.length === 0 || hasGguf) return null
  const primary =
    candidates.find((file) => /quant/i.test(file.rfilename)) ?? candidates[0]
  const config = siblings.find(
    (file) => file.rfilename === `${primary.rfilename}.json`
  )
  const files = [modelFile(repoId, primary, 'primary')]
  if (config) files.push(modelFile(repoId, config, 'aux'))
  return {
    id: repoId,
    name: baseName(repoId),
    kind: 'voice',
    org: repoId.split('/')[0],
    files
  }
}

function resolveGgufModel(
  repoId: string,
  siblings: HFSibling[],
  fallbackKind: ModelKind
): ModelEntry | null {
  const gguf = siblings.filter((file) => file.rfilename.endsWith('.gguf'))
  const weights = gguf.filter((file) => !isMmproj(file.rfilename) && !isCompanionFile(file.rfilename))
  const projectors = gguf.filter((file) => isMmproj(file.rfilename))
  const primary =
    weights.find((file) => /q4_k_m/i.test(file.rfilename)) ??
    weights[0] ??
    gguf.find((file) => !isCompanionFile(file.rfilename))
  if (!primary) return null
  const files = [modelFile(repoId, primary, 'primary')]
  if (projectors[0]) files.push(modelFile(repoId, projectors[0], 'mmproj'))
  return {
    id: repoId,
    name: baseName(repoId),
    kind: deriveKind(files, fallbackKind),
    org: repoId.split('/')[0],
    files
  }
}

/** The kind a repo's own task label names, when it settles it: a diffusion repo is an image model
 *  whatever its files are called (the filename rule only knows named families). */
function kindFromPipeline(task: string | undefined): ModelKind | undefined {
  return task === 'text-to-image' || task === 'image-to-image' ? 'image' : undefined
}

/** Search the HF hub for models, scoped to a modality (kind) when given so each
 *  tab only surfaces models it can actually use. */
export async function searchHuggingFace(
  query: string,
  opts: {
    limit?: number
    sort?: string
    kind?: ModelKind
    fetchImpl?: FetchLike
  } = {}
): Promise<HFSearchResult[]> {
  const fetchImpl = opts.fetchImpl ?? defaultFetch
  const kind = opts.kind
  const params = new URLSearchParams({
    sort: opts.sort ?? 'downloads',
    direction: '-1',
    // Over-fetch so post-filtering by detected type still leaves a full page.
    limit: String((opts.limit ?? 30) * 3)
  })
  // GGUF kinds (text/vision/image): constrain to gguf and scope by the NAME
  // heuristic below — HF's pipeline_tag is unreliable on gguf repos (it tags
  // plain text models as image-text-to-text). Non-gguf kinds (ASR/TTS) have no
  // name signal, so lean on HF's pipeline_tag, which is accurate for them.
  if (!kind || GGUF_KINDS.has(kind)) params.set('filter', 'gguf')
  else if (kind !== 'video' && kind) params.set('pipeline_tag', KIND_PIPELINE[kind])
  if (query || kind === 'video') params.set('search', query || 'Wan2.1')
  // Ask for each repo's file list with the fields read below: whether a GGUF repo ships a
  // vision projector is what makes it a vision model, whatever it is called.
  for (const field of ['downloads', 'likes', 'lastModified', 'pipeline_tag', 'tags', 'siblings'])
    params.append('expand[]', field)
  // Image repos are otherwise crowded out by popular chat repos for names such
  // as Qwen. Keep the broad query for repos with missing/incorrect pipeline tags.
  // Vision repos likewise: the tagged query fills the page, the broad one finds untagged repos.
  const scopedTasks =
    kind === 'image'
      ? ['text-to-image', 'image-to-image', undefined]
      : kind === 'vision'
        ? ['image-text-to-text', undefined]
        : null
  const queries = scopedTasks
    ? scopedTasks.map((pipeline) => {
        const scoped = new URLSearchParams(params)
        if (pipeline) scoped.set('pipeline_tag', pipeline)
        return scoped
      })
    : [params]
  const pages = await Promise.all(queries.map(async (scoped) => {
    const res = await fetchImpl(`${HF_API}/models?${scoped.toString()}`, {
      headers: { Accept: 'application/json' }
    })
    if (!res.ok) throw new Error(`Hugging Face search failed: HTTP ${res.status}`)
    return await res.json() as HFModel[]
  }))
  const data = pages.flat().filter((model, index, models) =>
    models.findIndex((other) => (other.id ?? other.modelId) === (model.id ?? model.modelId)) === index
  )
  let out = data.map((m) => {
    const id = m.id ?? m.modelId ?? ''
    const org = id.split('/')[0] ?? ''
    return {
      id,
      name: baseName(id),
      org,
      downloads: m.downloads,
      likes: m.likes,
      lastModified: m.lastModified,
      credibility: determineCredibility(org)
    }
  })
  // HF's pipeline tags are inconsistent for gguf repos, so refine text/vision/image
  // by the name heuristic too. A vision model is a chat model that also reads images, and the
  // Text tab lists installed ones beside text models, so its search keeps them (LFM3-VL).
  // A speech, transcription or embedding model never answers in chat, even when its name reads
  // like a chat model's (Qwen3-TTS): HF's task says so, and so do these name parts.
  const notChat = (id: string): boolean => {
    const task = data.find((source) => (source.id ?? source.modelId) === id)?.pipeline_tag
    return (
      NON_CHAT_TASKS.has(task ?? '') ||
      /(?:^|[-_ /.])(?:tts|asr|whisper|embed(?:ding)?s?|reranker|speech|voice)(?:[-_ .]|$)/i.test(id)
    )
  }
  // A model reads images because its repo ships a vision projector (mmproj), not because of its
  // name: Gemma 4 and Qwen 3.5 read images without saying so. The name is the fallback only when
  // the search returned no file list.
  const readsImages = (m: { id: string; name: string }): boolean => {
    const siblings = data.find((source) => (source.id ?? source.modelId) === m.id)?.siblings
    if (!siblings?.length) return getModelType(m.name) === 'vision'
    return siblings.some((file) => file.rfilename.endsWith('.gguf') && isMMProjFile(baseName(file.rfilename)))
  }
  if (kind === 'text')
    out = out.filter((m) => {
      const t = getModelType(m.name)
      return (t === 'text' || t === 'code' || t === 'vision' || readsImages(m)) && !notChat(m.id)
    })
  else if (kind === 'vision') out = out.filter((m) => readsImages(m) && !notChat(m.id))
  else if (kind === 'computer_use')
    out = out.filter((m) => COMPUTER_USE_MODELS.some((supported) => supported.id === m.id))
  else if (kind === 'image')
    out = out.filter((m) => {
      const source = data.find(source => (source.id ?? source.modelId) === m.id)
      if (source?.tags?.some(tag => /^(?:text[-_]encoder|vision[-_]encoder|vae|lora|adapter)$/i.test(tag))) return false
      const task = source?.pipeline_tag
      if (task === 'text-to-video' || task === 'image-to-video') return false
      return task === 'text-to-image' || task === 'image-to-image' || getModelType(m.name) === 'image-gen'
    })
  else if (kind === 'video')
    out = out.filter(
      (m) =>
        /wan[._ -]?2|ltx[._ -]?(?:video|2)|hunyuan[._ -]?video/i.test(m.id) ||
        data.some(
          (source) =>
            (source.id ?? source.modelId) === m.id &&
            ['text-to-video', 'image-to-video'].includes(source.pipeline_tag ?? '')
        )
    )
  if (!kind || GGUF_KINDS.has(kind))
    out = out.map((m) => (readsImages(m) ? { ...m, readsImages: true } : m))
  return groupUploads(out).slice(0, opts.limit ?? 30)
}

/** A whole model exported with its MTP head. */
const fullMtpUpload = (repoId: string): boolean => /(?:^|[-_/])mtp(?:[-_]|$)/i.test(repoId)

/** One result per model: the most trusted upload stands for the model, the rest become its variants.
 *  Between equally trusted uploads, one with an MTP head leads: same model, faster replies.
 *  Models keep HF's popularity order within a trust level, the most trusted level first, and a
 *  model a newer release replaces goes last. */
function groupUploads(results: HFSearchResult[]): HFSearchResult[] {
  const groups = new Map<string, HFSearchResult[]>()
  for (const result of results) {
    const key = baseModelKey(result.id)
    groups.set(key, [...(groups.get(key) ?? []), result])
  }
  const downloads = (r: HFSearchResult): number => r.downloads ?? 0
  return [...groups.values()]
    .map((uploads) => {
      const ordered = [...uploads].sort(
        (a, b) =>
          Number(namesDraftOnly(a.id)) - Number(namesDraftOnly(b.id)) ||
          trustRank(a.credibility) - trustRank(b.credibility) ||
          Number(fullMtpUpload(b.id)) - Number(fullMtpUpload(a.id)) ||
          downloads(b) - downloads(a)
      )
      const lead = ordered[0]
      const moe = parseMoeParams(lead.name)
      const newer = newerModelFor(lead.id)
      return {
        ...lead,
        downloads: uploads.reduce((sum, upload) => sum + downloads(upload), 0),
        ...(ordered.length > 1 ? { variants: ordered.slice(1).map((upload) => upload.id) } : {}),
        ...(uploads.some((upload) => namesMtp(upload.id)) ? { hasMtp: true } : {}),
        ...(moe ?? {}),
        ...(newer ? { newer } : {})
      }
    })
    .sort(
      (a, b) =>
        Number(Boolean(a.newer)) - Number(Boolean(b.newer)) ||
        trustRank(a.credibility) - trustRank(b.credibility) ||
        downloads(b) - downloads(a)
    )
}

/** List a repo's GGUF quantization variants (with matched mmproj), for a file
 * picker. Sorted recommended-first, then smallest. */
export async function getModelFiles(
  repoId: string,
  opts: { kind?: ModelKind; fetchImpl?: FetchLike } = {}
): Promise<ModelFileVariant[]> {
  const fetchImpl = opts.fetchImpl ?? defaultFetch
  const safeRepoId = sanitizeRepoId(repoId)
  const res = await fetchImpl(`${HF_API}/models/${safeRepoId}?blobs=true`, {
    headers: { Accept: 'application/json' }
  })
  if (!res.ok) return []
  const data = (await res.json()) as HFModel
  const videoWeights = (data.siblings ?? []).filter((f) => isSupportedVideoWeight(f.rfilename))
  if (opts.kind === 'video' || videoWeights.length > 0) {
    return videoWeights
      .map((f) => {
        const quant = extractQuantization(f.rfilename)
        return {
          fileName: baseName(f.rfilename),
          quant,
          quality: QUANTIZATION_INFO[quant]?.quality ?? 'Original weights',
          recommended: /q4_k_m/i.test(f.rfilename),
          sizeBytes: f.lfs?.size ?? f.size ?? 0,
          downloadUrl: resolveModelFile(repoId, f.rfilename),
          sha256: f.lfs?.oid
        }
      })
      .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.sizeBytes - b.sizeBytes)
  }
  const gguf = (data.siblings ?? []).filter((f) => f.rfilename.endsWith('.gguf'))
  const mmprojFiles = gguf.filter((f) => isMMProjFile(f.rfilename))
  // An MTP head, a draft model or an importance matrix beside the model is not a size of it.
  const weights = gguf.filter((f) => !isMMProjFile(f.rfilename) && !isCompanionFile(f.rfilename))
  const url = (rf: string): string => resolveModelFile(repoId, rf)

  const matchMmproj = (
    weightName: string
  ): ModelFileVariant['mmproj'] | undefined => {
    // Only a projector named for this model, or the repo's generic one: never another model's.
    const candidates = projectorsFor(weightName, mmprojFiles)
    if (candidates.length === 0) return undefined
    const wq = extractQuantization(weightName)
    const exact =
      wq !== 'Unknown'
        ? candidates.find((f) => extractQuantization(f.rfilename) === wq)
        : undefined
    const f16 = candidates.find((f) => {
      const l = f.rfilename.toLowerCase()
      return (l.includes('f16') || l.includes('fp16')) && !l.includes('bf16')
    })
    // Bonsai 2's compact weights pair with its Q8 vision tower; the BF16
    // reference projector adds ~300 MB without improving the chosen pack.
    const bonsaiQ8 = /^prism-ml\/Ternary-Bonsai-2-\d+B-gguf$/.test(repoId)
      ? candidates.find((f) => /mmproj.*Q8_0/i.test(f.rfilename))
      : undefined
    const pick = exact ?? bonsaiQ8 ?? f16 ?? candidates[0]
    return {
      fileName: baseName(pick.rfilename),
      url: url(pick.rfilename),
      sizeBytes: pick.size
    }
  }

  return weights
    .map((f) => {
      const quant = extractQuantization(f.rfilename)
      const info = QUANTIZATION_INFO[quant]
      return {
        fileName: baseName(f.rfilename),
        quant,
        quality: info?.quality ?? 'Unknown',
        recommended: info?.recommended ?? false,
        sizeBytes: f.lfs?.size ?? f.size ?? 0,
        downloadUrl: url(f.rfilename),
        sha256: f.lfs?.oid,
        mmproj: matchMmproj(f.rfilename)
      }
    })
    .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.sizeBytes - b.sizeBytes)
}

/**
 * Resolve a HF repo into a downloadable ModelEntry: a primary GGUF (preferring
 * Q4_K_M) plus a matching mmproj when the repo is multimodal. Returns null if no
 * usable GGUF is found.
 */
export async function resolveHuggingFaceModel(
  repoId: string,
  opts: { kind?: ModelKind; fileName?: string; fetchImpl?: FetchLike } = {}
): Promise<ModelEntry | null> {
  const fetchImpl = opts.fetchImpl ?? defaultFetch
  const safeRepoId = sanitizeRepoId(repoId)
  const res = await fetchImpl(`${HF_API}/models/${safeRepoId}?blobs=true`, {
    headers: { Accept: 'application/json' }
  })
  if (!res.ok) return null
  const data = (await res.json()) as HFModel
  const siblings = data.siblings ?? []
  const videoWeight = siblings.find(
    (file) =>
      isSupportedVideoWeight(file.rfilename) &&
      (!opts.fileName || baseName(file.rfilename) === opts.fileName)
  )
  if (opts.kind === 'video' || (!opts.kind && videoWeight)) {
    const weight = videoWeight
    if (!weight) return null
    const vaeName = videoVaeFilename(weight.rfilename)
    const template = VIDEO_MODELS.find(model =>
      model.files.some(file => file.name === vaeName)
    )
    if (!template) return null
    const companion = template.files.filter(file => file.role !== 'primary')
    return {
      id: repoId,
      name: baseName(repoId),
      kind: 'video',
      org: repoId.split('/')[0],
      description: template.description,
      minRamGb: template.minRamGb,
      videoModes: ['text-to-video'],
      files: [modelFile(repoId, weight, 'primary'), ...companion]
    }
  }
  return (
    resolveGgmlModel(repoId, siblings) ??
    resolveOnnxModel(repoId, siblings) ??
    resolveGgufModel(repoId, siblings, opts.kind ?? kindFromPipeline(data.pipeline_tag) ?? 'text')
  )
}
