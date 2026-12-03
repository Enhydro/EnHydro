// "Use fastest settings" for llama.cpp: one decision table from the device, its memory and the
// model to the engine's speed settings. Desktop (llama-server) and mobile (llama.rn) read the same
// rules; each app only gathers the facts and applies the answer. Pure: no IO.
//
// Every row is a device class. A row says what that class can run (spec-decoding modes, flash
// attention, MoE spill batch); the rules below combine the row with memory and model facts.
// Mobile device classes are added as rows once their measurements are in.

export type SpeedDeviceClass = 'mac' | 'cuda' | 'vulkan' | 'cpu';

export type GpuPlacement = 'auto' | 'manual';
export type SpeedKvCache = 'f16' | 'q8_0' | 'q4_0';
export type SpeedSpeculativeMode = 'off' | 'ngram' | 'mtp' | 'draft' | 'dflash';

export interface SpeedDeviceRow {
  /** The model can run on a GPU (or NPU) at all. */
  gpu: boolean;
  /** GPU and CPU share one memory (Apple Silicon, phones). */
  unifiedMemory: boolean;
  flashAttn: boolean;
  /** Speculative modes this engine supports with no extra model file. */
  speculativeModes: readonly SpeedSpeculativeMode[];
  /** Draft tokens per MTP step. */
  mtpDraftTokens: number;
  /** MTP only pays when the whole model fits in GPU memory: the head shares VRAM with the
   *  weights. A CPU-only row has no VRAM to share, so it keeps MTP. */
  mtpNeedsFit: boolean;
  /** Batch and micro-batch for an MoE whose experts run on the CPU (null: engine defaults). */
  spillBatch: number | null;
}

/** Draft tokens per MTP step. Source: llama.cpp `--spec-draft-n-max` default 3 (tools/server/README.md
 *  at b11889) and PR #22673 (>2x at 3 drafts); Metal PR #29869's few-row kernels speed up Q4_K
 *  verification from 4 rows, i.e. 3 drafts. See desktop docs/fastest-settings-sources.md. */
export const MTP_DRAFT_TOKENS = 3;

/**
 * The device table.
 * - mac: Metal on unified memory. `--fit` keeps everything on the GPU while the model fits the
 *   Metal working set.
 * - cuda / vulkan: a discrete card. `--fit` moves MoE expert tensors to the CPU when VRAM is
 *   short; a 2048 batch then gave +38% prompt speed (measured on a 12 GB card).
 * - cpu: no usable GPU. llama.cpp picks nothing to place; threads are the lever.
 */
export const SPEED_DEVICE_ROWS: Record<SpeedDeviceClass, SpeedDeviceRow> = {
  mac: { gpu: true, unifiedMemory: true, flashAttn: true, speculativeModes: ['ngram', 'mtp'], mtpDraftTokens: MTP_DRAFT_TOKENS, mtpNeedsFit: true, spillBatch: 2048 },
  cuda: { gpu: true, unifiedMemory: false, flashAttn: true, speculativeModes: ['ngram', 'mtp'], mtpDraftTokens: MTP_DRAFT_TOKENS, mtpNeedsFit: true, spillBatch: 2048 },
  vulkan: { gpu: true, unifiedMemory: false, flashAttn: true, speculativeModes: ['ngram', 'mtp'], mtpDraftTokens: MTP_DRAFT_TOKENS, mtpNeedsFit: true, spillBatch: 2048 },
  cpu: { gpu: false, unifiedMemory: false, flashAttn: true, speculativeModes: ['ngram', 'mtp'], mtpDraftTokens: MTP_DRAFT_TOKENS, mtpNeedsFit: false, spillBatch: null },
};

