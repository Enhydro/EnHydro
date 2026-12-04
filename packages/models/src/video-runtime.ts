import {
  videoArchitecture,
  videoModelDefaults,
  videoModelLimits,
  videoTakesStartImage,
  type ResolvedVideoRequest,
  type VideoGenerationRequestContract,
  type VideoGenerationResultContract,
  type VideoGenerationJobContract,
  type VideoGenerationProgressContract,
  type VideoGenerationStage,
  type VideoGenerationUpdateContract,
  type VideoArchitecture,
  type VideoModelPack,
} from "./video-generation";
import { isVideoFormat, type VideoFormat } from "./video-story";

/**
 * Video generation behaviour shared by every host. Hosts own only their I/O: process or
 * native-module execution, files, HTTP transport, and persistence. The rules below are the
 * ones the Desktop runtime verified, so Desktop and Mobile make the same decisions.
 */

export type VideoHostPlatform =
  | "darwin"
  | "win32"
  | "linux"
  | "ios"
  | "android"
  | (string & {});

export interface VideoEngineSettings {
  sampler: "euler";
  /** The model's sampling shift; 0 leaves the engine's own (LTX picks its scheduler's). */
  flowShift: number;
  /** Decode on the CPU where the GPU decoder is known to be slower or to fault. */
  vaeOnCpu: boolean;
}

/** Engine settings both runtimes agree on. Memory tiling stays with each native engine. */
export function videoEngineSettings(
  pack: Pick<VideoModelPack, "weight" | "vae">,
  platform: VideoHostPlatform,
  /** The clip's height: Wan 2.1's shift follows its resolution. */
  height = 480,
): VideoEngineSettings {
  return {
    sampler: "euler",
    flowShift: videoFlowShift(pack.weight, height),
    // Wan 2.2's 3D VAE decode is much slower on Metal; the CPU decoder completed the live
    // macOS check. Diffusion stays on the GPU.
    vaeOnCpu: platform === "darwin" && pack.vae.endsWith("wan2.2_vae.safetensors"),
  };
}

/**
 * Each model's published sampling shift. sd.cpp falls back to its own default when none is passed
 * (7 for Hunyuan, 5 for Wan), so every model with a published value sends it.
 */
export function videoFlowShift(weight: string, height = 480): number {
  switch (videoArchitecture(weight)) {
    // Wan-Video/Wan2.1 README: for T2V-1.3B at 480P "--sample_shift ... within the range of 8 to 12".
    // A phone renders below 480P, where a smaller shift fits (the diffusers Wan card: "5.0 for 720P,
    // 3.0 for 480P": the shift falls with the frame).
    case "wan21":
      return height >= 480 ? 8 : 3;
    // The Turbo distill samples at its authors' shift 8 (quanhaol/Wan2.2-TI2V-5B-Turbo utils/wan_wrapper.py,
    // timestep_shift=8.0): on an iPhone, 8 steps at shift 8 drew a clear lighthouse where shift 3 drew
    // colour blobs, and 4 steps drew the wrong subject (2026-11-04). The 20-step builds use the official
    // 5 (wan/configs/wan_ti2v_5B.py, sample_shift = 5.0).
    case "wan22":
      return /turbo/i.test(weight) ? 8 : 5;
    // Tencent-Hunyuan/HunyuanVideo-1.5 README, 480p T2V row: flow shift 5.
    case "hunyuan15":
      return 5;
    // Robbyant/lingbot-video scripts/run_dense_t2v.sh: SHIFT=3.
    case "lingbot":
      return 3;
    default:
      return 0;
  }
}

/** stable-diffusion.cpp `sd-cli` arguments for one clip. */
export function videoCliArgs(
  pack: VideoModelPack,
  request: ResolvedVideoRequest,
  output: string,
  platform: VideoHostPlatform,
  /** Start image (image-to-video / Continue) and reference images (VACE R2V). Host-local paths. */
  conditioning: { initImage?: string; refImages?: readonly string[]; vaceStrength?: number } = {},
  /** The tiny decoder for this model (videoTinyDecoder), when it is on disk. Host-local path. */
  tinyDecoder?: string,
): string[] {
  const settings = videoEngineSettings(pack, platform, request.height);
  return [
    "-M",
    "vid_gen",
    "--diffusion-model",
    pack.weight,
    "--vae",
    pack.vae,
    ...(pack.encoder ? ["--t5xxl", pack.encoder] : []),
    ...(pack.llm ? ["--llm", pack.llm] : []),
    ...(pack.embeddings ? ["--embeddings-connectors", pack.embeddings] : []),
    ...(pack.audioVae ? ["--audio-vae", pack.audioVae] : []),
    "-p",
    request.prompt,
    "-n",
    request.negativePrompt,
    "-W",
    String(request.width),
    "-H",
    String(request.height),
    "--video-frames",
    String(request.frames),
    "--fps",
    String(request.fps),
    "--steps",
    String(request.steps),
    "--cfg-scale",
    String(request.guidance),
    "--sampling-method",
    settings.sampler,
    ...(settings.flowShift > 0 ? ["--flow-shift", String(settings.flowShift)] : []),
    "--offload-to-cpu",
    "--diffusion-fa",
    // The tiny decoder turns the latents into frames in seconds where the full VAE takes minutes
    // (stable-diffusion.cpp PR #937: 31.9 s to 0.56 s; 2.4 s on an M2, jc-builds/Wan2.2-TI2V-5B-Turbo-iOS).
    // It needs no tiling and stays on the GPU.
    ...(tinyDecoder
      ? ["--tae", tinyDecoder]
      : ["--vae-tiling", ...(settings.vaeOnCpu ? ["--backend", "vae=cpu"] : [])]),
    ...(conditioning.initImage ? ["--init-img", conditioning.initImage] : []),
    ...(conditioning.refImages ?? []).flatMap((image) => ["-r", image]),
    ...(conditioning.refImages?.length && conditioning.vaceStrength !== undefined
      ? ["--vace-strength", String(conditioning.vaceStrength)]
      : []),
    "-s",
    String(request.seed),
    "-o",
    output,
  ];
}

