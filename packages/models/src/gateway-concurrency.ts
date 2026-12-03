// Gateway concurrency policy: how many requests each local runtime serves at once, and how the
// rest wait. One place for the rule so desktop (and any other host of the OpenAI-compatible
// gateway) reads the same table. Pure: no IO, no clocks.
//
// Two modes. 'single' is one person on this machine: every runtime behaves as it always has
// (one heavy job at a time, llama-server with one slot). 'team' is several clients sharing the
// gateway: each runtime admits up to its own limit, waiters queue in arrival order up to a bound,
// and the overflow is refused with 429 so a client backs off instead of hanging.

export type GatewayMode = 'single' | 'team';

export const GATEWAY_MODES: readonly GatewayMode[] = ['single', 'team'];
export const DEFAULT_GATEWAY_MODE: GatewayMode = 'single';

export function isGatewayMode(value: unknown): value is GatewayMode {
  return value === 'single' || value === 'team';
}

/** Without a memory reading, a slot needs at least this much of the person's context to be worth
 *  opening. */
export const MIN_TOKENS_PER_SLOT = 2048;
/** With a memory reading, the pool is sized so each slot can hold this many tokens. */
export const TEAM_TARGET_TOKENS_PER_SLOT = 8192;
/** llama-server's compute buffers beside the weights and the KV pool, in MB. */
export const LLM_COMPUTE_BUFFER_MB = 1536;
/** Share of the remaining memory left unused as headroom. */
export const POOL_HEADROOM = 0.1;

/**
 * Where the model runs, which caps how many slots are worth opening:
 * - 'apple-unified': Metal on unified memory, decode is bandwidth bound: 4 slots up to 32 GB,
 *   8 up to 96 GB (Max), 16 above (Ultra, 128 GB+).
 * - 'cuda': a discrete NVIDIA card: 8 from 24 GB of VRAM, 16 from 48 GB, 32 from 96 GB (4 below).
 * - 'other': CPU, Vulkan, anything not measured: 4.
 */
export type SlotPlatform = 'apple-unified' | 'cuda' | 'other';

export function slotCap(platform: SlotPlatform, totalMemoryGb: number | undefined): number {
  const gb = totalMemoryGb ?? 0;
  if (platform === 'apple-unified') return gb > 96 ? 16 : gb > 32 ? 8 : 4;
  if (platform === 'cuda') return gb >= 96 ? 32 : gb >= 48 ? 16 : gb >= 24 ? 8 : 4;
  return 4;
}

/** The ceiling when free memory or the model's KV shape is not known. */
export const UNKNOWN_MEMORY_SLOT_CEILING = 4;

export type KvElement = 'f16' | 'q8_0' | 'q4_0';
/** Bytes per stored element: f16 2, q8_0 34/32, q4_0 18/32 (ggml block sizes). */
export const KV_ELEMENT_BYTES: Record<KvElement, number> = { f16: 2, q8_0: 34 / 32, q4_0: 18 / 32 };

/** The attention shape that sets the KV cache's size, from the GGUF header. */
export interface KvShape {
  /** Layers that keep a KV cache: all of them, or only the full-attention ones in a hybrid model. */
  attentionLayers: number;
  kvHeads: number;
  keyDim: number;
  valueDim: number;
}

/** KV cache bytes one token costs: layers × KV heads × (K dim × K bytes + V dim × V bytes). */
export function kvBytesPerToken(shape: KvShape, k: KvElement, v: KvElement): number {
  return (
    shape.attentionLayers *
    shape.kvHeads *
    (shape.keyDim * KV_ELEMENT_BYTES[k] + shape.valueDim * KV_ELEMENT_BYTES[v])
  );
}

/**
 * KV cache types for team mode. A type the person chose themselves is kept for both K and V; only
 * when it is f16 and `tight` (team mode would otherwise get one slot) does it move to q8_0. A type
 * that came from a default or a mode preset follows the team defaults: Gemma keeps f16 (its quality
 * drops on a quantized cache), V is never q4_0, and q8_0 is used when the memory is too tight for
 * the slot cap.
 */
