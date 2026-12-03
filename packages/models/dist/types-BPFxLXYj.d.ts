type ImageGenMode = 'txt2img' | 'img2img';
interface ImageGenRequest {
    prompt: string;
    mode: ImageGenMode;
    negativePrompt?: string;
    /** Input image for img2img (base64 data URL or local path). */
    initImage?: string;
    /** img2img denoising strength, 0..1 (how much to change the input). */
    strength?: number;
    width?: number;
    height?: number;
    steps?: number;
    seed?: number;
    signal?: AbortSignal;
}
interface ImageGenResult {
    /** Output image (base64 data URL or local path). */
    image: string;
    seed?: number;
}
/** A platform diffusion runtime. Implemented per-platform, used the same way. */
interface ImageGenProvider {
    readonly id: string;
    /** Modes this provider/model supports (e.g. ['txt2img','img2img']). */
    readonly modes: ImageGenMode[];
    generate(req: ImageGenRequest): Promise<ImageGenResult>;
}
interface StandardImageModelDefaults {
    defaultSize: number;
    defaultSteps: number;
    defaultCfg: number;
    sampler: string;
    scheduler: string;
    fewStep: boolean;
    isXL: boolean;
}
/** Resolve quality defaults from the selected checkpoint family. */
declare function standardImageModelDefaults(baseName: string): StandardImageModelDefaults;
declare function imageTaesdFilename(baseName: string): string;
/** `null` and `undefined` mean that the selected model uses its family default. */
interface ImageParameterOverride {
    steps?: number | null;
    size?: number | null;
    cfgScale?: number | null;
}
type ImageParameterStore = Record<string, ImageParameterOverride>;
interface EffectiveImageParameters {
    steps: number;
    size: number;
    cfgScale: number;
}
declare function effectiveImageParameter(override: number | null | undefined, fallback: number): number;
/** Resolve one model's user overrides against its family defaults. */
declare function resolveImageParameters(model: {
    id: string;
    name?: string;
}, store: ImageParameterStore | null | undefined): EffectiveImageParameters;
/** Record one override without mutating the supplied store. */
declare function setImageParameterOverride(store: ImageParameterStore | null | undefined, model: string, key: keyof ImageParameterOverride, value: number): ImageParameterStore;
declare function hasImageParameterOverride(store: ImageParameterStore | null | undefined, model: string, key: keyof ImageParameterOverride): boolean;
declare function supportsMode(provider: ImageGenProvider, mode: ImageGenMode): boolean;
/** Validate a request against a provider's capabilities before running it. */
declare function validateImageGenRequest(provider: ImageGenProvider, req: ImageGenRequest): string | null;

