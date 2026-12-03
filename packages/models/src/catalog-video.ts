import { resolveModelFile as resolve } from "./catalog-source";
import type { ModelEntry } from "./types";
import { VIDEO_WAN22_VAE_FILENAME } from "./video-generation";

/** A complete pack for the bundled stable-diffusion.cpp video engine. */
export const VIDEO_MODELS: ModelEntry[] = [
  {
    // Off Grid AI's builds first. Full quality (Q8); the calibrated Q4 below is the Light sibling.
    id: "off-grid-ai/Wan2.1-T2V-1.3B-GGUF",
    quantLabel: "Full quality",
    sourceModelId: "Wan-AI/Wan2.1-T2V-1.3B",
    name: "Wan 2.1 (1.3B)",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos from a description. Converted to GGUF by Off Grid AI; the text encoder and VAE are included in the download.",
    minRamGb: 16,
    quant: "Q8_0",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips"],
    files: [
      {
        name: "Wan2.1-T2V-1.3B-Q8_0.gguf",
        url: resolve("off-grid-ai/Wan2.1-T2V-1.3B-GGUF", "Wan2.1-T2V-1.3B-Q8_0.gguf"),
        sizeBytes: 1519435360,
        sha256: "de0eb6b6b75abe801b59d7b2004ecc0ca424d4ed0eeb9eed34f0d8aaf321f888",
        role: "primary",
      },
      {
        name: "wan_2.1_vae.safetensors",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "wan_2.1_vae.safetensors"),
        sizeBytes: 253815318,
        sha256: "2fc39d31359a4b0a64f55876d8ff7fa8d780956ae2cb13463b0223e15148976b",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "umt5-xxl-encoder-Q4_K_M.gguf"),
        sizeBytes: 3655145312,
        sha256: "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40",
        role: "aux",
      },
      {
        // The tiny decoder (madebyollin/taehv, MIT): frames in seconds instead of minutes.
        name: "taew2_1.safetensors",
        url: "https://huggingface.co/OzzyGT/taew2_1/resolve/main/taew2_1.safetensors",
        sizeBytes: 22642902,
        sha256: "04766eac0221b5390b985ae3fdcca652cbb4b1e8b82b28ea7ff89dfad1b1a93f",
        role: "aux",
      },
    ],
  },
  {
    // Light: the calibrated Q4 (same size as the plain Q4, closer to full quality in our benchmarks).
    id: "off-grid-ai/Wan2.1-T2V-1.3B-GGUF-Q4",
    quantOf: "off-grid-ai/Wan2.1-T2V-1.3B-GGUF",
    quantLabel: "Light",
    sourceModelId: "Wan-AI/Wan2.1-T2V-1.3B",
    name: "Wan 2.1 (1.3B), Light",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos from a description. Converted to GGUF by Off Grid AI; the text encoder and VAE are included in the download.",
    minRamGb: 16,
    quant: "Q4_K",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips", "Light"],
    files: [
      {
        name: "Wan2.1-T2V-1.3B-calibrated-Q4_K_S.gguf",
        url: resolve("off-grid-ai/Wan2.1-T2V-1.3B-GGUF", "Wan2.1-T2V-1.3B-calibrated-Q4_K_S.gguf"),
        sizeBytes: 816061024,
        sha256: "82788a4a3ce6e206edd3e8e5fe512b2a75344a3d272d80f07cd4e48b60b7aaf7",
        role: "primary",
      },
      {
        name: "wan_2.1_vae.safetensors",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "wan_2.1_vae.safetensors"),
        sizeBytes: 253815318,
        sha256: "2fc39d31359a4b0a64f55876d8ff7fa8d780956ae2cb13463b0223e15148976b",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "umt5-xxl-encoder-Q4_K_M.gguf"),
        sizeBytes: 3655145312,
        sha256: "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40",
        role: "aux",
      },
      {
        // The tiny decoder (madebyollin/taehv, MIT): frames in seconds instead of minutes.
        name: "taew2_1.safetensors",
        url: "https://huggingface.co/OzzyGT/taew2_1/resolve/main/taew2_1.safetensors",
        sizeBytes: 22642902,
        sha256: "04766eac0221b5390b985ae3fdcca652cbb4b1e8b82b28ea7ff89dfad1b1a93f",
        role: "aux",
      },
    ],
  },
  {
    // Turbo: Wan 2.2 TI2V 5B distilled to 8 steps at CFG 1 (hum-ma/Wan2.2-TI2V-5B-Turbo-GGUF,
    // Apache-2.0). About 96 s end to end at 480x832 on an M2 Mac with the tiny decoder
    // (jc-builds/Wan2.2-TI2V-5B-Turbo-iOS); the 20-step model took about 25 minutes there.
    id: "hum-ma/Wan2.2-TI2V-5B-Turbo-GGUF",
    sourceModelId: "Wan-AI/Wan2.2-TI2V-5B",
    name: "Wan 2.2 (5B), Turbo",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos with Wan 2.2 in about a minute and a half, from a description or a photo. The text encoder, VAE and tiny decoder are included in the download.",
    // Runs on an iPhone 17 Pro Max (12 GB) in the published iOS build (jc-builds/Wan2.2-TI2V-5B-Turbo-iOS).
    minRamGb: 12,
    quant: "Q4_K",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips", "Fast"],
    files: [
      {
        name: "Wan2_2-TI2V-5B-Turbo-Q4_K_S.gguf",
        url: "https://huggingface.co/hum-ma/Wan2.2-TI2V-5B-Turbo-GGUF/resolve/main/Wan2_2-TI2V-5B-Turbo-Q4_K_S.gguf",
        sizeBytes: 3121191648,
        sha256: "fa881481cd7baa116adfdbceb3c6179165d6e26194199f0e22bc36e95fe4510d",
        role: "primary",
      },
      {
        name: VIDEO_WAN22_VAE_FILENAME,
        url: resolve("off-grid-ai/Wan2.2-TI2V-5B-GGUF", VIDEO_WAN22_VAE_FILENAME),
        sizeBytes: 1409400960,
        sha256: "e40321bd36b9709991dae2530eb4ac303dd168276980d3e9bc4b6e2b75fed156",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "umt5-xxl-encoder-Q4_K_M.gguf"),
        sizeBytes: 3655145312,
        sha256: "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40",
        role: "aux",
      },
      {
        name: "taew2_2.safetensors",
        url: "https://huggingface.co/jc-builds/Wan2.2-TI2V-5B-Turbo-iOS/resolve/main/taew2_2.safetensors",
        sizeBytes: 22848048,
        sha256: "b84609b2a133d48434bd9636bfcb44bf05168dc436e2d3cecf26256faa1f5325",
        role: "aux",
      },
    ],
  },
  {
    // Full quality (Q8).
    id: "off-grid-ai/Wan2.2-TI2V-5B-GGUF",
    quantLabel: "Full quality",
    sourceModelId: "Wan-AI/Wan2.2-TI2V-5B",
    name: "Wan 2.2 (5B)",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos with Wan 2.2, from a description or a photo. Converted to GGUF by Off Grid AI; the text encoder and VAE are included in the download.",
    minRamGb: 24,
    quant: "Q8_0",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips"],
    files: [
      {
        name: "Wan2.2-TI2V-5B-Q8_0.gguf",
        url: resolve("off-grid-ai/Wan2.2-TI2V-5B-GGUF", "Wan2.2-TI2V-5B-Q8_0.gguf"),
        sizeBytes: 5344405728,
        sha256: "050819a3bf10a2cd63aee5791050ed95adffedac99a103a25801b9be00f50455",
        role: "primary",
      },
      {
        name: VIDEO_WAN22_VAE_FILENAME,
        url: resolve("off-grid-ai/Wan2.2-TI2V-5B-GGUF", VIDEO_WAN22_VAE_FILENAME),
        sizeBytes: 1409400960,
        sha256: "e40321bd36b9709991dae2530eb4ac303dd168276980d3e9bc4b6e2b75fed156",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "umt5-xxl-encoder-Q4_K_M.gguf"),
        sizeBytes: 3655145312,
        sha256: "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40",
        role: "aux",
      },
      {
        // The tiny decoder (madebyollin/taehv, Apache-2.0 build): frames in seconds instead of minutes.
        name: "taew2_2.safetensors",
        url: "https://huggingface.co/jc-builds/Wan2.2-TI2V-5B-Turbo-iOS/resolve/main/taew2_2.safetensors",
        sizeBytes: 22848048,
        sha256: "b84609b2a133d48434bd9636bfcb44bf05168dc436e2d3cecf26256faa1f5325",
        role: "aux",
      },
    ],
  },
  {
    // Light (Q4): about half the generator memory.
    id: "off-grid-ai/Wan2.2-TI2V-5B-GGUF-Q4",
    quantOf: "off-grid-ai/Wan2.2-TI2V-5B-GGUF",
    quantLabel: "Light",
    sourceModelId: "Wan-AI/Wan2.2-TI2V-5B",
    name: "Wan 2.2 (5B), Light",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos with Wan 2.2, from a description or a photo. Converted to GGUF by Off Grid AI; the text encoder and VAE are included in the download.",
    minRamGb: 24,
    quant: "Q4_K",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips", "Light"],
    files: [
      {
        name: "Wan2.2-TI2V-5B-Q4_K_S.gguf",
        url: resolve("off-grid-ai/Wan2.2-TI2V-5B-GGUF", "Wan2.2-TI2V-5B-Q4_K_S.gguf"),
        sizeBytes: 2861621472,
        sha256: "2221abe02e0f9024181aafebd92944cd999518955a0ae7706650fbc0941a14c2",
        role: "primary",
      },
      {
        name: VIDEO_WAN22_VAE_FILENAME,
        url: resolve("off-grid-ai/Wan2.2-TI2V-5B-GGUF", VIDEO_WAN22_VAE_FILENAME),
        sizeBytes: 1409400960,
        sha256: "e40321bd36b9709991dae2530eb4ac303dd168276980d3e9bc4b6e2b75fed156",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "umt5-xxl-encoder-Q4_K_M.gguf"),
        sizeBytes: 3655145312,
        sha256: "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40",
        role: "aux",
      },
      {
        // The tiny decoder (madebyollin/taehv, Apache-2.0 build): frames in seconds instead of minutes.
        name: "taew2_2.safetensors",
        url: "https://huggingface.co/jc-builds/Wan2.2-TI2V-5B-Turbo-iOS/resolve/main/taew2_2.safetensors",
        sizeBytes: 22848048,
        sha256: "b84609b2a133d48434bd9636bfcb44bf05168dc436e2d3cecf26256faa1f5325",
        role: "aux",
      },
    ],
  },
  {
    // Full quality (Q8).
    id: "off-grid-ai/LingBot-Video-Dense-1.3B-GGUF",
    quantLabel: "Full quality",
    sourceModelId: "robbyant/lingbot-video-dense-1.3b",
    name: "LingBot Video (1.3B)",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos from a description. Converted to GGUF by Off Grid AI; the Qwen3-VL text encoder and VAE are included in the download.",
    minRamGb: 16,
    quant: "Q8_0",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips"],
    files: [
      {
        name: "LingBot-Video-Dense-1.3B-Q8_0.gguf",
        url: resolve("off-grid-ai/LingBot-Video-Dense-1.3B-GGUF", "LingBot-Video-Dense-1.3B-Q8_0.gguf"),
        sizeBytes: 1451852448,
        sha256: "05036765fb09e68094387b87ba896be96f0cf6e04b646f44197706eb4d01794b",
        role: "primary",
      },
      {
        name: "Qwen3VL-4B-Instruct-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "Qwen3VL-4B-Instruct-Q4_K_M.gguf"),
        sizeBytes: 2497281664,
        sha256: "66358cb18bb6b3b1b6675aa412c7a88ef01d228f481184d13668e5201c730a0a",
        role: "aux",
      },
      {
        name: "wan_2.1_vae.safetensors",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "wan_2.1_vae.safetensors"),
        sizeBytes: 253815318,
        sha256: "2fc39d31359a4b0a64f55876d8ff7fa8d780956ae2cb13463b0223e15148976b",
        role: "aux",
      },
    ],
  },
  {
    // Light (Q4).
    id: "off-grid-ai/LingBot-Video-Dense-1.3B-GGUF-Q4",
    quantOf: "off-grid-ai/LingBot-Video-Dense-1.3B-GGUF",
    quantLabel: "Light",
    sourceModelId: "robbyant/lingbot-video-dense-1.3b",
    name: "LingBot Video (1.3B), Light",
    kind: "video",
    org: "Off Grid AI",
    description:
      "Create short, silent videos from a description. Converted to GGUF by Off Grid AI; the Qwen3-VL text encoder and VAE are included in the download.",
    minRamGb: 16,
    quant: "Q4_K",
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips", "Light"],
    files: [
      {
        name: "LingBot-Video-Dense-1.3B-Q4_K_S.gguf",
        url: resolve("off-grid-ai/LingBot-Video-Dense-1.3B-GGUF", "LingBot-Video-Dense-1.3B-Q4_K_S.gguf"),
        sizeBytes: 778380448,
        sha256: "6f0a19c9c3872fccc6e58fe2587c4674e9e018b231c79850729ae9ceb05cdeeb",
        role: "primary",
      },
      {
        name: "Qwen3VL-4B-Instruct-Q4_K_M.gguf",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "Qwen3VL-4B-Instruct-Q4_K_M.gguf"),
        sizeBytes: 2497281664,
        sha256: "66358cb18bb6b3b1b6675aa412c7a88ef01d228f481184d13668e5201c730a0a",
        role: "aux",
      },
      {
        name: "wan_2.1_vae.safetensors",
        url: resolve("off-grid-ai/Video-Companions-GGUF", "wan_2.1_vae.safetensors"),
        sizeBytes: 253815318,
        sha256: "2fc39d31359a4b0a64f55876d8ff7fa8d780956ae2cb13463b0223e15148976b",
        role: "aux",
      },
    ],
  },
  // The same models from other sources, after Off Grid AI's own builds.
  {
    id: "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
    sourceModelId: "Wan-AI/Wan2.1-T2V-1.3B",
    name: "Wan 2.1 (1.3B), FP16",
    kind: "video",
    org: "Wan AI",
    description:
      "Create short, silent videos from a description. Everything needed is included.",
    minRamGb: 16,
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips"],
    files: [
      {
        name: "wan2.1_t2v_1.3B_fp16.safetensors",
        url: resolve(
          "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
          "split_files/diffusion_models/wan2.1_t2v_1.3B_fp16.safetensors",
        ),
        sizeBytes: 2838303560,
        role: "primary",
      },
      {
        name: "wan_2.1_vae.safetensors",
        url: resolve(
          "Comfy-Org/Wan_2.1_ComfyUI_repackaged",
          "split_files/vae/wan_2.1_vae.safetensors",
        ),
        sizeBytes: 253815318,
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve(
          "city96/umt5-xxl-encoder-gguf",
          "umt5-xxl-encoder-Q4_K_M.gguf",
        ),
        sizeBytes: 3655145312,
        role: "aux",
      },
    ],
  },
  {
    id: "QuantStack/Wan2.2-TI2V-5B-GGUF",
    sourceModelId: "Wan-AI/Wan2.2-TI2V-5B",
    name: "Wan 2.2 (5B), Q5_K_M",
    kind: "video",
    org: "Wan AI",
    description:
      "Create short, silent videos with Wan 2.2. Everything needed is included.",
    minRamGb: 24,
    videoModes: ["text-to-video"],
    tags: ["Text to video", "Short clips"],
    files: [
      {
        name: "Wan2.2-TI2V-5B-Q5_K_M.gguf",
        url: resolve(
          "QuantStack/Wan2.2-TI2V-5B-GGUF",
          "Wan2.2-TI2V-5B-Q5_K_M.gguf",
        ),
        sizeBytes: 3810603360,
        sha256:
          "4424633a876511b9be58a41119f7c9d762ea92b3cb74649cdb43cac850e42dba",
        role: "primary",
      },
      {
        name: VIDEO_WAN22_VAE_FILENAME,
        url: resolve(
          "Comfy-Org/Wan_2.2_ComfyUI_Repackaged",
          `split_files/vae/${VIDEO_WAN22_VAE_FILENAME}`,
        ),
        sizeBytes: 1409400960,
        sha256:
          "e40321bd36b9709991dae2530eb4ac303dd168276980d3e9bc4b6e2b75fed156",
        role: "aux",
      },
      {
        name: "umt5-xxl-encoder-Q4_K_M.gguf",
        url: resolve(
          "city96/umt5-xxl-encoder-gguf",
          "umt5-xxl-encoder-Q4_K_M.gguf",
        ),
        sizeBytes: 3655145312,
        role: "aux",
      },
    ],
  },
  {
    id: "unsloth/LTX-2.3-GGUF",
    sourceModelId: "Lightricks/LTX-2.3",
    name: "LTX-2.3 (22B)",
    org: "Lightricks",
    minRamGb: 32,
    files: [
      {
        name: "ltx-2.3-22b-dev-Q4_K_M.gguf",
        url: "https://huggingface.co/unsloth/LTX-2.3-GGUF/resolve/main/ltx-2.3-22b-dev-Q4_K_M.gguf",
        sizeBytes: 14326856736,
        sha256:
          "e053e3d7827f3a69ecd00e55395d3a8f8616ab10d3a394e8d2b65ae204d490e0",
        role: "primary",
      },
      {
        name: "ltx-2.3-22b-dev_video_vae.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.3-GGUF/resolve/main/vae/ltx-2.3-22b-dev_video_vae.safetensors",
        sizeBytes: 1452256522,
        sha256:
          "8732bb70cf4343541815f45c9f90f5ff0519d679bd63483afc27bf79a08d3f4e",
        role: "aux",
      },
      {
        name: "ltx-2.3-22b-dev_audio_vae.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.3-GGUF/resolve/main/vae/ltx-2.3-22b-dev_audio_vae.safetensors",
        sizeBytes: 364853140,
        sha256:
          "d7711812d9387ce940c2cd5d65a4f5a1e57bf6087cf618d89b56dd3c722c4dea",
        role: "aux",
      },
      {
        name: "ltx-2.3-22b-dev_embeddings_connectors.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.3-GGUF/resolve/main/text_encoders/ltx-2.3-22b-dev_embeddings_connectors.safetensors",
        sizeBytes: 2312144712,
        sha256:
          "a5c5148788d8d9d5d1e650e4cbf3502a46a2f7f975ce70c59082732c8905a8ae",
        role: "aux",
      },
      {
        name: "gemma-3-12b-it-Q4_K_M.gguf",
        url: "https://huggingface.co/unsloth/gemma-3-12b-it-GGUF/resolve/main/gemma-3-12b-it-Q4_K_M.gguf",
        sizeBytes: 7300778336,
        sha256:
          "15b8fd9d8672cd4240c178c217ca781409291f34e353d2e913b29c7602ceb3ff",
        role: "aux",
      },
    ],
    kind: "video",
    videoModes: ["text-to-video"],
    description:
      "Create silent videos from a description. All required files are included.",
    tags: ["Text to video"],
  },
  {
    id: "vantagewithai/LTX-2.5-GGUF",
    sourceModelId: "Lightricks/LTX-2.5",
    name: "LTX-2.5 (22B)",
    org: "Lightricks",
    minRamGb: 64,
    files: [
      {
        name: "ltx-2.5-22b-dev-transformer-Q4_K_M.gguf",
        url: "https://huggingface.co/vantagewithai/LTX-2.5-GGUF/resolve/main/dev/ltx-2.5-22b-dev-transformer-Q4_K_M.gguf",
        sizeBytes: 15687639424,
        sha256:
          "41546ab47a8ad033b99875207cf386b062732d95fca0b4c9e124b14d4baaa378",
        role: "primary",
      },
      {
        name: "ltx-2.5-video-vae-conv-bf16.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.5-GGUF/resolve/main/vae/ltx-2.5-video-vae-conv-bf16.safetensors",
        sizeBytes: 1452269922,
        sha256:
          "685b06ee3d9b2039647698fc4ea33175112462fc374e2777312c907897dfce8d",
        role: "aux",
      },
      {
        name: "ltx-2.5-audio-vae-bf16.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.5-GGUF/resolve/main/vae/ltx-2.5-audio-vae-bf16.safetensors",
        sizeBytes: 364866540,
        sha256:
          "c52733d37f6a7fb7949c3dc0fb468c6cb2169e4d836983a73babb9f0d54837a5",
        role: "aux",
      },
      {
        name: "gemma4-12b-with-proj-ltx-2.5-bf16.safetensors",
        url: "https://huggingface.co/unsloth/LTX-2.5-GGUF/resolve/main/text_encoders/gemma4-12b-with-proj-ltx-2.5-bf16.safetensors",
        sizeBytes: 26263858182,
        sha256:
          "ef7243612fdae7a75cb4d5cee9433e81380675fb6c213bd98ae74a9cd16561d1",
        role: "aux",
      },
    ],
    kind: "video",
    videoModes: ["text-to-video"],
    description:
      "Create silent videos from a description. All required files are included.",
    tags: ["Text to video"],
  },
  {
    id: "Comfy-Org/HunyuanVideo_1.5_repackaged",
    sourceModelId: "tencent/HunyuanVideo-1.5",
    name: "HunyuanVideo 1.5",
    org: "Tencent",
    minRamGb: 32,
    files: [
      {
        name: "hunyuanvideo1.5_480p_t2v_fp16.safetensors",
        url: "https://huggingface.co/Comfy-Org/HunyuanVideo_1.5_repackaged/resolve/main/split_files/diffusion_models/hunyuanvideo1.5_480p_t2v_fp16.safetensors",
        sizeBytes: 16653368128,
        sha256:
          "6889f79cf053812e22afa8095cec77c4ad913b43f112dd10a425845f44e3234b",
        role: "primary",
      },
      {
        name: "hunyuanvideo15_vae_fp16.safetensors",
        url: "https://huggingface.co/Comfy-Org/HunyuanVideo_1.5_repackaged/resolve/main/split_files/vae/hunyuanvideo15_vae_fp16.safetensors",
        sizeBytes: 2521292758,
        sha256:
          "e7c3091949c27e2d55ae6d5df917b99dadfebbf308e5a50d0ade0d16c90297ae",
        role: "aux",
      },
      {
        name: "byt5_small_glyphxl_fp16.safetensors",
        url: "https://huggingface.co/Comfy-Org/HunyuanVideo_1.5_repackaged/resolve/main/split_files/text_encoders/byt5_small_glyphxl_fp16.safetensors",
        sizeBytes: 438643184,
        sha256:
          "516910bb4c9b225370290e40585d1b0e6c8cd3583690f7eec2f7fb593990fb48",
        role: "aux",
      },
      {
        name: "Qwen2.5-VL-7B-Instruct.Q4_K_M.gguf",
        url: "https://huggingface.co/mradermacher/Qwen2.5-VL-7B-Instruct-GGUF/resolve/main/Qwen2.5-VL-7B-Instruct.Q4_K_M.gguf",
        sizeBytes: 4683072512,
        sha256:
          "0f00a930ba3108b6861ddadf74d8ebbd82e257c63eba728e62c3e8970f5eed94",
        role: "aux",
      },
    ],
    kind: "video",
    videoModes: ["text-to-video"],
    description:
      "Create silent videos from a description. All required files are included.",
    tags: ["Text to video"],
  },
];
