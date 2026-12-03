import { standardImageModelDefaults } from './imagegen'

/**
 * stable-diffusion.cpp image generation rules shared by Desktop (`sd-cli`) and Mobile (the
 * native sd.cpp module). Desktop's runtime is the verified reference: the same model family
 * gets the same sampler, scheduler and companion files on every host. Hosts own only I/O.
 */

/** Z-Image family (the 3-model diffusion-transformer stack) by filename. */
export function isZImageModel(base: string): boolean {
  return /z[-_]?image/i.test(base)
}

/** Qwen-Image 2.1 family (diffusion transformer + Qwen3-VL + its own VAE). */
export function isQwenImage21Model(base: string): boolean {
  return /qwen[-_]?image[-_]?2[-._]?1/i.test(base)
}

/** The Qwen-Image 2.1 diffusion weight itself, never one of its companions. */
export const QWEN_IMAGE_21_WEIGHT = /^qwen_image_2\.1-.*\.gguf$/i

/** Companion files a Qwen-Image 2.1 pack loads beside its weight. */
export const QWEN_IMAGE_21_COMPANIONS = Object.freeze({
  llm: /^Qwen3VL-8B-Instruct-(?!mmproj).*\.gguf$/i,
  llmVision: /^mmproj-Qwen3VL-8B-Instruct-.*\.gguf$/i,
  vae: /^qwen_image_2\.1_vae.*\.(safetensors|sft)$/i
})

/** FLUX.2 klein (4B/9B distilled): diffusion transformer + Qwen3 text encoder + FLUX.2 VAE. */
export function isFlux2KleinModel(base: string): boolean {
  return /flux[\s._-]*2[\s._-]*klein/i.test(base)
}

/** FLUX 3 Image Klein: FLUX.3 diffusion transformer + Qwen3-VL 4B text encoder + FLUX.2 VAE. */
export function isFlux3KleinModel(base: string): boolean {
  return /flux[\s._-]*3[\s._-]*(?:image[\s._-]*)?klein/i.test(base)
}

/**
 * How the image runtime loads a model: one complete checkpoint, or a diffusion-transformer pack
 * (the weight plus the text encoder and VAE beside it). Decided from the weight's file name.
 */
export type SDImageFamily = 'checkpoint' | 'qwen-image-2.1' | 'z-image' | 'flux2-klein' | 'flux3-klein'

/** A diffusion-transformer pack: the weight's file name and the companion files that load with it. */
export interface SDImagePack {
  family: Exclude<SDImageFamily, 'checkpoint'>
  weight: RegExp
  llm: RegExp
  vae: RegExp
  /** Vision projector, loaded only to edit an image. */
  llmVision?: RegExp
}

/** The FLUX.2 VAE file both FLUX klein packs load (Comfy-Org's Apache-2.0 copy). */
const FLUX2_VAE = /^flux2[-_]vae\.(safetensors|sft)$/i

/** Every diffusion-transformer pack the image runtime loads, on Desktop and Mobile. */
export const SD_IMAGE_PACKS: readonly SDImagePack[] = Object.freeze([
  {
    family: 'qwen-image-2.1',
    weight: QWEN_IMAGE_21_WEIGHT,
    llm: QWEN_IMAGE_21_COMPANIONS.llm,
    vae: QWEN_IMAGE_21_COMPANIONS.vae,
    llmVision: QWEN_IMAGE_21_COMPANIONS.llmVision
  },
  {
    family: 'z-image',
    weight: /^z[-_]?image.*\.gguf$/i,
    llm: /^qwen3-4b-instruct.*\.gguf$/i,
    vae: /^ae\.(safetensors|sft)$|^ae.*\.gguf$/i
  },
  {
    family: 'flux2-klein',
    weight: /^flux[-_.]?2[-_]klein.*\.gguf$/i,
    // Qwen3-4B (the base chat model), never the Instruct-2507 build Z-Image loads.
    llm: /^qwen3-4b-(?!instruct).*\.gguf$/i,
    vae: FLUX2_VAE
  },
  {
    family: 'flux3-klein',
    weight: /^flux[-_.]?3[-_]image[-_]klein.*\.gguf$/i,
    llm: /^qwen3vl-4b-instruct-.*\.gguf$/i,
    vae: FLUX2_VAE
  }
])