export function teamKvTypes(input: {
  chosen: KvElement;
  architecture?: string;
  tight: boolean;
  /** The person set the cache type themselves (not a default or a mode preset). */
  explicit?: boolean;
}): { k: KvElement; v: KvElement } {
  if (input.explicit) {
    if (input.tight && input.chosen === 'f16') return { k: 'q8_0', v: 'q8_0' };
    return { k: input.chosen, v: input.chosen };
  }
  if (input.architecture?.toLowerCase().startsWith('gemma')) return { k: 'f16', v: 'f16' };
  if (input.chosen === 'q4_0') return { k: 'q4_0', v: 'q8_0' };
  if (input.tight && input.chosen === 'f16') return { k: 'q8_0', v: 'q8_0' };
  return { k: input.chosen, v: input.chosen };
}

export interface LlmSlotInput {
  mode: GatewayMode;
  /** The context the person chose; one conversation may always use all of it. */
  ctxSize: number;
  /** The speculative-decoding mode in effect ('off', 'ngram', 'mtp', 'draft', 'dflash'). */
  speculativeDecoding?: string;
  platform?: SlotPlatform;
  /** RAM on a Mac, VRAM on a CUDA card, in GB: sets the slot cap. */
  totalMemoryGb?: number;
  /** Memory this engine may use, in MB: on a Mac the recommended working set less other resident
   *  models (counting this model's own, if loaded), on CUDA free VRAM plus this model's own. */
  freeMemoryMB?: number;
  weightsMB?: number;
  mmprojMB?: number;
  /** The model's attention shape (GGUF). Unknown: the context rule alone sizes the slots. */
  kvShape?: KvShape;
  architecture?: string;
  /** The person's KV cache type. */
  kvCacheType?: KvElement;
  /** The person set the cache type themselves: it is kept unless team mode would get one slot. */
  kvCacheTypeExplicit?: boolean;
  /** Recurrent state per extra slot for hybrid models, in MB (Qwen3.8 4B measured 50 MB). */
  recurrentSlotMB?: number;
  /** The person's own "requests at once": used up to the memory rule's safe maximum, never past
   *  it. Unset: the rule's own value ("Auto"). */
  requestedSlots?: number;
}

export interface LlmSlotPlan {
  slots: number;
  /** The most slots the memory rule allows: what "Auto" uses, and the ceiling for a manual value. */
  maxSlots: number;
  /** Tokens in the unified KV pool: never below the person's context. */
  poolCtx: number;
  /** The KV types to launch with. */
  kv: { k: KvElement; v: KvElement };
  /** Memory the plan adds beside the model and a pool of the person's context, in MB. */
  extraMB: number;
  /** Why the KV types differ from the person's choice, when they do (for the log). */
  kvNote?: string;
}

function kvNote(chosen: KvElement, kv: { k: KvElement; v: KvElement }, explicit: boolean): string | undefined {
  if (kv.k === chosen && kv.v === chosen) return undefined;
  return explicit
    ? `The chosen ${chosen} KV cache leaves room for one request at a time; team mode uses K ${kv.k}, V ${kv.v} so several fit.`
    : `Team mode uses K ${kv.k}, V ${kv.v} instead of the default ${chosen} KV cache.`;
}