/**
 * The engine also reports tensor-loading and VAE-tile counters through the same progress
 * channel. Only a sampling step of this request advances generation progress.
 */
export function isSamplingStep(
  lastStep: number,
  step: number,
  total: number,
  steps: number,
): boolean {
  return total === steps && step > lastStep && step <= steps;
}

export interface VideoEngineLogState {
  tail: string;
  lastStep: number;
  decoding: boolean;
  decodeMarker: string;
  framePublished: boolean;
}

export const initialVideoEngineLog = (): VideoEngineLogState => ({
  tail: "",
  lastStep: -1,
  decoding: false,
  decodeMarker: "",
  framePublished: false,
});

export interface VideoEngineLogRead {
  state: VideoEngineLogState;
  /** Progress updates to publish, in order. */
  updates: VideoGenerationUpdateContract[];
  /** The first decoded frame's size, once; the host attaches its preview file. */
  frame?: { width: number; height: number };
}

/** Read `sd-cli` output: sampling steps, decode sections and the first decoded frame. */
export function readVideoEngineLog(
  previous: VideoEngineLogState,
  chunk: string,
  steps: number,
): VideoEngineLogRead {
  const state = { ...previous, tail: `${previous.tail}${chunk}`.slice(-4096) };
  const updates: VideoGenerationUpdateContract[] = [];
  // The last sampling step can share a chunk with the first decode marker: read sampling
  // progress from the text before decoding starts, then the decode sections.
  if (!state.decoding) {
    const decodeAt = state.tail.search(/OFFGRID_VIDEO_DECODE /);
    const sampling = decodeAt >= 0 ? state.tail.slice(0, decodeAt) : state.tail;
    const match = [...sampling.matchAll(/\b(\d{1,3})\s*\/\s*(\d{1,3})\b/g)].at(-1);
    if (match) {
      const step = Number(match[1]);
      const total = Number(match[2]);
      if (isSamplingStep(state.lastStep, step, total, steps)) {
        state.lastStep = step;
        updates.push({ stage: "generating", progress: { step, total } });
      }
    }
  }
  const decoded = [
    ...state.tail.matchAll(/OFFGRID_VIDEO_DECODE (\d+) (\d+)(?=\r?\n)/g),
  ].at(-1);
  if (decoded && decoded[0] !== state.decodeMarker) {
    state.decodeMarker = decoded[0];
    state.decoding = true;
    const step = Number(decoded[1]);
    const total = Number(decoded[2]);
    updates.push({ stage: "decoding", progress: total > 0 ? { step, total } : null });
  }
  let frame: VideoEngineLogRead["frame"];
  const shown = /OFFGRID_VIDEO_FRAME (\d+) (\d+)(?=\r?\n)/.exec(state.tail);
  if (!state.framePublished && shown) {
    frame = { width: Number(shown[1]), height: Number(shown[2]) };
  }
  return { state, updates, ...(frame ? { frame } : {}) };
}

/** Mark the first decoded frame as published once its preview file exists. */
export function videoFramePublished(state: VideoEngineLogState): VideoEngineLogState {
  return { ...state, framePublished: true };
}

/** Memory one local clip needs: its weights plus the latent and decoded frames. */
export function estimateVideoMemoryMB(
  modelBytes: number,
  request: Pick<ResolvedVideoRequest, "width" | "height" | "frames">,
): number {
  return (
    modelBytes / 1048576 +
    (request.width * request.height * request.frames * 12) / 1048576 +
    1024
  );
}

export const VIDEO_STOPPED_MESSAGE = "Video generation stopped.";

export function isVideoStopError(error: unknown): boolean {
  return error instanceof Error && /stopped|cancel/i.test(error.message);
}

export const idleVideoJob = (): VideoGenerationJobContract => ({
  id: null,
  phase: "idle",
  conversationId: null,
  projectId: null,
  stage: null,
  enhancedPrompt: "",
  progress: null,
  preview: null,
  outputPath: null,
  error: null,
  startedAt: null,
  finishedAt: null,
});