/** The diffusion-transformer pack a weight file belongs to, if any. */
export function sdImagePackFor(weightName: string): SDImagePack | undefined {
  return SD_IMAGE_PACKS.find((pack) => pack.weight.test(weightName))
}

/** The image family of a weight file: a known pack, else a complete checkpoint. */
export function sdImageFamily(weightName: string): SDImageFamily {
  return sdImagePackFor(weightName)?.family ?? 'checkpoint'
}

/** Device classes image support is decided for (the video table uses the same names). */
export type ImageSupportPlatform = 'macos' | 'windows' | 'linux' | 'ios' | 'android'

/**
 * - `supported`: an image has completed on this platform with the shipped runtime.
 * - `experimental`: the shipped runtime has the architecture, but no image is verified there yet.
 * - `unsupported`: the shipped runtime cannot load it; never offered there.
 */
export type ImageSupportLevel = 'supported' | 'experimental' | 'unsupported'

/**
 * Where each image family runs. Desktop ships stable-diffusion.cpp master-1015 (engine-pins.json);
 * phones ship 3f8527a (OGAM scripts/video/revision, 2026-09-27). FLUX 3 Klein landed in
 * stable-diffusion.cpp 8cd731e (#2143, 2026-10-15), so phones need an engine update to load it.
 */
export const IMAGE_PLATFORM_SUPPORT: Readonly<
  Record<SDImageFamily, Readonly<Record<ImageSupportPlatform, ImageSupportLevel>>>
> = Object.freeze({
  checkpoint: { macos: 'supported', windows: 'supported', linux: 'supported', ios: 'supported', android: 'supported' },
  'qwen-image-2.1': { macos: 'supported', windows: 'supported', linux: 'supported', ios: 'experimental', android: 'experimental' },
  'z-image': { macos: 'supported', windows: 'supported', linux: 'supported', ios: 'experimental', android: 'experimental' },
  'flux2-klein': { macos: 'supported', windows: 'experimental', linux: 'experimental', ios: 'experimental', android: 'experimental' },
  'flux3-klein': { macos: 'supported', windows: 'experimental', linux: 'experimental', ios: 'unsupported', android: 'unsupported' }
})

/** Map a host's runtime platform name (`process.platform`, `Platform.OS`) to its device class. */
function imageSupportPlatform(platform: string): ImageSupportPlatform | null {
  if (platform === 'darwin' || platform === 'macos') return 'macos'
  if (platform === 'win32' || platform === 'windows') return 'windows'
  if (platform === 'linux' || platform === 'ios' || platform === 'android') return platform
  return null
}

/** Support for one image weight on one platform. Unknown platforms are unsupported. */
export function imageSupportLevel(weightName: string, platform: string): ImageSupportLevel {
  const device = imageSupportPlatform(platform)
  return device ? IMAGE_PLATFORM_SUPPORT[sdImageFamily(weightName)][device] : 'unsupported'
}

/** Whether a platform may list, download or run this image weight. */
export function isImageWeightAvailableOn(weightName: string, platform: string): boolean {
  return imageSupportLevel(weightName, platform) !== 'unsupported'
}

/** A quantized checkpoint (q8_0 / Q4_K …) — LoRA can't be merged into these. */
export function isQuantizedModel(base: string): boolean {
  return /[._-]q\d/i.test(base)
}

/** An image weight a host can offer: a diffusion-transformer pack's weight, or a complete SD
 * checkpoint candidate. Checkpoint candidates must still pass {@link isCompleteSDCheckpointHeader}. */
export function isSDImageWeight(name: string): boolean {
  if (sdImagePackFor(name)) return true
  // A pack's text encoder or VAE (Z-Image's ae.safetensors) is never a weight of its own.
  if (SD_IMAGE_PACKS.some((pack) => pack.llm.test(name) || pack.vae.test(name) || pack.llmVision?.test(name)))
    return false
  return (
    (/\.(gguf|safetensors)$/i.test(name) &&
      !/[/\\]|(?:vae|clip|t5|encoder|mmproj|lora|adapter|qwen|flux|wan|hunyuan|ltx|z_image|sd3|\d{5}-of-\d{5})/i.test(
        name
      ))
  )
}