function poolPlan(
  input: LlmSlotInput,
  kv: { k: KvElement; v: KvElement },
  cap: number
): { slots: number; maxSlots: number; poolCtx: number; poolTokens: number } {
  const perToken = kvBytesPerToken(input.kvShape!, kv.k, kv.v);
  const poolMB =
    (input.freeMemoryMB! -
      (input.weightsMB ?? 0) -
      (input.mmprojMB ?? 0) -
      LLM_COMPUTE_BUFFER_MB -
      (input.recurrentSlotMB ?? 0) * cap) *
    (1 - POOL_HEADROOM);
  const poolTokens = perToken > 0 ? Math.floor((Math.max(0, poolMB) * 1024 * 1024) / perToken) : 0;
  if (poolTokens < input.ctxSize) return { slots: 1, maxSlots: 1, poolCtx: input.ctxSize, poolTokens };
  const maxSlots = Math.max(1, Math.min(cap, Math.floor(poolTokens / TEAM_TARGET_TOKENS_PER_SLOT)));
  const slots = clampRequested(input.requestedSlots, maxSlots);
  // At least the person's context, at most every slot holding a whole conversation of it.
  const poolCtx = Math.max(
    input.ctxSize,
    Math.min(poolTokens, slots * Math.max(input.ctxSize, TEAM_TARGET_TOKENS_PER_SLOT))
  );
  return { slots, maxSlots, poolCtx, poolTokens };
}

/** A manual slot count, kept within 1 and the rule's maximum; unset means the maximum. */
function clampRequested(requested: number | undefined, maxSlots: number): number {
  if (requested === undefined || !Number.isFinite(requested)) return maxSlots;
  return Math.max(1, Math.min(maxSlots, Math.floor(requested)));
}

/**
 * llama-server slots, their shared KV pool and its cache types. Single mode keeps one slot, the
 * person's context and cache type. Team mode with a memory reading and the model's KV shape sizes
 * the pool from memory: what is left after the weights, projector, compute buffers and per-slot
 * state, less 10%, in tokens; one slot per 8K tokens up to the platform cap; the pool never smaller
 * than the person's context. A cache too tight for the cap at f16 moves to q8_0 (not for Gemma).
 * Without a reading, up to four slots share a pool of the person's context. DFlash drafting is not
 * verified with several slots in the bundled engine, so the person's choice keeps one slot.
 */
export function llmSlotPlan(input: LlmSlotInput): LlmSlotPlan {
  const chosen = input.kvCacheType ?? 'f16';
  const explicit = input.kvCacheTypeExplicit === true;
  const single = { slots: 1, maxSlots: 1, poolCtx: input.ctxSize, kv: { k: chosen, v: chosen }, extraMB: 0 };
  if (input.mode !== 'team' || input.speculativeDecoding === 'dflash') return single;
  const platform = input.platform ?? 'apple-unified';
  const cap = slotCap(platform, input.totalMemoryGb);
  if (input.freeMemoryMB === undefined || !input.kvShape) {
    const maxSlots = Math.max(
      1,
      Math.min(cap, UNKNOWN_MEMORY_SLOT_CEILING, Math.floor(input.ctxSize / MIN_TOKENS_PER_SLOT))
    );
    const slots = clampRequested(input.requestedSlots, maxSlots);
    const kv = teamKvTypes({ chosen, architecture: input.architecture, tight: false, explicit });
    return {
      slots,
      maxSlots,
      poolCtx: input.ctxSize,
      kv,
      extraMB: (slots - 1) * (input.recurrentSlotMB ?? 0),
      kvNote: kvNote(chosen, kv, explicit),
    };
  }
  let kv = teamKvTypes({ chosen, architecture: input.architecture, tight: false, explicit });
  let plan = poolPlan(input, kv, cap);
  // A tighter cache buys more slots. The person's own choice is kept unless it leaves one slot.
  if (plan.maxSlots < cap && plan.slots < (input.requestedSlots ?? cap) && (!explicit || plan.slots === 1)) {
    const tighter = teamKvTypes({ chosen, architecture: input.architecture, tight: true, explicit });
    const retry = poolPlan(input, tighter, cap);
    if (retry.slots > plan.slots) {
      kv = tighter;
      plan = retry;
    }
  }
  const before = kvBytesPerToken(input.kvShape, chosen, chosen) * input.ctxSize;
  const after = kvBytesPerToken(input.kvShape, kv.k, kv.v) * plan.poolCtx;
  return {
    slots: plan.slots,
    maxSlots: plan.maxSlots,
    poolCtx: plan.poolCtx,
    kv,
    extraMB: Math.max(0, (after - before) / 1024 / 1024) + (plan.slots - 1) * (input.recurrentSlotMB ?? 0),
    kvNote: kvNote(chosen, kv, explicit),
  };
}

