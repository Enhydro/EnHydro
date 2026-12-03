// Will a model fit this device, and which models to put in front of a person first. One rule for
// every surface (card, detail panel, activation warning, picks) on Desktop and Mobile, so a model
// never reads as fine in one place and too big in another. Pure: no IO.

import { isOffGridHfRepo } from "./catalog-source";
import { namesUncensored } from "./search-rules";

/** Share of RAM the balanced budget may use: the loader's comfortable ceiling. */
export const FIT_SOFT_FRAC = 0.65;
/** Share of RAM the aggressive budget may use: past it a model reads "Too big". */
export const FIT_CEIL_FRAC = 0.82;

export type FitTier = "easy" | "fits" | "tight" | "wontFit";

/** The share of RAM a model's download size may take: comfortable up to `soft`, loadable up to
 *  `ceil`. One rule; each device class passes its own shares. */
export interface FitBudget {
  soft: number;
  ceil: number;
}

/** A computer: the balanced and aggressive budgets the loader runs with. */
export const DESKTOP_FIT_BUDGET: FitBudget = { soft: FIT_SOFT_FRAC, ceil: FIT_CEIL_FRAC };

/**
 * An Android phone. The OS caps one app well below total RAM, and llama.cpp copies the weights of
 * the common quantizations (no mmap, see mobileUseMmap), so the whole file counts against the app
 * along with the KV cache and compute buffers. 0.36 left a 12 GB phone at a 4B while 7B-9B
 * models run on such phones, so runs well reaches 0.52 of RAM (K2 Horizon 7B, 5.6 GB, on a
 * 12 GB phone) and loadable 0.62, inside the loader's own 0.60-0.70 budget (memoryBudget).
 */
export const PHONE_FIT_BUDGET: FitBudget = { soft: 0.52, ceil: 0.62 };

/**
 * An iPhone. The weights are memory-mapped, so they do not count against the app's memory limit
 * the way copied weights do. Measured on a 12 GB iPhone 17 Pro Max (11.2 GB reported): Gemma 4 E4B
 * (5.0 GB) and a Qwen 3.5 9B Q4_K_M build (5.6 GB) load and answer at a 4K context. The vision
 * file loads only with an image, so runs well reaches 0.60 of RAM (the 9B with its vision file,
 * 6.6 GB, on a 12 GB iPhone) and loadable 0.70, inside the loader's 0.78 for 12 GB and up.
 */
export const IPHONE_FIT_BUDGET: FitBudget = { soft: 0.6, ceil: 0.7 };

/** Share of RAM the phone's loader commits to models (balanced policy): half of a 4 GB phone, 60%
 *  of a 6-8 GB phone, and 70% from 12 GB up (78% on an iPhone, which holds the increased-memory
 *  entitlement). The one source for the loader (mobile memoryBudget) and the phone fit budget. */
export function phoneLoaderShare(ramGb: number, platform: "ios" | "android"): number {
  if (ramGb <= 4) return 0.5;
  if (ramGb <= 8) return 0.6;
  return platform === "ios" ? 0.78 : 0.7;
}

/**
 * The fit budget for a phone platform. The Android budget above is set on 12 GB phones; on a phone
 * with less RAM the loader gives models a smaller share, so "Runs well" (and the picks) shrinks by the
 * same ratio. The loadable ceiling stays as it is: Load Anyway still loads what fits under it.
 * Measured in the app (60 days to 2026-11-18): on 8 GB Android, Spark 4B (3.5 GB) worked for 20 of
 * 37 people and K2 Horizon 3.7B (3.2 GB) for 50 of 70. Only the 6-8 GB tier shrinks; without `ramGb`,
 * and on a 4 GB phone, the 12 GB budget.
 */
export function phoneFitBudget(platform: "ios" | "android", ramGb?: number): FitBudget {
  if (platform === "ios") return IPHONE_FIT_BUDGET;
  // A 4 GB phone keeps the full budget: its approved picks (MiniCPM5 2B, 1.6 GB) worked for most
  // people there (7 of 11), though the loader's share is smaller still.
  if (ramGb === undefined || ramGb <= 4) return PHONE_FIT_BUDGET;
  const scale = phoneLoaderShare(ramGb, "android") / phoneLoaderShare(12, "android");
  return scale === 1 ? PHONE_FIT_BUDGET : { soft: PHONE_FIT_BUDGET.soft * scale, ceil: PHONE_FIT_BUDGET.ceil };
}

