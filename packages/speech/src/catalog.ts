// @offgrid/speech — speech-model catalog.
//
// Static, engine-agnostic DATA describing the STT + TTS models the on-prem gateway can be
// configured to serve. This lets an app render an engine/voice PICKER without hardcoding a single
// model: the catalog is the menu, and the live gateway config decides which entries are actually
// serveable (a model not live on the gateway simply isn't selectable / degrades to the default).
//
// HONESTY: `label` and `notes` are what an operator SEES — they describe the model by its user-
// facing characteristics (natural/fast/light/accurate), never leaking an OSS-internal engine name.
// `id` is the technical model id passed to the gateway (that CAN be technical), and `engine` is an
// internal field for our own diagnostics — apps must not surface `engine` verbatim in user copy.

export type SpeechKind = 'stt' | 'tts';

export interface SpeechVoice {
  /** Voice id sent to the TTS endpoint. */
  id: string;
  /** Operator-facing voice name. */
  label: string;
  /** BCP-47 language tag derived from the runtime voice id. */
  language?: string;
}

export interface SpeechLanguage {
  code: string;
  label: string;
}

export interface RuntimeSpeechVoice {
  id: string;
  label?: string;
  /** Prefer runtime metadata. Kokoro id parsing is only a compatibility fallback. */
  language?: string;
  languageLabel?: string;
}

export const KOKORO_LANGUAGES: readonly SpeechLanguage[] = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'it', label: 'Italian' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Mandarin' },
  { code: 'pl', label: 'Polish' },
  { code: 'de', label: 'German' },
] as const;

/**
 * The cross-platform Kokoro voice menu. Apps may show only entries their live
 * runtime serves, but IDs, names, order and language labels always come from here.
 */
export const KOKORO_VOICE_CATALOG: readonly SpeechVoice[] = [
  { id: 'af_heart', label: 'Heart', language: 'en-US' },
  { id: 'af_river', label: 'River', language: 'en-US' },
  { id: 'af_sarah', label: 'Sarah', language: 'en-US' },
  { id: 'am_adam', label: 'Adam', language: 'en-US' },
  { id: 'am_michael', label: 'Michael', language: 'en-US' },
  { id: 'am_santa', label: 'Santa', language: 'en-US' },
  { id: 'bf_emma', label: 'Emma', language: 'en-GB' },
  { id: 'bm_daniel', label: 'Daniel', language: 'en-GB' },
  { id: 'ff_siwis', label: 'Siwis', language: 'fr' },
  { id: 'ef_dora', label: 'Dora', language: 'es' },
  { id: 'em_alex', label: 'Alex', language: 'es' },
  { id: 'if_sara', label: 'Sara', language: 'it' },
  { id: 'im_nicola', label: 'Nicola', language: 'it' },
  { id: 'pf_dora', label: 'Dora', language: 'pt' },
  { id: 'pm_santa', label: 'Santa', language: 'pt' },
  { id: 'hf_alpha', label: 'Alpha', language: 'hi' },
  { id: 'hm_omega', label: 'Omega', language: 'hi' },
  { id: 'hm_psi', label: 'Psi', language: 'hi' },
  { id: 'pm_mateusz', label: 'Mateusz', language: 'pl' },
  { id: 'df_anna', label: 'Anna', language: 'de' },
] as const;

const KOKORO_LANGUAGE_BY_PREFIX: Readonly<Record<string, string>> = {
  a: 'en-US',
  b: 'en-GB',
  e: 'es',
  f: 'fr',
  h: 'hi',
  i: 'it',
  j: 'ja',
  p: 'pt',
  z: 'zh',
  d: 'de',
};

/** Resolve the language encoded by a Kokoro voice id such as `af_heart`. */
export function kokoroVoiceLanguage(voiceId: string): SpeechLanguage | undefined {
  const normalized = voiceId.trim().toLowerCase();
  const catalogVoice = KOKORO_VOICE_CATALOG.find((voice) => voice.id === normalized);
  const code = catalogVoice?.language ?? KOKORO_LANGUAGE_BY_PREFIX[normalized.charAt(0)];
  return KOKORO_LANGUAGES.find((language) => language.code === code);
}

/** Return only the languages that the live runtime's voice list can synthesize. */
export function availableKokoroLanguages(voiceIds: readonly string[]): SpeechLanguage[] {
  const available = new Set(voiceIds.map((id) => kokoroVoiceLanguage(id)?.code).filter(Boolean));
  return KOKORO_LANGUAGES.filter((language) => available.has(language.code));
}