export function llmSlotCount(input: LlmSlotInput): number {
  return llmSlotPlan(input).slots;
}

/** The llama-server argv for the slot rule. Single mode is exactly `--parallel 1`. */
export function llmParallelFlags(input: LlmSlotInput): string[] {
  if (input.mode !== 'team') return ['--parallel', '1'];
  const { slots } = llmSlotPlan(input);
  return ['--parallel', String(slots), '--kv-unified', '--metrics'];
}

/** Batch and micro-batch for team mode, one rule on every backend. Source: the llama.cpp
 *  maintainer's batched-serving benches run n_batch 2048, n_ubatch 2048 on Metal
 *  (benches/mac-m2-ultra) and CUDA (benches/dgx-spark); no published source asks for another
 *  value on any backend. */
export const TEAM_BATCH = 2048;

export function teamBatchFlags(_platform?: SlotPlatform): string[] {
  return ['-b', String(TEAM_BATCH), '-ub', String(TEAM_BATCH)];
}

/** A local llama-server request with no bytes either way for this long is cut (a non-streamed
 *  reply sends nothing until it is done, so this is generous). An idle limit, never a total one. */
export const GATEWAY_LOCAL_IDLE_TIMEOUT_MS = 10 * 60_000;
/** The same for a remote provider: no response headers or no stream bytes for this long. */
export const GATEWAY_REMOTE_IDLE_TIMEOUT_MS = 5 * 60_000;
/** How long a relaunch for changed settings waits for team-mode requests in flight to finish. */
export const TEAM_DRAIN_TIMEOUT_MS = 60_000;
/** How long the machine is kept awake after the last team-mode request ends. */
export const TEAM_KEEP_AWAKE_GRACE_MS = 60_000;

/** The gateway mode and "requests at once" chosen for one launch (a headless server), or
 *  undefined for each that was not given. `clients` null means Auto. */
export interface GatewayLaunchOverride {
  mode?: GatewayMode;
  clients?: number | null;
  /** Values that were given but not understood, to log. */
  invalid: string[];
}

/**
 * Read `--gateway-mode=team|single` and `--gateway-clients=auto|N` from the command line, or
 * OFFGRID_GATEWAY_MODE / OFFGRID_GATEWAY_CLIENTS from the environment; a flag wins over the
 * environment. A value that is not understood is left out and reported in `invalid`.
 */
export function parseGatewayLaunchOverride(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>
): GatewayLaunchOverride {
  const flag = (name: string): string | undefined => {
    const prefix = `--${name}=`;
    const inline = argv.find((arg) => arg.startsWith(prefix));
    if (inline !== undefined) return inline.slice(prefix.length);
    const index = argv.indexOf(`--${name}`);
    return index >= 0 ? argv[index + 1] : undefined;
  };
  const out: GatewayLaunchOverride = { invalid: [] };
  const mode = (flag('gateway-mode') ?? env.OFFGRID_GATEWAY_MODE)?.trim().toLowerCase();
  if (mode !== undefined && mode !== '') {
    if (isGatewayMode(mode)) out.mode = mode;
    else out.invalid.push(`gateway mode "${mode}"`);
  }
  const clients = (flag('gateway-clients') ?? env.OFFGRID_GATEWAY_CLIENTS)?.trim().toLowerCase();
  if (clients !== undefined && clients !== '') {
    if (clients === 'auto') out.clients = null;
    else if (/^[1-9]\d*$/.test(clients)) out.clients = Number(clients);
    else out.invalid.push(`requests at once "${clients}"`);
  }
  return out;
}

/** How long a refused client is told to wait before it tries again. */
export const LIMITER_RETRY_AFTER_SECONDS = 2;
/** Requests a remote provider may have in flight from this gateway in team mode. */
export const REMOTE_TEAM_CONCURRENCY = 8;