/** Four-way verdict for a model's download size (GB) on a device with `ramGb` total. Only a model
 *  past the ceiling is "Too big"; everything below it stays loadable. */
export function fitTier(weightsGb: number, ramGb: number, budget: FitBudget = DESKTOP_FIT_BUDGET): FitTier {
  const soft = ramGb * budget.soft;
  const ceil = ramGb * budget.ceil;
  if (weightsGb < soft * 0.6) return "easy";
  if (weightsGb < soft) return "fits";
  if (weightsGb < ceil) return "tight";
  return "wontFit";
}

/**
 * The verdict with the catalog's RAM floor applied. A model's download size understates what some
 * models need while they run: a video model also holds its activations and decodes every frame, so
 * LTX 2.3 (minRamGb 32) read as loadable on a 16 GB PC by its size alone and then ran out of memory.
 * Below its minRamGb a model is "Too big", whatever its size.
 */
export function catalogFitTier(
  weightsGb: number,
  ramGb: number,
  minRamGb: number | undefined,
  budget: FitBudget = DESKTOP_FIT_BUDGET,
): FitTier {
  if (minRamGb !== undefined && ramGb < minRamGb) return "wontFit";
  return fitTier(weightsGb, ramGb, budget);
}

export type FitLevel = "ok" | "tight" | "risky";

/** The same verdict in three steps, for the activation warning: easy and fits are both "ok". */
export function fitLevel(weightsGb: number, ramGb: number, budget?: FitBudget, minRamGb?: number): FitLevel {
  const tier = catalogFitTier(weightsGb, ramGb, minRamGb, budget);
  return tier === "wontFit" ? "risky" : tier === "tight" ? "tight" : "ok";
}

/** True when the device could load this model at all (up to the aggressive ceiling). */
export function isLoadableOnDevice(weightsGb: number, ramGb: number, budget?: FitBudget): boolean {
  return fitTier(weightsGb, ramGb, budget) !== "wontFit";
}

/** Words for a verdict. "Runs well" covers easy and fits. */
export function fitLabel(tier: FitTier): "Runs well" | "Tight" | "Too big" {
  return tier === "wontFit" ? "Too big" : tier === "tight" ? "Tight" : "Runs well";
}

export interface PickCandidate {
  id: string;
  /** Total download size in bytes: weights plus every companion file. */
  sizeBytes: number;
  /** Parameters in billions, when known. */
  params?: number;
  /** Catalog quality score (see ModelEntry.quality). When any candidate has one, picks rank by it. */
  quality?: number;
  /** Active parameters per token for a mixture-of-experts model; sets its speed. */
  activeParams?: number;
  /** Replaced by a newer model: never picked. */
  supersededBy?: string;
  /** Non-commercial licence. Shown on the card; it does not keep a model out of the picks (a
   *  marketplace model the person downloads from Hugging Face themselves). */
  nonCommercial?: boolean;
  /** Oldest llama.cpp build that loads it: left out when the app's engine is older. */
  minLlamaBuild?: number;
  /** Who makes it (catalog `org`). Picks come from names people know. */
  org?: string;
  /** The upstream model this build is of: builds of one model compete as one. */
  sourceModelId?: string;
  /** The catalog's RAM floor (see catalogFitTier): never picked below it. */
  minRamGb?: number;
}

/** Makers people already know. A pick is a recommendation, so it comes from a name the person
 *  trusts; a top benchmark score from an unknown lab stays one search away. */
const KNOWN_MAKERS = new Set(["qwen", "google", "meta", "meta-llama", "mistral", "mistralai", "microsoft", "deepseek-ai", "openai"]);

/** True when the model's maker is one people know. */
export function isKnownMaker(org: string | undefined): boolean {
  return !!org && KNOWN_MAKERS.has(org.toLowerCase());
}

export interface DevicePicks {
  fast: string | null;
  balanced: string | null;
  best: string | null;
}

/** Which models the picks choose from: "roomy" (well inside the comfortable budget, Desktop's
 *  default) or "runsWell" (every model labelled Runs well). A phone budget already carries the
 *  load overhead measured on a phone, so phones pick from everything that Runs well. */
export type PickPool = "roomy" | "runsWell";

/** A model this fast or faster (active parameters, in billions) can be the Fast pick. */
const FAST_ACTIVE_B = 4;