export function startedVideoJob(
  id: string,
  home: { conversationId?: string | null; projectId?: string | null },
  now: number,
): VideoGenerationJobContract {
  return {
    ...idleVideoJob(),
    id,
    phase: "running",
    conversationId: home.conversationId ?? null,
    projectId: home.projectId ?? null,
    stage: "preparing",
    startedAt: now,
  };
}

/** Apply an engine update to the running job it belongs to. Late updates are ignored. */
export function updatedVideoJob(
  job: VideoGenerationJobContract,
  id: string,
  update: VideoGenerationUpdateContract,
): VideoGenerationJobContract {
  if (job.id !== id || job.phase !== "running") return job;
  return {
    ...job,
    stage: update.stage,
    ...(update.backend === undefined ? {} : { backend: update.backend }),
    ...(update.enhancedPrompt === undefined ? {} : { enhancedPrompt: update.enhancedPrompt }),
    ...(update.progress === undefined ? {} : { progress: update.progress }),
    ...(update.preview === undefined ? {} : { preview: update.preview }),
    ...(update.waitingUntil === undefined ? {} : { waitingUntil: update.waitingUntil }),
  };
}

export function succeededVideoJob(
  job: VideoGenerationJobContract,
  outputPath: string,
  now: number,
): VideoGenerationJobContract {
  return {
    ...job,
    phase: "succeeded",
    stage: null,
    progress: null,
    preview: null,
    outputPath,
    finishedAt: now,
  };
}

/** A stopped job is cancelled, not failed: the UI shows no error for it. */
export function endedVideoJob(
  job: VideoGenerationJobContract,
  error: unknown,
  now: number,
): VideoGenerationJobContract {
  return {
    ...job,
    phase: isVideoStopError(error) ? "cancelled" : "failed",
    stage: null,
    progress: null,
    preview: null,
    error: error instanceof Error ? error.message : String(error),
    finishedAt: now,
  };
}

// ─── The video API ──────────────────────────────────────────────────────────────────────────
// One wire contract for every host and client: OpenAI's `/v1/videos` (openai-node
// src/resources/videos.ts). Off Grid extras ride as optional fields other clients ignore.
// OpenRouter's documented dialect (duration, aspect_ratio, frame_images, `?index=0`) is a
// second body shape over the same job lifecycle.

export type VideoApiStatus = "queued" | "in_progress" | "completed" | "failed";

export interface VideoApiError {
  code: string;
  message: string;
}

/** A finished Off Grid clip: the shared result without the host-local path. */
export type VideoApiResult = Omit<VideoGenerationResultContract, "path"> & {
  provenance?: unknown;
  url?: string;
};

/** OpenAI's Video object, plus Off Grid's optional fields. */
export interface VideoApiObject {
  id: string;
  object: "video";
  status: VideoApiStatus;
  /** 0–100. */
  progress: number;
  /** Unix seconds. */
  created_at: number;
  completed_at: number | null;
  expires_at: number | null;
  model: string;
  prompt: string;
  /** Whole seconds. */
  seconds: string;
  /** `WIDTHxHEIGHT`. */
  size: string;
  remixed_from_video_id: string | null;
  error: VideoApiError | null;
  // Off Grid extras.
  stage?: VideoGenerationStage | null;
  /** The engine's own counter behind `progress`. */
  step_progress?: VideoGenerationProgressContract | null;
  /** A decoded frame is ready at `GET /v1/videos/{id}/content?variant=thumbnail`. */
  preview?: { width: number; height: number } | null;
  /** Queued behind a film: when that film should be done (epoch ms). */
  waiting_until?: number | null;
  result?: VideoApiResult | null;
}

/** `POST /v1/videos`. OpenAI's fields, then Off Grid's. */
export interface VideoApiCreateBody {
  model?: string;
  prompt: string;
  seconds?: string;
  size?: string;
  /** OpenAI's JSON reference image: an http(s) URL or a base64 data URL. */
  input_reference?: { image_url: string };
  negative_prompt?: string;
  steps?: number;
  guidance?: number;
  seed?: number;
  fps?: number;
  /** Exact frame count; wins over `seconds`. */
  frames?: number;
  enhance_prompt?: boolean;
  /** `generated`: the start image is a frame Off Grid made, so it shows no real person. */
  init_image_source?: "photo" | "generated";
  /** The person's own yes to animating a photo. Never assumed. */
  consent?: boolean;
  ref_images?: string[];
  /** Makes a retried create the same job. */
  client_job_id?: string;
  format?: VideoFormat;
  use_remote?: boolean;
}

/** What a server publishes per model at `GET /v1/videos/models` (OpenRouter's fields). */
export interface VideoModelInfo {
  id: string;
  supported_durations?: number[];
  supported_sizes?: string[];
  supported_resolutions?: string[];
  supported_aspect_ratios?: string[];
  supported_frame_images?: string[];
  seed?: boolean;
  /** OpenRouter: the model takes `generate_audio`. A model without it (HeyGen, Grok, Runway) refuses the field. */
  generate_audio?: boolean;
  /** Off Grid: the grid this model renders on. A request keeps its exact size and length inside it. */
  limits?: {
    width_max: number;
    height_max: number;
    size_step: number;
    frames_max: number;
    frame_step: number;
    fps: number;
  };
}

