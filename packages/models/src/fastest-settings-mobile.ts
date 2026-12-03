// "Use fastest settings" on a phone (llama.rn). The same idea as the desktop table in
// fastest-settings.ts: a device class picks a row, and pure rules combine the row with the
// device's memory, cores and the model. The app only gathers the facts and applies the answer.
// Pure: no IO.
//
// Two tables, because a phone has two independent axes:
// - the BACKEND (CPU, Hexagon NPU, Adreno OpenCL, Metal) decides batch size and which engine
//   features are safe;
// - the DEVICE CLASS decides which backends are worth trying and the default before a benchmark.

import { MTP_DRAFT_TOKENS } from './fastest-settings';

export type MobileBackend = 'cpu' | 'htp' | 'opencl' | 'metal';
export type MobileDeviceClass =
  | 'android-npu'
  | 'android-adreno'
  | 'android-low-ram'
  | 'iphone-recent'
  | 'iphone-older';
export type MobileKvCache = 'f16' | 'q8_0';

export interface MobileBackendRow {
  /** n_batch and n_ubatch. llama.cpp's Snapdragon guide uses 128 for HTP. */
  batch: number;
  flashAttn: boolean;
  /** A quantized KV cache (q8_0). False forces f16. */
  quantizedKv: boolean;
  ctxShift: boolean;
  /** llama.rn can save and restore the KV state (not on OpenCL without kv_unified). */
  sessionSave: boolean;
}

/**
 * The backend table. The HTP and OpenCL rows keep today's guards (flash attention off, f16 KV,
 * no ctx_shift on OpenCL) until a real phone proves them safe; flipping one is a one-line change.
 */
export const MOBILE_BACKEND_ROWS: Record<MobileBackend, MobileBackendRow> = {
  cpu: { batch: 512, flashAttn: true, quantizedKv: true, ctxShift: true, sessionSave: true },
  htp: { batch: 128, flashAttn: false, quantizedKv: false, ctxShift: true, sessionSave: true },
  opencl: { batch: 512, flashAttn: false, quantizedKv: false, ctxShift: false, sessionSave: false },
  metal: { batch: 512, flashAttn: true, quantizedKv: true, ctxShift: true, sessionSave: true },
};

export interface MobileDeviceRow {
  /** The backend before a benchmark has run. */
  defaultBackend: MobileBackend;
  /** Backends a first-launch benchmark compares, in fallback order. */
  benchBackends: readonly MobileBackend[];
}

/**
 * The device table. Android stays on the CPU by default: it works on every phone, and the
 * benchmark moves it to the NPU or GPU only when that measures faster.
 */
export const MOBILE_DEVICE_ROWS: Record<MobileDeviceClass, MobileDeviceRow> = {
  'android-npu': { defaultBackend: 'cpu', benchBackends: ['cpu', 'htp', 'opencl'] },
  'android-adreno': { defaultBackend: 'cpu', benchBackends: ['cpu', 'opencl'] },
  'android-low-ram': { defaultBackend: 'cpu', benchBackends: ['cpu'] },
  'iphone-recent': { defaultBackend: 'metal', benchBackends: ['metal'] },
  'iphone-older': { defaultBackend: 'metal', benchBackends: ['metal'] },
};

/** Below this, an Android phone runs the CPU only: an accelerator's buffers do not fit. */
export const LOW_RAM_ANDROID_GB = 6;
/** iPhones with 8 GB or more (iPhone 15 Pro and later). */
export const RECENT_IPHONE_RAM_GB = 8;
/** Inference threads on an iPhone. Measured on an A19 Pro (2 performance + 4 efficiency cores),
 *  Qwen 3.5 0.8B on the CPU: 2 threads 34 tok/s, 4 threads 41-44 tok/s, 6 threads 35 tok/s. The two
 *  performance cores alone leave speed unused; all six oversubscribe. */
export const IPHONE_INFERENCE_THREADS = 4;

export interface MobileDevice {
  platform: 'android' | 'ios';
  totalRamGb: number;
  /** A Qualcomm Hexagon NPU that llama.rn's HTP backend can use. */
  hasNpu: boolean;
  /** An Adreno GPU. llama.rn's OpenCL backend runs on Adreno only, never Mali. */
  hasAdreno: boolean;
}