/** Billions of parameters that run per token: the active count for a mixture-of-experts model. */
const speedParams = (model: PickCandidate): number =>
  model.activeParams ?? model.params ?? model.sizeBytes / 0.6e9;

/** Higher quality first; between equals, the smaller download. */
const byQuality = (a: PickCandidate, b: PickCandidate): number =>
  (b.quality ?? 0) - (a.quality ?? 0) || a.sizeBytes - b.sizeBytes;

/**
 * Three models for this device, from those that fit with room.
 *
 * Chat models carry a quality score, and then:
 * - best: the highest quality of every model that Runs well (so the newest large model where it runs);
 * - balanced: the next highest;
 * - fast: the highest quality of the rest that runs at 4B speed or faster and quicker than
 *   balanced, so a mixture-of-experts model (35B total, 3B active) can be Fast.
 * The faster of fast and balanced is always called Fast. Picks come from makers people know (Qwen,
 * Gemma, Llama, Mistral, Phi, DeepSeek, gpt-oss) when any fits. A model replaced by a newer one,
 * one the engine is too old for, or an uncensored upload, is never picked.
 *
 * Kinds without scores (image, speech) are chosen by size: best is the largest that fits, fast the
 * smallest of the rest with at least 2B parameters, and balanced the one nearest the middle.
 * A slot stays null when the device has nothing left for it.
 */
export function pickModelsForDevice(
  candidates: readonly PickCandidate[],
  ramGb: number | null,
  budget?: FitBudget,
  pool: PickPool = "roomy",
  llamaBuild?: number,
): DevicePicks {
  if (!ramGb || ramGb <= 0) return { fast: null, balanced: null, best: null };
  // Among builds of the same model, Off Grid AI's own stands for all of them.
  const ours = new Set(
    candidates.filter((model) => model.sourceModelId && isOffGridHfRepo(model.id)).map((model) => model.sourceModelId),
  );
  const builds = candidates.filter(
    (model) => !model.sourceModelId || isOffGridHfRepo(model.id) || !ours.has(model.sourceModelId),
  );
  const usable = (tiers: readonly FitTier[]): PickCandidate[] =>
    builds.filter(
      (model) =>
        model.sizeBytes > 0 &&
        !model.supersededBy &&
        !namesUncensored(model.id) &&
        !(llamaBuild && model.minLlamaBuild && model.minLlamaBuild > llamaBuild) &&
        tiers.includes(catalogFitTier(model.sizeBytes / 1e9, ramGb, model.minRamGb, budget)),
    );
  const runsWell = usable(["easy", "fits"]);
  const roomy = pool === "roomy" ? usable(["easy"]) : runsWell;
  if (runsWell.some((model) => model.quality !== undefined)) {
    // Quality alone ranks the picks, whoever made the model. Best may be any model that Runs well
    // (the newest large model where it runs); Fast and Balanced come from the roomy pool, so
    // everyday picks stay quick.
    const best = [...runsWell].sort(byQuality)[0] ?? null;
    return pickByQuality(best, roomy.filter((model) => model !== best));
  }
  const bySize = [...roomy].sort(
    (a, b) =>
      a.sizeBytes - b.sizeBytes || (a.params ?? 0) - (b.params ?? 0),
  );
  const best = bySize.at(-1) ?? null;
  const rest = bySize.filter((model) => model !== best);
  // Fast: the smallest model that still answers well (2B and up), else the smallest.
  const fast = rest.find((model) => (model.params ?? 0) >= 2) ?? rest[0] ?? null;
  // Balanced: the model nearest the midpoint between Fast and Best (geometric, since sizes grow by
  // multiples), so the three picks are spread apart rather than two near-identical sizes.
  const mid = fast && best ? Math.sqrt(fast.sizeBytes * best.sizeBytes) : 0;
  const middle =
    rest
      .filter((model) => model !== fast)
      .sort((a, b) => Math.abs(Math.log(a.sizeBytes / mid)) - Math.abs(Math.log(b.sizeBytes / mid)))[0] ??
    null;
  // Fast is never the bigger download of the two.
  const [small, large] =
    fast && middle && fast.sizeBytes > middle.sizeBytes ? [middle, fast] : [fast, middle];
  return {
    fast: small?.id ?? null,
    balanced: large?.id ?? null,
    best: best?.id ?? null,
  };
}