type ModelKind = 'text' | 'vision' | 'computer_use' | 'image' | 'video' | 'voice' | 'transcription';
/** The engines that turn speech into text. Where each one runs: TRANSCRIPTION_PLATFORM_SUPPORT. */
type TranscriptionEngine = 'whisper' | 'parakeet' | 'qwen3-asr';
interface ModelFile {
    /** Filename on disk, e.g. "Qwen3.5-2B-Q4_K_M.gguf". */
    name: string;
    /** Download URL (often a Hugging Face resolve URL). */
    url: string;
    /** Size in bytes when known (for progress + RAM/disk checks). */
    sizeBytes?: number;
    /** Expected SHA-256 (HuggingFace lfs oid) when known — the download is verified
     *  against it before being promoted to installed. Absent = no checksum check. */
    sha256?: string;
    /** Marks an auxiliary file (e.g. a vision mmproj) vs the primary weights. */
    role?: 'primary' | 'mmproj' | 'tokenizer' | 'aux';
}
interface ModelEntry {
    /** Stable id, usually the HF repo id, e.g. "unsloth/Qwen3.5-2B-GGUF". */
    id: string;
    /** Official upstream checkpoint when `id` points at a separate downloadable quant repo. */
    sourceModelId?: string;
    name: string;
    kind: ModelKind;
    /** Provider/org, e.g. "google", "Qwen", "openai-whisper". */
    org?: string;
    description?: string;
    /** Billions of parameters (LLMs); omitted for non-LLM kinds. */
    params?: number;
    /** Minimum device RAM (GB) recommended. */
    minRamGb?: number;
    /** Quantization label, e.g. "Q4_K_M". */
    quant?: string;
    /**
     * This entry is another quantization of the model with this id (same weights, smaller or larger
     * file). Apps show the two as ONE model and let the user pick the quantization. Each entry keeps
     * its own id, because installed models and active selections are saved per id.
     */
    quantOf?: string;
    /** How a quantization option is named in the picker, e.g. "Full quality" or "Light". */
    quantLabel?: string;
    /** Files to download for this model. */
    files: ModelFile[];
    /** For image models: which generation modes it supports (txt2img/img2img). */
    imageModes?: ImageGenMode[];
    /** Video modes supported by the bundled runtime. */
    videoModes?: Array<'text-to-video'>;
    isNew?: boolean;
    /** True iff this is a GUI-grounding model (UI-TARS/Holo/etc.) used by the
     *  computer-use vision rail to turn an on-screen instruction into a click point. */
    grounder?: boolean;
    /** Whether the complete product runtime for this model is ready. A coming-soon model can be
     *  shown in the catalog, but must not be downloaded or activated until its adapter is proven. */
    availability?: 'ready' | 'coming_soon';
    /** Short user-facing reason for a non-ready model. */
    availabilityNote?: string;
    /** Short capability labels shown as chips, e.g. ['Recommended','Fast','Photoreal']. */
    tags?: string[];
    /** Which on-device runtime serves this model. Default 'sd-cli' (stable-diffusion.cpp).
     *  'mflux' = the bundled MLX runtime (Apple-Silicon-only; fetches its own weights). */
    runtime?: 'sd-cli' | 'mflux';
    /** For transcription models: which STT engine serves it. Default 'whisper' when
     *  omitted. 'parakeet' models are multi-file ONNX sets run by the sherpa-onnx CLI.
     *  'qwen3-asr' models are a GGUF plus its audio projector, run by llama.cpp (mtmd). */
    engine?: TranscriptionEngine;
    /** Release date (ISO yyyy-mm-dd), from the source repo's createdAt. Shown on the
     *  card and used to surface only recent ("post-Jan-2026") small models. */
    releaseDate?: string;
    /** How good the model is, on one scale for every chat model: the Artificial Analysis
     *  Intelligence Index (v4.3) where it is published, else an estimate from the vendor's
     *  benchmarks placed on that scale. The device picks rank by it. */
    quality?: number;
    /** Parameters active per token, in billions, for a mixture-of-experts model ("35B-A3B" → 3).
     *  It sets the speed; `params` and the file size still set the memory it needs. */
    activeParams?: number;
    /** A newer model that does this job better. The entry stays so an install keeps working, but it
     *  is no longer offered for download or chosen as a pick. */
    supersededBy?: string;
    /** The oldest llama.cpp build that loads this model's architecture. An app whose engine is
     *  older leaves the model out. */
    minLlamaBuild?: number;
    /** The weights' licence forbids commercial use. Said on the card; still eligible as a pick. */
    nonCommercial?: boolean;
}
/** RAM tier -> max model size + quant, for recommending a default model. */
interface ModelRecommendationTier {
    minRamGb: number;
    maxRamGb: number;
    maxParams: number;
    quantization: string;
}
type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed';
interface DownloadProgress {
    modelId: string;
    status: DownloadStatus;
    /** 0..1 across all of the model's files. */
    progress: number;
    bytesDownloaded: number;
    totalBytes: number;
    currentFile?: string;
    speedBytesPerSec?: number;
    error?: string;
}
/** Platform file download (Node/Electron streams to disk; RN background downloader). */
interface DownloadBridge {
    /** Download `url` to `destPath`. Resume if a partial file exists. Returns the
     * bytes written. Call onProgress(bytesWritten, totalBytes) as it streams. */
    download(url: string, destPath: string, opts: {
        onProgress?: (written: number, total: number) => void;
        signal?: AbortSignal;
    }): Promise<number>;
    /** Whether a fully-downloaded file already exists (size match). */
    exists(destPath: string, expectedBytes?: number): Promise<boolean>;
    /** Join the models directory with a filename. */
    pathFor(fileName: string): string;
}
/** Records which models are installed (a memory entity or local store). */
interface ModelStore {
    markInstalled(entry: ModelEntry): void;
    isInstalled(modelId: string): boolean;
    installed(): ModelEntry[];
    remove(modelId: string): void;
}

export { type DownloadBridge as D, type EffectiveImageParameters as E, type ImageGenMode as I, type ModelEntry as M, type StandardImageModelDefaults as S, type TranscriptionEngine as T, type ModelKind as a, type ModelRecommendationTier as b, type ModelFile as c, type ModelStore as d, type DownloadProgress as e, type DownloadStatus as f, type ImageGenProvider as g, type ImageGenRequest as h, type ImageGenResult as i, type ImageParameterOverride as j, type ImageParameterStore as k, effectiveImageParameter as l, hasImageParameterOverride as m, imageTaesdFilename as n, standardImageModelDefaults as o, supportsMode as p, resolveImageParameters as r, setImageParameterOverride as s, validateImageGenRequest as v };
