// Model source credibility. Classifies a HF author as Official creator /
// Verified quantizer / Community, with labels + colors for badges. Shared so
// desktop and mobile rank sources identically.

export type Credibility =
  | 'offgrid'
  | 'official'
  | 'lmstudio'
  | 'verified-quantizer'
  | 'community'

// HF authors published/curated by Off Grid (our own converted + verified models).
const OFFGRID_AUTHORS = ['off-grid-ai', 'offgrid-ai', 'offgrid']
export const LMSTUDIO_AUTHORS = ['lmstudio-community', 'lmstudio-ai']

export const OFFICIAL_MODEL_AUTHORS: Record<string, string> = {
  'meta-llama': 'Meta',
  microsoft: 'Microsoft',
  google: 'Google',
  Qwen: 'Alibaba',
  mistralai: 'Mistral AI',
  HuggingFaceTB: 'Hugging Face',
  HuggingFaceH4: 'Hugging Face',
  bigscience: 'BigScience',
  EleutherAI: 'EleutherAI',
  tiiuae: 'TII UAE',
  stabilityai: 'Stability AI',
  databricks: 'Databricks',
  THUDM: 'Tsinghua University',
  'baichuan-inc': 'Baichuan',
  internlm: 'InternLM',
  '01-ai': '01.AI',
  'deepseek-ai': 'DeepSeek',
  CohereForAI: 'Cohere',
  allenai: 'Allen AI',
  nvidia: 'NVIDIA',
  apple: 'Apple',
  // Makers of the current open models (October 2026 audit).
  openbmb: 'OpenBMB',
  LiquidAI: 'Liquid AI',
  IFM: 'MBZUAI IFM',
  'prism-ml': 'Prism ML',
  'ibm-granite': 'IBM',
  'zai-org': 'Z.ai',
  moonshotai: 'Moonshot AI',
  'Tongyi-MAI': 'Alibaba Tongyi',
  'black-forest-labs': 'Black Forest Labs',
  poolside: 'Poolside',
  tencent: 'Tencent',
  baidu: 'Baidu',
  RecursiveSI: 'Recursive',
  XHToken: 'iFLYTEK',
  InternScience: 'Shanghai AI Lab'
}

export const VERIFIED_QUANTIZERS: Record<string, string> = {
  TheBloke: 'TheBloke',
  bartowski: 'bartowski',
  QuantFactory: 'QuantFactory',
  mradermacher: 'mradermacher',
  'second-state': 'Second State',
  MaziyarPanahi: 'Maziyar Panahi',
  Triangle104: 'Triangle104',
  unsloth: 'Unsloth',
  'ggml-org': 'GGML (HuggingFace)',
  ggerganov: 'Georgi Gerganov',
}

export const CREDIBILITY_LABELS: Record<
  Credibility,
  { label: string; description: string; color: string }
> = {
  offgrid: {
    label: 'Off Grid AI',
    description: 'Curated & converted by Off Grid AI — verified to run on-device',
    color: '#34D399'
  },
  official: { label: 'Official', description: 'From the original model creator', color: '#22C55E' },
  lmstudio: {
    label: 'LM Studio',
    description: 'Curated by the LM Studio community',
    color: '#60A5FA'
  },
  'verified-quantizer': {
    label: 'Verified',
    description: 'From a trusted quantization provider',
    color: '#A78BFA'
  },
  community: { label: 'Community', description: 'Community contributed model', color: '#64748B' }
}

/** Classify a HF author into a credibility tier. */
export function determineCredibility(author: string): Credibility {
  if (OFFGRID_AUTHORS.includes(author)) return 'offgrid'
  if (author in OFFICIAL_MODEL_AUTHORS) return 'official'
  if (LMSTUDIO_AUTHORS.includes(author)) return 'lmstudio'
  if (author in VERIFIED_QUANTIZERS) return 'verified-quantizer'
  return 'community'
}
