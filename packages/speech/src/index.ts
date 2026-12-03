// @offgrid/speech — public entry
//
// Engine-agnostic speech client for the Off Grid AI local gateway. Two halves:
//   - PURE (targets.ts): air-gap target resolution (dedicated → gateway → none), MIME/filename
//     mapping, and the honest config view. Zero-IO, unit-tested, shared by console + desktop.
//   - I/O (client.ts): an OpenAI-compatible /v1/audio/* client (transcribe + speak) that never
//     throws and never leaves the on-prem network; auth is injected by the host app.
// Plus a selectable, engine-agnostic speech-model CATALOG (catalog.ts) an app renders as a picker.

export {
  RECORDER_MIME_PREFERENCE,
  chooseRecorderMime,
  audioFilename,
  resolveSttTarget,
  resolveTtsTarget,
  audioConfigView,
  type AudioEnv,
  type AudioBackend,
  type ModalityTarget,
  type AudioConfigView,
  type DisplayHostFn,
} from './targets.js';

export {
  createSpeechClient,
  type SpeechClient,
  type SpeechClientOptions,
  type AuthHeadersFn,
  type SpeechFailure,
  type TranscribeResult,
  type SpeakResult,
} from './client.js';

export {
  SPEECH_MODELS,
  defaultStt,
  defaultTts,
  listSpeechModels,
  getSpeechModel,
  defaultVoice,
  KOKORO_LANGUAGES,
  KOKORO_VOICE_CATALOG,
  kokoroVoiceLanguage,
  availableKokoroLanguages,
  runtimeVoiceLanguage,
  speechLanguageLabel,
  runtimeSpeechLanguages,
  runtimeVoicesForLanguage,
  firstRuntimeVoiceForLanguage,
  kokoroVoiceLabel,
  standardKokoroVoices,
  transcriptionLanguages,
  I18N_KEYS,
  type SpeechKind,
  type SpeechModel,
  type SpeechVoice,
  type SpeechLanguage,
  type RuntimeSpeechVoice,
} from './catalog.js';

// Speech follows the app language: dictation and spoken replies default to it until the person picks.
export {
  transcriptionLanguageFor,
  needsMultilingualSpeech,
  whisperModelFor,
  voiceForAppLanguage,
} from './app-language.js';

// Voice turns: when a spoken turn begins and ends.
//
// PURE and platform-free - loudness in, "they stopped talking" out - so mobile and desktop share one
// answer instead of each growing their own. The mode names and their descriptions live here too,
// because three surfaces now render them.
export {
  SpeechEndpointTimer,
  VOICE_TURN_LABELS,
  VOICE_DELAY_LABELS,
  canArmHandsFreeTurn,
  secondsLabel,
  SPEECH_ONSET_LOOKBACK_MS,
  SPEECH_TAIL_HANGOVER_MS,
  DEFAULT_SILENCE_AFTER_SPEECH_MS,
  SILENCE_AFTER_SPEECH_CHOICES_MS,
  DEFAULT_SPEAKER_DRAIN_MS,
  SPEAKER_DRAIN_CHOICES_MS,
  type SpeechEndpointReading,
  type VoiceTurnLog,
  type VoiceTurnMode,
} from './voice-turn';

// Trimming the dead air off the front of a recording. PURE - bytes and numbers in, bytes and numbers
// out - because a recorder that opens before anyone speaks is not a mobile-only idea, and the desktop
// recorder must not grow a second answer to the same problem.
export {
  WAV_HEADER_BYTES,
  WAV_HEADER_SCAN_BYTES,
  readWavFormat,
  bytesPerSecond,
  buildWavHeader,
  planWavTrim,
  joinPcmWavs,
  streamingWavChunk,
  floatPcmWav,
  STREAMING_WAV_DATA_BYTES,
  type WavFormat,
  type WavTrimPlan,
} from './wav-trim';

// A voice session in ONE explicit state. A person's forced stop is distinct from an automatic stop,
// so timers and playback callbacks cannot restart hands-free mode.
export {
  initialVoiceSession,
  nextVoiceSession,
  micShouldBeOpen,
  speechMayPlay,
  EMPTY_TURNS_BEFORE_STOP,
  type VoiceSession,
  type VoiceSessionState,
  type VoiceSessionEvent,
} from './voice-session';

// What a voice says for a piece of text: emoji are not read aloud, and timings follow the spoken words.
export {
  spokenText,
  speechChunks,
  SPEECH_CHUNK_MAX_CHARS,
  FIRST_SPEECH_PASS_MAX_CHARS,
} from './spoken-text';

// Live transcription: words on screen while the person speaks, guesses settling into final text,
// and where to cut the microphone into segments. PURE, so desktop and mobile show the same thing.
export {
  EMPTY_LIVE_TRANSCRIPT,
  cleanLiveText,
  withInterim,
  withFinal,
  settleAll,
  isSettled,
  liveTranscriptParts,
  liveTranscriptText,
  fromRealtimeSlices,
  LiveSegmenter,
  LIVE_SEGMENT_PAUSE_MS,
  LIVE_SEGMENT_MAX_MS,
  LIVE_INTERIM_EVERY_MS,
  LIVE_SEGMENT_LOOKBACK_MS,
  type LiveSegment,
  type LiveTranscript,
  type LiveTranscriptPart,
  type LiveSegmentAction,
} from './live-transcript';