export function classifyMobileDevice(device: MobileDevice): MobileDeviceClass {
  if (device.platform === 'ios') {
    return device.totalRamGb >= RECENT_IPHONE_RAM_GB ? 'iphone-recent' : 'iphone-older';
  }
  if (device.totalRamGb < LOW_RAM_ANDROID_GB) return 'android-low-ram';
  if (device.hasNpu) return 'android-npu';
  if (device.hasAdreno) return 'android-adreno';
  return 'android-low-ram';
}

/** A core slower than this share of the fastest is an efficiency core: never a worker. Set
 *  from max frequencies, where efficiency cores sit closer to the top than their capacity
 *  suggests: A520 at 0.69 of the X4 on an 8 Gen 3, Oryon performance cores at 0.82 on an 8 Elite. */
export const EFFICIENCY_CORE_SHARE = 0.75;

/**
 * Inference threads from the kernel's per-core capacity (`cpu_capacity`, or max frequency).
 *
 * Every core that is not an efficiency core is a worker, with one exception: a lone prime core
 * next to a larger performance cluster. On the OnePlus CPH2707 (3 efficiency, 4 performance,
 * 1 prime) five threads measured slower than four: the prime shares the performance cluster's
 * thermal budget. A prime PAIR is its own cluster and counts (Snapdragon 8 Elite: 2 + 6 = 8).
 *
 * - 380x3 873x4 1024x1  -> 4
 * - 8 Elite (2 prime + 6 performance) -> 8
 * - 4 + 4 big.LITTLE -> 4; uniform 8 -> 8
 */
export function androidInferenceThreads(coreValues: readonly number[]): number {
  const usable = coreValues.filter((value) => Number.isFinite(value) && value > 0);
  if (usable.length === 0) return 0;
  const fastest = Math.max(...usable);
  const clusters = new Map<number, number>();
  for (const value of usable) {
    if (value < fastest * EFFICIENCY_CORE_SHARE) continue;
    clusters.set(value, (clusters.get(value) ?? 0) + 1);
  }
  const fastCount = [...clusters.values()].reduce((sum, size) => sum + size, 0);
  const primeCount = clusters.get(fastest) ?? 0;
  const largest = Math.max(...clusters.values());
  const lonePrime = primeCount === 1 && largest > 1;
  return lonePrime ? fastCount - 1 : fastCount;
}

/**
 * GGUF `general.file_type` values whose weights llama.cpp repacks for ARM CPUs
 * (ggml-cpu/repack.cpp): Q4_0, Q8_0, Q2_K, Q4_K_S/M, Q5_K_S/M, Q6_K, IQ4_NL, MXFP4.
 * mmap gains nothing for these: the weights are copied into the repacked layout anyway.
 */
export const REPACKED_FILE_TYPES: ReadonlySet<number> = new Set([2, 7, 10, 14, 15, 16, 17, 18, 25, 38]);

/** mmap off on Android for a repacked quant type; on otherwise (and always on iOS). A low-RAM phone
 *  keeps mmap: unmapped weights are dirty memory the low-memory killer counts against the app. */
export function mobileUseMmap(
  platform: MobileDevice['platform'],
  fileType: number | null,
  totalRamGb?: number
): boolean {
  if (platform !== 'android' || fileType === null) return true;
  if (totalRamGb !== undefined && totalRamGb < LOW_RAM_ANDROID_GB) return true;
  return !REPACKED_FILE_TYPES.has(fileType);
}

/** Share of free RAM the cross-turn KV prefix cache may use. */
export const STATE_CACHE_RAM_SHARE = 0.05;
export const STATE_CACHE_MIN_MB = 64;
export const STATE_CACHE_MAX_MB = 512;
/** Below this much free RAM the snapshot cache is off: the model needs it all. */
export const STATE_CACHE_FLOOR_FREE_MB = 1024;

/** llama.rn's `state_cache_budget_mb`, sized by free RAM. */
export function stateCacheBudgetMb(freeRamMb: number): number {
  if (!(freeRamMb >= STATE_CACHE_FLOOR_FREE_MB)) return 0;
  const share = Math.round(freeRamMb * STATE_CACHE_RAM_SHARE);
  return Math.min(STATE_CACHE_MAX_MB, Math.max(STATE_CACHE_MIN_MB, share));
}

/** llama.cpp's default MTP draft length: the same rule as the desktop table. */
export const MOBILE_MTP_DRAFT_TOKENS = MTP_DRAFT_TOKENS;