/** Which body a server reads: Off Grid's (OpenAI + extras), plain OpenAI, or OpenRouter's. */
export type VideoApiDialect = "offgrid" | "openai" | "openrouter";

export function videoApiDialect(endpoint: string, offGrid: boolean): VideoApiDialect {
  try {
    if (new URL(endpoint).hostname === "openrouter.ai") return "openrouter";
  } catch {
    // A malformed endpoint is never OpenRouter.
  }
  return offGrid ? "offgrid" : "openai";
}

/** Query for a job's content. OpenRouter numbers its outputs; OpenAI names a variant. */
export function videoContentQuery(
  dialect: VideoApiDialect,
  variant: "video" | "thumbnail" = "video",
): string {
  if (dialect === "openrouter") return "?index=0";
  return variant === "thumbnail" ? "?variant=thumbnail" : "";
}

export const videoApiSize = (width: number, height: number): string => `${width}x${height}`;
export const videoApiSeconds = (frames: number, fps: number): string =>
  String(Math.max(1, Math.round(frames / fps)));

const STANDARD_ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4"];
const SIZE_FORMAT = /^(\d{2,5})x(\d{2,5})$/;

/** Fit `aspect` at `short` px on the short side inside a model's grid. */
function gridSize(
  aspect: number,
  short: number,
  limits: ReturnType<typeof videoModelLimits>,
): string {
  let width = aspect >= 1 ? short * aspect : short;
  let height = aspect >= 1 ? short : short / aspect;
  const scale = Math.min(1, limits.widthMax / width, limits.heightMax / height);
  const snap = (value: number, min: number): number =>
    Math.max(min, Math.floor((value * scale) / limits.sizeStep) * limits.sizeStep);
  width = snap(width, 256);
  height = snap(height, 192);
  return videoApiSize(width, height);
}

/** The published limits of one local video weight, in OpenRouter's terms plus Off Grid's grid. */
export function videoModelInfo(weight: string): VideoModelInfo {
  const defaults = videoModelDefaults(weight);
  const limits = videoModelLimits(weight);
  const longest = Math.floor((limits.framesMax - 1) / defaults.fps);
  const sizes = [
    videoApiSize(defaults.width, defaults.height),
    gridSize(16 / 9, 480, limits),
    gridSize(16 / 9, 720, limits),
    gridSize(9 / 16, 480, limits),
    gridSize(1, 480, limits),
  ];
  return {
    id: weight,
    supported_durations: Array.from({ length: Math.max(1, longest) }, (_, index) => index + 1),
    supported_sizes: [...new Set(sizes)],
    supported_aspect_ratios: ["16:9", "9:16", "1:1"],
    supported_frame_images: videoTakesStartImage(weight) ? ["first_frame"] : [],
    seed: true,
    limits: {
      width_max: limits.widthMax,
      height_max: limits.heightMax,
      size_step: limits.sizeStep,
      frames_max: limits.framesMax,
      frame_step: limits.frameStep,
      fps: defaults.fps,
    },
  };
}

interface SnappedVideo {
  /** Settings the server will use instead of the request's. */
  effective: Partial<ResolvedVideoRequest>;
  duration: number;
  size?: string;
  resolution?: string;
  aspect?: string;
}

const nearestNumber = (values: number[], target: number): number =>
  values.reduce((best, value) => (Math.abs(value - target) < Math.abs(best - target) ? value : best));

/** Keep the request's own size and length, inside an Off Grid grid. */
function snapToGrid(
  limits: NonNullable<VideoModelInfo["limits"]>,
  request: ResolvedVideoRequest,
): SnappedVideo {
  const fit = (value: number, max: number, min: number): number =>
    Math.max(min, Math.floor(Math.min(value, max) / limits.size_step) * limits.size_step);
  const width = fit(request.width, limits.width_max, 256);
  const height = fit(request.height, limits.height_max, 192);
  const steps = Math.round((Math.min(request.frames, limits.frames_max) - 1) / limits.frame_step);
  const frames = Math.max(9, Math.min(limits.frames_max, steps * limits.frame_step + 1));
  const effective: Partial<ResolvedVideoRequest> = {};
  if (width !== request.width) effective.width = width;
  if (height !== request.height) effective.height = height;
  if (frames !== request.frames) effective.frames = frames;
  return {
    effective,
    duration: Number(videoApiSeconds(frames, request.fps)),
    size: videoApiSize(width, height),
  };
}

