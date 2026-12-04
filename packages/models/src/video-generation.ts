export interface VideoGenerationRequestContract {
  prompt: string;
  model?: string;
  width?: number;
  height?: number;
  frames?: number;
  fps?: number;
  steps?: number;
  guidance?: number;
  seed?: number;
  negativePrompt?: string;
  enhancePrompt?: boolean;
  /** Start image: image-to-video, or the last frame of the shot before (Continue). Host-local path. */
  initImage?: string;
  /** Character reference photos, 1–4. Host-local paths. */
  refImages?: string[];
  /** The story shot this clip renders. */
  storyShotId?: string;
  format?: import("./video-story").VideoFormat;
}

/** Fields that describe what to render, not how: they never take a default. */
type VideoRequestInputs =
  | "model"
  | "enhancePrompt"
  | "initImage"
  | "refImages"
  | "storyShotId"
  | "format";

export interface VideoGenerationOutputContract {
  path: string;
  prompt: string;
  negativePrompt: string;
  model: string;
  width: number;
  height: number;
  frames: number;
  fps: number;
  steps: number;
  guidance: number;
  seed: number;
  durationSeconds: number;
}

export interface VideoGenerationResultContract extends VideoGenerationOutputContract {
  syncId: string;
  durationMs: number;
}

export type VideoGenerationStage =
  | "enhancing"
  | "preparing"
  | "conditioning"
  | "generating"
  | "decoding"
  | "encoding";
export type VideoGenerationPhase =
  | "idle"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface VideoGenerationProgressContract {
  step: number;
  total: number;
}

export interface VideoGenerationUpdateContract {
  stage: VideoGenerationStage;
  backend?: "npu" | "gpu" | "cpu" | null;
  enhancedPrompt?: string;
  progress?: VideoGenerationProgressContract | null;
  /** First final decoded frame, reused by the video encoder. Host-local path. */
  preview?: { path: string; width: number; height: number } | null;
  /** Queued behind a film on this host: when that film should be done (epoch ms). Null once started. */
  waitingUntil?: number | null;
}

export interface VideoGenerationJobContract {
  id: string | null;
  phase: VideoGenerationPhase;
  conversationId: string | null;
  projectId: string | null;
  stage: VideoGenerationStage | null;
  backend?: "npu" | "gpu" | "cpu" | null;
  enhancedPrompt: string;
  progress: VideoGenerationProgressContract | null;
  preview?: VideoGenerationUpdateContract["preview"];
  waitingUntil?: number | null;
  outputPath: string | null;
  error: string | null;
  startedAt: number | null;
  finishedAt: number | null;
}

/** Portable parameters only. File paths, loaded state and memory policy stay on each host. */
export const VIDEO_DEFAULTS = Object.freeze({
  width: 320,
  height: 192,
  frames: 17,
  fps: 8,
  steps: 20,
  guidance: 6,
});
/** Wan's own negative prompt, sent when the person leaves theirs empty: it holds the clip away from
 *  static frames, a painted look, subtitles and malformed hands (sample_neg_prompt in
 *  wan/configs/shared_config.py of both Wan-Video/Wan2.1 and Wan-Video/Wan2.2). */
export const WAN_DEFAULT_NEGATIVE =
  "色调艳丽，过曝，静态，细节模糊不清，字幕，风格，作品，画作，画面，静止，整体发灰，最差质量，低质量，JPEG压缩残留，丑陋的，残缺的，多余的手指，画得不好的手部，画得不好的脸部，畸形的，毁容的，形态畸形的肢体，手指融合，静止不动的画面，杂乱的背景，三条腿，背景人很多，倒着走";
/** LingBot's own negative, sent when the person leaves theirs empty (DEFAULT_NEGATIVE_PROMPT in
 *  Robbyant/lingbot-video pipeline_lingbot_video.py): the model reads JSON captions. */
export const LINGBOT_DEFAULT_NEGATIVE =
  '{"universal_negative": {"visual_quality": ["low quality", "worst quality", "blurry", "pixelated", "jpeg artifacts", "low resolution", "unstable color", "color flicker", "underexposed", "overexposed", "invisible subject", "subject hidden in darkness"], "artistic_style": ["painting", "illustration", "drawing", "cartoon", "3d render", "cgi", "sketch", "digital art"], "composition_and_content": ["text", "watermark", "signature", "logo", "subtitles", "pillarboxed", "side bars", "portrait image in landscape frame"], "temporal_and_motion_stability": ["flickering", "jittery", "motion blur", "temporal inconsistency", "warping", "morphing", "incoherent motion", "unnatural movement", "static object with sudden jump", "frame-to-frame inconsistency"], "material_and_structure": ["plastic-like glass", "unrealistic texture", "deformed bottle", "liquid freezing improperly", "distorted reflections"]}}';
