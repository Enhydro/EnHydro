// Published MTP prediction heads that ship as a separate GGUF beside a catalog model. One table for
// every app: which head belongs to which model, where to download it and how to verify it.
// Models with heads built into their own GGUF need no entry here.

export interface MtpHeadFile {
  name: string;
  url: string;
  sizeBytes: number;
  sha256: string;
}

export const MTP_HEADS = {
  'unsloth/gemma-4-E4B-it-GGUF': {
    name: 'mtp-gemma-4-E4B-it-Q8_0.gguf',
    url: 'https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/resolve/bfc15c382204943c3a8fff0c750b94ae2364d7a3/MTP/mtp-gemma-4-E4B-it-Q8_0.gguf',
    sizeBytes: 98653248,
    sha256: 'b6a723115efa510d3b3215db1e26790dae84cd08c2134a764f3d194f1f0c3376',
  },
  'unsloth/gemma-4-12b-it-GGUF': {
    name: 'mtp-gemma-4-12b-it-Q8_0.gguf',
    url: 'https://huggingface.co/unsloth/gemma-4-12b-it-GGUF/resolve/fc034cfff751157913579611efad8462ac1be606/MTP/mtp-gemma-4-12b-it-Q8_0.gguf',
    sizeBytes: 465109248,
    sha256: '145db9094bc0f85f1701e255a2ed216dcc9800fc8bc8631ad00905b456bd451b',
  },
  'bartowski/tencent_UI-Mate-9B-GGUF+MTP': {
    name: 'Qwen3.5-9B-MTP-ONLY-Q4_K_M.gguf',
    url: 'https://huggingface.co/a4lg/Qwen3.5-9B-MTP-ONLY-GGUF/resolve/b609b41c40921b0d1912f0d42347e53e28d22731/Qwen3.5-9B-MTP-ONLY-Q4_K_M.gguf',
    sizeBytes: 1576551712,
    sha256: '82f356f754e70172f474e70229153bb0fe7137f3a181af5bc5e6fe43d56876fa',
  },
  'unsloth/Qwen3.8-27B-GGUF': {
    name: 'mtp-Qwen3.8-27B-Q4_0.gguf',
    url: 'https://huggingface.co/unsloth/Qwen3.8-27B-GGUF/resolve/4ca720788d1e01f1bff70c033e0d0028fd02e502/MTP/mtp-Qwen3.8-27B-Q4_0.gguf',
    sizeBytes: 1369590656,
    sha256: '50d9ce5a6da381bbcfb31061cf73df94a90e6faf8efeddee379a9cb8f1501c6e',
  },
} as const satisfies Record<string, MtpHeadFile>;

export type MtpHeadModelId = keyof typeof MTP_HEADS;

/** Which model's head a primary weights file takes, by its file name (any quantization). */
const PRIMARY_FILE_PATTERNS: readonly [RegExp, MtpHeadModelId][] = [
  [/^Qwen3\.8-27B-(?:UD-)?(?:Q|IQ)[A-Z0-9_]+\.gguf$/i, 'unsloth/Qwen3.8-27B-GGUF'],
  [/^tencent_UI-Mate-9B-(?:Q|IQ)[A-Z0-9_]+(?:\+MTP)?\.gguf$/i, 'bartowski/tencent_UI-Mate-9B-GGUF+MTP'],
  [/^gemma-4-E4B-it-(?:UD-)?(?:Q|IQ)[A-Z0-9_]+\.gguf$/i, 'unsloth/gemma-4-E4B-it-GGUF'],
  [/^gemma-4-12b-it-(?:UD-)?(?:Q|IQ)[A-Z0-9_]+\.gguf$/i, 'unsloth/gemma-4-12b-it-GGUF'],
];

/** The published MTP head for a primary weights file, or undefined when it has none. */
export function mtpHeadForPrimaryFile(fileName: string): MtpHeadFile | undefined {
  const match = PRIMARY_FILE_PATTERNS.find(([pattern]) => pattern.test(fileName));
  return match ? MTP_HEADS[match[1]] : undefined;
}

/** The published MTP head for a catalog model id, or undefined when it has none. */
export function mtpHeadForModel(modelId: string): MtpHeadFile | undefined {
  return (MTP_HEADS as Record<string, MtpHeadFile>)[modelId];
}
