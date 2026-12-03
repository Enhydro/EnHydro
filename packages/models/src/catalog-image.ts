import { resolveModelFile as resolve } from './catalog-source'
import type { ModelEntry } from './types'

export const IMAGE_MODELS: ModelEntry[] = [
  // --- image generation — 2026 / fast few-step models only (open weight) ---
  {
    id: 'leejet/Qwen-Image-2.1-GGUF',
    // Qwen's research licence (qwen-research): not for commercial use. A marketplace model from
    // Hugging Face, so it can still be a pick; the card says the licence.
    nonCommercial: true,
    sourceModelId: 'Qwen/Qwen-Image-2.1',
    name: 'Qwen-Image 2.1',
    kind: 'image',
    tags: ['2026', 'Top quality', 'Image editing'],
    org: 'Qwen',
    description:
      'Unified generation and image editing with strong text rendering. Choose a GGUF quant; the Qwen3-VL encoder, vision projector, and Qwen-Image 2.1 VAE are included in the download.',
    minRamGb: 24,
    quant: 'Q4_K',
    releaseDate: '2026-09-20',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'qwen_image_2.1-Q4_K.gguf',
        url: resolve(
          'leejet/Qwen-Image-2.1-GGUF',
          'qwen_image_2.1-Q4_K.gguf',
          'cc11433936a06e9765f7c0c0b1f0436cfd2b9856'
        ),
        role: 'primary',
        sizeBytes: 4197494816,
        sha256:
          '29f9c83c249ff0292fb2943fceddfa2319b446601866c82a4f8be062abea72c2'
      },
      {
        name: 'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'aux',
        sizeBytes: 5027784800,
        sha256:
          '67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2'
      },
      {
        name: 'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'mmproj',
        sizeBytes: 1159029824,
        sha256:
          'ca524100ebf825c9a870db1c580d03879e0da0ab2541697e2458e64891cf9d38'
      },
      {
        name: 'qwen_image_2.1_vae_bf16.safetensors',
        url: resolve(
          'Comfy-Org/Qwen-Image-2.1',
          'vae/qwen_image_2.1_vae_bf16.safetensors',
          'ace0edeb3791a594ddfa36ed5f41a178a394e921'
        ),
        role: 'aux',
        sizeBytes: 675509688,
        sha256:
          'bb21f7473051e1ac368515dd3f2e15cd44d7a11748ee8823e1ddca3e4876b7c9'
      }
    ]
  },
  {
    id: 'offgrid-ai/Qwen-Image-2.1-Turbo-GGUF',
    // Qwen's research licence (qwen-research): not for commercial use. A marketplace model from
    // Hugging Face, so it can still be a pick; the card says the licence.
    nonCommercial: true,
    quantLabel: 'Full quality',
    sourceModelId: 'Qwen/Qwen-Image-2.1-Turbo',
    name: 'Qwen-Image 2.1 Turbo',
    kind: 'image',
    tags: ['2026', 'Fast', 'Image editing'],
    org: 'Off Grid AI',
    description:
      'The few-step Qwen-Image 2.1: 8 steps instead of 40, with the same text rendering and editing. Converted to GGUF by Off Grid; the Qwen3-VL encoder, vision projector, and VAE are included in the download.',
    minRamGb: 32,
    quant: 'Q8_0',
    releaseDate: '2026-10-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        // Saved under a Qwen-Image name: the runtime recognises the model by its file name.
        name: 'qwen_image_2.1-turbo-Q8_0.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'turbo-q8_0.gguf', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'primary',
        sizeBytes: 7591548960,
        sha256:
          '8d8b22c81d8e51d97886c8963504866032e13b5deac3e7e5968a824558cb6c2e'
      },
      {
        name: 'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'Qwen3VL-8B-Instruct-Q4_K_M.gguf', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'aux',
        sizeBytes: 5027784800,
        sha256:
          '67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2'
      },
      {
        // Not in the Off Grid repo; image editing needs it, so it comes from Qwen's.
        name: 'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'mmproj',
        sizeBytes: 1159029824,
        sha256:
          'ca524100ebf825c9a870db1c580d03879e0da0ab2541697e2458e64891cf9d38'
      },
      {
        name: 'qwen_image_2.1_vae_bf16.safetensors',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'qwen_image_2.1_vae_bf16.safetensors', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'aux',
        sizeBytes: 675509688,
        sha256:
          'bb21f7473051e1ac368515dd3f2e15cd44d7a11748ee8823e1ddca3e4876b7c9'
      }
    ]
  },
  {
    // Light (Q4_K) sibling: about half the generator's memory, for machines with less RAM.
    id: 'offgrid-ai/Qwen-Image-2.1-Turbo-GGUF-Q4',
    // Qwen's research licence (qwen-research): not for commercial use. A marketplace model from
    // Hugging Face, so it can still be a pick; the card says the licence.
    nonCommercial: true,
    quantOf: 'offgrid-ai/Qwen-Image-2.1-Turbo-GGUF',
    quantLabel: 'Light',
    sourceModelId: 'Qwen/Qwen-Image-2.1-Turbo',
    name: 'Qwen-Image 2.1 Turbo (Light)',
    kind: 'image',
    tags: ['2026', 'Light', 'Fast', 'Image editing'],
    org: 'Off Grid AI',
    description:
      'The few-step Qwen-Image 2.1: 8 steps instead of 40, with the same text rendering and editing. Converted to GGUF by Off Grid; the Qwen3-VL encoder, vision projector, and VAE are included in the download.',
    minRamGb: 24,
    quant: 'Q4_K',
    releaseDate: '2026-10-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        // Saved under a Qwen-Image name: the runtime recognises the model by its file name.
        name: 'qwen_image_2.1-turbo-Q4_K.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'turbo-q4_K.gguf', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'primary',
        sizeBytes: 4050907168,
        sha256:
          '537c16461fc5185559121d5010d0dd6cf9feeb5ceda5830a97d63301357903fb'
      },
      {
        name: 'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'Qwen3VL-8B-Instruct-Q4_K_M.gguf', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'aux',
        sizeBytes: 5027784800,
        sha256:
          '67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2'
      },
      {
        // Not in the Off Grid repo; image editing needs it, so it comes from Qwen's.
        name: 'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'mmproj',
        sizeBytes: 1159029824,
        sha256:
          'ca524100ebf825c9a870db1c580d03879e0da0ab2541697e2458e64891cf9d38'
      },
      {
        name: 'qwen_image_2.1_vae_bf16.safetensors',
        url: resolve('off-grid-ai/Qwen-Image-2.1-Turbo-GGUF', 'qwen_image_2.1_vae_bf16.safetensors', '406376296fb600561c27d90571ebeb31657cbf0a'),
        role: 'aux',
        sizeBytes: 675509688,
        sha256:
          'bb21f7473051e1ac368515dd3f2e15cd44d7a11748ee8823e1ddca3e4876b7c9'
      }
    ]
  },
  {
    id: 'offgrid-ai/Qwen-Image-2.1-GGUF',
    // Qwen's research licence (qwen-research): not for commercial use. A marketplace model from
    // Hugging Face, so it can still be a pick; the card says the licence.
    nonCommercial: true,
    quantLabel: 'Full quality',
    sourceModelId: 'Qwen/Qwen-Image-2.1',
    name: 'Qwen-Image 2.1 (Off Grid)',
    kind: 'image',
    tags: ['2026', 'Top quality', 'Image editing'],
    org: 'Off Grid AI',
    description:
      'Full-quality Qwen-Image 2.1 generation and editing with strong text rendering. Converted to GGUF by Off Grid; the Qwen3-VL encoder, vision projector, and VAE are included in the download.',
    minRamGb: 32,
    quant: 'Q8_0',
    releaseDate: '2026-10-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'qwen_image_2.1-base-Q8_0.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'base-q8_0.gguf', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'primary',
        sizeBytes: 7591548960,
        sha256:
          '4d65f4f32e4e41d39e230fe97dbfa655a81393c78ffbfa7adddccc735096e1f8'
      },
      {
        name: 'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'Qwen3VL-8B-Instruct-Q4_K_M.gguf', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'aux',
        sizeBytes: 5027784800,
        sha256:
          '67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2'
      },
      {
        // Not in the Off Grid repo; image editing needs it, so it comes from Qwen's.
        name: 'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'mmproj',
        sizeBytes: 1159029824,
        sha256:
          'ca524100ebf825c9a870db1c580d03879e0da0ab2541697e2458e64891cf9d38'
      },
      {
        name: 'qwen_image_2.1_vae_bf16.safetensors',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'qwen_image_2.1_vae_bf16.safetensors', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'aux',
        sizeBytes: 675509688,
        sha256:
          'bb21f7473051e1ac368515dd3f2e15cd44d7a11748ee8823e1ddca3e4876b7c9'
      }
    ]
  },
  {
    // Light (Q4_K) sibling: about half the generator's memory, for machines with less RAM.
    id: 'offgrid-ai/Qwen-Image-2.1-GGUF-Q4',
    // Qwen's research licence (qwen-research): not for commercial use. A marketplace model from
    // Hugging Face, so it can still be a pick; the card says the licence.
    nonCommercial: true,
    quantOf: 'offgrid-ai/Qwen-Image-2.1-GGUF',
    quantLabel: 'Light',
    sourceModelId: 'Qwen/Qwen-Image-2.1',
    name: 'Qwen-Image 2.1 (Light)',
    kind: 'image',
    tags: ['2026', 'Light', 'Top quality', 'Image editing'],
    org: 'Off Grid AI',
    description:
      'Full-quality Qwen-Image 2.1 generation and editing with strong text rendering. Converted to GGUF by Off Grid; the Qwen3-VL encoder, vision projector, and VAE are included in the download.',
    minRamGb: 24,
    quant: 'Q4_K',
    releaseDate: '2026-10-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'qwen_image_2.1-base-Q4_K.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'base-q4_K.gguf', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'primary',
        sizeBytes: 4050907168,
        sha256:
          '4b42021571f5c4535c95948f3da9714aeee3d40ceae3e7e0bca91babfa354c0b'
      },
      {
        name: 'Qwen3VL-8B-Instruct-Q4_K_M.gguf',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'Qwen3VL-8B-Instruct-Q4_K_M.gguf', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'aux',
        sizeBytes: 5027784800,
        sha256:
          '67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2'
      },
      {
        // Not in the Off Grid repo; image editing needs it, so it comes from Qwen's.
        name: 'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
        url: resolve(
          'Qwen/Qwen3-VL-8B-Instruct-GGUF',
          'mmproj-Qwen3VL-8B-Instruct-F16.gguf',
          'f982a07559d4a2f6c8744d840bf6fccab30eea96'
        ),
        role: 'mmproj',
        sizeBytes: 1159029824,
        sha256:
          'ca524100ebf825c9a870db1c580d03879e0da0ab2541697e2458e64891cf9d38'
      },
      {
        name: 'qwen_image_2.1_vae_bf16.safetensors',
        url: resolve('off-grid-ai/Qwen-Image-2.1-GGUF', 'qwen_image_2.1_vae_bf16.safetensors', 'c194a4dc3b92bab9dd342b282cf4c53218d901af'),
        role: 'aux',
        sizeBytes: 675509688,
        sha256:
          'bb21f7473051e1ac368515dd3f2e15cd44d7a11748ee8823e1ddca3e4876b7c9'
      }
    ]
  },
  // Phone and desktop picks, late Oct 2026 (Artificial Analysis open-weight text-to-image arena,
  // 2026-10-27: FLUX 3 Image Klein 1043, Qwen-Image 2.1 1042, Z-Image Turbo 936). minRamGb is the
  // RAM a device of that class reports (8 GB phones report about 7.4, 12 GB about 11.2): it sets
  // which phones list a build. Desktop fit comes from the download size.
  {
    id: 'leejet/flux-3-image-klein-GGUF',
    quantLabel: 'Full quality',
    sourceModelId: 'black-forest-labs/flux-3-image-klein',
    name: 'FLUX 3 Image Klein',
    kind: 'image',
    tags: ['2026', 'Top quality', 'Image editing'],
    org: 'Black Forest Labs',
    description:
      'The 2026 open model from Black Forest Labs, joint #1 among open-weight models on the Artificial Analysis text-to-image arena. Sharp text, editing with a reference image. FLUX Kommunity licence: free commercial use under $5M yearly revenue. The Qwen3-VL text encoder and VAE are included in the download.',
    minRamGb: 24,
    quant: 'Q8_0',
    releaseDate: '2026-10-13',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'flux3-image-klein-Q8_0.gguf',
        url: resolve('leejet/flux-3-image-klein-GGUF', 'flux3-image-klein-Q8_0.gguf', '1c2ad2f9b9247ccca6506a23bdb033fdb0873321'),
        role: 'primary',
        sizeBytes: 6151716032,
        sha256: '8b71ffd749bcacbd50cc0acca4f2d31a044c94412743e1e780db99bf13f89752'
      },
      {
        name: 'Qwen3VL-4B-Instruct-Q4_K_M.gguf',
        url: resolve('Qwen/Qwen3-VL-4B-Instruct-GGUF', 'Qwen3VL-4B-Instruct-Q4_K_M.gguf', '1cd86afb9a95c410a6038ab3b40d8b578c892266'),
        role: 'aux',
        sizeBytes: 2497281664,
        sha256: '66358cb18bb6b3b1b6675aa412c7a88ef01d228f481184d13668e5201c730a0a'
      },
      {
        name: 'flux2-vae.safetensors',
        url: resolve('Comfy-Org/Flux-2-Klein-4B', 'split_files/vae/flux2-vae.safetensors', '533c4cbc3d3b89af1743d9466c434e89810391c0'),
        role: 'aux',
        sizeBytes: 336211292,
        sha256: '868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3'
      }
    ]
  },
  {
    // Light (Q4_K) sibling: 16 GB computers.
    id: 'leejet/flux-3-image-klein-GGUF-Q4',
    quantOf: 'leejet/flux-3-image-klein-GGUF',
    quantLabel: 'Light',
    sourceModelId: 'black-forest-labs/flux-3-image-klein',
    name: 'FLUX 3 Image Klein (Light)',
    kind: 'image',
    tags: ['2026', 'Light', 'Top quality', 'Image editing'],
    org: 'Black Forest Labs',
    description:
      'The 2026 open model from Black Forest Labs, joint #1 among open-weight models on the Artificial Analysis text-to-image arena. Sharp text, editing with a reference image. FLUX Kommunity licence: free commercial use under $5M yearly revenue. The Qwen3-VL text encoder and VAE are included in the download.',
    minRamGb: 16,
    quant: 'Q4_K',
    releaseDate: '2026-10-13',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'flux3-image-klein-Q4_K.gguf',
        url: resolve('leejet/flux-3-image-klein-GGUF', 'flux3-image-klein-Q4_K.gguf', '1c2ad2f9b9247ccca6506a23bdb033fdb0873321'),
        role: 'primary',
        sizeBytes: 3514023104,
        sha256: '19ddbfbed61da4bb16ebf169aaf48e9e5db43aba557be1ee537e9f00f586092e'
      },
      {
        name: 'Qwen3VL-4B-Instruct-Q4_K_M.gguf',
        url: resolve('Qwen/Qwen3-VL-4B-Instruct-GGUF', 'Qwen3VL-4B-Instruct-Q4_K_M.gguf', '1cd86afb9a95c410a6038ab3b40d8b578c892266'),
        role: 'aux',
        sizeBytes: 2497281664,
        sha256: '66358cb18bb6b3b1b6675aa412c7a88ef01d228f481184d13668e5201c730a0a'
      },
      {
        name: 'flux2-vae.safetensors',
        url: resolve('Comfy-Org/Flux-2-Klein-4B', 'split_files/vae/flux2-vae.safetensors', '533c4cbc3d3b89af1743d9466c434e89810391c0'),
        role: 'aux',
        sizeBytes: 336211292,
        sha256: '868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3'
      }
    ]
  },
  {
    id: 'leejet/FLUX.2-klein-4B-GGUF',
    quantLabel: 'Full quality',
    sourceModelId: 'black-forest-labs/FLUX.2-klein-4B',
    name: 'FLUX.2 klein 4B',
    kind: 'image',
    tags: ['2026', 'Fast', 'Image editing'],
    org: 'Black Forest Labs',
    description:
      'The small FLUX from Black Forest Labs: 4 steps, sharp detail and text, edits with a reference image. Apache-2.0. The Qwen3 text encoder and VAE are included in the download.',
    minRamGb: 11,
    quant: 'Q8_0',
    releaseDate: '2026-01-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'flux-2-klein-4b-Q8_0.gguf',
        url: resolve('leejet/FLUX.2-klein-4B-GGUF', 'flux-2-klein-4b-Q8_0.gguf', '3b1f5a9dc3abb32238b053aeb3d823c30afdacbd'),
        role: 'primary',
        sizeBytes: 4300629440,
        sha256: '0bba6951258ec8f92d51114a8fa13e66828297bfff58a738f52729b3ef66fa28'
      },
      {
        name: 'Qwen3-4B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3-4B-GGUF', 'Qwen3-4B-Q4_K_M.gguf', '22c9fc8a8c7700b76a1789366280a6a5a1ad1120'),
        role: 'aux',
        sizeBytes: 2497281312,
        sha256: 'f6f851777709861056efcdad3af01da38b31223a3ba26e61a4f8bf3a2195813a'
      },
      {
        name: 'flux2-vae.safetensors',
        url: resolve('Comfy-Org/Flux-2-Klein-4B', 'split_files/vae/flux2-vae.safetensors', '533c4cbc3d3b89af1743d9466c434e89810391c0'),
        role: 'aux',
        sizeBytes: 336211292,
        sha256: '868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3'
      }
    ]
  },
  {
    // Light (Q4_0) sibling: the default on 8 GB phones.
    id: 'leejet/FLUX.2-klein-4B-GGUF-Q4',
    quantOf: 'leejet/FLUX.2-klein-4B-GGUF',
    quantLabel: 'Light',
    sourceModelId: 'black-forest-labs/FLUX.2-klein-4B',
    name: 'FLUX.2 klein 4B (Light)',
    kind: 'image',
    tags: ['2026', 'Light', 'Fast', 'Image editing'],
    org: 'Black Forest Labs',
    description:
      'The small FLUX from Black Forest Labs: 4 steps, sharp detail and text, edits with a reference image. Apache-2.0. The Qwen3 text encoder and VAE are included in the download.',
    minRamGb: 7,
    quant: 'Q4_0',
    releaseDate: '2026-01-15',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'flux-2-klein-4b-Q4_0.gguf',
        url: resolve('leejet/FLUX.2-klein-4B-GGUF', 'flux-2-klein-4b-Q4_0.gguf', '3b1f5a9dc3abb32238b053aeb3d823c30afdacbd'),
        role: 'primary',
        sizeBytes: 2460378560,
        sha256: 'd1023499ef3f2f82ff7c50e6778495195c1b6cc34835741778868428111f9ff4'
      },
      {
        name: 'Qwen3-4B-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3-4B-GGUF', 'Qwen3-4B-Q4_K_M.gguf', '22c9fc8a8c7700b76a1789366280a6a5a1ad1120'),
        role: 'aux',
        sizeBytes: 2497281312,
        sha256: 'f6f851777709861056efcdad3af01da38b31223a3ba26e61a4f8bf3a2195813a'
      },
      {
        name: 'flux2-vae.safetensors',
        url: resolve('Comfy-Org/Flux-2-Klein-4B', 'split_files/vae/flux2-vae.safetensors', '533c4cbc3d3b89af1743d9466c434e89810391c0'),
        role: 'aux',
        sizeBytes: 336211292,
        sha256: '868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3'
      }
    ]
  },
  {
    id: 'leejet/Z-Image-Turbo-GGUF',
    quantLabel: 'Full quality',
    sourceModelId: 'Tongyi-MAI/Z-Image-Turbo',
    name: 'Z-Image Turbo (2026)',
    kind: 'image',
    // NOT tagged 'Fast': despite the "Turbo" name this is a FLUX-class diffusion
    // transformer (DiT + Qwen3-4B text encoder + FLUX VAE) — heavy and slow on
    // Apple Silicon via ggml, not a few-step SDXL distill. 'Fast' is reserved for
    // models verified fast on-device (dreamshaper-turbo, realvis-lightning).
    tags: ['Recommended', '2026', 'Top quality'],
    org: 'Alibaba Tongyi',
    description:
      '1024px in 8 steps, strong bilingual text. Apache-2.0. The Qwen3 text encoder and VAE are included in the download.',
    minRamGb: 15,
    quant: 'Q4_K',
    imageModes: ['txt2img'],
    files: [
      {
        name: 'z_image_turbo-Q4_K.gguf',
        url: resolve('leejet/Z-Image-Turbo-GGUF', 'z_image_turbo-Q4_K.gguf', 'c61c0e422dc8b541b7548cf33a4ef8302b0f8085'),
        role: 'primary',
        sizeBytes: 3864250304,
        sha256: '14b375ab4f226bc5378f68f37e899ef3c2242b8541e61e2bc1aff40976086fbd'
      },
      {
        name: 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3-4B-Instruct-2507-GGUF', 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf', 'a06e946bb6b655725eafa393f4a9745d460374c9'),
        role: 'aux',
        sizeBytes: 2497281120,
        sha256: '3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597'
      },
      {
        name: 'ae.safetensors',
        url: resolve('second-state/FLUX.1-schnell-GGUF', 'ae.safetensors', '8c45a2ba25e2d02bd34230989fb54983f39e44ec'),
        role: 'aux',
        sizeBytes: 335304388,
        sha256: 'afc8e28272cd15db3919bacdb6918ce9c1ed22e96cb12c4d5ed0fba823529e38'
      }
    ]
  },
  {
    // Light (Q3_K) sibling: 12 GB phones.
    id: 'leejet/Z-Image-Turbo-GGUF-Q3',
    quantOf: 'leejet/Z-Image-Turbo-GGUF',
    quantLabel: 'Light',
    sourceModelId: 'Tongyi-MAI/Z-Image-Turbo',
    name: 'Z-Image Turbo (Light)',
    kind: 'image',
    tags: ['2026', 'Light'],
    org: 'Alibaba Tongyi',
    description:
      '1024px in 8 steps, strong bilingual text. Apache-2.0. The Qwen3 text encoder and VAE are included in the download.',
    minRamGb: 11,
    quant: 'Q3_K',
    imageModes: ['txt2img'],
    files: [
      {
        name: 'z_image_turbo-Q3_K.gguf',
        url: resolve('leejet/Z-Image-Turbo-GGUF', 'z_image_turbo-Q3_K.gguf', 'c61c0e422dc8b541b7548cf33a4ef8302b0f8085'),
        role: 'primary',
        sizeBytes: 3143559104,
        sha256: '4b44bdaa7814f20d7cf144e3939bd93aa32f50660204dd0c2aea5c5376232980'
      },
      {
        name: 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
        url: resolve('unsloth/Qwen3-4B-Instruct-2507-GGUF', 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf', 'a06e946bb6b655725eafa393f4a9745d460374c9'),
        role: 'aux',
        sizeBytes: 2497281120,
        sha256: '3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597'
      },
      {
        name: 'ae.safetensors',
        url: resolve('second-state/FLUX.1-schnell-GGUF', 'ae.safetensors', '8c45a2ba25e2d02bd34230989fb54983f39e44ec'),
        role: 'aux',
        sizeBytes: 335304388,
        sha256: 'afc8e28272cd15db3919bacdb6918ce9c1ed22e96cb12c4d5ed0fba823529e38'
      }
    ]
  },
  // NOTE: MLX/mflux image models are PARKED (2026-06-23) — the only non-gated
  // on-device MLX LoRA options are too large to ship (Z-Image ~13GB 8-bit / ~33GB
  // bf16; FLUX.1-schnell 4-bit ~10GB). No MLX catalog entry is exposed. The
  // dormant runtime plumbing lives in src/main/mflux.ts (re-enable by repopulating
  // MFLUX_MODELS + restoring an entry here with runtime:'mflux').
  {
    id: 'mzwing/SDXL-Lightning-GGUF',
    // FLUX.2 klein 4B replaces it on every device; an install keeps working.
    supersededBy: 'leejet/FLUX.2-klein-4B-GGUF',
    name: 'SDXL Lightning (4-step)',
    kind: 'image',
    tags: ['Recommended', 'Fast'],
    org: 'ByteDance',
    description:
      'Near-SDXL quality at 1024px in 4 steps (~7× faster). ~4GB model. Best balance — recommended.',
    minRamGb: 8,
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'sdxl_lightning_4step.q8_0.gguf',
        url: resolve(
          'mzwing/SDXL-Lightning-GGUF',
          'sdxl_lightning_4step.q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4098988672
      }
    ]
  },
  {
    id: 'OlegSkutte/sdxl-turbo-GGUF',
    // FLUX.2 klein 4B replaces it on every device; an install keeps working.
    supersededBy: 'leejet/FLUX.2-klein-4B-GGUF',
    name: 'SDXL Turbo (fast drafts)',
    kind: 'image',
    tags: ['Fastest', 'Drafts'],
    org: 'Stability AI',
    description:
      'Distilled SDXL — 1-4 steps, ~10s drafts at 512px. Fastest option; lower fidelity.',
    minRamGb: 8,
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'sd_xl_turbo_1.0.q8_0.gguf',
        url: resolve('OlegSkutte/sdxl-turbo-GGUF', 'sd_xl_turbo_1.0.q8_0.gguf'),
        role: 'primary',
        sizeBytes: 4098988672
      }
    ]
  },
  // SDXL finetunes — Off Grid GGUF builds (q8). The community GGUF quants of these
  // are mis-exported and won't load in sd.cpp, so we converted the official
  // OpenRAIL checkpoints ourselves (off-grid-ai HF org) → correct, ~4GB, on-device.
  {
    id: 'offgrid-ai/realvisxl-v5.0-GGUF',
    quantLabel: 'Full quality',
    name: 'RealVisXL v5.0 (photoreal)',
    kind: 'image',
    tags: ['High quality', 'Photoreal'],
    org: 'RealVis',
    description:
      'Top photorealism SDXL — Off Grid GGUF build of SG161222/RealVisXL_V5.0.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2024-08-05',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'realvisxl-v5.0-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/realvisxl-v5.0-GGUF',
          'realvisxl-v5.0-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4180188864
      }
    ]
  },
  {
    // Light (Q4_K) sibling — ~35% less memory, runs on a 16GB Mac. Tagged 'Light'
    // so the RAM-aware default + "Recommended" badge pick it on <= 16GB machines.
    id: 'offgrid-ai/realvisxl-v5.0-GGUF-Q4',
    quantOf: 'offgrid-ai/realvisxl-v5.0-GGUF',
    quantLabel: 'Light',
    name: 'RealVisXL v5.0 (Light)',
    kind: 'image',
    tags: ['Photoreal', 'Light'],
    org: 'RealVis',
    description:
      'Top photorealism SDXL. Q4 quant: ~35% less memory, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of SG161222/RealVisXL_V5.0.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2024-08-05',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'realvisxl-v5.0-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/realvisxl-v5.0-GGUF',
          'realvisxl-v5.0-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2797755008
      }
    ]
  },
  {
    id: 'offgrid-ai/realvisxl-v5.0-lightning-GGUF',
    quantLabel: 'Full quality',
    name: 'RealVisXL v5.0 Lightning (photoreal)',
    kind: 'image',
    // Full Q8: few-step, but ~4.2GB pegs a 16GB Mac — 'Fast' is reserved for the
    // Light (Q4) sibling that's both few-step AND memory-safe.
    tags: ['Photoreal'],
    org: 'RealVis',
    description:
      'Photoreal SDXL, few-step (fast) — Off Grid GGUF build of SG161222/RealVisXL_V5.0_Lightning.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2024-09-02',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'realvisxl-v5.0-lightning-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/realvisxl-v5.0-lightning-GGUF',
          'realvisxl-v5.0-lightning-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4180188864
      }
    ]
  },
  {
    // Light (Q4_K) sibling — few-step photoreal, ~35% less memory, 16GB-friendly.
    id: 'offgrid-ai/realvisxl-v5.0-lightning-GGUF-Q4',
    quantOf: 'offgrid-ai/realvisxl-v5.0-lightning-GGUF',
    quantLabel: 'Light',
    name: 'RealVisXL v5.0 Lightning (Light)',
    kind: 'image',
    tags: ['Fast', 'Photoreal', 'Light'],
    org: 'RealVis',
    description:
      'Photoreal SDXL, few-step (fast). Q4 quant: ~35% less memory, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of SG161222/RealVisXL_V5.0_Lightning.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2024-09-02',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'realvisxl-v5.0-lightning-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/realvisxl-v5.0-lightning-GGUF',
          'realvisxl-v5.0-lightning-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2797755008
      }
    ]
  },
  {
    id: 'offgrid-ai/dreamshaper-xl-v2-turbo-GGUF',
    quantLabel: 'Full quality',
    name: 'DreamShaper XL v2 Turbo (versatile)',
    kind: 'image',
    // Full Q8: few-step, but ~4.2GB pegs a 16GB Mac — 'Fast' is reserved for the
    // Light (Q4) sibling that's both few-step AND memory-safe.
    tags: ['Versatile'],
    org: 'Lykon',
    description:
      'The all-rounder — photoreal, art, fantasy, 3D. Off Grid GGUF build of Lykon/dreamshaper-xl-v2-turbo. Full Q8 quant (best quality); best on 24GB+ RAM.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2024-02-07',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'dreamshaper-xl-v2-turbo-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/dreamshaper-xl-v2-turbo-GGUF',
          'dreamshaper-xl-v2-turbo-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4180813664
      }
    ]
  },
  {
    // Lighter Q4_K quant of the same distilled turbo model — ~35% less memory
    // (~3.08GB peak vs ~4.7GB), so it runs on a 16GB Mac without pegging unified
    // memory. Same repo, distinct id + filename so download/active-tracking treat
    // it as a separate installable model. Tagged 'Light' → the RAM-aware default +
    // "Recommended" badge pick it on machines with <= 16GB RAM.
    id: 'offgrid-ai/dreamshaper-xl-v2-turbo-GGUF-Q4',
    quantOf: 'offgrid-ai/dreamshaper-xl-v2-turbo-GGUF',
    quantLabel: 'Light',
    name: 'DreamShaper XL v2 Turbo (Light)',
    kind: 'image',
    tags: ['Versatile', 'Fast', 'Light'],
    org: 'Lykon',
    description:
      'The all-rounder — photoreal, art, fantasy, 3D. Q4 quant: ~35% less memory than the full model, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of Lykon/dreamshaper-xl-v2-turbo.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2024-02-07',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'dreamshaper-xl-v2-turbo-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/dreamshaper-xl-v2-turbo-GGUF',
          'dreamshaper-xl-v2-turbo-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2798084896
      }
    ]
  },
  {
    id: 'offgrid-ai/juggernaut-xl-v9-GGUF',
    quantLabel: 'Full quality',
    name: 'Juggernaut XL v9 (photoreal)',
    kind: 'image',
    tags: ['High quality', 'Photoreal'],
    org: 'RunDiffusion',
    description:
      'Versatile photoreal SDXL — cinematic, portraits, landscapes. Off Grid GGUF build of RunDiffusion/Juggernaut-XL-v9.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2024-02-18',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'juggernaut-xl-v9-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/juggernaut-xl-v9-GGUF',
          'juggernaut-xl-v9-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4347454816
      }
    ]
  },
  {
    // Light (Q4_K) sibling — ~35% less memory, 16GB-friendly.
    id: 'offgrid-ai/juggernaut-xl-v9-GGUF-Q4',
    quantOf: 'offgrid-ai/juggernaut-xl-v9-GGUF',
    quantLabel: 'Light',
    name: 'Juggernaut XL v9 (Light)',
    kind: 'image',
    tags: ['Photoreal', 'Light'],
    org: 'RunDiffusion',
    description:
      'Versatile photoreal SDXL. Q4 quant: ~35% less memory, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of RunDiffusion/Juggernaut-XL-v9.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2024-02-18',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'juggernaut-xl-v9-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/juggernaut-xl-v9-GGUF',
          'juggernaut-xl-v9-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2965023776
      }
    ]
  },
  {
    id: 'offgrid-ai/animagine-xl-4.0-GGUF',
    quantLabel: 'Full quality',
    name: 'Animagine XL 4.0 (anime)',
    kind: 'image',
    tags: ['High quality', 'Anime'],
    org: 'Cagliostro',
    description:
      'Leading anime SDXL — strong character knowledge. Off Grid GGUF build of cagliostrolab/animagine-xl-4.0.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2025-01-10',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'animagine-xl-4.0-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/animagine-xl-4.0-GGUF',
          'animagine-xl-4.0-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4180186816
      }
    ]
  },
  {
    // Light (Q4_K) sibling — ~35% less memory, 16GB-friendly.
    id: 'offgrid-ai/animagine-xl-4.0-GGUF-Q4',
    quantOf: 'offgrid-ai/animagine-xl-4.0-GGUF',
    quantLabel: 'Light',
    name: 'Animagine XL 4.0 (Light)',
    kind: 'image',
    tags: ['Anime', 'Light'],
    org: 'Cagliostro',
    description:
      'Leading anime SDXL — strong character knowledge. Q4 quant: ~35% less memory, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of cagliostrolab/animagine-xl-4.0.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2025-01-10',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'animagine-xl-4.0-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/animagine-xl-4.0-GGUF',
          'animagine-xl-4.0-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2797752960
      }
    ]
  },
  {
    id: 'offgrid-ai/illustrious-xl-v2.0-GGUF',
    quantLabel: 'Full quality',
    name: 'Illustrious XL v2.0 (anime)',
    kind: 'image',
    tags: ['High quality', 'Anime'],
    org: 'OnomaAI',
    description:
      'Top anime / illustration SDXL base. Off Grid GGUF build of OnomaAIResearch/Illustrious-XL-v2.0.',
    minRamGb: 8,
    quant: 'Q8_0',
    releaseDate: '2025-04-18',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'illustrious-xl-v2.0-Q8_0.gguf',
        url: resolve(
          'off-grid-ai/illustrious-xl-v2.0-GGUF',
          'illustrious-xl-v2.0-Q8_0.gguf'
        ),
        role: 'primary',
        sizeBytes: 4180186816
      }
    ]
  },
  {
    // Light (Q4_K) sibling — ~35% less memory, 16GB-friendly.
    id: 'offgrid-ai/illustrious-xl-v2.0-GGUF-Q4',
    quantOf: 'offgrid-ai/illustrious-xl-v2.0-GGUF',
    quantLabel: 'Light',
    name: 'Illustrious XL v2.0 (Light)',
    kind: 'image',
    tags: ['Anime', 'Light'],
    org: 'OnomaAI',
    description:
      'Top anime / illustration SDXL base. Q4 quant: ~35% less memory, small quality trade-off. Runs on a 16GB Mac. Off Grid GGUF build of OnomaAIResearch/Illustrious-XL-v2.0.',
    minRamGb: 8,
    quant: 'Q4_K',
    releaseDate: '2025-04-18',
    imageModes: ['txt2img', 'img2img'],
    files: [
      {
        name: 'illustrious-xl-v2.0-Q4_K.gguf',
        url: resolve(
          'off-grid-ai/illustrious-xl-v2.0-GGUF',
          'illustrious-xl-v2.0-Q4_K.gguf'
        ),
        role: 'primary',
        sizeBytes: 2797752960
      }
    ]
  }
]
