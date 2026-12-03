// Curated cross-platform model catalog and RAM-based recommendation.

import { deriveKind } from './capabilities'
import { CHAT_MODELS } from './catalog-chat'
import { COMPUTER_USE_MODELS } from './catalog-computer-use'
import { IMAGE_MODELS } from './catalog-image'
import { VIDEO_MODELS } from './catalog-video'
import { SPEECH_MODELS } from './catalog-speech'
import type { ModelEntry, ModelKind, ModelRecommendationTier } from './types'

// RAM tier -> max LLM size + quant (ported from mobile MODEL_RECOMMENDATIONS).
export const RECOMMENDATION_TIERS: ModelRecommendationTier[] = [
  { minRamGb: 3, maxRamGb: 4, maxParams: 1.5, quantization: 'Q4_K_M' },
  { minRamGb: 4, maxRamGb: 6, maxParams: 3, quantization: 'Q4_K_M' },
  { minRamGb: 6, maxRamGb: 8, maxParams: 4, quantization: 'Q4_K_M' },
  { minRamGb: 8, maxRamGb: 12, maxParams: 8, quantization: 'Q4_K_M' },
  { minRamGb: 12, maxRamGb: 16, maxParams: 13, quantization: 'Q4_K_M' },
  { minRamGb: 16, maxRamGb: Infinity, maxParams: 30, quantization: 'Q4_K_M' }
]

export function recommendForRam(ramGb: number): ModelRecommendationTier {
  return (
    RECOMMENDATION_TIERS.find(
      (tier) => ramGb >= tier.minRamGb && ramGb < tier.maxRamGb
    ) ?? RECOMMENDATION_TIERS[RECOMMENDATION_TIERS.length - 1]
  )
}

const RAW_CATALOG = [
  ...CHAT_MODELS,
  ...COMPUTER_USE_MODELS,
  ...IMAGE_MODELS,
  ...VIDEO_MODELS,
  ...SPEECH_MODELS
]

// A projector makes a text model vision-capable. Explicit specialist kinds stay
// intact so every consumer uses the same catalog capability.
export const CATALOG: ModelEntry[] = RAW_CATALOG.map((entry) => ({
  ...entry,
  kind: deriveKind(entry.files, entry.kind)
}))

/** True when a catalog entry can serve the requested model rail. A GUI grounder can
 * remain a normal vision model for chat while also serving the Computer Use rail. */
export function modelSupportsKind(
  model: Pick<ModelEntry, 'kind' | 'grounder'>,
  kind: ModelKind
): boolean {
  return model.kind === kind || (kind === 'computer_use' && model.grounder === true)
}

export function modelsByKind(kind: ModelKind): ModelEntry[] {
  return CATALOG.filter((model) => modelSupportsKind(model, kind))
}

export const MODEL_KINDS: ModelKind[] = [
  'text',
  'vision',
  'image',
  'video',
  'computer_use',
  'voice',
  'transcription'
]

// GUI-grounding models (the computer-use vision rail): map an on-screen instruction to
// the exact click point. A catalogued entry's `grounder` flag is authoritative; for
// anything uncatalogued (e.g. a hand-added HF id) we fall back to a name heuristic.
const GROUNDER_NAME =
  /ui[-_ ]?(?:tars|mate)|holo(?:1|-|_| )|gui[-_ ]?owl|aguvis|show[-_ ]?ui|cogagent|os[-_ ]?atlas|ferret[-_ ]?ui|seeclick/i

export function isGrounderModel(idOrName: string, catalog: ModelEntry[] = CATALOG): boolean {
  const entry = catalog.find((m) => m.id === idOrName || m.name === idOrName)
  if (entry) {
    return entry.grounder === true
  }
  return GROUNDER_NAME.test(idOrName)
}