export interface BackendBenchResult {
  backend: MobileBackend;
  /** Generation speed, or null when the backend failed to load or to run. */
  tokensPerSecond: number | null;
}

/** The fastest backend that ran; the fallback when none did. */
export function fastestBenchedBackend(
  results: readonly BackendBenchResult[],
  fallback: MobileBackend
): MobileBackend {
  let best: BackendBenchResult | null = null;
  for (const result of results) {
    if (result.tokensPerSecond === null || !(result.tokensPerSecond > 0)) continue;
    if (best === null || result.tokensPerSecond > (best.tokensPerSecond ?? 0)) best = result;
  }
  return best?.backend ?? fallback;
}

/** Choices the person made themselves. Each one wins over the table. */
export interface MobileSpeedOverrides {
  backend?: MobileBackend;
  threads?: number;
  batch?: number;
  kvCacheType?: MobileKvCache;
  flashAttn?: boolean;
  mtp?: boolean;
  mtpDraftTokens?: number;
}

export interface MobileFastestSettingsInput {
  device: MobileDevice;
  /** Per-core capacity values (Android sysfs); empty on iOS. */
  coreValues: readonly number[];
  freeRamMb: number;
  /** GGUF `general.file_type`, or null when the header was not read. */
  modelFileType: number | null;
  /** The backend a benchmark measured fastest on this device, if one ran. */
  benchedBackend?: MobileBackend | null;
  overrides?: MobileSpeedOverrides;
}

export interface MobileFastestSettings {
  deviceClass: MobileDeviceClass;
  backend: MobileBackend;
  /** 0: let the app's own fallback decide (the topology read gave nothing). */
  threads: number;
  batch: number;
  ubatch: number;
  flashAttn: boolean;
  kvCacheType: MobileKvCache;
  useMmap: boolean;
  ctxShift: boolean;
  sessionSave: boolean;
  /** MTP stays off unless the person turns it on: llama.rn reprocesses the whole prompt each
   *  turn when the MTP draft shares the KV cache, so the first token gets slower from turn 2. */
  mtp: boolean;
  mtpDraftTokens: number;
  stateCacheBudgetMb: number;
}

/** The fastest llama.rn settings for this phone and model. The person's own choices win. */
export function planMobileFastestSettings(input: MobileFastestSettingsInput): MobileFastestSettings {
  const overrides = input.overrides ?? {};
  const deviceClass = classifyMobileDevice(input.device);
  const deviceRow = MOBILE_DEVICE_ROWS[deviceClass];
  const benched =
    input.benchedBackend && deviceRow.benchBackends.includes(input.benchedBackend) ? input.benchedBackend : null;
  const backend = overrides.backend ?? benched ?? deviceRow.defaultBackend;
  const row = MOBILE_BACKEND_ROWS[backend];
  const tableThreads =
    input.device.platform === 'ios' ? IPHONE_INFERENCE_THREADS : androidInferenceThreads(input.coreValues);
  const batch = overrides.batch ?? row.batch;
  const kvCacheType: MobileKvCache = row.quantizedKv ? (overrides.kvCacheType ?? 'q8_0') : 'f16';
  return {
    deviceClass,
    backend,
    threads: overrides.threads ?? tableThreads,
    batch,
    ubatch: batch,
    // A guarded backend keeps flash attention off whatever the person chose.
    flashAttn: row.flashAttn && (overrides.flashAttn ?? true),
    kvCacheType,
    useMmap: mobileUseMmap(input.device.platform, input.modelFileType, input.device.totalRamGb),
    ctxShift: row.ctxShift,
    sessionSave: row.sessionSave,
    mtp: overrides.mtp ?? false,
    mtpDraftTokens: overrides.mtpDraftTokens ?? MOBILE_MTP_DRAFT_TOKENS,
    stateCacheBudgetMb: stateCacheBudgetMb(input.freeRamMb),
  };
}

/** Q4_0 is the quant llama.cpp repacks best for ARM CPUs and the one HTP runs natively, so an
 *  Android phone on the CPU or the NPU downloads it when the catalog offers it. */
export function prefersQ4_0(platform: MobileDevice['platform'], backend: MobileBackend): boolean {
  return platform === 'android' && (backend === 'cpu' || backend === 'htp');
}