export const VIDEO_VAE_FILENAME = "wan_2.1_vae.safetensors";
export const VIDEO_WAN22_VAE_FILENAME = "wan2.2_vae.safetensors";
export const VIDEO_ENCODER_FILENAME = "umt5-xxl-encoder-Q4_K_M.gguf";
/** Whether a video weight can start from an image (a photo, or Continue from the last frame):
 *  only Wan 2.2 TI2V. Screens disable start-image actions, saying why, when no installed model can. */
export function videoTakesStartImage(weight: string): boolean {
  return videoArchitecture(weight) === "wan22";
}

/** Runtime inputs for each supported architecture. Shared by all hosts. */
export interface VideoModelPack {
  weight: string;
  vae: string;
  encoder?: string;
  llm?: string;
  embeddings?: string;
  audioVae?: string;
}
export type VideoArchitecture =
  | "wan21"
  | "wan22"
  | "ltx23"
  | "ltx25"
  | "hunyuan15"
  | "lingbot";
export function videoArchitecture(weight: string): VideoArchitecture | null {
  const name = weight.split(/[/\\]/).pop() ?? "";
  if (
    !/\.(safetensors|gguf)$/i.test(name) ||
    /(?:lora|mmproj|nvfp4|distilled|vae|embeddings|[.-]\d{5}-of-\d{5})/i.test(
      name,
    )
  )
    return null;
  if (/^wan2[._-]?1[_-]?t2v[_-]?1[._]?3b/i.test(name)) return "wan21";
  if (/^wan2[._-]?2[_-]?ti2v[_-]?5b/i.test(name)) return "wan22";
  if (/^ltx[._-]2[._-]3[._-]22b[._-]dev/i.test(name)) return "ltx23";
  if (/^ltx[._-]2[._-]5[._-]22b[._-]dev[._-]transformer/i.test(name))
    return "ltx25";
  if (/^hunyuanvideo1[._]5[_-](480|720)p[_-]t2v[_-]/i.test(name))
    return "hunyuan15";
  if (/^lingbot[._-]video[._-]dense[._-]1[._]3b/i.test(name)) return "lingbot";
  return null;
}
const VIDEO_COMPANIONS: Record<
  VideoArchitecture,
  Omit<VideoModelPack, "weight">
> = {
  wan21: { vae: VIDEO_VAE_FILENAME, encoder: VIDEO_ENCODER_FILENAME },
  wan22: { vae: VIDEO_WAN22_VAE_FILENAME, encoder: VIDEO_ENCODER_FILENAME },
  ltx23: {
    vae: "ltx-2.3-22b-dev_video_vae.safetensors",
    llm: "gemma-3-12b-it-Q4_K_M.gguf",
    embeddings: "ltx-2.3-22b-dev_embeddings_connectors.safetensors",
    audioVae: "ltx-2.3-22b-dev_audio_vae.safetensors",
  },
  ltx25: {
    vae: "ltx-2.5-video-vae-conv-bf16.safetensors",
    llm: "gemma4-12b-with-proj-ltx-2.5-bf16.safetensors",
    audioVae: "ltx-2.5-audio-vae-bf16.safetensors",
  },
  hunyuan15: {
    vae: "hunyuanvideo15_vae_fp16.safetensors",
    llm: "Qwen2.5-VL-7B-Instruct.Q4_K_M.gguf",
    encoder: "byt5_small_glyphxl_fp16.safetensors",
  },
  // LingBot reads its prompt with Qwen3-VL and shares Wan 2.1's VAE (off-grid-ai/Video-Companions-GGUF).
  lingbot: { vae: VIDEO_VAE_FILENAME, llm: "Qwen3VL-4B-Instruct-Q4_K_M.gguf" },
};
export function videoPackFiles(weight: string): VideoModelPack | null {
  const architecture = videoArchitecture(weight);
  return architecture ? { weight, ...VIDEO_COMPANIONS[architecture] } : null;
}
/**
 * The tiny decoder for an architecture (madebyollin/taehv): an optional companion, used when it
 * is on disk, never required, so a pack without it still renders with the full VAE.
 */