/** The nearest duration, size, or resolution and aspect ratio a published model offers. */
function snapToPublished(info: VideoModelInfo, request: ResolvedVideoRequest): SnappedVideo {
  const durations =
    info.supported_durations?.filter((value) => Number.isFinite(value) && value > 0) ?? [];
  const seconds = request.frames / request.fps;
  const duration = durations.length
    ? nearestNumber(durations, seconds)
    : Math.max(1, Math.round(seconds));
  const target = request.width / request.height;
  const ratio = (value: string): number => {
    const [w, h] = value.split(":").map(Number);
    return w! / h!;
  };
  const published = info.supported_aspect_ratios?.filter((value) => /^\d+:\d+$/.test(value));
  const ratios = published?.length ? published : STANDARD_ASPECTS;
  const aspect = ratios.reduce((best, value) =>
    Math.abs(ratio(value) - target) < Math.abs(ratio(best) - target) ? value : best,
  );
  const sizes = info.supported_sizes?.filter((value) => SIZE_FORMAT.test(value)) ?? [];
  const score = (item: string): number => {
    const [w, h] = item.split("x").map(Number);
    return (
      Math.abs(Math.log(w! / h! / target)) * 10 +
      Math.abs(Math.log((w! * h!) / (request.width * request.height)))
    );
  };
  const size = sizes.length
    ? sizes.reduce((best, value) => (score(value) < score(best) ? value : best))
    : undefined;
  const shortSide = (value: string): number => parseInt(value) * (value.endsWith("K") ? 1024 : 1);
  const short = Math.min(request.width, request.height);
  const resolutions = info.supported_resolutions ?? [];
  const resolution = resolutions.length
    ? resolutions.reduce((best, value) =>
        Math.abs(shortSide(value) - short) < Math.abs(shortSide(best) - short) ? value : best,
      )
    : undefined;
  const effective: Partial<ResolvedVideoRequest> = {};
  if (size) {
    const [width, height] = size.split("x").map(Number);
    effective.width = width;
    effective.height = height;
  } else if (resolution) {
    const side = shortSide(resolution);
    const r = ratio(aspect);
    effective.width = Math.round(r >= 1 ? side * r : side);
    effective.height = Math.round(r >= 1 ? side : side / r);
  }
  effective.frames = Math.round(duration * request.fps);
  return size
    ? { effective, duration, size }
    : { effective, duration, ...(resolution ? { resolution } : {}), aspect };
}

/**
 * The create body for one clip on one server, snapped to the limits it publishes
 * (`GET /v1/videos/models`). `effective` names the settings the server will use instead.
 */
export function videoCreateRequest(input: {
  dialect: VideoApiDialect;
  model: string;
  request: ResolvedVideoRequest;
  /** This model's entry from the server's `/v1/videos/models`, when it publishes one. */
  info?: VideoModelInfo;
  /** A start image as a URL or base64 data URL. */
  startImage?: string;
  startImageSource?: "photo" | "generated";
  consent?: boolean;
  refImages?: readonly string[];
  clientJobId?: string;
}): { body: Record<string, unknown>; effective: Partial<ResolvedVideoRequest> } {
  const { dialect, model, request, info } = input;
  if (input.startImage && info?.supported_frame_images && !info.supported_frame_images.includes("first_frame"))
    throw new Error(`${model} cannot start from a picture. Pick a video model that can, or remove the picture.`);
  const snapped: SnappedVideo = info?.limits
    ? snapToGrid(info.limits, request)
    : info || dialect === "openrouter"
      ? snapToPublished(info ?? { id: model }, request)
      : {
          effective: {},
          duration: Number(videoApiSeconds(request.frames, request.fps)),
          size: videoApiSize(request.width, request.height),
        };
  const { effective } = snapped;
  if (dialect === "openrouter")
    return {
      effective,
      body: {
        model,
        prompt: request.prompt,
        duration: snapped.duration,
        ...(snapped.size
          ? { size: snapped.size }
          : {
              ...(snapped.resolution ? { resolution: snapped.resolution } : {}),
              ...(snapped.aspect ? { aspect_ratio: snapped.aspect } : {}),
            }),
        // Off Grid clips are silent where the model lets us choose; a model that always renders sound
        // refuses the field outright.
        ...(info?.generate_audio ? { generate_audio: false } : {}),
        ...(info?.seed && request.seed >= 0 ? { seed: request.seed } : {}),
        ...(input.startImage
          ? {
              frame_images: [
                { type: "image_url", image_url: { url: input.startImage }, frame_type: "first_frame" },
              ],
            }
          : {}),
      },
    };
  const width = effective.width ?? request.width;
  const height = effective.height ?? request.height;
  const frames = effective.frames ?? request.frames;
  const body: VideoApiCreateBody = {
    model,
    prompt: request.prompt,
    seconds: dialect === "offgrid" ? videoApiSeconds(frames, request.fps) : String(snapped.duration),
    size: snapped.size ?? videoApiSize(width, height),
    ...(input.startImage ? { input_reference: { image_url: input.startImage } } : {}),
  };
  if (dialect === "offgrid") {
    const images = Boolean(input.startImage) || Boolean(input.refImages?.length);
    Object.assign(body, {
      negative_prompt: request.negativePrompt,
      steps: request.steps,
      guidance: request.guidance,
      seed: request.seed,
      fps: request.fps,
      frames,
      enhance_prompt: false,
      ...(input.clientJobId ? { client_job_id: input.clientJobId } : {}),
      ...(input.startImage ? { init_image_source: input.startImageSource ?? "photo" } : {}),
      ...(input.refImages?.length ? { ref_images: [...input.refImages] } : {}),
      // Forwarded as the person answered; the server checks it again.
      ...(images ? { consent: input.consent === true } : {}),
    } satisfies Partial<VideoApiCreateBody>);
  }
  return { body: body as unknown as Record<string, unknown>, effective };
}

