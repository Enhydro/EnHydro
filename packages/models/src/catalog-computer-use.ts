import { resolveModelFile as resolve } from './catalog-source'
import type { ModelEntry, ModelFile } from './types'

type Artifact = {
  name: string
  sizeBytes: number
  sha256: string
  role: 'primary' | 'mmproj'
}

function files(repo: string, revision: string, artifacts: Artifact[]): ModelFile[] {
  return artifacts.map((artifact) => ({
    ...artifact,
    url: resolve(repo, artifact.name, revision)
  }))
}

/**
 * The Computer Use catalog is broader than the set of policy adapters that ship today.
 *
 * `availability` is the honest runtime gate. A coming-soon entry stays discoverable and keeps its
 * verified, immutable package metadata, but Desktop does not offer Download or Use until the whole
 * adapter path (load, prompt, parse, actuate, and trace) is proven. This prevents a public GGUF from
 * looking runnable only because its files exist.
 */
export const COMPUTER_USE_MODELS: ModelEntry[] = [
  {
    id: 'mradermacher/Holo-3.1-0.8B-GGUF',
    sourceModelId: 'Hcompany/Holo-3.1-0.8B',
    name: 'Holo3.1-0.8B',
    kind: 'computer_use',
    org: 'Hcompany',
    description: 'Ultra-light computer-use model for low-memory Macs.',
    params: 0.8,
    minRamGb: 8,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Light', 'Ready'],
    releaseDate: '2026-06-03',
    files: files('mradermacher/Holo-3.1-0.8B-GGUF', '001390171bb629065edf16ea8f5d39640c61c507', [
      {
        name: 'Holo-3.1-0.8B.Q4_K_M.gguf',
        sizeBytes: 672330784,
        sha256: 'b591d94d48d425170057668d35531db1f5556384f41b172009656b58b110df15',
        role: 'primary'
      },
      {
        name: 'Holo-3.1-0.8B.mmproj-f16.gguf',
        sizeBytes: 204987776,
        sha256: 'e1df4bc8a7b5f560c22ecdd1d0f3ba78ade62fb37c965b4020b805df1a5231c7',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'mradermacher/Holo-3.1-4B-GGUF',
    sourceModelId: 'Hcompany/Holo-3.1-4B',
    name: 'Holo3.1-4B',
    kind: 'computer_use',
    org: 'Hcompany',
    description: 'Light computer-use model with strong screen reading and OCR.',
    params: 4,
    minRamGb: 8,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Light', 'Ready'],
    releaseDate: '2026-06-03',
    files: files('mradermacher/Holo-3.1-4B-GGUF', '6d76eab0233f62783ddec95a7a2e2b057c6d7e66', [
      {
        name: 'Holo-3.1-4B.Q4_K_M.gguf',
        sizeBytes: 3066386464,
        sha256: 'cfdd26e8e9ee34de0c052ea68fb5c61dd8f34986fa3e1b631e2bab6ab1b44ac9',
        role: 'primary'
      },
      {
        name: 'Holo-3.1-4B.mmproj-f16.gguf',
        sizeBytes: 672424256,
        sha256: '4eca6e6633c5384c4f6e220e1076fd6b96c53bc75baf421c553a8d8ba9649f5f',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'bartowski/Fara1.5-4B-GGUF',
    sourceModelId: 'microsoft/Fara1.5-4B',
    name: 'Fara1.5-4B',
    kind: 'computer_use',
    org: 'Microsoft',
    description: 'Browser-focused computer-use model for low-memory Macs.',
    params: 4,
    minRamGb: 8,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Browser', 'Light', 'Ready'],
    releaseDate: '2026-05-21',
    files: files('bartowski/Fara1.5-4B-GGUF', 'b97f335231e01efbbad37bb89b5310340fc10735', [
      {
        name: 'Fara1.5-4B-Q4_K_M.gguf',
        sizeBytes: 2884850784,
        sha256: 'aedd3e6ed7071eb0941a9d86de0f35c16f76eedb9e15dbefa2b4a4e5e7838e51',
        role: 'primary'
      },
      {
        name: 'mmproj-Fara1.5-4B-f16.gguf',
        sizeBytes: 672423584,
        sha256: '373320845fb5539dd55a66d3faafcd8f123e83a7318334d557a04d604f5ef84d',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'mradermacher/UI-TARS-1.5-7B-GGUF',
    sourceModelId: 'ByteDance-Seed/UI-TARS-1.5-7B',
    name: 'UI-TARS-1.5-7B',
    kind: 'computer_use',
    org: 'ByteDance',
    description: 'Runs supervised computer tasks from screenshots and structured actions.',
    params: 7,
    minRamGb: 16,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Ready'],
    releaseDate: '2025-04-17',
    files: files('mradermacher/UI-TARS-1.5-7B-GGUF', '47441b8080b9848dac66f8a068f5e8d75c42739b', [
      {
        name: 'UI-TARS-1.5-7B.Q4_K_M.gguf',
        sizeBytes: 4683073856,
        sha256: '3233f143243135ef458a3e18894c4d6883d384abcef23367a538a3a78003009b',
        role: 'primary'
      },
      {
        name: 'UI-TARS-1.5-7B.mmproj-f16.gguf',
        sizeBytes: 1354162880,
        sha256: '45fff9aa4ee4dcab82ad668e681b5ce0e061eb52a7dca26ddb8922435c567a8f',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'mradermacher/GUI-Owl-1.5-8B-Instruct-GGUF',
    sourceModelId: 'mPLUG/GUI-Owl-1.5-8B-Instruct',
    name: 'GUI-Owl-1.5-8B-Instruct',
    kind: 'computer_use',
    org: 'mPLUG',
    description: 'Multi-platform GUI specialist for desktop, browser, and mobile interfaces.',
    params: 8,
    minRamGb: 16,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    isNew: true,
    tags: ['Desktop', 'Ready'],
    releaseDate: '2026-02-15',
    files: files('mradermacher/GUI-Owl-1.5-8B-Instruct-GGUF', '6737f9a6f2cf96d594062f31db421898b3a87bcd', [
      {
        name: 'GUI-Owl-1.5-8B-Instruct.Q4_K_M.gguf',
        sizeBytes: 5027785376,
        sha256: 'd9ef45a136400b24b5a6d1c0da379422f25acc26b0724c68b1ec0c8ca6015c7d',
        role: 'primary'
      },
      {
        name: 'GUI-Owl-1.5-8B-Instruct.mmproj-f16.gguf',
        sizeBytes: 1159029952,
        sha256: '88969da9a3c92b3ecd1f735af3d3d88afb6c240cd14067766c421c08b5d940b2',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'bartowski/tencent_UI-Mate-9B-GGUF',
    sourceModelId: 'tencent/UI-Mate-9B',
    name: 'UI-Mate-9B',
    kind: 'computer_use',
    org: 'Tencent',
    description: 'Runs supervised desktop tasks from screenshots and structured actions.',
    params: 9,
    minRamGb: 16,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    isNew: true,
    tags: ['Desktop', 'Ready'],
    releaseDate: '2026-08-18',
    files: files('bartowski/tencent_UI-Mate-9B-GGUF', '695da95fcfcb1fed85e9b4dd6d698e3575f09288', [
      {
        name: 'tencent_UI-Mate-9B-Q4_K_M.gguf',
        sizeBytes: 5910783104,
        sha256: 'a54257eb4caa664dc1d2654b1aaed31767e3e6b01b4c7ecce9f239c00af23e2c',
        role: 'primary'
      },
      {
        name: 'mmproj-tencent_UI-Mate-9B-f16.gguf',
        sizeBytes: 918166016,
        sha256: '5a8380c4637dddceed9dbc28fffcdfa8601909c0ece9fe218fbd6888ec5d2c16',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'mradermacher/Holo-3.1-9B-GGUF',
    sourceModelId: 'Hcompany/Holo-3.1-9B',
    name: 'Holo3.1-9B',
    kind: 'computer_use',
    org: 'Hcompany',
    description: 'Computer-use model for desktop, browser, and mobile interfaces.',
    params: 9,
    minRamGb: 16,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Browser', 'Ready'],
    releaseDate: '2026-06-03',
    files: files('mradermacher/Holo-3.1-9B-GGUF', '371e848e3ade2b37b0b8ae59da2415346d86d2e2', [
      {
        name: 'Holo-3.1-9B.Q4_K_M.gguf',
        sizeBytes: 5629110176,
        sha256: 'e667aadce4ffd17cd351c5228bc5dd10bd4f362875c9bd4163ff2dee58249ff0',
        role: 'primary'
      },
      {
        name: 'Holo-3.1-9B.mmproj-f16.gguf',
        sizeBytes: 918166624,
        sha256: '429fdd3e23b263b2653570fcd1a9aba856aa67a2018565ab05eea517ec9ce6af',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'bartowski/Fara1.5-9B-GGUF',
    sourceModelId: 'microsoft/Fara1.5-9B',
    name: 'Fara1.5-9B',
    kind: 'computer_use',
    org: 'Microsoft',
    description: 'Browser-focused computer-use model for stronger local workflows.',
    params: 9,
    minRamGb: 16,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Browser', 'Ready'],
    releaseDate: '2026-05-21',
    files: files('bartowski/Fara1.5-9B-GGUF', '153cb27ac91d4a2b9391ecf278542e610d040178', [
      {
        name: 'Fara1.5-9B-Q4_K_M.gguf',
        sizeBytes: 5910783104,
        sha256: 'a02e7220337b87290bca7ef7225ba4afa7104efa05c0851de6c29ec9c5d04c7d',
        role: 'primary'
      },
      {
        name: 'mmproj-Fara1.5-9B-f16.gguf',
        sizeBytes: 918166048,
        sha256: '97b423c81719ffc367124a9739d6feb6f62d62f60869a6d385a701b963ce1906',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'bartowski/tencent_UI-Mate-27B-GGUF',
    sourceModelId: 'tencent/UI-Mate-27B',
    name: 'UI-Mate-27B',
    kind: 'computer_use',
    org: 'Tencent',
    description: 'Large native desktop specialist for higher-memory Macs.',
    params: 27,
    minRamGb: 32,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Large', 'Ready'],
    releaseDate: '2026-08-18',
    files: files('bartowski/tencent_UI-Mate-27B-GGUF', '20289b9453bf936f74d0cdeeaa733cdc156aa4e2', [
      {
        name: 'tencent_UI-Mate-27B-Q4_K_M.gguf',
        sizeBytes: 17533552512,
        sha256: '05ee4cca09f10de19e828e51497cc8b4c9eabffe2a177a54d1188ff869669f20',
        role: 'primary'
      },
      {
        name: 'mmproj-tencent_UI-Mate-27B-f16.gguf',
        sizeBytes: 927607424,
        sha256: '991376d8e954dda92b454358306fb2b4bbd51d522b12977cdfeb3eebbb904fbb',
        role: 'mmproj'
      }
    ])
  },
  {
    id: 'Hcompany/Holo-3.1-35B-A3B-GGUF',
    sourceModelId: 'Hcompany/Holo-3.1-35B-A3B-GGUF',
    name: 'Holo3.1-35B-A3B',
    kind: 'computer_use',
    org: 'Hcompany',
    description:
      'Large mixture-of-experts computer-use specialist with about 3B active parameters.',
    params: 35,
    minRamGb: 32,
    quant: 'Q4_K_M',
    grounder: true,
    availability: 'ready',
    tags: ['Desktop', 'Large', 'Ready'],
    releaseDate: '2026-06-02',
    files: files('Hcompany/Holo-3.1-35B-A3B-GGUF', '95dd5447a6f101de041c7f03821dafac2bac19a4', [
      {
        name: 'q4_k_m.gguf',
        sizeBytes: 21297870912,
        sha256: '6bfe5d1bd8e0cb6d737bc7056aff79443c77a99aa2391b7ccef2c5e1ee7db815',
        role: 'primary'
      },
      {
        name: 'mmproj.f16.gguf',
        sizeBytes: 899282976,
        sha256: 'd4baaa5ba48e097ed383aac6777677a3f3fbe0fa96d37174856f51c37028be70',
        role: 'mmproj'
      }
    ])
  }
]