const VIDEO_TINY_DECODERS: Partial<Record<VideoArchitecture, string>> = {
  wan21: "taew2_1.safetensors",
  wan22: "taew2_2.safetensors",
};
export function videoTinyDecoder(weight: string): string | null {
  const architecture = videoArchitecture(weight);
  return (architecture && VIDEO_TINY_DECODERS[architecture]) ?? null;
}
export function videoVaeFilename(weight: string): string | null {
  return videoPackFiles(weight)?.vae ?? null;
}
export function isSupportedVideoWeight(name: string): boolean {
  return videoArchitecture(name) !== null;
}
export function videoModelDefaults(weight = ""): Record<keyof typeof VIDEO_DEFAULTS, number> {
  const architecture = videoArchitecture(weight);
  // Wan plays at the frame rate it was trained at, or its motion runs at half speed: 16 fps for
  // Wan 2.1 (Wan-Video/Wan2.1 wan/configs/shared_config.py, sample_fps = 16) and 24 fps for
  // Wan 2.2 TI2V 5B (Wan-Video/Wan2.2 wan/configs/wan_ti2v_5B.py, sample_fps = 24).
  // Wan 2.1 T2V 1.3B supports only 832x480 and 480x832 (Wan-Video/Wan2.1 wan/configs/__init__.py,
  // 't2v-1.3B': ('480*832', '832*480')); 320x192 sat far off its training and rendered as noise.
  if (architecture === "wan21") return { ...VIDEO_DEFAULTS, width: 832, height: 480, fps: 16 };
  // Wan 2.2 TI2V 5B is trained at 1280x704; its VAE packs 32x32 pixels into one token, so 320x192
  // is a 10x6 grid and renders as mush. 832x480 is the smallest size published as usable
  // (jc-builds/Wan2.2-TI2V-5B-Turbo-iOS). The Turbo distill runs 8 steps at CFG 1
  // (hum-ma/Wan2.2-TI2V-5B-Turbo-GGUF; 4 steps "looked like artifact mush" on iPhone, ibid.).
  if (architecture === "wan22")
    return {
      ...VIDEO_DEFAULTS,
      width: 832,
      height: 480,
      fps: 24,
      // The 20-step builds use the official CFG 5 (wan/configs/wan_ti2v_5B.py, sample_guide_scale = 5.0).
      ...(/turbo/i.test(weight) ? { steps: 8, guidance: 1 } : { guidance: 5 }),
    };
  if (architecture === "ltx23" || architecture === "ltx25")
    return {
      ...VIDEO_DEFAULTS,
      // Lightricks' first-stage sizes: 768x512 for LTX-2.3 (ltx-core constants.py stage_1_width/height)
      // and 960x544 for LTX-2.5 (its model card's diffusers example). 512x288 was below both.
      ...(architecture === "ltx25" ? { width: 960, height: 544 } : { width: 768, height: 512 }),
      frames: 33,
      fps: 24,
      steps: 30,
      guidance: architecture === "ltx25" ? 3 : 6,
    };
  // Our benchmarked LingBot settings (off-grid-ai/LingBot-Video-Dense-1.3B-GGUF): CFG 3, 20 steps.
  // Size and fps follow Robbyant's recipe (scripts/run_dense_t2v.sh: 480x832, runner --fps 24).
  if (architecture === "lingbot")
    return { ...VIDEO_DEFAULTS, width: 832, height: 480, fps: 24, steps: 20, guidance: 3 };
  // HunyuanVideo 1.5's 480p 16:9 bucket is 848x480 (base 640, stride 16 in hunyuan_video_pipeline.py).
  if (architecture === "hunyuan15")
    return {
      ...VIDEO_DEFAULTS,
      width: 848,
      height: 480,
      frames: 33,
      fps: 24,
      steps: 30,
    };
  return VIDEO_DEFAULTS;
}
export function videoModelLimits(weight = ""): {
  widthMax: number;
  heightMax: number;
  sizeStep: number;
  frameStep: number;
  framesMax: number;
} {
  const ltx = videoArchitecture(weight)?.startsWith("ltx") ?? false;
  return {
    widthMax: 1280,
    heightMax: ltx ? 736 : 720,
    sizeStep: ltx ? 32 : 16,
    frameStep: ltx ? 8 : 4,
    framesMax: 121,
  };
}
export type ResolvedVideoRequest = Required<
  Omit<VideoGenerationRequestContract, VideoRequestInputs>