/** The catalog facts a pick weighs, from a catalog entry and its full download size. */
export function toPickCandidate(
  entry: Omit<PickCandidate, "sizeBytes">,
  sizeBytes: number,
): PickCandidate {
  return {
    id: entry.id,
    sizeBytes,
    params: entry.params,
    quality: entry.quality,
    activeParams: entry.activeParams,
    supersededBy: entry.supersededBy,
    nonCommercial: entry.nonCommercial,
    minLlamaBuild: entry.minLlamaBuild,
    org: entry.org,
    sourceModelId: entry.sourceModelId,
  };
}

/** How much of the device a setup may use: the same three choices on every app. */
export type PickMode = "conservative" | "balanced" | "extreme";

const MODE_ORDER: Record<PickMode, readonly (keyof DevicePicks)[]> = {
  conservative: ["fast", "balanced", "best"],
  balanced: ["balanced", "fast", "best"],
  extreme: ["best", "balanced", "fast"],
};

/** The pick a setup mode takes: Fast for conservative, Balanced, Best for extreme. When the device
 *  has no model for that slot, the nearest slot it has. */
export function pickForMode(picks: DevicePicks, mode: PickMode): string | null {
  for (const slot of MODE_ORDER[mode]) {
    const id = picks[slot];
    if (id) return id;
  }
  return null;
}

function pickByQuality(best: PickCandidate | null, pool: readonly PickCandidate[]): DevicePicks {
  const [second = null, ...rest] = [...pool].sort(byQuality);
  // Fast: the best of the rest that runs at 4B speed or faster and is quicker than the second best.
  const quick =
    (second &&
      rest.find(
        (model) => speedParams(model) <= FAST_ACTIVE_B && speedParams(model) < speedParams(second),
      )) ??
    rest[0] ??
    null;
  // The faster of the two is called Fast.
  const [fast, balanced] =
    quick && second && speedParams(quick) > speedParams(second) ? [second, quick] : [quick, second];
  return { fast: fast?.id ?? null, balanced: balanced?.id ?? null, best: best?.id ?? null };
}

/** Peak memory while generating with Qwen-Image 2.1 (the repos' BENCHMARKS): the 4-bit build
 *  peaks near 9.8 GB, the 8-bit near 13.1 GB. Fit is judged on this, not on the download. */
export const QWEN_IMAGE_PEAK_GB = { q4: 9.8, q8: 13.1 } as const;

/** Peak memory footprint while generating a 1024px FLUX 3 Image Klein image with Desktop's sd-cli
 *  arguments: the Light (Q4_K) build with its Qwen3-VL encoder and VAE measured 8.7 GB on a Mac
 *  (2026-10-27). The Full (Q8_0) peak adds its 2.6 GB larger weight. */
export const FLUX3_KLEIN_PEAK_GB = { q4: 8.7, q8: 11.3 } as const;

/** Desktop's image picks, set by product. Where FLUX 3 Image Klein runs (joint #1 open-weight model,
 *  late 2026) it is Best. Balanced is Qwen-Image 2.1 Turbo where Qwen runs, else FLUX.2 klein 4B;
 *  one SDXL model stays among the picks as Fast. Below that the SDXL line holds all three. The size
 *  of a pick (Full quality or Light) is chosen in its panel. */
export function desktopImagePicks(ramGb: number | null, budget?: FitBudget): DevicePicks {
  if (!ramGb || ramGb <= 0) return { fast: null, balanced: null, best: null };
  const runsWell = (peakGb: number): boolean => {
    const tier = fitTier(peakGb, ramGb, budget);
    return tier === "easy" || tier === "fits";
  };
  if (runsWell(FLUX3_KLEIN_PEAK_GB.q4)) {
    return {
      fast: "offgrid-ai/dreamshaper-xl-v2-turbo-GGUF",
      balanced: runsWell(QWEN_IMAGE_PEAK_GB.q4) ? "offgrid-ai/Qwen-Image-2.1-Turbo-GGUF" : "leejet/FLUX.2-klein-4B-GGUF",
      best: "leejet/flux-3-image-klein-GGUF",
    };
  }
  return {
    fast: "offgrid-ai/dreamshaper-xl-v2-turbo-GGUF",
    balanced: "offgrid-ai/realvisxl-v5.0-lightning-GGUF",
    best: "offgrid-ai/juggernaut-xl-v9-GGUF",
  };
}