/** A create body as the host reads it: the clip contract plus the images and job identity. */
export interface VideoCreateInput {
  request: VideoGenerationRequestContract;
  /** A URL or data URL; the host fetches or decodes it. */
  startImage?: unknown;
  startImageSource?: unknown;
  refImages: unknown[];
  consent: boolean;
  clientJobId?: unknown;
  useRemote?: unknown;
}

const numeric = (value: unknown): unknown =>
  typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))
    ? Number(value)
    : value;
const flag = (value: unknown): unknown =>
  value === "true" ? true : value === "false" ? false : value;

/**
 * Read a `POST /v1/videos` body: JSON, or multipart text fields (strings). `seconds` becomes
 * the nearest valid frame count at the model's frame rate, capped at its longest clip; `size`
 * becomes width and height. `defaultModel` is the model the host would use when none is named.
 */
export function readVideoCreateBody(
  body: Record<string, unknown>,
  defaultModel?: string,
): VideoCreateInput {
  const model = typeof body.model === "string" && body.model ? body.model : undefined;
  const weight = model ?? defaultModel;
  const request: VideoGenerationRequestContract = {
    prompt: typeof body.prompt === "string" ? body.prompt : "",
    ...(model ? { model } : {}),
  };
  const negative = body.negative_prompt ?? body.negativePrompt;
  if (typeof negative === "string") request.negativePrompt = negative;
  const enhance = flag(body.enhance_prompt ?? body.enhancePrompt);
  if (typeof enhance === "boolean") request.enhancePrompt = enhance;
  for (const key of ["width", "height", "frames", "fps", "steps", "guidance", "seed"] as const)
    if (body[key] !== undefined) (request as unknown as Record<string, unknown>)[key] = numeric(body[key]);
  if (body.size !== undefined) {
    const size = typeof body.size === "string" ? SIZE_FORMAT.exec(body.size.trim()) : null;
    if (!size) throw new Error("size must be WIDTHxHEIGHT, for example 832x480.");
    request.width = Number(size[1]);
    request.height = Number(size[2]);
  }
  if (body.seconds !== undefined && request.frames === undefined) {
    const seconds = Number(numeric(body.seconds));
    if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("seconds must be a positive number.");
    const fps = typeof request.fps === "number" ? request.fps : videoModelDefaults(weight).fps;
    const limits = videoModelLimits(weight);
    const steps = Math.round((seconds * fps) / limits.frameStep);
    request.frames = Math.max(9, Math.min(limits.framesMax, steps * limits.frameStep + 1));
    if (request.fps === undefined) request.fps = fps;
  }
  if (isVideoFormat(body.format)) request.format = body.format;
  const reference = body.input_reference as { image_url?: unknown } | string | undefined;
  const startImage =
    reference && typeof reference === "object" ? reference.image_url : (reference ?? body.init_image);
  return {
    request,
    ...(startImage !== undefined ? { startImage } : {}),
    ...(body.init_image_source !== undefined ? { startImageSource: body.init_image_source } : {}),
    refImages: Array.isArray(body.ref_images) ? body.ref_images.slice(0, 4) : [],
    consent: flag(body.consent) === true,
    ...(body.client_job_id !== undefined ? { clientJobId: body.client_job_id } : {}),
    ...(body.use_remote !== undefined ? { useRemote: flag(body.use_remote) } : {}),
  };
}

/** A host's job, as the Video object describes it. Times are epoch ms. */
export interface VideoApiJob {
  id: string;
  status: "queued" | "running" | "completed" | "failed";
  createdAt: number;
  finishedAt?: number | null;
  model: string;
  request: Pick<ResolvedVideoRequest, "prompt" | "width" | "height" | "frames" | "fps">;
  stage?: VideoGenerationStage | null;
  progress?: VideoGenerationProgressContract | null;
  preview?: { width: number; height: number } | null;
  waitingUntil?: number | null;
  result?: VideoApiResult | null;
  error?: { type: string; message: string } | null;
}

/** 0–100 from the sampling steps; decode and encode hold at 99 until the file is written. */
export function videoApiProgress(job: Pick<VideoApiJob, "status" | "stage" | "progress">): number {
  if (job.status === "completed") return 100;
  if (job.status !== "running") return 0;
  if (job.stage === "decoding" || job.stage === "encoding") return 99;
  if (job.stage === "generating" && job.progress && job.progress.total > 0)
    return Math.min(99, Math.floor((job.progress.step / job.progress.total) * 100));
  return 0;
}

