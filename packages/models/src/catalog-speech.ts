import { resolveModelFile as resolve } from './catalog-source'
import type { ModelEntry } from './types'

export const SPEECH_MODELS: ModelEntry[] = [
  // --- voice (TTS); open models, ONNX runtime (no Python) ---
  {
    id: 'onnx-community/Kokoro-82M-v1.0-ONNX',
    name: 'Kokoro TTS 82M',
    kind: 'voice',
    org: 'hexgrad',
    description: 'Lightweight, natural text-to-speech (ONNX); great default',
    minRamGb: 3,
    files: [
      {
        name: 'kokoro-82m-v1.0.onnx',
        url: resolve(
          'onnx-community/Kokoro-82M-v1.0-ONNX',
          'onnx/model_quantized.onnx'
        ),
        role: 'primary',
        sizeBytes: 92361116
      }
    ]
  },
  // --- transcription (STT / whisper); all from ggerganov/whisper.cpp (ggml .bin) ---
  {
    id: 'ggerganov/whisper.cpp/tiny',
    name: 'Whisper Tiny',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Fastest transcripts, smallest download. Lowest accuracy.',
    minRamGb: 2,
    files: [
      {
        name: 'ggml-tiny.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-tiny.bin'),
        role: 'primary',
        sizeBytes: 77691713
      }
    ]
  },
  {
    id: 'ggerganov/whisper.cpp/base',
    name: 'Whisper Base',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Good accuracy at good speed, offline. A solid default.',
    minRamGb: 3,
    files: [
      {
        name: 'ggml-base.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-base.bin'),
        role: 'primary',
        sizeBytes: 147951465
      }
    ]
  },
  {
    id: 'ggerganov/whisper.cpp/small',
    name: 'Whisper Small',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Offline speech-to-text (higher accuracy)',
    minRamGb: 4,
    files: [
      {
        name: 'ggml-small.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-small.bin'),
        role: 'primary',
        sizeBytes: 487601967
      }
    ]
  },
  {
    id: 'ggerganov/whisper.cpp/medium',
    name: 'Whisper Medium',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'High accuracy; slower',
    minRamGb: 6,
    files: [
      {
        name: 'ggml-medium.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-medium.bin'),
        role: 'primary',
        sizeBytes: 1533763059
      }
    ]
  },
  {
    id: 'ggerganov/whisper.cpp/large-v3-turbo',
    name: 'Whisper Large v3 Turbo',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Near-best accuracy, much faster. Recommended.',
    minRamGb: 6,
    files: [
      {
        name: 'ggml-large-v3-turbo.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-large-v3-turbo.bin'),
        role: 'primary',
        sizeBytes: 1624555275
      }
    ]
  },
  {
    // Light (q5_0) sibling: the same model at about a third of the download.
    id: 'ggerganov/whisper.cpp/large-v3-turbo-q5_0',
    quantOf: 'ggerganov/whisper.cpp/large-v3-turbo',
    quantLabel: 'Light',
    sourceModelId: 'openai/whisper-large-v3-turbo',
    name: 'Whisper Large v3 Turbo (Light)',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Near-best accuracy, much faster, at about a third of the download.',
    minRamGb: 4,
    files: [
      {
        name: 'ggml-large-v3-turbo-q5_0.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-large-v3-turbo-q5_0.bin'),
        role: 'primary',
        sizeBytes: 574041195,
        sha256: '394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2'
      }
    ]
  },
  {
    id: 'ggerganov/whisper.cpp/large-v3',
    name: 'Whisper Large v3',
    kind: 'transcription',
    org: 'ggerganov',
    description: 'Highest accuracy (large); needs more RAM',
    minRamGb: 8,
    files: [
      {
        name: 'ggml-large-v3.bin',
        url: resolve('ggerganov/whisper.cpp', 'ggml-large-v3.bin'),
        role: 'primary',
        sizeBytes: 3095033483
      }
    ]
  },
  // --- transcription (Parakeet, NVIDIA NeMo): sherpa-onnx offline transducer (ONNX).
  // A model is 4 files (encoder/decoder/joiner/tokens); on-disk names are slug-prefixed
  // so multiple Parakeet models coexist in the flat models dir without colliding. Higher
  // accuracy than whisper; served by the bundled sherpa-onnx CLI (engine: 'parakeet'). ---
  {
    id: 'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8',
    name: 'Parakeet TDT 0.6B v2',
    kind: 'transcription',
    engine: 'parakeet',
    org: 'nvidia',
    description:
      'High-accuracy English STT (int8) - tops the open ASR leaderboard',
    minRamGb: 4,
    tags: ['Accurate', 'English'],
    files: [
      {
        name: 'parakeet-v2.encoder.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8',
          'encoder.int8.onnx'
        ),
        role: 'primary',
        sizeBytes: 652282309
      },
      {
        name: 'parakeet-v2.decoder.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8',
          'decoder.int8.onnx'
        ),
        role: 'aux',
        sizeBytes: 7257753
      },
      {
        name: 'parakeet-v2.joiner.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8',
          'joiner.int8.onnx'
        ),
        role: 'aux',
        sizeBytes: 1739080
      },
      {
        name: 'parakeet-v2.tokens.txt',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8',
          'tokens.txt'
        ),
        role: 'tokenizer',
        sizeBytes: 9384
      }
    ]
  },
  {
    id: 'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8',
    name: 'Parakeet TDT 0.6B v3',
    kind: 'transcription',
    engine: 'parakeet',
    org: 'nvidia',
    description: 'Transcribes 25 European languages, offline.',
    minRamGb: 4,
    isNew: true,
    tags: ['Accurate', 'Multilingual'],
    files: [
      {
        name: 'parakeet-v3.encoder.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8',
          'encoder.int8.onnx'
        ),
        role: 'primary',
        sizeBytes: 652282294
      },
      {
        name: 'parakeet-v3.decoder.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8',
          'decoder.int8.onnx'
        ),
        role: 'aux',
        sizeBytes: 11845274
      },
      {
        name: 'parakeet-v3.joiner.int8.onnx',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8',
          'joiner.int8.onnx'
        ),
        role: 'aux',
        sizeBytes: 6355277
      },
      {
        name: 'parakeet-v3.tokens.txt',
        url: resolve(
          'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8',
          'tokens.txt'
        ),
        role: 'tokenizer',
        sizeBytes: 93939
      }
    ]
  },
  // --- transcription (Qwen3-ASR, Apache-2.0): a GGUF plus its audio projector, run by llama.cpp's
  // mtmd `qwen3a` audio path (llama.cpp b8769+). 1.7B tops the Open ASR Leaderboard (avg WER 5.40);
  // 0.6B is the phone-sized build. 30 languages, detected automatically. Files from ggml-org. ---
  {
    id: 'ggml-org/Qwen3-ASR-1.7B-GGUF',
    sourceModelId: 'Qwen/Qwen3-ASR-1.7B',
    name: 'Qwen3-ASR 1.7B',
    kind: 'transcription',
    engine: 'qwen3-asr',
    org: 'Qwen',
    description: 'Most accurate open transcription. 30 languages, detected for you.',
    params: 1.7,
    quant: 'Q8_0',
    minRamGb: 6,
    minLlamaBuild: 8769,
    releaseDate: '2026-01-28',
    isNew: true,
    tags: ['Accurate', 'Multilingual'],
    files: [
      {
        name: 'Qwen3-ASR-1.7B-Q8_0.gguf',
        url: resolve('ggml-org/Qwen3-ASR-1.7B-GGUF', 'Qwen3-ASR-1.7B-Q8_0.gguf'),
        role: 'primary',
        sizeBytes: 2165035232,
        sha256: 'cd5f5ce9d7c9c03ff47d54d7f2726e63a39e61e3001640c5d08b6e4d3aed1e6d'
      },
      {
        name: 'mmproj-Qwen3-ASR-1.7B-Q8_0.gguf',
        url: resolve('ggml-org/Qwen3-ASR-1.7B-GGUF', 'mmproj-Qwen3-ASR-1.7B-Q8_0.gguf'),
        role: 'mmproj',
        sizeBytes: 355709376,
        sha256: '24eaf9a96fa94fe36ed0c1de68d44cccdb3f2229ee614e5b1b5bab951bc37883'
      }
    ]
  },
  {
    id: 'ggml-org/Qwen3-ASR-0.6B-GGUF',
    sourceModelId: 'Qwen/Qwen3-ASR-0.6B',
    name: 'Qwen3-ASR 0.6B',
    kind: 'transcription',
    engine: 'qwen3-asr',
    org: 'Qwen',
    description: 'Accurate transcription in a phone-sized model. 30 languages, detected for you.',
    params: 0.6,
    quant: 'Q8_0',
    minRamGb: 3,
    minLlamaBuild: 8769,
    releaseDate: '2026-01-28',
    isNew: true,
    tags: ['Accurate', 'Multilingual'],
    files: [
      {
        name: 'Qwen3-ASR-0.6B-Q8_0.gguf',
        url: resolve('ggml-org/Qwen3-ASR-0.6B-GGUF', 'Qwen3-ASR-0.6B-Q8_0.gguf'),
        role: 'primary',
        sizeBytes: 804749536,
        sha256: '05c9e10cecb37f6fc0cac0e786195dba82f12c15021f0b8a09473dbf3b6f090d'
      },
      {
        name: 'mmproj-Qwen3-ASR-0.6B-Q8_0.gguf',
        url: resolve('ggml-org/Qwen3-ASR-0.6B-GGUF', 'mmproj-Qwen3-ASR-0.6B-Q8_0.gguf'),
        role: 'mmproj',
        sizeBytes: 214392544,
        sha256: '3b5e371a03e7d14bc1b5a66f38ff3c5eec3a99b3f96deb72b3814da9adafb16d'
      }
    ]
  }
]
