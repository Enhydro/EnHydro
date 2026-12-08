// How a Hugging Face search reads to a person, the same on every app: one card per model however
// many people uploaded it, the most trusted upload first, and what makes a model fast
// (mixture-of-experts, an MTP head) said on the card.

import type { Credibility } from './credibility'

/** Safety-removed ("abliterated", "uncensored", "heretic") and explicit uploads. Search shows them,
 *  since a person may look for anything; we never recommend one. */
const UNCENSORED =
  /abliterat|obliterat|uncensor|heretic|nsfw|erotic|lewd|porn|jailbr[eo]ak|unfilter|dealign|unalign|(?:zero|no|anti)[-_]?refusal|refusal[-_]?free/i

export function namesUncensored(repoId: string): boolean {
  return UNCENSORED.test(repoId)
}

/** Words that name how a model was packaged, not which model it is. */
const PACKAGING =
  /^(gguf|ggml|i1|imatrix|imat|mtp|dflash|dspark|llama\.cpp|nvfp4|mxfp4|ud|dynamic|quantized|quants?|q\d.*|iq\d.*|f16|bf16|fp16|fp8|int[48]|k|m|s|xl|xs)$/i

/** One key for every upload of the same model: "unsloth/Qwen3.6-35B-A3B-MTP-GGUF" and
 *  "bartowski/Qwen_Qwen3.6-35B-A3B-GGUF" both read "qwen3.6-35b-a3b". */
export function baseModelKey(repoId: string): string {
  const [org = '', name = repoId] = repoId.includes('/') ? repoId.split('/') : ['', repoId]
  // bartowski and others prefix the maker: "mistralai_Devstral-Small-2-…".
  const unprefixed = name.replace(/^[A-Za-z0-9.-]+_(?=[A-Za-z])/, '')
  const words = unprefixed
    .split(/[-_\s]+/)
    .filter((word) => word && !PACKAGING.test(word))
    .map((word) => word.toLowerCase())
  return words.join('-') || `${org}/${name}`.toLowerCase()
}

const TRUST_ORDER: Record<Credibility, number> = {
  offgrid: 0,
  official: 1,
  'verified-quantizer': 2,
  lmstudio: 3,
  community: 4
}

export function trustRank(credibility: Credibility): number {
  return TRUST_ORDER[credibility] ?? 5
}

/** A repo whose name says it carries a draft head (MTP, DFlash or DSpark), so replies can come faster. */
export function namesMtp(repoId: string): boolean {
  return /(?:^|[-_/])(?:mtp|dflash|dspark)(?:[-_]|$)/i.test(repoId)
}

/** A draft-only upload (DFlash, DSpark): a helper for the model, never the model itself. */
export function namesDraftOnly(repoId: string): boolean {
  return /(?:^|[-_/])(?:dflash|dspark)(?:[-_]|$)/i.test(repoId)
}

/** Total and active parameters from a mixture-of-experts name: "35B-A3B" → { 35, 3 }. */
export function parseMoeParams(name: string): { params: number; activeParams: number } | null {
  const match = /(?:^|\D)(\d+(?:\.\d+)?)B[-_ ]?A(\d+(?:\.\d+)?)B/i.exec(name)
  if (!match) return null
  const params = Number.parseFloat(match[1])
  const activeParams = Number.parseFloat(match[2])
  return activeParams < params ? { params, activeParams } : null
}

/** Families a newer release does better. Checked in order; the first match wins. */
const NEWER: ReadonlyArray<[RegExp, string]> = [
  [/qwen3\.[56]-27b/i, 'Qwen 3.8 27B'],
  [/qwen3\.5-35b-a3b/i, 'Qwen 3.6 35B A3B'],
  [/qwen3-vl|qwen2\.5|qwen2-|qwen3-\d/i, 'Qwen 3.5'],
  [/smolvlm|smollm/i, 'Qwen 3.5'],
  [/gemma-?3|gemma-?2/i, 'Gemma 4'],
  [/minicpm-v-?4[._]?[0-6]\b|minicpm-v-?[23]/i, 'MiniCPM-V 4.7'],
  [/minicpm-?[34]\b|minicpm4/i, 'MiniCPM5'],
  [/ternary-bonsai-(?!2)|\bbonsai-(?!2)\d/i, 'Bonsai 2'],
  [/deepseek-r1-distill/i, 'Qwen 3.5'],
  [/llama-?3|llama-?4|phi-?[34]|mistral-7b/i, 'Qwen 3.5'],
  [/nemotron-?3-nano/i, 'Nemotron 3.5 Lightning']
]

/** The newer model that does this one's job better, or undefined when it is current. */
export function newerModelFor(repoId: string): string | undefined {
  const name = repoId.split('/').pop() ?? repoId
  return NEWER.find(([pattern]) => pattern.test(name))?.[1]
}
