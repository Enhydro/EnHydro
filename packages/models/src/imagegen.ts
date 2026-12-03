// Image generation contract: text-to-image AND image-to-image. The actual
// diffusion runtime (stable-diffusion.cpp / CoreML on desktop, MNN/QNN on
// mobile) is a platform adapter implementing ImageGenProvider; this package
// defines the shared request/result shape + capability so UI and orchestration
// are identical across platforms.

export type ImageGenMode = 'txt2img' | 'img2img'

export interface ImageGenRequest {
  prompt: string
  mode: ImageGenMode
  negativePrompt?: string
  /** Input image for img2img (base64 data URL or local path). */
  initImage?: string
  /** img2img denoising strength, 0..1 (how much to change the input). */
  strength?: number
  width?: number
  height?: number
  steps?: number
  seed?: number
  signal?: AbortSignal
}

export interface ImageGenResult {
  /** Output image (base64 data URL or local path). */
  image: string
  seed?: number
}

/** A platform diffusion runtime. Implemented per-platform, used the same way. */
export interface ImageGenProvider {
  readonly id: string
  /** Modes this provider/model supports (e.g. ['txt2img','img2img']). */
  readonly modes: ImageGenMode[]
  generate(req: ImageGenRequest): Promise<ImageGenResult>
}

export interface StandardImageModelDefaults {
  defaultSize: number
  defaultSteps: number
  defaultCfg: number
  sampler: string
  scheduler: string
  fewStep: boolean
  isXL: boolean
}

/** Resolve quality defaults from the selected checkpoint family. */
export function standardImageModelDefaults(baseName: string): StandardImageModelDefaults {
  const isQwenImage21 = /qwen[-_\s]?image[-_\s]?2[-._]?1/i.test(baseName)
  // FLUX klein models are distilled: CFG 1.0 (guidance off), euler. Steps from the
  // stable-diffusion.cpp docs: docs/flux2.md (klein 4B: 4) and docs/flux3.md (Image Klein: 16).
  // Z-Image Turbo is distilled too: 8 steps without guidance (its model card); 768 as Desktop runs it.
  if (/z[-_\s]?image/i.test(baseName)) {
    return { defaultSize: 768, defaultSteps: 8, defaultCfg: 1, sampler: 'euler', scheduler: 'discrete', fewStep: true, isXL: false }
  }
  if (/flux[\s._-]*2[\s._-]*klein/i.test(baseName)) {
    return { defaultSize: 1024, defaultSteps: 4, defaultCfg: 1, sampler: 'euler', scheduler: 'discrete', fewStep: true, isXL: false }
  }
  if (/flux[\s._-]*3[\s._-]*(?:image[\s._-]*)?klein/i.test(baseName)) {
    return { defaultSize: 1024, defaultSteps: 16, defaultCfg: 1, sampler: 'euler', scheduler: 'discrete', fewStep: false, isXL: false }
  }
  const isLightning = /lightning/i.test(baseName)
  const isTurbo = /turbo|dmd2?|hyper/i.test(baseName)
  const isXL = /sdxl|xl/i.test(baseName) || isLightning
  const isV2 = /v2-1|v2\.1/i.test(baseName)
  const fewStep = isLightning || isTurbo
  if (isQwenImage21 && isTurbo) {
    // Qwen-Image 2.1 Turbo is distilled: 8 steps without classifier-free guidance.
    return {
      defaultSize: 1024,
      defaultSteps: 8,
      defaultCfg: 1,
      sampler: 'euler',
      scheduler: 'discrete',
      fewStep: true,
      isXL: false
    }
  }
  if (isQwenImage21) {
    return {
      defaultSize: 1024,
      defaultSteps: 40,
      defaultCfg: 6,
      sampler: 'euler',
      scheduler: 'discrete',
      fewStep: false,
      isXL: false
    }
  }
  if (fewStep) {
    return {
      defaultSize: 512,
      defaultSteps: 10,
      defaultCfg: 2,
      sampler: 'dpm++2m',
      scheduler: 'karras',
      fewStep,
      isXL
    }
  }
  return {
    defaultSize: isXL ? 1024 : isV2 ? 768 : 512,
    defaultSteps: 28,
    defaultCfg: 7,
    sampler: 'dpm++2m',
    scheduler: 'discrete',
    fewStep,
    isXL
  }
}

export function imageTaesdFilename(baseName: string): string {
  return standardImageModelDefaults(baseName).isXL ? 'taesdxl.safetensors' : 'taesd.safetensors'
}

/** `null` and `undefined` mean that the selected model uses its family default. */
export interface ImageParameterOverride {
  steps?: number | null
  size?: number | null
  cfgScale?: number | null
}

export type ImageParameterStore = Record<string, ImageParameterOverride>

export interface EffectiveImageParameters {
  steps: number
  size: number
  cfgScale: number
}

export function effectiveImageParameter(
  override: number | null | undefined,
  fallback: number
): number {
  return typeof override === 'number' && Number.isFinite(override) ? override : fallback
}

/** Resolve one model's user overrides against its family defaults. */
export function resolveImageParameters(
  model: { id: string; name?: string },
  store: ImageParameterStore | null | undefined
): EffectiveImageParameters {
  const defaults = standardImageModelDefaults(model.name || model.id)
  const override = store?.[model.id] ?? (model.name ? store?.[model.name] : undefined)
  return {
    steps: effectiveImageParameter(override?.steps, defaults.defaultSteps),
    size: effectiveImageParameter(override?.size, defaults.defaultSize),
    cfgScale: effectiveImageParameter(override?.cfgScale, defaults.defaultCfg)
  }
}

function defaultImageParameter(modelName: string, key: keyof ImageParameterOverride): number {
  const defaults = standardImageModelDefaults(modelName)
  if (key === 'steps') return defaults.defaultSteps
  if (key === 'size') return defaults.defaultSize
  return defaults.defaultCfg
}

/** Record one override without mutating the supplied store. */
export function setImageParameterOverride(
  store: ImageParameterStore | null | undefined,
  model: string,
  key: keyof ImageParameterOverride,
  value: number
): ImageParameterStore {
  const next: ImageParameterStore = { ...(store ?? {}) }
  const entry: ImageParameterOverride = { ...(next[model] ?? {}) }
  if (value === defaultImageParameter(model, key)) delete entry[key]
  else entry[key] = value
  if (entry.steps == null && entry.size == null && entry.cfgScale == null) delete next[model]
  else next[model] = entry
  return next
}

export function hasImageParameterOverride(
  store: ImageParameterStore | null | undefined,
  model: string,
  key: keyof ImageParameterOverride
): boolean {
  const value = store?.[model]?.[key]
  return typeof value === 'number' && Number.isFinite(value)
}

export function supportsMode(provider: ImageGenProvider, mode: ImageGenMode): boolean {
  return provider.modes.includes(mode)
}

/** Validate a request against a provider's capabilities before running it. */
export function validateImageGenRequest(
  provider: ImageGenProvider,
  req: ImageGenRequest
): string | null {
  if (!supportsMode(provider, req.mode)) return `provider does not support ${req.mode}`
  if (req.mode === 'img2img' && !req.initImage) return 'img2img requires an initImage'
  if (!req.prompt.trim()) return 'prompt is required'
  return null
}