export interface ImageEngineSettings {
  sampler: string
  /** Absent: the engine's own default for this model, as Desktop runs it. */
  scheduler?: string
}

/** Sampler and scheduler for one model. Diffusion-transformer stacks keep the engine default. */
export function imageEngineSettings(base: string): ImageEngineSettings {
  if (isQwenImage21Model(base) || isZImageModel(base) || isFlux2KleinModel(base) || isFlux3KleinModel(base))
    return { sampler: 'euler' }
  const { sampler, scheduler } = standardImageModelDefaults(base)
  return { sampler, scheduler }
}

/** Bytes of a checkpoint's header a host reads for {@link isCompleteSDCheckpointHeader}. */
export const SD_CHECKPOINT_HEADER_BYTES = 1024 * 1024

/**
 * Read tensor names, never model data or metadata strings, to reject text models, adapters,
 * and UNet-only exports. A bounded or malformed header fails closed.
 */
export function isCompleteSDCheckpointHeader(bytes: Uint8Array): boolean {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const text = new TextDecoder()
    let offset = 0
    const take = (size: number): number => {
      if (!Number.isSafeInteger(size) || size < 0 || offset + size > bytes.length)
        throw new Error('Incomplete header')
      const start = offset
      offset += size
      return start
    }
    const u32 = (): number => view.getUint32(take(4), true)
    const u64 = (): number => {
      const pos = take(8)
      return view.getUint32(pos, true) + view.getUint32(pos + 4, true) * 4294967296
    }
    const string = (): string => {
      const length = u64()
      const start = take(length)
      return text.decode(bytes.subarray(start, offset))
    }
    let names: string[]
    if (text.decode(bytes.subarray(0, 4)) === 'GGUF') {
      take(4)
      const version = u32()
      if (version !== 2 && version !== 3) return false
      const tensors = u64()
      const metadata = u64()
      if (tensors > 20000 || metadata > 10000) return false
      const sizes: Record<number, number> = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8 }
      const skipValue = (type: number, depth = 0): void => {
        if (depth > 1) throw new Error('Invalid metadata')
        if (type === 8) {
          string()
          return
        }
        if (type === 9) {
          const subtype = u32()
          const count = u64()
          if (count > SD_CHECKPOINT_HEADER_BYTES) throw new Error('Large metadata')
          for (let i = 0; i < count; i++) skipValue(subtype, depth + 1)
          return
        }
        if (!sizes[type]) throw new Error('Unknown metadata')
        take(sizes[type]!)
      }
      for (let i = 0; i < metadata; i++) {
        string()
        skipValue(u32())
      }
      names = []
      for (let i = 0; i < tensors; i++) {
        names.push(string())
        const dimensions = u32()
        if (dimensions > 4) return false
        take(dimensions * 8 + 4 + 8)
      }
    } else {
      const length = u64()
      const start = take(length)
      names = Object.keys(JSON.parse(text.decode(bytes.subarray(start, offset))) as object)
    }
    return (
      names.some((name) => /^model\.diffusion_model\.input_blocks\./.test(name)) &&
      names.some((name) => /^first_stage_model\.decoder\./.test(name)) &&
      names.some((name) => /^(cond_stage_model\.|conditioner\.embedders\.)/.test(name))
    )
  } catch {
    return false
  }
}

/** A general-purpose negative prompt that meaningfully lifts quality when the
 *  caller doesn't supply one. Kept conservative so it doesn't fight most prompts:
 *  no "text", which would push against a prompt that asks for a sign or a caption. */
export const DEFAULT_IMAGE_NEGATIVE =
  'blurry, low quality, low resolution, jpeg artifacts, deformed, disfigured, bad anatomy, extra limbs, watermark, signature, grainy, oversaturated'

export interface ZImageArgsInput {
  model: string
  /** Resolved Qwen3-4B text-encoder path. */
  llm: string
  /** Resolved FLUX VAE path. */
  vae: string
  prompt: string
  outPath: string
  width?: number
  height?: number
  steps?: number
  cfgScale?: number
  seed: number
  threads: string
  previewArgs: string[]
}