>;
export function resolveVideoRequest(
  input: VideoGenerationRequestContract,
  defaults: Partial<VideoGenerationRequestContract> = {},
): ResolvedVideoRequest {
  const values = {
    ...videoModelDefaults(input.model ?? defaults.model),
    ...defaults,
    ...Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ),
  };
  const prompt = input.prompt.trim();
  const { width, height, frames, fps, steps, guidance } = values;
  const requestedSeed = values.seed ?? -1;
  if (!prompt) throw new Error("Enter a video prompt.");
  if (
    ![width, height, frames, fps, steps, guidance, requestedSeed].every(
      Number.isFinite,
    )
  )
    throw new Error("Video settings must be numbers.");
  if (
    ![width, height, frames, fps, steps, requestedSeed].every(Number.isInteger)
  )
    throw new Error(
      "Video size, frame count, FPS, steps and seed must be whole numbers.",
    );
  const limits = videoModelLimits(input.model ?? defaults.model);
  if (
    width < 256 ||
    width > limits.widthMax ||
    height < 192 ||
    height > limits.heightMax ||
    width % limits.sizeStep ||
    height % limits.sizeStep
  )
    throw new Error(
      `Video size must use multiples of ${limits.sizeStep}, up to ${limits.widthMax} × ${limits.heightMax}.`,
    );
  if (
    frames < 9 ||
    frames > limits.framesMax ||
    (frames - 1) % limits.frameStep
  )
    throw new Error(
      `Frame count must be ${limits.frameStep}n + 1, from 9 through ${limits.framesMax}.`,
    );
  if (
    fps < 4 ||
    fps > 24 ||
    steps < 4 ||
    steps > 50 ||
    guidance < 0 ||
    guidance > 20 ||
    requestedSeed < -1 ||
    requestedSeed > 2147483647
  )
    throw new Error("Video settings are outside the supported range.");
  return {
    prompt,
    width,
    height,
    frames,
    fps,
    steps,
    guidance,
    seed:
      requestedSeed === -1
        ? Math.floor(Math.random() * 2147483647)
        : requestedSeed,
    negativePrompt:
      (values.negativePrompt ?? "").trim() || defaultVideoNegative(input.model ?? defaults.model),
  };
}

/** The negative prompt a model gets when the person leaves theirs empty. */
function defaultVideoNegative(weight = ""): string {
  const architecture = videoArchitecture(weight);
  if (architecture === "lingbot") return LINGBOT_DEFAULT_NEGATIVE;
  return architecture?.startsWith("wan") ? WAN_DEFAULT_NEGATIVE : "";
}

export const VIDEO_SETTING_KEYS = [
  "videoParams",
  "videoSeed",
  "videoNegative",
  "enhanceVideoPrompts",
] as const;
export function acceptsVideoSetting(key: string, value: unknown): boolean {
  if (key === "enhanceVideoPrompts") return typeof value === "boolean";
  if (key === "videoNegative")
    return typeof value === "string" && value.length <= 8192;
  if (key === "videoSeed")
    return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= -1 &&
      value <= 2147483647
    );
  if (
    key !== "videoParams" ||
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  )
    return false;
  const entries = Object.entries(value);
  if (entries.length > 256) return false;
  const allowed = new Set([
    "width",
    "height",
    "frames",
    "fps",
    "steps",
    "guidance",
  ]);
  return entries.every(([model, params]) => {
    if (
      !model ||
      model.length > 512 ||
      !params ||
      typeof params !== "object" ||
      Array.isArray(params)
    )
      return false;
    if (!Object.keys(params).every((field) => allowed.has(field))) return false;
    try {
      resolveVideoRequest({ ...params, model, prompt: "validate", seed: 0 });
      return true;
    } catch {
      return false;
    }
  });
}

/** Validate the complete architecture-specific pack before downloading or loading it. */
export function videoPackError(
  files: readonly { name: string; role?: string }[],
): string | null {
  const primary = files.filter((file) => file.role === "primary");
  if (primary.length !== 1 || !isSupportedVideoWeight(primary[0]!.name))
    return "The video weight is not supported.";
  const names = new Set<string>();
  for (const file of files) {
    if (
      !file.name ||
      /[/\\]/.test(file.name) ||
      file.name === "." ||
      file.name === ".." ||
      names.has(file.name)
    )
      return "The video pack has an invalid file name.";
    names.add(file.name);
  }
  const required = Object.values(videoPackFiles(primary[0]!.name)!);
  // The tiny decoder is the one optional companion a pack may also carry.
  const tiny = videoTinyDecoder(primary[0]!.name);
  const extra = files.filter((file) => !required.includes(file.name));
  if (
    required.some((name) => !names.has(name)) ||
    extra.some((file) => file.name !== tiny)
  )
    return "The video pack is missing required supporting files.";
  return null;
}