/**
 * Customer-facing language name for a runtime capability.
 *
 * Known product names stay stable. A newer runtime can add a BCP-47 language before the app is
 * updated, so use the platform language-name database instead of hiding that capability or showing
 * only a technical code.
 */
export function speechLanguageLabel(code: string, runtimeLabel?: string): string {
  if (runtimeLabel?.trim()) return runtimeLabel.trim();
  const known = KOKORO_LANGUAGES.find((language) => language.code === code)?.label;
  if (known) return known;
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Resolve a runtime voice language without making either app own Kokoro rules. */
export function runtimeVoiceLanguage(voice: RuntimeSpeechVoice): SpeechLanguage | undefined {
  const code = voice.language ?? kokoroVoiceLanguage(voice.id)?.code;
  return code ? { code, label: speechLanguageLabel(code, voice.languageLabel) } : undefined;
}

/** Derive the selector from the active runtime. Unknown future languages remain visible. */
export function runtimeSpeechLanguages(
  voices: readonly RuntimeSpeechVoice[],
): SpeechLanguage[] {
  const languages = new Map<string, SpeechLanguage>();
  for (const voice of voices) {
    const language = runtimeVoiceLanguage(voice);
    if (language && !languages.has(language.code)) languages.set(language.code, language);
  }
  return Array.from(languages.values());
}

export function runtimeVoicesForLanguage<T extends RuntimeSpeechVoice>(
  voices: readonly T[],
  language: string,
): T[] {
  return voices.filter((voice) => runtimeVoiceLanguage(voice)?.code === language);
}

export function firstRuntimeVoiceForLanguage<T extends RuntimeSpeechVoice>(
  voices: readonly T[],
  language: string,
): T | undefined {
  return voices.find((voice) => runtimeVoiceLanguage(voice)?.code === language);
}

/** Stable customer-facing fallback name when a runtime supplies only a technical voice id. */
export function kokoroVoiceLabel(voiceId: string): string {
  const catalogVoice = KOKORO_VOICE_CATALOG.find(
    (voice) => voice.id === voiceId.trim().toLowerCase(),
  );
  if (catalogVoice) return catalogVoice.label;
  const name = voiceId.split('_').slice(1).join(' ').trim();
  return name ? name.replace(/\b\w/g, (letter) => letter.toUpperCase()) : voiceId;
}

/** Keep the shared voice order while excluding voices a runtime does not provide. */
export function standardKokoroVoices(voiceIds: readonly string[]): SpeechVoice[] {
  const live = new Set(voiceIds.map((voiceId) => voiceId.trim().toLowerCase()));
  return KOKORO_VOICE_CATALOG.filter((voice) => live.has(voice.id));
}

const WHISPER_LANGUAGES: readonly SpeechLanguage[] = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'it', label: 'Italian' },
  { code: 'es', label: 'Spanish' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Mandarin' },
  { code: 'hi', label: 'Hindi' },
  { code: 'pt', label: 'Portuguese' },
] as const;

/**
 * Qwen3-ASR's 30 languages (Qwen/Qwen3-ASR-1.7B model card), detected automatically. Each label is
 * the language name the model itself writes before its transcript (`language English<asr_text>`),
 * so a pinned language can be passed to it by that name.
 */
const QWEN3_ASR_LANGUAGES: readonly SpeechLanguage[] = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: 'Chinese' },
  { code: 'yue', label: 'Cantonese' },
  { code: 'ar', label: 'Arabic' },
  { code: 'de', label: 'German' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'id', label: 'Indonesian' },
  { code: 'it', label: 'Italian' },
  { code: 'ko', label: 'Korean' },
  { code: 'ru', label: 'Russian' },
  { code: 'th', label: 'Thai' },
  { code: 'vi', label: 'Vietnamese' },
  { code: 'ja', label: 'Japanese' },
  { code: 'tr', label: 'Turkish' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ms', label: 'Malay' },
  { code: 'nl', label: 'Dutch' },
  { code: 'sv', label: 'Swedish' },
  { code: 'da', label: 'Danish' },
  { code: 'fi', label: 'Finnish' },
  { code: 'pl', label: 'Polish' },
  { code: 'cs', label: 'Czech' },
  { code: 'fil', label: 'Filipino' },
  { code: 'fa', label: 'Persian' },
  { code: 'el', label: 'Greek' },
  { code: 'hu', label: 'Hungarian' },
  { code: 'mk', label: 'Macedonian' },
  { code: 'ro', label: 'Romanian' },
] as const;

