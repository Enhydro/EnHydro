import { resolveModelFile as resolve } from './catalog-source'
import type { ModelEntry } from './types'

export const CHAT_MODELS: ModelEntry[] = [
  // --- text (SLMs) — post-Jan-2026 only; the latest small-model challengers,
  // quantized for desktop. Dates are the source repo's HF createdAt. ---
  {
    id: 'unsloth/Qwen3.5-0.8B-GGUF',
    quality: 4,
    name: 'Qwen 3.5 0.8B',
    kind: 'text',
    org: 'Qwen',
    description: 'Tiny, very fast — runs on almost anything',
    params: 0.8,
    minRamGb: 3,
    quant: 'Q4_K_M',
    releaseDate: '2026-03-01',
    files: [
      {
        name: 'Qwen3.5-0.8B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.5-0.8B-GGUF', 'Qwen3.5-0.8B-Q4_K_M.gguf'),
        sizeBytes: 532517120,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.5-0.8B-BF16.gguf',
        url: resolve('unsloth/Qwen3.5-0.8B-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 207346528,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3.5-2B-GGUF',
    quality: 7,
    name: 'Qwen 3.5 2B',
    kind: 'text',
    org: 'Qwen',
    description: 'Hybrid thinking + chat, long context',
    params: 2,
    minRamGb: 4,
    quant: 'Q4_K_M',
    releaseDate: '2026-02-28',
    files: [
      {
        name: 'Qwen3.5-2B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.5-2B-GGUF', 'Qwen3.5-2B-Q4_K_M.gguf'),
        sizeBytes: 1280835840,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.5-2B-BF16.gguf',
        url: resolve('unsloth/Qwen3.5-2B-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 671372992,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3.5-4B-GGUF',
    quality: 11,
    name: 'Qwen 3.5 4B',
    kind: 'text',
    org: 'Qwen',
    description:
      'Strong small general model — hybrid thinking + chat, long context',
    params: 4,
    minRamGb: 6,
    quant: 'Q4_K_M',
    tags: ['Challenger'],
    releaseDate: '2026-03-02',
    files: [
      {
        name: 'Qwen3.5-4B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.5-4B-GGUF', 'Qwen3.5-4B-Q4_K_M.gguf'),
        sizeBytes: 2740937888,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.5-4B-BF16.gguf',
        url: resolve('unsloth/Qwen3.5-4B-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 675569344,
        role: 'mmproj'
      },
      {
        name: 'qwen35-4b-dflash-Q4_K_M.gguf',
        url: resolve('Anbeeld/Qwen3.5-4B-DFlash-GGUF', 'qwen35-4b-dflash-Q4_K_M.gguf'),
        sizeBytes: 381456064,
        sha256: '83586a63eab58b4ef9dd1d72de667738fcedb289e97d98d01d8df66f23df610f',
        role: 'aux'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3.5-9B-GGUF',
    quality: 19,
    name: 'Qwen 3.5 9B',
    kind: 'text',
    org: 'Qwen',
    description: 'Higher-quality general reasoning; needs a bit more RAM',
    params: 9,
    minRamGb: 8,
    quant: 'Q4_K_M',
    tags: ['Challenger'],
    releaseDate: '2026-02-28',
    files: [
      {
        name: 'Qwen3.5-9B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.5-9B-GGUF', 'Qwen3.5-9B-Q4_K_M.gguf'),
        sizeBytes: 5680522464,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.5-9B-BF16.gguf',
        url: resolve('unsloth/Qwen3.5-9B-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 921705024,
        role: 'mmproj'
      },
      {
        name: 'qwen35-9b-dflash-Q4_K_M.gguf',
        url: resolve('Anbeeld/Qwen3.5-9B-DFlash-GGUF', 'qwen35-9b-dflash-Q4_K_M.gguf'),
        sizeBytes: 765959872,
        sha256: '56bf9df07d6f8b140c818d387d4758530bee1ba18f10d54982dba602471035e7',
        role: 'aux'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3.5-27B-GGUF',
    quality: 22, supersededBy: 'Qwen 3.8 27B',
    name: 'Qwen 3.5 27B',
    kind: 'text',
    org: 'Qwen',
    description: 'Top Qwen3.5 quality — large; 24GB+ machines',
    params: 27,
    minRamGb: 24,
    quant: 'Q4_K_M',
    releaseDate: '2026-02-24',
    files: [
      {
        name: 'Qwen3.5-27B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.5-27B-GGUF', 'Qwen3.5-27B-Q4_K_M.gguf'),
        sizeBytes: 16740812704,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.5-27B-BF16.gguf',
        url: resolve('unsloth/Qwen3.5-27B-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 931145984,
        role: 'mmproj'
      },
      {
        name: 'Qwen3.5-27B-DFlash-Q4_K_M.gguf',
        url: resolve(
          'Anbeeld/Qwen3.5-27B-DFlash-GGUF',
          'Qwen3.5-27B-DFlash-Q4_K_M.gguf'
        ),
        sizeBytes: 1257242944,
        sha256: 'e66803c4e14daf9683f6422086133d77a1554d4fee1137fc5962529276a8db56',
        role: 'aux'
      }
    ]
  },
  {
    id: 'empero-ai/Qwen3.8-4B-Distill-GGUF',
    quality: 10, supersededBy: 'Qwen 3.5 4B',
    sourceModelId: 'empero-ai/Qwen3.8-4B',
    name: 'Qwen 3.8 4B Distill (Empero)', kind: 'text', org: 'empero-ai',
    description: 'A community distill of Qwen 3.8, not a Qwen release',
    params: 4, minRamGb: 6, quant: 'Q4_K_M',
    isNew: true, tags: ['Challenger'], releaseDate: '2026-08-15',
    files: [
      {
        name: 'Qwen3.8-4B-Q4_K_M.gguf',
        url: resolve('empero-ai/Qwen3.8-4B-Distill-GGUF', 'Qwen3.8-4B-Q4_K_M.gguf', '391fc7d103e3942a408def3e4f51c2f85d464417'),
        sizeBytes: 2783446304,
        sha256: 'dec96e8cf2e11b613bb46513dec485377f9ca5a351e71712ee0e244f287c6790',
        role: 'primary'
      }
    ]
  },
  {
    id: 'empero-ai/Qwen3.8-9B-Distill-GGUF',
    quality: 17, supersededBy: 'Qwen 3.5 9B',
    sourceModelId: 'empero-ai/Qwen3.8-9B',
    name: 'Qwen 3.8 9B Distill (Empero)', kind: 'text', org: 'empero-ai',
    description: 'A community distill of Qwen 3.8, not a Qwen release',
    params: 9, minRamGb: 12, quant: 'Q4_K_M',
    isNew: true, tags: ['Challenger'], releaseDate: '2026-08-15',
    files: [
      {
        name: 'Qwen3.8-9B-Q4_K_M.gguf',
        url: resolve('empero-ai/Qwen3.8-9B-Distill-GGUF', 'Qwen3.8-9B-Q4_K_M.gguf', '760121cd70bb4c36b2b5ec58eb765e0df5987efe'),
        sizeBytes: 5780090176,
        sha256: 'df13d66021cef676f82be74053220fd75af6bf2a6a7fb77f5222ab9e50744a7a',
        role: 'primary'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3.8-27B-GGUF',
    quality: 34,
    sourceModelId: 'Qwen/Qwen3.8-27B',
    name: 'Qwen 3.8 27B', kind: 'vision', org: 'Qwen',
    description: 'Large general text and vision model with native tool calling',
    params: 27, minRamGb: 32, quant: 'UD-Q4_K_M',
    tags: ['Large'], releaseDate: '2026-08-13',
    files: [
      {
        name: 'Qwen3.8-27B-UD-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.8-27B-GGUF', 'Qwen3.8-27B-UD-Q4_K_M.gguf', '4ca720788d1e01f1bff70c033e0d0028fd02e502'),
        sizeBytes: 16464440224,
        sha256: '322e194ff79741c7baa497c240f677f54b201b0efab44ca8e50f122b39123482',
        role: 'primary'
      },
      {
        name: 'mmproj-F16.gguf',
        url: resolve('unsloth/Qwen3.8-27B-GGUF', 'mmproj-F16.gguf', '4ca720788d1e01f1bff70c033e0d0028fd02e502'),
        sizeBytes: 927607488,
        sha256: 'cbb841a9ee0636b2ec172f5bb8df2ea8dfeb01e90fe7c6126581d662a0b4e43e',
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/gemma-4-E2B-it-GGUF',
    quality: 6,
    name: 'Gemma 4 E2B',
    kind: 'vision',
    org: 'google',
    description: 'Google’s small model — fast, reads images and hears audio',
    params: 2,
    minRamGb: 5,
    quant: 'Q4_K_M',
    releaseDate: '2026-04-01',
    files: [
      {
        name: 'gemma-4-E2B-it-Q4_K_M.gguf',
        url: resolve(
          'unsloth/gemma-4-E2B-it-GGUF',
          'gemma-4-E2B-it-Q4_K_M.gguf'
        ),
        sizeBytes: 3106738272,
        role: 'primary'
      },
      {
        name: 'mmproj-gemma-4-E2B-it-F16.gguf',
        url: resolve('unsloth/gemma-4-E2B-it-GGUF', 'mmproj-F16.gguf'),
        sizeBytes: 985654080,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/gemma-4-12b-it-GGUF',
    quality: 18,
    name: 'Gemma 4 12B',
    kind: 'text',
    org: 'google',
    description: 'Strong mid-size Gemma 4 — great general quality',
    params: 12,
    minRamGb: 12,
    quant: 'Q4_K_M',
    tags: ['Challenger'],
    releaseDate: '2026-05-29',
    files: [
      {
        name: 'gemma-4-12b-it-Q4_K_M.gguf',
        url: resolve(
          'unsloth/gemma-4-12b-it-GGUF',
          'gemma-4-12b-it-Q4_K_M.gguf'
        ),
        sizeBytes: 7121861440,
        role: 'primary'
      },
      {
        name: 'mmproj-gemma-4-12b-it-BF16.gguf',
        url: resolve('unsloth/gemma-4-12b-it-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 175115840,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/gemma-4-26B-A4B-it-GGUF',
    quality: 17, activeParams: 4,
    name: 'Gemma 4 26B A4B',
    kind: 'text',
    org: 'google',
    description: '26B quality at the speed of a 4B',
    params: 26,
    minRamGb: 20,
    quant: 'Q4_K_M',
    tags: ['Challenger'],
    releaseDate: '2026-04-01',
    files: [
      {
        name: 'gemma-4-26B-A4B-it-UD-Q4_K_M.gguf',
        url: resolve(
          'unsloth/gemma-4-26B-A4B-it-GGUF',
          'gemma-4-26B-A4B-it-UD-Q4_K_M.gguf'
        ),
        sizeBytes: 16947541728,
        role: 'primary'
      },
      {
        name: 'mmproj-gemma-4-26B-A4B-it-BF16.gguf',
        url: resolve('unsloth/gemma-4-26B-A4B-it-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 1194828256,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/gemma-4-31B-it-GGUF',
    quality: 15,
    name: 'Gemma 4 31B',
    kind: 'text',
    org: 'google',
    description: 'Largest Gemma 4 dense — top quality; 24GB+ machines',
    params: 31,
    minRamGb: 24,
    quant: 'Q4_K_M',
    releaseDate: '2026-04-01',
    files: [
      {
        name: 'gemma-4-31B-it-Q4_K_M.gguf',
        url: resolve(
          'unsloth/gemma-4-31B-it-GGUF',
          'gemma-4-31B-it-Q4_K_M.gguf'
        ),
        sizeBytes: 18323733440,
        role: 'primary'
      },
      {
        name: 'mmproj-gemma-4-31B-it-BF16.gguf',
        url: resolve('unsloth/gemma-4-31B-it-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 1200726496,
        role: 'mmproj'
      }
    ]
  },
  {
    // Meta's agentic model, 2026-08-10. Multimodal by design: the perception encoder is not an optional
    // extra here, so it ships as the mmproj file the way every vision-capable entry does.
    //
    // Requires llama.cpp b10353 or newer for the `muse-glimmer` architecture - this repo pins the engine in
    // package.json `offgrid.llamaRef`, currently b10369. An older engine refuses the model outright.
    id: 'unsloth/Muse-Glimmer-30B-GGUF',
    quality: 17,
    name: 'Muse Glimmer 30B',
    kind: 'text',
    org: 'Meta',
    description:
      "Agentic, multimodal — Meta's local agent model; 24GB+ machines",
    params: 30,
    // Meta's own floor: "under 20 GB" at 4-bit, fitting "a 24 GB or 32 GB envelope". Weights 15.9GB plus a
    // 1.4GB encoder leaves little room on 24GB, which is why this is not offered below it.
    minRamGb: 24,
    quant: 'Q4_K_XL',
    isNew: true,
    tags: ['Challenger'],
    releaseDate: '2026-08-10',
    files: [
      {
        name: 'Muse-Glimmer-30B-UD-Q4_K_XL.gguf',
        url: resolve(
          'unsloth/Muse-Glimmer-30B-GGUF',
          'Muse-Glimmer-30B-UD-Q4_K_XL.gguf',
          'faa5b025c584459c13febfa5c59883516710ae39'
        ),
        sizeBytes: 15878222368,
        sha256:
          '82bece304887a313ece08400bc030f6066c7bff5b906b0cd40308ec8a409fd38',
        role: 'primary'
      },
      {
        // The K-quant encoder, matching the weights' quantisation rather than the 3.8GB BF16 one: an
        // encoder larger than a fifth of the model buys nothing on a machine already at its ceiling.
        name: 'mmproj-Muse-Glimmer-30B-kquant.gguf',
        url: resolve(
          'unsloth/Muse-Glimmer-30B-GGUF',
          'mmproj-kquant.gguf',
          'faa5b025c584459c13febfa5c59883516710ae39'
        ),
        sizeBytes: 1400328928,
        sha256:
          'f48b452316f9b213758e8659444029b961a24a07f99a1abb2a9f88b06f7c00c6',
        role: 'mmproj'
      }
    ]
  },
  {
    // NVIDIA's Nemotron 3.5 Lightning, 2026-08-11. A 30B mixture-of-experts with ~3B active, so it is fast
    // for its size - but the FILE is the whole model, and 25.4GB is the constraint, not the active count.
    // Text only: no perception encoder in this repo.
    //
    // Needs the `nemotron_h_moe` architecture, present from the same engine pin as above.
    id: 'ggml-org/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF',
    quality: 16, activeParams: 3, supersededBy: 'Nemotron 3.5 Bolt 74B',
    name: 'Nemotron 3.5 Lightning 30B',
    kind: 'text',
    org: 'NVIDIA',
    description: '30B quality at the speed of a 3B; text only',
    params: 30,
    // 18.9GB of weights leave too little of a 24GB envelope for the context window and the OS.
    minRamGb: 32,
    quant: 'Q4_0',
    isNew: true,
    tags: ['Challenger'],
    releaseDate: '2026-08-11',
    files: [
      {
        name: 'NVIDIA-Nemotron-3.5-Lightning-30B-A3B-Q4_0.gguf',
        url: resolve(
          'ggml-org/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF',
          'NVIDIA-Nemotron-3.5-Lightning-30B-A3B-Q4_0.gguf'
        ),
        sizeBytes: 18898091616,
        role: 'primary'
      }
    ]
  },
  // --- added 2026-10-20 from the October model audit. Quality = AA Intelligence Index v4.3 where
  // published (MiniCPM5 12, K2 Horizon 3.7B 16 and 7B 21, Qwen3.6-35B-A3B 18); the rest are
  // estimates from vendor benchmarks on that scale. ---
  {
    // OpenBMB, 2026-09-07. On its own card it beats Qwen 3.5 4B on average (53.9 vs 51.1), and leads
    // its size on coding (SWE-V 46.4, LiveCodeBench v6 69.1). Text only. Architecture: llama.
    id: 'openbmb/MiniCPM5-2B-GGUF',
    quality: 12,
    name: 'MiniCPM5 2B',
    kind: 'text',
    org: 'openbmb',
    description: 'Best answers at 2B; strong at code and maths',
    params: 2.5,
    minRamGb: 4,
    quant: 'Q4_K_M',
    isNew: true,
    releaseDate: '2026-09-07',
    files: [
      {
        name: 'MiniCPM5-2B-Q4_K_M.gguf',
        url: resolve('openbmb/MiniCPM5-2B-GGUF', 'MiniCPM5-2B-Q4_K_M.gguf', '2079a22f3beaa4e306449978533478fe0522f4b3'),
        sizeBytes: 1561318368,
        sha256: 'ec2d5801640099e97d8d7e8003ad4d81f336e757811f03a26173dddf386602fd',
        role: 'primary'
      }
    ]
  },
  {
    // MBZUAI IFM, 2026-09-03, Apache-2.0. #1 on the AA tiny board (<=4B). The `k2-horizon`
    // architecture landed in llama.cpp b11454, so older engines (phones today) leave it out.
    id: 'IFM/K2-Horizon-3.7B-GGUF',
    quality: 16,
    name: 'K2 Horizon 3.7B',
    kind: 'text',
    org: 'IFM',
    description: 'Strongest small reasoning model; text only',
    params: 3.7,
    minRamGb: 6,
    quant: 'Q4_K_M',
    minLlamaBuild: 11454,
    isNew: true,
    releaseDate: '2026-09-03',
    files: [
      {
        name: 'K2-Horizon-4B-Q4_K_M.gguf',
        url: resolve('IFM/K2-Horizon-3.7B-GGUF', 'K2-Horizon-4B-Q4_K_M.gguf', '78a0635e8f19b880e468a2fc82923ee6c8a469e4'),
        sizeBytes: 3156598144,
        sha256: '07773aed93890d4f5d08b421430000d5c8d73cefc74fbdc32e67d820f23207b2',
        role: 'primary'
      }
    ]
  },
  {
    // AA small board 21 (Qwen 3.5 9B is not on it). MMLU-Pro 73.8, GPQA-D 73.7, AIME26 88.3.
    id: 'IFM/K2-Horizon-7B-GGUF',
    quality: 21,
    name: 'K2 Horizon 7B',
    kind: 'text',
    org: 'IFM',
    description: 'Top reasoning and coding at 7B; text only',
    params: 7,
    minRamGb: 10,
    quant: 'Q4_K_M',
    minLlamaBuild: 11454,
    isNew: true,
    releaseDate: '2026-09-03',
    files: [
      {
        name: 'K2-Horizon-7B-Q4_K_M.gguf',
        url: resolve('IFM/K2-Horizon-7B-GGUF', 'K2-Horizon-7B-Q4_K_M.gguf', '7a75dbda05e3d440351543131ff3f7fa5687e879'),
        sizeBytes: 5592217984,
        sha256: 'eb89c15a0ae9712be2ee462bf43802de14200f20f93b73da6eb68c2ebdd28e4e',
        role: 'primary'
      }
    ]
  },
  {
    // Liquid AI, 2026-05-24. 8.3B mixture-of-experts with ~1.5B active: the fastest model here for
    // its quality. LFM Open License v1.0 (free under a revenue threshold). Text only.
    id: 'LiquidAI/LFM2.5-8B-A1B-GGUF',
    quality: 10,
    activeParams: 1.5,
    name: 'LFM2.5 8B A1B',
    kind: 'text',
    org: 'LiquidAI',
    description: '8B quality at the speed of a 1.5B; text only',
    params: 8.3,
    minRamGb: 10,
    quant: 'Q4_K_M',
    isNew: true,
    releaseDate: '2026-05-24',
    files: [
      {
        name: 'LFM2.5-8B-A1B-Q4_K_M.gguf',
        url: resolve('LiquidAI/LFM2.5-8B-A1B-GGUF', 'LFM2.5-8B-A1B-Q4_K_M.gguf', '49c14831707011e64d70b2ebd8462ba08d608434'),
        sizeBytes: 5155564768,
        sha256: '4923ec14f06b968b74d663e5949867d2d9c3bf13a20b8be1a9f9af39989b2bb0',
        role: 'primary'
      }
    ]
  },
  {
    // Qwen, 2026-04-16, Apache-2.0. The best Qwen mixture-of-experts: 35B total, 3B active, vision
    // built in, MTP. AA 18. Architecture: qwen35moe.
    id: 'unsloth/Qwen3.6-35B-A3B-GGUF',
    sourceModelId: 'Qwen/Qwen3.6-35B-A3B',
    quality: 18, supersededBy: 'Sage A1.5 35B',
    activeParams: 3,
    name: 'Qwen 3.6 35B A3B',
    kind: 'vision',
    org: 'Qwen',
    description: '35B quality at the speed of a 3B; reads images',
    params: 35,
    minRamGb: 32,
    quant: 'UD-Q4_K_M',
    isNew: true,
    releaseDate: '2026-04-16',
    files: [
      {
        name: 'Qwen3.6-35B-A3B-UD-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3.6-35B-A3B-GGUF', 'Qwen3.6-35B-A3B-UD-Q4_K_M.gguf', 'a483e9e6cbd595906af30beda3187c2663a1118c'),
        sizeBytes: 22134528992,
        sha256: 'ac0e2c1189e055faa36eff361580e79c5bd6f8e76bffb4ce547f167d53e31a61',
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3.6-35B-A3B-F16.gguf',
        url: resolve('unsloth/Qwen3.6-35B-A3B-GGUF', 'mmproj-F16.gguf', 'a483e9e6cbd595906af30beda3187c2663a1118c'),
        sizeBytes: 899283680,
        sha256: '8971ee4f331ff0a4c609374f32984b3d4e6dc086c0aa35f1d637fad1829e887f',
        role: 'mmproj'
      }
    ]
  },
  {
    // Mistral, 2025-12. The best coding model that fits 24GB: SWE-bench Verified 65.8-68. Reads images.
    id: 'unsloth/Devstral-Small-2-24B-Instruct-2512-GGUF',
    sourceModelId: 'mistralai/Devstral-Small-2-24B-Instruct-2512',
    quality: 16,
    name: 'Devstral Small 2 24B',
    kind: 'vision',
    org: 'Mistral',
    description: 'Coding agent model; reads screenshots',
    params: 24,
    minRamGb: 24,
    quant: 'Q4_K_M',
    releaseDate: '2025-12-10',
    files: [
      {
        name: 'Devstral-Small-2-24B-Instruct-2512-Q4_K_M.gguf',
        url: resolve('unsloth/Devstral-Small-2-24B-Instruct-2512-GGUF', 'Devstral-Small-2-24B-Instruct-2512-Q4_K_M.gguf', '6e458b8add42681bfd023de5eab93637694aaf82'),
        sizeBytes: 14334446752,
        sha256: 'd14ba9edee1bb4c4996a726deb81e49ae81800a3216f0774634238c380aee496',
        role: 'primary'
      },
      {
        name: 'mmproj-Devstral-Small-2-24B-F16.gguf',
        url: resolve('unsloth/Devstral-Small-2-24B-Instruct-2512-GGUF', 'mmproj-F16.gguf', '6e458b8add42681bfd023de5eab93637694aaf82'),
        sizeBytes: 878054048,
        sha256: '236bb4f0500620164917f26749cd402485b7d749034ea817c6a2d65253b126b9',
        role: 'mmproj'
      }
    ]
  },
  // --- added 2026-10-23 from the late-October launches. Quality = AA Intelligence Index v4.3
  // where published (Nemotron 3.5 Bolt 21.4); the rest are estimates from vendor benchmarks. ---
  {
    // NVIDIA, 2026-10-07, OpenMDW-1.1. A 74B mixture-of-experts (9B active) trained for 2-bit, so
    // the whole model is 22GB: it replaces Nemotron 3.5 Lightning at the same 32GB floor, with
    // vision and a higher score. Needs llama.cpp's latent-MoE keys and the nemotron_omni projector.
    id: 'nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB-GGUF',
    sourceModelId: 'nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB',
    quality: 21,
    activeParams: 9,
    name: 'Nemotron 3.5 Bolt 74B',
    kind: 'vision',
    org: 'NVIDIA',
    description: '74B quality in 24GB; reads images',
    params: 74,
    minRamGb: 32,
    quant: 'IQ2_XXS',
    isNew: true,
    tags: ['Challenger'],
    releaseDate: '2026-10-07',
    files: [
      {
        name: 'NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB.gguf',
        url: resolve('nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB-GGUF', 'NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB.gguf', 'e0fecb69cb3e5e4c5e8a056fa2aec98c78e91246'),
        sizeBytes: 22018326528,
        sha256: '91d63363e782c8a3d5f4be42816eba8e0d42dd2530bd07a7d0d2dc440599af75',
        role: 'primary'
      },
      {
        name: 'mmproj-NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB.gguf',
        url: resolve('nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB-GGUF', 'mmproj-NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB.gguf', 'e0fecb69cb3e5e4c5e8a056fa2aec98c78e91246'),
        sizeBytes: 1733692736,
        sha256: '0ee891eadc7bf0cae6289b249c74eb1ef420534351f6ef8b64d49f0ca6a926b0',
        role: 'mmproj'
      }
    ]
  },
  {
    // Liquid AI, 2026-10-12, LFM Open License. 24B mixture-of-experts with ~2.45B active, built for
    // tool use: ahead of Qwen 3.6 35B A3B on LiveClaw (48.1 vs 38.2). Weak on knowledge alone, so it
    // pairs with search and memory. Text only. Architecture: lfm2moe, as LFM2.5 8B A1B.
    id: 'LiquidAI/LFM2.5-24B-A2B-GGUF',
    quality: 15,
    activeParams: 2.45,
    name: 'LFM2.5 24B A2B',
    kind: 'text',
    org: 'LiquidAI',
    description: 'Agent and tool use at the speed of a 2B; text only',
    params: 24,
    minRamGb: 20,
    quant: 'Q4_K_M',
    isNew: true,
    releaseDate: '2026-10-12',
    files: [
      {
        name: 'LFM2.5-24B-A2B-Q4_K_M.gguf',
        url: resolve('LiquidAI/LFM2.5-24B-A2B-GGUF', 'LFM2.5-24B-A2B-Q4_K_M.gguf', 'd790f111166905bfb36a81e12a403701ac23a1ca'),
        sizeBytes: 14526258464,
        sha256: 'd3334405b96228eb9908cdebb5c6194908f2da64282bda852afc3a3910c64e7d',
        role: 'primary'
      }
    ]
  },
  {
    // Recursive, 2026-10-21, Apache-2.0. A coding-agent mixture-of-experts: 39.8B total, ~2.5B
    // active, SWE-bench Verified 74.2 (Devstral Small 2: 65.8-68). The maker's own int4 file. The
    // `flint` architecture landed in llama.cpp b11803, so phones leave it out.
    id: 'RecursiveSI/flint-int4-gguf',
    sourceModelId: 'RecursiveSI/flint',
    quality: 20,
    activeParams: 2.5,
    name: 'Flint 40B',
    kind: 'text',
    org: 'RecursiveSI',
    description: 'Coding agent at the speed of a 2.5B; text only',
    params: 39.8,
    minRamGb: 36,
    quant: 'Q4_1',
    minLlamaBuild: 11803,
    isNew: true,
    releaseDate: '2026-10-21',
    files: [
      {
        name: 'flint-int4-q4_1.gguf',
        url: resolve('RecursiveSI/flint-int4-gguf', 'flint-int4-q4_1.gguf', '9c47151036bc2c34331142dda04488bceab2bc9f'),
        sizeBytes: 25992966976,
        sha256: '43c07baccdba42eb7528a9630ee15699b1942c297291dc1b39a061f508ee1a4b',
        role: 'primary'
      }
    ]
  },
  {
    // iFLYTEK (XHToken), 2026-10-19, Apache-2.0. On its own card it leads the 4B class and beats
    // Qwen 3.5 9B on agent and coding work (SWE-bench Verified 62.8 vs 53.1, BFCL-V4 71.8 vs 66.1,
    // GPQA-D 77.1). Text only, 1M context, three thinking levels. The `spark2_5` architecture
    // landed in llama.cpp b10828.
    id: 'XHToken/Spark-X2.6-4B-GGUF',
    sourceModelId: 'XHToken/Spark-X2.6-4B',
    quality: 18,
    name: 'Spark X2.6 4B',
    kind: 'text',
    org: 'XHToken',
    description: 'Best agent and coding model at 4B; text only',
    params: 4.1,
    minRamGb: 6,
    quant: 'Q4_K_M',
    minLlamaBuild: 10828,
    isNew: true,
    releaseDate: '2026-10-19',
    files: [
      {
        name: 'Spark-X2.6-4B-Q4_K_M.gguf',
        url: resolve('XHToken/Spark-X2.6-4B-GGUF', 'Spark-X2.6-4B-Q4_K_M.gguf', 'fe31f8d64890302cc3a1d365d700357b4b75ba77'),
        sizeBytes: 3543441312,
        sha256: '91cb2811aebb47ac916aa619d27d4cdd7f4143106b7917accb8ead4cd7f5cbd9',
        role: 'primary'
      }
    ]
  },
  {
    // Shanghai AI Lab (InternScience), 2026-10-15, Apache-2.0. Qwen 3.6 35B A3B post-trained for
    // agents: on its card it beats that base almost everywhere (SWE-bench Pro 61.2 vs 49.5, IFBench
    // 81.6 vs 64.4, AA-LCR 81.0 vs 71.7), so it replaces it at the same 32GB floor. Keeps the
    // vision projector, and MTP layers are inside the GGUF. Architecture: qwen35moe.
    id: 'InternScience/Sage-A1.5-Q4_K_M-GGUF',
    sourceModelId: 'InternScience/Sage-A1.5',
    quality: 22,
    activeParams: 3,
    name: 'Sage A1.5 35B',
    kind: 'vision',
    org: 'InternScience',
    description: 'Research and agent work at the speed of a 3B; reads images',
    params: 35,
    minRamGb: 32,
    quant: 'Q4_K_M',
    isNew: true,
    releaseDate: '2026-10-15',
    files: [
      {
        name: 'Sage-A1.5-Q4_K_M.gguf',
        url: resolve('InternScience/Sage-A1.5-Q4_K_M-GGUF', 'Sage-A1.5-Q4_K_M.gguf', '10b179b52f2c841030db327627e707d076b4c8cf'),
        sizeBytes: 21713463520,
        sha256: 'a64fe0bbf936db3eb54f66f142c2b2eee569ade83673649f549a21daef8ca395',
        role: 'primary'
      },
      {
        name: 'Sage-A1.5-mmproj.gguf',
        url: resolve('InternScience/Sage-A1.5-Q4_K_M-GGUF', 'Sage-A1.5-mmproj.gguf', '10b179b52f2c841030db327627e707d076b4c8cf'),
        sizeBytes: 899282880,
        sha256: '51cd4410057e8dc4152ca771a726fbfb34856f047e7049018c757d42ddd481f2',
        role: 'mmproj'
      }
    ]
  },
  // --- vision (multimodal LLM) ---
  {
    id: 'unsloth/gemma-4-E4B-it-GGUF',
    quality: 9,
    name: 'Gemma 4 E4B',
    kind: 'vision',
    org: 'google',
    description: 'Thinking + vision, and it hears audio',
    params: 4,
    minRamGb: 6,
    quant: 'Q4_K_M',
    tags: ['Challenger'],
    releaseDate: '2026-04-01',
    files: [
      {
        name: 'gemma-4-E4B-it-Q4_K_M.gguf',
        url: resolve(
          'unsloth/gemma-4-E4B-it-GGUF',
          'gemma-4-E4B-it-Q4_K_M.gguf'
        ),
        sizeBytes: 4977171584,
        role: 'primary'
      },
      {
        name: 'mmproj-gemma-4-E4B-it-F16.gguf',
        url: resolve('unsloth/gemma-4-E4B-it-GGUF', 'mmproj-F16.gguf'),
        sizeBytes: 990372672,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'ggml-org/SmolVLM2-2.2B-Instruct-GGUF',
    quality: 3, supersededBy: 'Qwen 3.5 2B',
    name: 'SmolVLM2 2.2B',
    kind: 'vision',
    org: 'HuggingFaceTB',
    description: 'Compact, fast vision-language model — great on modest RAM',
    params: 2.2,
    minRamGb: 6,
    quant: 'Q4_K_M',
    releaseDate: '2025-04-21',
    files: [
      {
        name: 'SmolVLM2-2.2B-Instruct-Q4_K_M.gguf',
        url: resolve(
          'ggml-org/SmolVLM2-2.2B-Instruct-GGUF',
          'SmolVLM2-2.2B-Instruct-Q4_K_M.gguf'
        ),
        sizeBytes: 1112602656,
        role: 'primary'
      },
      {
        name: 'mmproj-SmolVLM2-2.2B-Instruct-f16.gguf',
        url: resolve(
          'ggml-org/SmolVLM2-2.2B-Instruct-GGUF',
          'mmproj-SmolVLM2-2.2B-Instruct-f16.gguf'
        ),
        sizeBytes: 872303680,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3-VL-2B-Instruct-GGUF',
    quality: 5, supersededBy: 'Qwen 3.5 2B',
    name: 'Qwen3-VL 2B',
    kind: 'vision',
    org: 'Qwen',
    description: 'Small vision-language model — fast and capable',
    params: 2,
    minRamGb: 6,
    quant: 'Q4_K_M',
    releaseDate: '2025-10-30',
    files: [
      {
        name: 'Qwen3-VL-2B-Instruct-Q4_K_M.gguf',
        url: resolve(
          'unsloth/Qwen3-VL-2B-Instruct-GGUF',
          'Qwen3-VL-2B-Instruct-Q4_K_M.gguf'
        ),
        sizeBytes: 1107410624,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3-VL-2B-Instruct-F16.gguf',
        url: resolve('unsloth/Qwen3-VL-2B-Instruct-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 822540960,
        role: 'mmproj'
      }
    ]
  },
  {
    id: 'unsloth/Qwen3-VL-8B-Instruct-GGUF',
    quality: 12, supersededBy: 'Qwen 3.5 9B',
    name: 'Qwen3-VL 8B',
    kind: 'vision',
    org: 'Qwen',
    description: 'Stronger VLM — better detail + OCR; needs more RAM',
    params: 8,
    minRamGb: 10,
    quant: 'Q4_K_M',
    releaseDate: '2025-10-30',
    files: [
      {
        name: 'Qwen3-VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve(
          'unsloth/Qwen3-VL-8B-Instruct-GGUF',
          'Qwen3-VL-8B-Instruct-Q4_K_M.gguf'
        ),
        sizeBytes: 5027785568,
        role: 'primary'
      },
      {
        name: 'mmproj-Qwen3-VL-8B-Instruct-F16.gguf',
        url: resolve('unsloth/Qwen3-VL-8B-Instruct-GGUF', 'mmproj-BF16.gguf'),
        sizeBytes: 1162569280,
        role: 'mmproj'
      }
    ]
  }
]