export function videoApiObject(job: VideoApiJob): VideoApiObject {
  const seconds = (at: number): number =>Math.floor(at / 1000);
  const result = job.status === "completed" ? (job.result ?? null) : null;
  const shape = result ?? job.request;
  return {
    id: job.id,
    object: "video",
    status: job.status === "running" ? "in_progress" : job.status,
    progress: videoApiProgress(job),
    created_at: seconds(job.createdAt),
    completed_at: job.status === "completed" && job.finishedAt ? seconds(job.finishedAt) : null,
    expires_at: null,
    model: result?.model ?? job.model,
    prompt: job.request.prompt,
    seconds: videoApiSeconds(shape.frames, shape.fps),
    size: videoApiSize(shape.width, shape.height),
    remixed_from_video_id: null,
    error:
      job.status === "failed"
        ? { code: job.error?.type ?? "server_error", message: job.error?.message ?? "Video generation failed." }
        : null,
    stage: job.status === "running" ? (job.stage ?? null) : null,
    step_progress: job.status === "running" ? (job.progress ?? null) : null,
    preview: job.status === "running" ? (job.preview ?? null) : null,
    ...(job.waitingUntil ? { waiting_until: job.waitingUntil } : {}),
    result,
  };
}

const REMOTE_STAGES: readonly VideoGenerationStage[] = [
  "enhancing",
  "preparing",
  "conditioning",
  "generating",
  "decoding",
  "encoding",
];

/** A job as any video server reports it, in one vocabulary. */
export interface VideoJobState {
  /** `waiting`: queued or pending. `ended`: failed, cancelled or expired (see `endedBy`). */
  phase: "waiting" | "in_progress" | "completed" | "ended";
  endedBy: "failed" | "cancelled" | "expired" | null;
  stage: VideoGenerationStage | null;
  /** Off Grid's step counter, or OpenAI's percent as `{ step, total: 100 }`. */
  progress: VideoGenerationProgressContract | null;
  preview: { width: number; height: number } | null;
  error: string | null;
  /** Off Grid's result record once the job completed. */
  result: Record<string, unknown> | null;
}

const ENDED_MESSAGES = {
  failed: "Remote video generation failed.",
  cancelled: VIDEO_STOPPED_MESSAGE,
  expired: "The video expired on the server before it was saved.",
} as const;

/** Normalise an OpenAI, OpenRouter or Off Grid video job. Unknown fields are ignored. */
export function readVideoJob(value: unknown): VideoJobState {
  const job = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const raw = typeof job.status === "string" ? job.status : "";
  const error = job.error as { message?: unknown; code?: unknown; type?: unknown } | string | undefined;
  const code = typeof error === "object" && error ? (error.code ?? error.type) : undefined;
  const endedBy: VideoJobState["endedBy"] =
    raw === "cancelled" || (raw === "failed" && code === "cancelled")
      ? "cancelled"
      : raw === "expired"
        ? "expired"
        : raw === "failed"
          ? "failed"
          : null;
  const phase: VideoJobState["phase"] = endedBy
    ? "ended"
    : raw === "completed"
      ? "completed"
      : raw === "queued" || raw === "pending"
        ? "waiting"
        : "in_progress";
  const steps = (job.step_progress ?? job.progress) as { step?: unknown; total?: unknown } | number | undefined;
  const progress =
    typeof steps === "object" && steps && Number.isFinite(steps.step) && Number.isFinite(steps.total)
      ? { step: steps.step as number, total: steps.total as number }
      : typeof steps === "number" && Number.isFinite(steps) && phase === "in_progress"
        ? { step: steps, total: 100 }
        : null;
  const preview = job.preview as { width?: unknown; height?: unknown } | undefined;
  const message =
    typeof error === "string" ? error : typeof error?.message === "string" ? error.message : null;
  return {
    phase,
    endedBy,
    stage: REMOTE_STAGES.includes(job.stage as VideoGenerationStage)
      ? (job.stage as VideoGenerationStage)
      : null,
    progress,
    preview:
      preview &&
      Number.isFinite(preview.width) &&
      Number.isFinite(preview.height) &&
      (preview.width as number) > 0 &&
      (preview.height as number) > 0
        ? { width: preview.width as number, height: preview.height as number }
        : null,
    error: endedBy ? message || ENDED_MESSAGES[endedBy] : null,
    result:
      phase === "completed" && job.result && typeof job.result === "object"
        ? (job.result as Record<string, unknown>)
        : null,
  };
}

/** Why a remote job ended. A cancelled job reads as stopped, never as a failure. */
export function videoJobEndedError(state: VideoJobState): Error {
  const message = state.error ?? ENDED_MESSAGES.failed;
  return state.endedBy === "cancelled"
    ? new Error(/stopped|cancel/i.test(message) ? message : VIDEO_STOPPED_MESSAGE)
    : Object.assign(new Error(message), { code: "VIDEO_REMOTE_FAILED" });
}