/** Languages that the active transcription engine/model can accept as a hint. */
export function transcriptionLanguages(
  engine: string,
  modelId?: string | null,
): readonly SpeechLanguage[] {
  const identity = (modelId ?? '').toLowerCase();
  if (engine === 'parakeet' || /(?:^|[._-])en(?:[._-]|$)|english/.test(identity)) {
    return [{ code: 'en', label: 'English' }];
  }
  if (engine === 'qwen3-asr') return QWEN3_ASR_LANGUAGES;
  return WHISPER_LANGUAGES;
}

export interface SpeechModel {
  /** Technical model id passed to the gateway's /v1/audio/* `model` field. May be technical. */
  id: string;
  kind: SpeechKind;
  /** Operator-facing name (no OSS-internal engine leak). */
  label: string;
  /** INTERNAL engine tag for our diagnostics — do NOT render verbatim in user-facing copy. */
  engine: string;
  /** Operator-facing one-liner describing the trade-off (quality/speed/size). */
  notes: string;
  /** Available voices (TTS only). Omitted/empty for STT. */
  voices?: readonly SpeechVoice[];
}

// STT — speech-to-text. Keep BOTH; the gateway picks which is live.
const STT_MODELS: readonly SpeechModel[] = [
  {
    id: 'parakeet',
    kind: 'stt',
    label: 'Fast transcription',
    engine: 'nvidia-parakeet-tdt',
    notes: 'Fastest, high-accuracy dictation. Best default for voice input.',
  },
  {
    id: 'whisper',
    kind: 'stt',
    label: 'Accurate transcription',
    engine: 'whisper.cpp',
    notes: 'Broad language coverage and robust on noisy audio; a little slower.',
  },
] as const;

// TTS — text-to-speech. Keep BOTH; the gateway picks which is live.
const TTS_MODELS: readonly SpeechModel[] = [
  {
    id: 'orpheus',
    kind: 'tts',
    label: 'Natural voice',
    engine: 'orpheus-gguf',
    notes: 'Most natural, expressive read-aloud. Best default when available.',
    voices: [
      { id: 'tara', label: 'Tara' },
      { id: 'leah', label: 'Leah' },
      { id: 'leo', label: 'Leo' },
      { id: 'dan', label: 'Dan' },
      { id: 'mia', label: 'Mia' },
      { id: 'zac', label: 'Zac' },
    ],
  },
  {
    id: 'kokoro',
    kind: 'tts',
    label: 'Light voice',
    engine: 'kokoro-82m',
    notes: 'Small, fast, low-resource voice. Reliable fallback on lighter hardware.',
    voices: KOKORO_VOICE_CATALOG,
  },
] as const;

/** The full catalog — STT then TTS. */
export const SPEECH_MODELS: readonly SpeechModel[] = [...STT_MODELS, ...TTS_MODELS] as const;

/** Default STT model id (preferred when the gateway serves it). */
export const defaultStt = 'parakeet';
/** Default TTS model id (preferred when the gateway serves it). */
export const defaultTts = 'orpheus';

/** List the catalog models for one modality (stt|tts). Pure. */
export function listSpeechModels(kind: SpeechKind): readonly SpeechModel[] {
  return SPEECH_MODELS.filter((m) => m.kind === kind);
}

/** Look up a model by id (any kind). Pure. */
export function getSpeechModel(id: string): SpeechModel | undefined {
  return SPEECH_MODELS.find((m) => m.id === id);
}

/** The default voice id for a TTS model (its first voice), or undefined for STT / no voices. */
export function defaultVoice(modelId: string): string | undefined {
  const m = getSpeechModel(modelId);
  return m?.voices && m.voices.length > 0 ? m.voices[0].id : undefined;
}

/**
 * The language names the voice settings show from this data. They are data, not JSX, so the apps'
 * translation collect pass reads this list: `offgrid-i18n collect ... --keys @offgrid/speech`.
 */
export const I18N_KEYS: string[] = [
  ...new Set([...WHISPER_LANGUAGES, ...QWEN3_ASR_LANGUAGES, ...KOKORO_LANGUAGES].map((language) => language.label)),
];