/** Waiters a limiter of this capacity keeps before it refuses: four turns of every slot. */
export function limiterQueueDepth(capacity: number): number {
  return Math.max(1, capacity) * 4;
}

export interface LimiterSnapshot {
  active: number;
  queued: number;
  capacity: number;
  maxQueued: number;
  /** Something needs the runtime to itself (a model swap, an eviction): nobody new starts. */
  exclusive: boolean;
  /** Token budget (llama-server's KV pool): what running requests may use at most, together. */
  tokenBudget?: number;
  /** Tokens the running requests may use (prompt estimate + max_tokens each). */
  activeTokens?: number;
  /** Tokens this request may use. */
  requestTokens?: number;
}

export type LimiterAdmission = 'run' | 'queue' | 'reject';

/** The tokens fit beside the running requests; a request alone always fits (the engine trims). */
function tokensFit(s: Pick<LimiterSnapshot, 'active' | 'tokenBudget' | 'activeTokens' | 'requestTokens'>): boolean {
  if (s.tokenBudget === undefined || s.active === 0) return true;
  return (s.activeTokens ?? 0) + (s.requestTokens ?? 0) <= s.tokenBudget;
}

/** A new request starts now, waits its turn (FIFO: never ahead of a waiter), or is refused. */
export function limiterAdmission(s: LimiterSnapshot): LimiterAdmission {
  if (!s.exclusive && s.queued === 0 && s.active < s.capacity && tokensFit(s)) return 'run';
  if (s.queued >= s.maxQueued) return 'reject';
  return 'queue';
}

/** The head waiter may start: a slot is free and its tokens fit the pool beside the running ones. */
export function limiterCanStart(
  s: Pick<LimiterSnapshot, 'active' | 'capacity' | 'exclusive' | 'tokenBudget' | 'activeTokens' | 'requestTokens'>
): boolean {
  return !s.exclusive && s.active < s.capacity && tokensFit(s);
}

/** The reply length assumed for a request that sets no max_tokens (most OpenAI clients). */
export const DEFAULT_REPLY_TOKENS = 1024;
/** The same when the request asks for thinking: reasoning tokens count toward the reply. */
export const DEFAULT_THINKING_REPLY_TOKENS = 4096;
/** Tokens one image costs a vision model's prompt, for admission (the projector's usual budget). */
export const IMAGE_PROMPT_TOKENS = 1024;

/** Tokens a chat request is expected to use: its prompt (about four characters a token, images
 *  counted at IMAGE_PROMPT_TOKENS each, never by their encoded size) and its reply cap, or the
 *  default for its kind when it sets none (thinking replies are longer); never more than one slot
 *  can hold. */
export function chatRequestTokens(
  promptChars: number,
  maxTokens: number | undefined,
  ctxSize: number,
  extra: { images?: number; thinking?: boolean } = {}
): number {
  const prompt = Math.ceil(promptChars / 4) + (extra.images ?? 0) * IMAGE_PROMPT_TOKENS;
  const fallback = extra.thinking ? DEFAULT_THINKING_REPLY_TOKENS : DEFAULT_REPLY_TOKENS;
  const reply = maxTokens !== undefined && maxTokens > 0 ? maxTokens : fallback;
  return Math.min(ctxSize, prompt + reply);
}

// ─── Every runtime the gateway reaches, as one table ─────────────────────────

export type GatewayRuntime =
  | 'chat'
  | 'grounder'
  | 'decision'
  | 'kev'
  | 'remote'
  | 'image'
  | 'transcription'
  | 'speech'
  | 'embeddings';

export interface GatewayRuntimeInput {
  /** llama-server slots for the chat model (llmSlotCount). */
  chatSlots: number;
  /** llama-server slots for a specialist (grounder / decision) llama-server. */
  specialistSlots: number;
  totalRamGb: number;
}