/** Z-Image is a separate stack: diffusion transformer + Qwen3-4B text encoder
 *  (--llm) + FLUX VAE (--vae). --offload-to-cpu keeps unified memory light.
 *  Distilled turbo model to cfg 1.0, ~8 steps, euler, no negative prompt.
 *  Default 768 (not 1024): a diffusion transformer's cost scales ~with pixel
 *  count, so 768 squared is ~44% less compute/memory than 1024 squared. */
export function buildZImageArgs(i: ZImageArgsInput): string[] {
  return [
    '-M',
    'img_gen',
    '--diffusion-model',
    i.model,
    '--llm',
    i.llm,
    '--vae',
    i.vae,
    '-p',
    i.prompt,
    '-o',
    i.outPath,
    '-W',
    String(i.width ?? 768),
    '-H',
    String(i.height ?? 768),
    '--steps',
    String(i.steps ?? 8),
    '--cfg-scale',
    String(i.cfgScale ?? 1.0),
    '--sampling-method',
    // Diffusion-transformer stacks always sample with Euler (imageEngineSettings agrees).
    'euler',
    // Keep weights + VAE off the Metal device between/at use so the resident
    // footprint (DiT + 4B encoder + VAE) doesn't spike past unified memory.
    '--offload-to-cpu',
    '--vae-on-cpu',
    '--diffusion-fa',
    '-t',
    i.threads,
    '-s',
    String(i.seed),
    ...i.previewArgs
  ]
}

export interface QwenImage21ArgsInput {
  model: string
  llm: string
  llmVision: string
  vae: string
  prompt: string
  outPath: string
  width?: number
  height?: number
  steps?: number
  cfgScale?: number
  seed: number
  threads: string
  previewArgs: string[]
  initImage?: string
}

/** Qwen-Image 2.1 uses a standalone DiT, Qwen3-VL encoder, vision projector,
 * and its own VAE. Reference images use sd.cpp's `-r` edit path. */
export function buildQwenImage21Args(i: QwenImage21ArgsInput): string[] {
  // Base and Turbo share this stack; Turbo's distilled defaults apply when its file name says so
  // (the file name only, so a folder named "turbo" cannot pick them).
  const fileName = i.model.split(/[\\/]/).pop() ?? ''
  const defaults = standardImageModelDefaults(
    /turbo/i.test(fileName) ? 'qwen_image_2.1-turbo' : 'qwen_image_2.1'
  )
  const args = [
    '-M',
    'img_gen',
    '--diffusion-model',
    i.model,
    '--llm',
    i.llm,
    '--vae',
    i.vae,
    '-p',
    i.prompt,
    '-o',
    i.outPath,
    '-W',
    String(i.width ?? 1024),
    '-H',
    String(i.height ?? 1024),
    '--steps',
    String(i.steps ?? defaults.defaultSteps),
    '--cfg-scale',
    String(i.cfgScale ?? defaults.defaultCfg),
    '--sampling-method',
    // Diffusion-transformer stacks always sample with Euler (imageEngineSettings agrees).
    'euler',
    '--offload-to-cpu',
    '--diffusion-fa',
    '-t',
    i.threads,
    '-s',
    String(i.seed),
    ...i.previewArgs
  ]
  if (i.initImage) args.push('--llm_vision', i.llmVision, '-r', i.initImage)
  return args
}

export interface FluxKleinArgsInput {
  model: string
  /** Resolved text encoder: Qwen3-4B (FLUX.2 klein) or Qwen3-VL 4B (FLUX 3 Klein). */
  llm: string
  /** Resolved FLUX.2 VAE. */
  vae: string
  prompt: string
  outPath: string
  width?: number
  height?: number
  steps?: number
  cfgScale?: number
  seed: number
  threads: string
  previewArgs: string[]
  /** Reference image: both klein models edit with sd.cpp's `-r`. */
  initImage?: string
}

/**
 * FLUX.2 klein and FLUX 3 Image Klein: a distilled diffusion transformer, its Qwen text encoder
 * (--llm) and the FLUX.2 VAE. Steps and CFG are the stable-diffusion.cpp docs' (docs/flux2.md:
 * klein 4B, 4 steps, CFG 1.0; docs/flux3.md: Image Klein, 16 steps, CFG 1.0), euler, no negative
 * prompt. `--offload-to-cpu` keeps the encoder off the GPU while the transformer samples.
 */