/** KV cache cost per 1K tokens for an ~8B model; larger estimates keep the choice safe. */
export const KV_GB_PER_1K_TOKENS: Record<SpeedKvCache, number> = { f16: 0.16, q8_0: 0.085, q4_0: 0.05 };
/** Share of RAM the chat model may use, matching the Balanced budget desktop loads with. */
export const CHAT_RAM_SHARE = 0.65;
export const RAM_RESERVE_GB = 1.5;
/** llama.cpp's `--fit` leaves 1 GiB free on each device; the compute buffers live there too. */
export const GPU_FIT_MARGIN_GB = 1;
/** Metal's recommended working set is about three quarters of unified memory. */
export const METAL_WORKING_SET_SHARE = 0.75;

export interface SpeedMachine {
  device: SpeedDeviceClass;
  totalRamGb: number;
  /** Memory the GPU can hold the model in: VRAM on a card, the Metal working set on a Mac.
   *  null when unknown or when there is no GPU. */
  gpuMemoryGb: number | null;
  /** Cores llama.cpp should use when the model runs on the CPU (performance cores on Apple). */
  performanceCores: number;
}

export interface SpeedModel {
  /** Weights plus projector and companion files, in GB. */
  weightsGb: number;
  /** A mixture-of-experts model (GGUF `expert_count` above zero). */
  isMoe: boolean;
  /** The model has MTP prediction heads, built in or as an installed companion file. */
  hasMtpHead: boolean;
  hasMmproj: boolean;
}

/** Choices the person made themselves. Each one wins over the table. */
export interface SpeedOverrides {
  gpuPlacement?: GpuPlacement;
  gpuLayers?: number;
  speculativeDecoding?: SpeedSpeculativeMode;
  speculativeDraftMax?: number;
  kvCacheType?: SpeedKvCache;
  flashAttn?: boolean;
  threads?: number;
  batchSize?: number;
}

export interface FastestSettingsInput {
  machine: SpeedMachine;
  model: SpeedModel;
  ctxSize: number;
  overrides?: SpeedOverrides;
}

export interface FastestSettings {
  gpuPlacement: GpuPlacement;
  /** Layers on the GPU for Manual placement (99 = all, 0 = CPU). Auto passes none. */
  gpuLayers: number;
  /** Batch and micro-batch, or null for the engine defaults. */
  batchSize: number | null;
  ubatchSize: number | null;
  speculativeDecoding: SpeedSpeculativeMode;
  speculativeDraftMax: number;
  kvCacheType: SpeedKvCache;
  flashAttn: boolean;
  /** 0: the engine chooses. */
  threads: number;
  /** The whole model and its KV cache fit in GPU memory. */
  fitsGpu: boolean;
}

/** f16 when RAM holds the context at full precision (the reference path), else the lightest
 *  quantization that still fits. */
export function fastestKvCache(ctxSize: number, totalRamGb: number, weightsGb: number): SpeedKvCache {
  const budgetGb = totalRamGb * CHAT_RAM_SHARE - weightsGb - RAM_RESERVE_GB;
  const fits = (kv: SpeedKvCache): boolean => (ctxSize / 1000) * KV_GB_PER_1K_TOKENS[kv] <= budgetGb;
  return fits('f16') ? 'f16' : fits('q8_0') ? 'q8_0' : 'q4_0';
}

/** Whether the weights and the KV cache fit in GPU memory with `--fit`'s margin. Unknown GPU
 *  memory never counts as fitting. */
export function modelFitsGpu(input: {
  gpuMemoryGb: number | null;
  weightsGb: number;
  ctxSize: number;
  kvCacheType: SpeedKvCache;
}): boolean {
  if (input.gpuMemoryGb === null || !(input.gpuMemoryGb > 0)) return false;
  const kvGb = (input.ctxSize / 1000) * KV_GB_PER_1K_TOKENS[input.kvCacheType];
  return input.weightsGb + kvGb + GPU_FIT_MARGIN_GB <= input.gpuMemoryGb;
}

