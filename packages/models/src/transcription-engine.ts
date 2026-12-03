// Where each speech-to-text engine runs. One table for Desktop and Mobile, so a transcription model
// is never offered on a device whose app cannot run it. Pure: no IO.

import type { ModelEntry, TranscriptionEngine } from './types'

export type TranscriptionPlatform = 'macos' | 'windows' | 'linux' | 'ios' | 'android'

/**
 * - whisper: whisper.cpp on Desktop (engine-pins.json) and whisper.rn on phones.
 * - parakeet: the sherpa-onnx CLI Desktop ships (engine-pins.json `sherpa`). Phones ship no
 *   sherpa-onnx runtime.
 * - qwen3-asr: llama.cpp's `qwen3a` audio projector (llama.cpp b8769, PR #19441). Desktop runs it
 *   on its bundled llama-server; phones on llama.rn 0.13.0-rc.7, whose iOS and Android builds both
 *   carry the `qwen3a` graph and audio preprocessor.
 */
export const TRANSCRIPTION_PLATFORM_SUPPORT: Readonly<
  Record<TranscriptionEngine, Readonly<Record<TranscriptionPlatform, boolean>>>
> = Object.freeze({
  whisper: { macos: true, windows: true, linux: true, ios: true, android: true },
  parakeet: { macos: true, windows: true, linux: true, ios: false, android: false },
  'qwen3-asr': { macos: true, windows: true, linux: true, ios: true, android: true }
})

/** The engine a transcription catalog entry runs on. An entry without one is a Whisper model. */
export function transcriptionEngineOf(entry: Pick<ModelEntry, 'engine'> | null | undefined): TranscriptionEngine {
  return entry?.engine ?? 'whisper'
}

/** Map a host's runtime platform name (`process.platform`, `Platform.OS`) to its device class. */
function transcriptionPlatform(platform: string): TranscriptionPlatform | null {
  if (platform === 'darwin' || platform === 'macos') return 'macos'
  if (platform === 'win32' || platform === 'windows') return 'windows'
  if (platform === 'linux' || platform === 'ios' || platform === 'android') return platform
  return null
}

/** Whether a platform may list, download or run models of this transcription engine. */
export function isTranscriptionEngineAvailableOn(engine: TranscriptionEngine, platform: string): boolean {
  const device = transcriptionPlatform(platform)
  return device ? TRANSCRIPTION_PLATFORM_SUPPORT[engine][device] : false
}