export function buildFluxKleinArgs(i: FluxKleinArgsInput): string[] {
  const fileName = i.model.split(/[\\/]/).pop() ?? ''
  const defaults = standardImageModelDefaults(fileName)
  const args = [
    '-M',
    'img_gen',
    '--diffusion-model',
    i.model,
    '--llm',
    i.llm,
    '--vae',
    i.vae,
    '-p',
    i.prompt,
    '-o',
    i.outPath,
    '-W',
    String(i.width ?? defaults.defaultSize),
    '-H',
    String(i.height ?? defaults.defaultSize),
    '--steps',
    String(i.steps ?? defaults.defaultSteps),
    '--cfg-scale',
    String(i.cfgScale ?? defaults.defaultCfg),
    '--sampling-method',
    'euler',
    '--offload-to-cpu',
    '--diffusion-fa',
    '-t',
    i.threads,
    '-s',
    String(i.seed),
    ...i.previewArgs
  ]
  if (i.initImage) args.push('-r', i.initImage)
  return args
}

/**
 * Qwen-Image keeps `--offload-to-cpu` on every backend: without a VRAM reading per device, dropping
 * it on CUDA only fits data-centre cards (it was tuned on an L40S) and runs a consumer card out of
 * memory mid-image. `freeVramBytes`/`needBytes`, when both are known, allow the weights to stay on
 * the GPU.
 */
export function qwenImageArgsForBackend(
  args: string[],
  backend: string,
  vram?: { freeVramBytes: number; needBytes: number }
): string[] {
  return backend === 'CUDA' && vram && vram.freeVramBytes >= vram.needBytes
    ? args.filter((arg) => arg !== '--offload-to-cpu')
    : args
}

export interface StandardArgsInput {
  /** Model filename (basename) — drives the shared defaults. */
  base: string
  /** Model-loading flags: ['-m', model] for a full checkpoint, or the
   *  --diffusion-model + --clip_l/--clip_g/--vae vector for a UNET-only quant.
   *  Resolved by the I/O shell (companion lookup). */
  modelFlags: string[]
  prompt: string
  outPath: string
  width?: number
  height?: number
  steps?: number
  cfgScale?: number
  seed: number
  threads: string
  previewArgs: string[]
  /** Resolved TAESD decoder path when fastVae is on and the file is installed;
   *  null otherwise. When present it makes VAE-tiling moot (preferred). */
  taesdPath?: string | null
  negativePrompt?: string
  /** Init image path for img2img (undefined for txt2img). */
  initImage?: string
  strength?: number
}

/** Standard sd-cli checkpoint. Per-model defaults come from standardImageModelDefaults. */
export function buildStandardArgs(i: StandardArgsInput): string[] {
  const { defaultSize, defaultSteps, defaultCfg, isXL } = standardImageModelDefaults(i.base)
  const { sampler, scheduler } = imageEngineSettings(i.base)
  const args = [
    '-M',
    'img_gen',
    ...i.modelFlags,
    '-p',
    i.prompt,
    '-o',
    i.outPath,
    '-W',
    String(i.width ?? defaultSize),
    '-H',
    String(i.height ?? defaultSize),
    '--steps',
    String(i.steps ?? defaultSteps),
    '--cfg-scale',
    String(i.cfgScale ?? defaultCfg),
    '--sampling-method',
    sampler,
    ...(scheduler ? ['--scheduler', scheduler] : []),
    '--diffusion-fa',
    '-t',
    i.threads,
    '-s',
    String(i.seed),
    ...i.previewArgs
  ]
  const effW = i.width ?? defaultSize
  const effH = i.height ?? defaultSize
  // TAESD decode: OFF by default (it softens detail and blanks at 1024); the
  // quality recipe uses the full VAE. Strictly opt-in via fastVae for a fast
  // low-res draft. When present it makes VAE-tiling moot, so prefer it.
  if (i.taesdPath) args.push('--taesd', i.taesdPath)
  else if (isXL && Math.max(effW, effH) > 768) args.push('--vae-tiling')
  args.push('-n', i.negativePrompt?.trim() || DEFAULT_IMAGE_NEGATIVE)
  // img2img (not supported by Z-Image gen-only turbo).
  if (i.initImage) {
    args.push('-i', i.initImage, '--strength', String(i.strength ?? 0.75))
  }
  return args
}