/** Batch and micro-batch for a launch: an MoE that spills its experts to the CPU under Auto
 *  placement reads prompts faster with a wide batch. `fitsGpu` null means GPU memory is unknown,
 *  so no spill is assumed. Null: leave the engine defaults. */
export function spillBatchSize(input: {
  device: SpeedDeviceClass;
  gpuPlacement: GpuPlacement;
  isMoe: boolean;
  fitsGpu: boolean | null;
}): number | null {
  const row = SPEED_DEVICE_ROWS[input.device];
  if (input.gpuPlacement !== 'auto' || !row.gpu || !input.isMoe || input.fitsGpu !== false) return null;
  return row.spillBatch;
}

/**
 * Speculative decoding, first matching rule wins:
 * 1. the person's own mode, when the device supports it (draft and DFlash name their own file);
 * 2. MTP when the model has a head and the row allows it: the whole model fits in GPU memory, or
 *    the row does not need a fit (CPU only). When experts spill to the CPU the head costs VRAM
 *    and decoding got slower (7.0 vs 9.1 tok/s);
 * 3. otherwise none. The n-gram cache stays available as the person's own choice: with no static
 *    corpus it decoded slower than no speculation at every draft size (llama.cpp PR #5479), and
 *    `none` is the engine default.
 */
function fastestSpeculation(
  row: SpeedDeviceRow,
  model: SpeedModel,
  fitsGpu: boolean,
  overrides: SpeedOverrides
): { mode: SpeedSpeculativeMode; draftMax: number } {
  const own = overrides.speculativeDecoding;
  if (own !== undefined) {
    const supported = own === 'off' || own === 'draft' || own === 'dflash' || row.speculativeModes.includes(own);
    if (supported) {
      const draftMax = overrides.speculativeDraftMax ?? (own === 'mtp' ? row.mtpDraftTokens : 0);
      return { mode: own, draftMax };
    }
  }
  if (model.hasMtpHead && (fitsGpu || !row.mtpNeedsFit) && row.speculativeModes.includes('mtp')) {
    return { mode: 'mtp', draftMax: overrides.speculativeDraftMax ?? row.mtpDraftTokens };
  }
  return { mode: 'off', draftMax: 0 };
}

/** The fastest engine settings for this device and model. The person's own choices win. */
export function planFastestSettings(input: FastestSettingsInput): FastestSettings {
  const { machine, model, ctxSize } = input;
  const overrides = input.overrides ?? {};
  const row = SPEED_DEVICE_ROWS[machine.device];
  const gpuPlacement = overrides.gpuPlacement ?? 'auto';
  const gpuLayers = overrides.gpuLayers ?? (row.gpu ? 99 : 0);
  const kvCacheType = overrides.kvCacheType ?? fastestKvCache(ctxSize, machine.totalRamGb, model.weightsGb);
  const fitsGpu =
    row.gpu &&
    modelFitsGpu({ gpuMemoryGb: machine.gpuMemoryGb, weightsGb: model.weightsGb, ctxSize, kvCacheType });
  const spill = spillBatchSize({
    device: machine.device,
    gpuPlacement,
    isMoe: model.isMoe,
    fitsGpu: machine.gpuMemoryGb === null ? null : fitsGpu,
  });
  const speculation = fastestSpeculation(row, model, fitsGpu, overrides);
  return {
    gpuPlacement,
    gpuLayers,
    batchSize: overrides.batchSize ?? spill,
    ubatchSize: overrides.batchSize === undefined ? spill : null,
    speculativeDecoding: speculation.mode,
    speculativeDraftMax: speculation.draftMax,
    // A quantized KV cache needs flash attention.
    kvCacheType,
    flashAttn: kvCacheType !== 'f16' ? true : (overrides.flashAttn ?? row.flashAttn),
    // With the model on the GPU llama.cpp picks its own thread count.
    threads: overrides.threads ?? (row.gpu ? 0 : Math.max(1, machine.performanceCores)),
    fitsGpu,
  };
}