/** Kokoro's resident cost per worker, in MB (the Settings note: on-demand frees about 330 MB). */
export const SPEECH_WORKER_MB = 330;
/** RAM kept for the OS, the chat model and the person's apps before extra media workers start. */
export const MEDIA_WORKER_RAM_FLOOR_GB = 16;

/** Live memory kept free beside an extra media worker (a transcription lane, a voice worker), in MB. */
export const MEDIA_WORKER_HEADROOM_MB = 1024;
/** An extra media worker closes after this long without a request. */
export const MEDIA_WORKER_IDLE_MS = 5 * 60_000;

/** Whether one more media worker of `workerMB` may start with `availableMB` of live memory left.
 *  Unknown memory: yes (the RAM rule alone bounds it). */
export function mayStartMediaWorker(availableMB: number | undefined, workerMB: number): boolean {
  if (availableMB === undefined || !Number.isFinite(availableMB)) return true;
  return availableMB - workerMB >= MEDIA_WORKER_HEADROOM_MB;
}

/**
 * Parallel processes or workers a media engine may run, by RAM: one below 16 GB, two from 16 GB,
 * three from 32 GB, four from 64 GB. Each whisper-cli / Parakeet / ExecuTorch call is its own
 * process holding its own model copy, and each ONNX speech worker holds its own Kokoro session.
 */
export function mediaWorkerCount(totalRamGb: number): number {
  if (totalRamGb >= 64) return 4;
  if (totalRamGb >= 32) return 3;
  if (totalRamGb >= MEDIA_WORKER_RAM_FLOOR_GB) return 2;
  return 1;
}

/**
 * The team-mode policy, one row per runtime: how many requests it serves at once and why. Single
 * mode has no row: every runtime keeps today's serialisation. Anything past `concurrency` waits in
 * a bounded FIFO (limiterQueueDepth) and the overflow gets 429.
 */
export function gatewayRuntimeTable(
  input: GatewayRuntimeInput
): Record<GatewayRuntime, { concurrency: number; lever: string }> {
  const media = mediaWorkerCount(input.totalRamGb);
  return {
    chat: { concurrency: input.chatSlots, lever: 'llama-server slots over a unified KV pool sized from free memory, capped per platform' },
    grounder: { concurrency: input.specialistSlots, lever: 'llama-server slots over one unified KV pool' },
    decision: { concurrency: input.specialistSlots, lever: 'llama-server slots over one unified KV pool' },
    kev: { concurrency: 1, lever: 'one forward pass at a time (the Kev server holds a lock); fair queue' },
    remote: { concurrency: REMOTE_TEAM_CONCURRENCY, lever: 'own line and keep-alive pool, never behind local work' },
    image: { concurrency: 1, lever: 'one generation per diffusion process; fair queue' },
    transcription: { concurrency: media, lever: 'one whisper/Parakeet process per request, by RAM' },
    speech: { concurrency: media, lever: 'one Kokoro worker (or ExecuTorch process) per request, by RAM' },
    embeddings: { concurrency: 1, lever: 'one worker; concurrent requests coalesce into one batch' },
  };
}

/** Texts one coalesced embeddings batch may carry. */
export const EMBEDDING_BATCH_MAX = 256;
/** Characters one batch may carry (about 32K tokens): padding grows with the longest text. */
export const EMBEDDING_BATCH_CHARS = 131_072;
/** How long a batch waits for more requests before it starts, in ms. */
export const EMBEDDING_BATCH_WINDOW_MS = 3;

/** How many of the waiting requests (their text counts and sizes, in order) the next batch takes:
 *  at least one, then while the batch stays within the text and character budgets. */
export function embeddingBatchSize(waiting: readonly { texts: number; chars: number }[]): number {
  let texts = 0;
  let chars = 0;
  let take = 0;
  for (const request of waiting) {
    if (take > 0 && (texts + request.texts > EMBEDDING_BATCH_MAX || chars + request.chars > EMBEDDING_BATCH_CHARS)) break;
    texts += request.texts;
    chars += request.chars;
    take += 1;
  }
  return take;
}