export interface VideoJobPollOptions {
  /** Fetch the job's current Video object. Network errors throw. */
  poll: () => Promise<unknown>;
  onStatus?: (state: VideoJobState) => void | Promise<void>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  isCancelled: () => boolean;
  intervalMs?: number;
  /** Give up on a job that has not finished in this long. */
  timeoutMs?: number;
  /** Consecutive transport failures tolerated before the job is reported lost. */
  maxNetworkFailures?: number;
}

/**
 * Poll a video job until it completes. A dropped connection is retried with backoff; only
 * repeated failures, the overall deadline or the job ending stop it.
 */
export async function pollVideoJob(options: VideoJobPollOptions): Promise<VideoJobState> {
  const interval = options.intervalMs ?? 1000;
  const deadline = options.now() + (options.timeoutMs ?? 2 * 60 * 60 * 1000);
  const maxFailures = options.maxNetworkFailures ?? 6;
  let failures = 0;
  for (;;) {
    if (options.isCancelled()) throw new Error(VIDEO_STOPPED_MESSAGE);
    let state: VideoJobState;
    try {
      state = readVideoJob(await options.poll());
      failures = 0;
    } catch (error) {
      if (options.isCancelled()) throw new Error(VIDEO_STOPPED_MESSAGE);
      failures += 1;
      if (failures >= maxFailures)
        throw new Error(
          `Lost contact with the video server: ${error instanceof Error ? error.message : String(error)}`,
        );
      if (options.now() >= deadline)
        throw new Error("The video server did not finish this clip in time.");
      await options.sleep(Math.min(interval * 2 ** failures, 30_000));
      continue;
    }
    await options.onStatus?.(state);
    if (state.phase === "ended") throw videoJobEndedError(state);
    if (state.phase === "completed") return state;
    if (options.now() >= deadline)
      throw new Error("The video server did not finish this clip in time.");
    await options.sleep(interval);
  }
}

/** A device class video support is decided for. Matches the sync protocol's device platforms. */
export type VideoSupportPlatform = "macos" | "windows" | "linux" | "ios" | "android";

/**
 * - `supported`: a clip has completed on this platform with the shipped runtime.
 * - `experimental`: the runtime loads it, but no complete clip has been verified here.
 * - `unsupported`: never offered, downloaded, or sent to this platform.
 */
export type VideoSupportLevel = "supported" | "experimental" | "unsupported";

/**
 * The single record of where each video architecture runs. Every host gates catalog listing,
 * local status and model transfer on this table, so a platform's support changes in one place.
 */
export const VIDEO_PLATFORM_SUPPORT: Readonly<
  Record<VideoArchitecture, Readonly<Record<VideoSupportPlatform, VideoSupportLevel>>>
> = Object.freeze({
  // Completed on macOS (Metal), iOS (Metal), Windows, Linux (CUDA/Vulkan) and Android.
  wan21: { macos: "supported", windows: "supported", linux: "supported", ios: "supported", android: "supported" },
  // 5B weights and a 3D VAE. Off Grid AI's Light build (Q4, 2.9 GB) completes on 11 GB+ Android
  // phones. The 20-step build with the full decoder did not fit iOS; the Turbo build with the tiny
  // decoder runs on an iPhone 17 Pro Max (jc-builds/Wan2.2-TI2V-5B-Turbo-iOS), so iOS is experimental.
  wan22: { macos: "supported", windows: "supported", linux: "supported", ios: "experimental", android: "supported" },
  // 22B packs (24-44 GB). They load on desktop runtimes but no clip has been verified.
  ltx23: { macos: "experimental", windows: "experimental", linux: "experimental", ios: "unsupported", android: "unsupported" },
  ltx25: { macos: "experimental", windows: "experimental", linux: "experimental", ios: "unsupported", android: "unsupported" },
  hunyuan15: { macos: "experimental", windows: "experimental", linux: "experimental", ios: "unsupported", android: "unsupported" },
  lingbot: { macos: "experimental", windows: "experimental", linux: "experimental", ios: "unsupported", android: "unsupported" },
});

/** Map a host's runtime platform name (`process.platform`, `Platform.OS`) to its device class. */
export function videoSupportPlatform(platform: VideoHostPlatform): VideoSupportPlatform | null {
  if (platform === "darwin" || platform === "macos") return "macos";
  if (platform === "win32" || platform === "windows") return "windows";
  if (platform === "linux") return "linux";
  if (platform === "ios") return "ios";
  if (platform === "android") return "android";
  return null;
}

/** Support for one video weight on one platform. Unknown weights and platforms are unsupported. */
export function videoSupportLevel(
  weight: string,
  platform: VideoHostPlatform,
): VideoSupportLevel {
  const architecture = videoArchitecture(weight);
  const device = videoSupportPlatform(platform);
  return architecture && device ? VIDEO_PLATFORM_SUPPORT[architecture][device] : "unsupported";
}

/** Whether a platform may list, download, run or receive this video weight. */
export function isVideoWeightAvailableOn(weight: string, platform: VideoHostPlatform): boolean {
  return videoSupportLevel(weight, platform) !== "unsupported";
}
