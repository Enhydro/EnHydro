"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  DEFAULT_SILENCE_AFTER_SPEECH_MS: () => DEFAULT_SILENCE_AFTER_SPEECH_MS,
  DEFAULT_SPEAKER_DRAIN_MS: () => DEFAULT_SPEAKER_DRAIN_MS,
  EMPTY_LIVE_TRANSCRIPT: () => EMPTY_LIVE_TRANSCRIPT,
  EMPTY_TURNS_BEFORE_STOP: () => EMPTY_TURNS_BEFORE_STOP,
  FIRST_SPEECH_PASS_MAX_CHARS: () => FIRST_SPEECH_PASS_MAX_CHARS,
  I18N_KEYS: () => I18N_KEYS,
  KOKORO_LANGUAGES: () => KOKORO_LANGUAGES,
  KOKORO_VOICE_CATALOG: () => KOKORO_VOICE_CATALOG,
  LIVE_INTERIM_EVERY_MS: () => LIVE_INTERIM_EVERY_MS,
  LIVE_SEGMENT_LOOKBACK_MS: () => LIVE_SEGMENT_LOOKBACK_MS,
  LIVE_SEGMENT_MAX_MS: () => LIVE_SEGMENT_MAX_MS,
  LIVE_SEGMENT_PAUSE_MS: () => LIVE_SEGMENT_PAUSE_MS,
  LiveSegmenter: () => LiveSegmenter,
  RECORDER_MIME_PREFERENCE: () => RECORDER_MIME_PREFERENCE,
  SILENCE_AFTER_SPEECH_CHOICES_MS: () => SILENCE_AFTER_SPEECH_CHOICES_MS,
  SPEAKER_DRAIN_CHOICES_MS: () => SPEAKER_DRAIN_CHOICES_MS,
  SPEECH_CHUNK_MAX_CHARS: () => SPEECH_CHUNK_MAX_CHARS,
  SPEECH_MODELS: () => SPEECH_MODELS,
  SPEECH_ONSET_LOOKBACK_MS: () => SPEECH_ONSET_LOOKBACK_MS,
  SPEECH_TAIL_HANGOVER_MS: () => SPEECH_TAIL_HANGOVER_MS,
  STREAMING_WAV_DATA_BYTES: () => STREAMING_WAV_DATA_BYTES,
  SpeechEndpointTimer: () => SpeechEndpointTimer,
  VOICE_DELAY_LABELS: () => VOICE_DELAY_LABELS,
  VOICE_TURN_LABELS: () => VOICE_TURN_LABELS,
  WAV_HEADER_BYTES: () => WAV_HEADER_BYTES,
  WAV_HEADER_SCAN_BYTES: () => WAV_HEADER_SCAN_BYTES,
  audioConfigView: () => audioConfigView,
  audioFilename: () => audioFilename,
  availableKokoroLanguages: () => availableKokoroLanguages,
  buildWavHeader: () => buildWavHeader,
  bytesPerSecond: () => bytesPerSecond,
  canArmHandsFreeTurn: () => canArmHandsFreeTurn,
  chooseRecorderMime: () => chooseRecorderMime,
  cleanLiveText: () => cleanLiveText,
  createSpeechClient: () => createSpeechClient,
  defaultStt: () => defaultStt,
  defaultTts: () => defaultTts,
  defaultVoice: () => defaultVoice,
  firstRuntimeVoiceForLanguage: () => firstRuntimeVoiceForLanguage,
  floatPcmWav: () => floatPcmWav,
  fromRealtimeSlices: () => fromRealtimeSlices,
  getSpeechModel: () => getSpeechModel,
  initialVoiceSession: () => initialVoiceSession,
  isSettled: () => isSettled,
  joinPcmWavs: () => joinPcmWavs,
  kokoroVoiceLabel: () => kokoroVoiceLabel,
  kokoroVoiceLanguage: () => kokoroVoiceLanguage,
  listSpeechModels: () => listSpeechModels,
  liveTranscriptParts: () => liveTranscriptParts,
  liveTranscriptText: () => liveTranscriptText,
  micShouldBeOpen: () => micShouldBeOpen,
  needsMultilingualSpeech: () => needsMultilingualSpeech,
  nextVoiceSession: () => nextVoiceSession,
  planWavTrim: () => planWavTrim,
  readWavFormat: () => readWavFormat,
  resolveSttTarget: () => resolveSttTarget,
  resolveTtsTarget: () => resolveTtsTarget,
  runtimeSpeechLanguages: () => runtimeSpeechLanguages,
  runtimeVoiceLanguage: () => runtimeVoiceLanguage,
  runtimeVoicesForLanguage: () => runtimeVoicesForLanguage,
  secondsLabel: () => secondsLabel,
  settleAll: () => settleAll,
  speechChunks: () => speechChunks,
  speechLanguageLabel: () => speechLanguageLabel,
  speechMayPlay: () => speechMayPlay,
  spokenText: () => spokenText,
  standardKokoroVoices: () => standardKokoroVoices,
  streamingWavChunk: () => streamingWavChunk,
  transcriptionLanguageFor: () => transcriptionLanguageFor,
  transcriptionLanguages: () => transcriptionLanguages,
  voiceForAppLanguage: () => voiceForAppLanguage,
  whisperModelFor: () => whisperModelFor,
  withFinal: () => withFinal,
  withInterim: () => withInterim
});
module.exports = __toCommonJS(index_exports);

// src/targets.ts
var RECORDER_MIME_PREFERENCE = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/mpeg"
];
function chooseRecorderMime(isSupported) {
  for (const mime of RECORDER_MIME_PREFERENCE) {
    if (isSupported(mime)) return mime;
  }
  return "";
}
function audioFilename(mime) {
  const base = (mime || "").split(";")[0].trim().toLowerCase();
  const ext = base === "audio/mp4" ? "mp4" : base === "audio/mpeg" ? "mp3" : base === "audio/ogg" ? "ogg" : "webm";
  return `audio.${ext}`;
}
var identityHost = (u) => u;
function trimUrl(u) {
  const trimmed = (u ?? "").trim();
  let end = trimmed.length;
  while (end > 0 && trimmed.charCodeAt(end - 1) === 47) {
    end--;
  }
  return end === trimmed.length ? trimmed : trimmed.slice(0, end);
}
function resolve(dedicatedRaw, gatewayRaw, audioPath, displayHost) {
  const dedicated = trimUrl(dedicatedRaw);
  if (dedicated) {
    return { backend: "dedicated", url: `${dedicated}${audioPath}`, available: true, displayHost: displayHost(dedicated) };
  }
  const gw = trimUrl(gatewayRaw);
  if (gw) {
    return { backend: "gateway", url: `${gw}${audioPath}`, available: true, displayHost: displayHost(gw) };
  }
  return { backend: "none", url: "", available: false, displayHost: "" };
}
function resolveSttTarget(env, displayHost = identityHost) {
  return resolve(env.sttUrl, env.gatewayUrl, "/v1/audio/transcriptions", displayHost);
}
function resolveTtsTarget(env, displayHost = identityHost) {
  return resolve(env.ttsUrl, env.gatewayUrl, "/v1/audio/speech", displayHost);
}
function audioConfigView(env, displayHost = identityHost) {
  const stt = resolveSttTarget(env, displayHost);
  const tts = resolveTtsTarget(env, displayHost);
  return {
    stt: { available: stt.available, backend: stt.backend, displayHost: stt.displayHost },
    tts: { serverAvailable: tts.available, backend: tts.backend, displayHost: tts.displayHost, browserFallback: true }
  };
}

// src/client.ts
var noAuth = (_t, extra = {}) => extra;
var DEFAULT_TIMEOUT_MS = 11e4;
var MAX_TTS_INPUT = 4e3;
function createSpeechClient(options) {
  const {
    env,
    authHeaders = noAuth,
    displayHost,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchImpl
  } = options;
  const doFetch = fetchImpl ?? globalThis.fetch;
  async function transcribe(audio, opts = { filename: "audio.webm" }) {
    const target = resolveSttTarget(env, displayHost);
    if (!target.available) return { ok: false, reason: "not-configured" };
    const body = new FormData();
    body.append("file", audio, opts.filename);
    if (opts.model) body.append("model", opts.model);
    const r = await doFetch(target.url, {
      method: "POST",
      headers: authHeaders(target),
      body,
      signal: AbortSignal.timeout(timeoutMs)
    }).catch(() => null);
    if (!r || !r.ok) return { ok: false, reason: "unavailable" };
    const j = await r.json().catch(() => ({}));
    return { ok: true, text: typeof j?.text === "string" ? j.text : "" };
  }
  async function speak(text, opts = {}) {
    const target = resolveTtsTarget(env, displayHost);
    if (!target.available) return { ok: false, reason: "not-configured" };
    const payload = {
      model: opts.model ?? "tts",
      input: text.slice(0, MAX_TTS_INPUT),
      voice: opts.voice ?? "alloy"
    };
    const r = await doFetch(target.url, {
      method: "POST",
      headers: authHeaders(target, { "content-type": "application/json" }),
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs)
    }).catch(() => null);
    if (!r || !r.ok || !r.body) return { ok: false, reason: "unavailable" };
    return {
      ok: true,
      body: r.body,
      contentType: r.headers.get("content-type") ?? "audio/mpeg"
    };
  }
  return { transcribe, speak };
}

// src/catalog.ts
var KOKORO_LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "hi", label: "Hindi" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Mandarin" },
  { code: "pl", label: "Polish" },
  { code: "de", label: "German" }
];
var KOKORO_VOICE_CATALOG = [
  { id: "af_heart", label: "Heart", language: "en-US" },
  { id: "af_river", label: "River", language: "en-US" },
  { id: "af_sarah", label: "Sarah", language: "en-US" },
  { id: "am_adam", label: "Adam", language: "en-US" },
  { id: "am_michael", label: "Michael", language: "en-US" },
  { id: "am_santa", label: "Santa", language: "en-US" },
  { id: "bf_emma", label: "Emma", language: "en-GB" },
  { id: "bm_daniel", label: "Daniel", language: "en-GB" },
  { id: "ff_siwis", label: "Siwis", language: "fr" },
  { id: "ef_dora", label: "Dora", language: "es" },
  { id: "em_alex", label: "Alex", language: "es" },
  { id: "if_sara", label: "Sara", language: "it" },
  { id: "im_nicola", label: "Nicola", language: "it" },
  { id: "pf_dora", label: "Dora", language: "pt" },
  { id: "pm_santa", label: "Santa", language: "pt" },
  { id: "hf_alpha", label: "Alpha", language: "hi" },
  { id: "hm_omega", label: "Omega", language: "hi" },
  { id: "hm_psi", label: "Psi", language: "hi" },
  { id: "pm_mateusz", label: "Mateusz", language: "pl" },
  { id: "df_anna", label: "Anna", language: "de" }
];
var KOKORO_LANGUAGE_BY_PREFIX = {
  a: "en-US",
  b: "en-GB",
  e: "es",
  f: "fr",
  h: "hi",
  i: "it",
  j: "ja",
  p: "pt",
  z: "zh",
  d: "de"
};
function kokoroVoiceLanguage(voiceId) {
  const normalized = voiceId.trim().toLowerCase();
  const catalogVoice = KOKORO_VOICE_CATALOG.find((voice) => voice.id === normalized);
  const code = catalogVoice?.language ?? KOKORO_LANGUAGE_BY_PREFIX[normalized.charAt(0)];
  return KOKORO_LANGUAGES.find((language) => language.code === code);
}
function availableKokoroLanguages(voiceIds) {
  const available = new Set(voiceIds.map((id) => kokoroVoiceLanguage(id)?.code).filter(Boolean));
  return KOKORO_LANGUAGES.filter((language) => available.has(language.code));
}
function speechLanguageLabel(code, runtimeLabel) {
  if (runtimeLabel?.trim()) return runtimeLabel.trim();
  const known = KOKORO_LANGUAGES.find((language) => language.code === code)?.label;
  if (known) return known;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}
function runtimeVoiceLanguage(voice) {
  const code = voice.language ?? kokoroVoiceLanguage(voice.id)?.code;
  return code ? { code, label: speechLanguageLabel(code, voice.languageLabel) } : void 0;
}
function runtimeSpeechLanguages(voices) {
  const languages = /* @__PURE__ */ new Map();
  for (const voice of voices) {
    const language = runtimeVoiceLanguage(voice);
    if (language && !languages.has(language.code)) languages.set(language.code, language);
  }
  return Array.from(languages.values());
}
function runtimeVoicesForLanguage(voices, language) {
  return voices.filter((voice) => runtimeVoiceLanguage(voice)?.code === language);
}
function firstRuntimeVoiceForLanguage(voices, language) {
  return voices.find((voice) => runtimeVoiceLanguage(voice)?.code === language);
}
function kokoroVoiceLabel(voiceId) {
  const catalogVoice = KOKORO_VOICE_CATALOG.find(
    (voice) => voice.id === voiceId.trim().toLowerCase()
  );
  if (catalogVoice) return catalogVoice.label;
  const name = voiceId.split("_").slice(1).join(" ").trim();
  return name ? name.replace(/\b\w/g, (letter) => letter.toUpperCase()) : voiceId;
}
function standardKokoroVoices(voiceIds) {
  const live = new Set(voiceIds.map((voiceId) => voiceId.trim().toLowerCase()));
  return KOKORO_VOICE_CATALOG.filter((voice) => live.has(voice.id));
}
var WHISPER_LANGUAGES = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "es", label: "Spanish" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Mandarin" },
  { code: "hi", label: "Hindi" },
  { code: "pt", label: "Portuguese" }
];
var QWEN3_ASR_LANGUAGES = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "zh", label: "Chinese" },
  { code: "yue", label: "Cantonese" },
  { code: "ar", label: "Arabic" },
  { code: "de", label: "German" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "id", label: "Indonesian" },
  { code: "it", label: "Italian" },
  { code: "ko", label: "Korean" },
  { code: "ru", label: "Russian" },
  { code: "th", label: "Thai" },
  { code: "vi", label: "Vietnamese" },
  { code: "ja", label: "Japanese" },
  { code: "tr", label: "Turkish" },
  { code: "hi", label: "Hindi" },
  { code: "ms", label: "Malay" },
  { code: "nl", label: "Dutch" },
  { code: "sv", label: "Swedish" },
  { code: "da", label: "Danish" },
  { code: "fi", label: "Finnish" },
  { code: "pl", label: "Polish" },
  { code: "cs", label: "Czech" },
  { code: "fil", label: "Filipino" },
  { code: "fa", label: "Persian" },
  { code: "el", label: "Greek" },
  { code: "hu", label: "Hungarian" },
  { code: "mk", label: "Macedonian" },
  { code: "ro", label: "Romanian" }
];
function transcriptionLanguages(engine, modelId) {
  const identity = (modelId ?? "").toLowerCase();
  if (engine === "parakeet" || /(?:^|[._-])en(?:[._-]|$)|english/.test(identity)) {
    return [{ code: "en", label: "English" }];
  }
  if (engine === "qwen3-asr") return QWEN3_ASR_LANGUAGES;
  return WHISPER_LANGUAGES;
}
var STT_MODELS = [
  {
    id: "parakeet",
    kind: "stt",
    label: "Fast transcription",
    engine: "nvidia-parakeet-tdt",
    notes: "Fastest, high-accuracy dictation. Best default for voice input."
  },
  {
    id: "whisper",
    kind: "stt",
    label: "Accurate transcription",
    engine: "whisper.cpp",
    notes: "Broad language coverage and robust on noisy audio; a little slower."
  }
];
var TTS_MODELS = [
  {
    id: "orpheus",
    kind: "tts",
    label: "Natural voice",
    engine: "orpheus-gguf",
    notes: "Most natural, expressive read-aloud. Best default when available.",
    voices: [
      { id: "tara", label: "Tara" },
      { id: "leah", label: "Leah" },
      { id: "leo", label: "Leo" },
      { id: "dan", label: "Dan" },
      { id: "mia", label: "Mia" },
      { id: "zac", label: "Zac" }
    ]
  },
  {
    id: "kokoro",
    kind: "tts",
    label: "Light voice",
    engine: "kokoro-82m",
    notes: "Small, fast, low-resource voice. Reliable fallback on lighter hardware.",
    voices: KOKORO_VOICE_CATALOG
  }
];
var SPEECH_MODELS = [...STT_MODELS, ...TTS_MODELS];
var defaultStt = "parakeet";
var defaultTts = "orpheus";
function listSpeechModels(kind) {
  return SPEECH_MODELS.filter((m) => m.kind === kind);
}
function getSpeechModel(id) {
  return SPEECH_MODELS.find((m) => m.id === id);
}
function defaultVoice(modelId) {
  const m = getSpeechModel(modelId);
  return m?.voices && m.voices.length > 0 ? m.voices[0].id : void 0;
}
var I18N_KEYS = [
  ...new Set([...WHISPER_LANGUAGES, ...QWEN3_ASR_LANGUAGES, ...KOKORO_LANGUAGES].map((language) => language.label))
];

// src/app-language.ts
var primary = (code) => code.trim().toLowerCase().replace(/_/g, "-").split("-")[0] ?? "";
function transcriptionLanguageFor(appCode, languages, picked) {
  const accepts = (code) => languages.some((language) => language.code === code);
  if (picked && accepts(picked)) return picked;
  const app = primary(appCode);
  if (accepts(app)) return app;
  if (accepts("auto")) return "auto";
  return languages[0]?.code ?? "en";
}
function needsMultilingualSpeech(appCode) {
  return primary(appCode) !== "en";
}
function whisperModelFor(appCode, size = "base") {
  return needsMultilingualSpeech(appCode) ? size : `${size}.en`;
}
function voiceForAppLanguage(voices, appCode) {
  const app = primary(appCode);
  return voices.find((voice) => {
    const code = runtimeVoiceLanguage(voice)?.code;
    return code !== void 0 && primary(code) === app;
  });
}

// src/voice-turn.ts
var VOICE_TURN_LABELS = {
  // One word each. The row shows three side by side and the selected mode's description sits above
  // them, so a multi-word label only wraps and knocks the row out of alignment without adding meaning.
  tap: { label: "Manual", description: "You start the recording and you stop it" },
  silence: { label: "Auto", description: "You start it; it ends when you stop speaking" },
  handsfree: { label: "Hands-free", description: "Starts when you speak, ends when you stop" }
};
function canArmHandsFreeTurn(state) {
  if (!state.inVoiceMode || state.mode !== "handsfree") return false;
  if (state.isRecording || state.isTranscribing || state.isGenerating) return false;
  return state.echoCancelled || !state.isAssistantSpeaking;
}
var DEFAULT_SILENCE_AFTER_SPEECH_MS = 5e3;
var SILENCE_AFTER_SPEECH_CHOICES_MS = [1e3, 2e3, 3e3, 5e3];
var DEFAULT_SPEAKER_DRAIN_MS = 2e3;
var SPEAKER_DRAIN_CHOICES_MS = [500, 1e3, 2e3, 3e3];
var VOICE_DELAY_LABELS = {
  silenceAfterSpeech: { label: "End of turn", description: "How long a pause ends your turn" },
  speakerDrain: {
    label: "Listen again",
    description: "The wait after a reply before the mic reopens. Too short and it hears its own voice."
  }
};
var secondsLabel = (ms) => `${ms / 1e3}s`;
var SILENCE_BEFORE_SPEECH_MS = 8e3;
var HANDSFREE_WAIT_FOR_SPEECH_MS = 2e4;
var SPEECH_ONSET_LOOKBACK_MS = 400;
var SPEECH_TAIL_HANGOVER_MS = 300;
var SPEECH_OVER_FLOOR = 3;
var SPEECH_FLOOR_MARGIN = 6e-3;
var FLOOR_CALIBRATION_BUFFERS = 5;
var FLOOR_CEILING = 0.015;
var FLOOR_MINIMUM = 1e-3;
var FLOOR_FALL = 0.25;
var FLOOR_RISE = 0.02;
var CHECK_EVERY_MS = 250;
var SpeechEndpointTimer = class {
  constructor(onEnded, log = () => void 0) {
    this.onEnded = onEnded;
    this.log = log;
  }
  floor = null;
  floorSamples = 0;
  handsFree = false;
  heardSpeech = false;
  lastSpeechAt = 0;
  startedAt = 0;
  timer = null;
  ended = true;
  levelLogAt = 0;
  silenceAfterSpeechMs = DEFAULT_SILENCE_AFTER_SPEECH_MS;
  /**
   * A turn has started. Nothing has been heard yet.
   *
   * `handsFree` changes only ONE thing: how long it waits for speech before giving up. Everything
   * after speech is heard - the floor, the threshold, the end-of-turn window - is identical, because
   * "they stopped talking" does not mean something different depending on how the turn began.
   *
   * `silenceAfterSpeechMs` is the person's chosen end-of-turn window, read fresh each turn so a
   * settings change applies to the very next one.
   */
  begin(now = Date.now(), opts = {}) {
    this.handsFree = opts.handsFree === true;
    this.silenceAfterSpeechMs = opts.silenceAfterSpeechMs ?? DEFAULT_SILENCE_AFTER_SPEECH_MS;
    this.log(`[VAD] begin - listening for silence (turn ends after ${this.silenceAfterSpeechMs}ms quiet)`);
    this.levelLogAt = 0;
    this.floor = null;
    this.floorSamples = 0;
    this.heardSpeech = false;
    this.lastSpeechAt = 0;
    this.startedAt = now;
    this.ended = false;
    this.clear();
    this.timer = setInterval(() => this.check(Date.now()), CHECK_EVERY_MS);
  }
  /** One buffer of microphone loudness. */
  observeLevel(rms, now = Date.now()) {
    if (!Number.isFinite(rms) || rms < 0) return { speech: false, floor: this.floor ?? 0 };
    if (rms <= 0) return { speech: false, floor: this.floor ?? 0 };
    if (this.floor === null) {
      this.floor = rms;
      this.floorSamples = 1;
    } else if (this.floorSamples < FLOOR_CALIBRATION_BUFFERS) {
      this.floor = Math.min(this.floor, rms);
      this.floorSamples += 1;
    }
    if (this.floor > FLOOR_CEILING) this.floor = FLOOR_CEILING;
    if (this.floor < FLOOR_MINIMUM) this.floor = FLOOR_MINIMUM;
    const speech = rms > this.floor * SPEECH_OVER_FLOOR + SPEECH_FLOOR_MARGIN;
    const alpha = rms < this.floor ? FLOOR_FALL : speech ? 0 : FLOOR_RISE;
    this.floor += alpha * (rms - this.floor);
    if (now - this.levelLogAt >= 1e3) {
      this.levelLogAt = now;
      this.log(
        `[VAD] rms=${rms.toFixed(4)} floor=${this.floor.toFixed(4)} speech=${speech} heard=${this.heardSpeech} quietMs=${this.heardSpeech ? now - this.lastSpeechAt : now - this.startedAt}`
      );
    }
    if (speech) {
      this.heardSpeech = true;
      this.lastSpeechAt = now;
    }
    return { speech, floor: this.floor };
  }
  /** Whether the turn should end now. Public so it can be checked without waiting on a timer. */
  hasEnded(now = Date.now()) {
    if (this.heardSpeech) return now - this.lastSpeechAt >= this.silenceAfterSpeechMs;
    return now - this.startedAt >= (this.handsFree ? HANDSFREE_WAIT_FOR_SPEECH_MS : SILENCE_BEFORE_SPEECH_MS);
  }
  /** True once speech has been heard at all - the difference between "paused" and "never started". */
  hasHeardSpeech() {
    return this.heardSpeech;
  }
  /**
   * Seconds of trailing quiet since speech was last heard, less the hangover - the dead air a
   * recording that stops NOW carries at its end. 0 until someone has spoken. Read at stop time
   * rather than stored, because the tail keeps growing until the moment the recorder closes; when
   * the turn ended on silence this is the person's whole chosen window, whatever they set it to.
   */
  quietTailSeconds(now = Date.now()) {
    if (!this.heardSpeech) return 0;
    const quietMs = now - this.lastSpeechAt - SPEECH_TAIL_HANGOVER_MS;
    return quietMs > 0 ? quietMs / 1e3 : 0;
  }
  /** Forget the turn. Called whenever transcription stops, however it stopped. */
  cancel() {
    this.clear();
    this.ended = true;
  }
  check(now) {
    if (this.ended || !this.hasEnded(now)) return;
    this.log(`[VAD] ENDING turn - heardSpeech=${this.heardSpeech}`);
    this.ended = true;
    this.clear();
    this.onEnded();
  }
  clear() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }
};

// src/wav-trim.ts
var WAV_HEADER_BYTES = 44;
var WAV_HEADER_SCAN_BYTES = 4096;
var ascii = (bytes, at) => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
var u32 = (bytes, at) => (bytes[at] | bytes[at + 1] << 8 | bytes[at + 2] << 16 | bytes[at + 3] << 24) >>> 0;
var u16 = (bytes, at) => bytes[at] | bytes[at + 1] << 8;
function readWavFormat(head) {
  if (head.length < 16) return void 0;
  if (ascii(head, 0) !== "RIFF" || ascii(head, 8) !== "WAVE") return void 0;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let at = 12;
  while (at + 8 <= head.length) {
    const id = ascii(head, at);
    const size = u32(head, at + 4);
    const body = at + 8;
    if (id === "fmt ") {
      if (body + 16 > head.length) return void 0;
      channels = u16(head, body + 2);
      sampleRate = u32(head, body + 4);
      bitsPerSample = u16(head, body + 14);
    } else if (id === "data") {
      if (!sampleRate || !channels || !bitsPerSample) return void 0;
      return { sampleRate, channels, bitsPerSample, dataStart: body, dataBytes: size };
    }
    at = body + size + size % 2;
  }
  return void 0;
}
var bytesPerSecond = (format) => format.sampleRate * format.channels * (format.bitsPerSample / 8);
function buildWavHeader(format, dataBytes) {
  const header = new Uint8Array(WAV_HEADER_BYTES);
  const view = new DataView(header.buffer);
  const byteRate = bytesPerSecond(format);
  const blockAlign = format.channels * (format.bitsPerSample / 8);
  const tag = (at, text) => {
    for (let i = 0; i < text.length; i += 1) header[at + i] = text.charCodeAt(i);
  };
  tag(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, format.channels, true);
  view.setUint32(24, format.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, format.bitsPerSample, true);
  tag(36, "data");
  view.setUint32(40, dataBytes, true);
  return header;
}
function planWavTrim(head, keepFromSeconds, fileBytes, dropTailSeconds = 0) {
  const format = readWavFormat(head);
  if (!format) return void 0;
  const rate = bytesPerSecond(format);
  if (rate <= 0) return void 0;
  const available = Math.max(0, Math.min(format.dataBytes, fileBytes - format.dataStart));
  if (available <= 0) return void 0;
  const frame = format.channels * (format.bitsPerSample / 8);
  const toAlignedBytes = (seconds) => {
    const requested = Math.floor(Math.max(0, seconds) * rate);
    return Math.floor(requested / frame) * frame;
  };
  const alignedFront = toAlignedBytes(keepFromSeconds);
  const alignedTail = toAlignedBytes(dropTailSeconds);
  if (alignedFront + alignedTail <= 0) return void 0;
  const copyBytes = available - alignedFront - alignedTail;
  if (copyBytes < frame) return void 0;
  return {
    format,
    copyFrom: format.dataStart + alignedFront,
    copyBytes,
    header: buildWavHeader(format, copyBytes),
    droppedSeconds: (alignedFront + alignedTail) / rate
  };
}
function joinPcmWavs(wavs) {
  const formats = wavs.map((wav) => readWavFormat(wav.subarray(0, WAV_HEADER_SCAN_BYTES)));
  const first = formats[0];
  if (!first) return void 0;
  const same = (format) => !!format && format.sampleRate === first.sampleRate && format.channels === first.channels && format.bitsPerSample === first.bitsPerSample;
  if (!formats.every(same)) return void 0;
  const bodies = wavs.map((wav, i) => {
    const { dataStart, dataBytes: dataBytes2 } = formats[i];
    return wav.subarray(dataStart, Math.min(wav.length, dataStart + dataBytes2));
  });
  const dataBytes = bodies.reduce((sum, body) => sum + body.length, 0);
  const out = new Uint8Array(WAV_HEADER_BYTES + dataBytes);
  out.set(buildWavHeader(first, dataBytes), 0);
  let at = WAV_HEADER_BYTES;
  for (const body of bodies) {
    out.set(body, at);
    at += body.length;
  }
  return out;
}
var STREAMING_WAV_DATA_BYTES = 4294967295 - 36;
function streamingWavChunk(wav, first) {
  const format = readWavFormat(wav.subarray(0, WAV_HEADER_SCAN_BYTES));
  if (!format) return void 0;
  const body = wav.subarray(format.dataStart, Math.min(wav.length, format.dataStart + format.dataBytes));
  if (!first) return body;
  const out = new Uint8Array(WAV_HEADER_BYTES + body.length);
  out.set(buildWavHeader(format, STREAMING_WAV_DATA_BYTES), 0);
  out.set(body, WAV_HEADER_BYTES);
  return out;
}
function floatPcmWav(samples, sampleRate) {
  const dataBytes = samples.length * 2;
  const wav = new Uint8Array(WAV_HEADER_BYTES + dataBytes);
  wav.set(
    buildWavHeader({ sampleRate, channels: 1, bitsPerSample: 16, dataStart: WAV_HEADER_BYTES, dataBytes }, dataBytes),
    0
  );
  const view = new DataView(wav.buffer, WAV_HEADER_BYTES);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(i * 2, s < 0 ? s * 32768 : s * 32767, true);
  }
  return wav;
}

// src/voice-session.ts
var EMPTY_TURNS_BEFORE_STOP = 2;
var initialVoiceSession = (handsFree) => ({
  // Hands-free begins listening; every other mode waits to be asked. The mode chooses the starting
  // state and nothing else - which is why there is one code path for all three modes.
  state: handsFree ? "listen" : "stopped",
  phase: handsFree ? "listening" : "idle",
  emptyTurns: 0
});
function nextVoiceSession(session, event, handsFree) {
  const userForcedStopOwnsSession = session.state === "user_forced_stopped" || session.replayReturnsTo === "user_forced_stopped";
  const isUserDrivenEvent = event === "userStart" || event === "userStop" || event === "replayStarted" || event === "replayEnded";
  if (userForcedStopOwnsSession && !isUserDrivenEvent) return session;
  switch (event) {
    case "userStop":
      return { state: "user_forced_stopped", phase: "idle", emptyTurns: 0 };
    case "userStart":
      return session.state === "listen" ? session : { state: "listen", phase: "listening", emptyTurns: 0 };
    case "reset":
      return initialVoiceSession(handsFree);
    case "turnCaptured":
      return session.state === "listen" ? { state: "speak", phase: "transcribing", emptyTurns: 0 } : session;
    case "dictationFinished":
      if (handsFree || session.replayReturnsTo) return session;
      return session.state === "listen" || session.state === "speak" ? { state: "stopped", phase: "idle", emptyTurns: 0 } : session;
    case "replyReady":
      return session.state === "stopped" ? session : { state: "speak", phase: "talking", emptyTurns: 0 };
    case "replyFinished":
      if (session.state !== "speak" || session.replayReturnsTo) return session;
      return handsFree ? { state: "listen", phase: "listening", emptyTurns: 0 } : { state: "stopped", phase: "idle", emptyTurns: 0 };
    case "replayStarted":
      return {
        state: "speak",
        phase: "talking",
        emptyTurns: session.emptyTurns,
        replayReturnsTo: session.replayReturnsTo ?? (session.state === "listen" ? "listen" : session.state === "user_forced_stopped" ? "user_forced_stopped" : "stopped")
      };
    case "replayEnded":
      if (session.state !== "speak" || !session.replayReturnsTo) return session;
      if (session.replayReturnsTo === "listen") {
        return { state: "listen", phase: "listening", emptyTurns: session.emptyTurns };
      }
      return {
        state: session.replayReturnsTo,
        phase: "idle",
        emptyTurns: 0
      };
    case "nothingHeard": {
      if (session.state === "stopped" || session.state === "user_forced_stopped" || session.replayReturnsTo) return session;
      const emptyTurns = session.emptyTurns + 1;
      if (!handsFree || emptyTurns >= EMPTY_TURNS_BEFORE_STOP) {
        return { state: "stopped", phase: "idle", emptyTurns: 0 };
      }
      return { state: "listen", phase: "listening", emptyTurns };
    }
    case "speechHeard":
      return session.state === "listen" ? { ...session, phase: "recording" } : session;
    case "transcribing":
    case "loadingModel":
    case "thinking":
    case "talking":
      return session.state === "speak" ? { ...session, phase: event } : session;
    default:
      return session;
  }
}
var micShouldBeOpen = (session) => session.state === "listen";
var speechMayPlay = (session) => session.state === "speak";

// src/spoken-text.ts
var PICTOGRAPHS = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{FE0E}|\u{200D}|\u{20E3}/gu;
function spokenText(text) {
  return text.replace(PICTOGRAPHS, "").replace(/[ \t]{2,}/g, " ").replace(/ ([.,!?;:])/g, "$1").replace(/^[ \t]+|[ \t]+$/gm, "").trim();
}
var SPEECH_CHUNK_MAX_CHARS = 300;
var SENTENCE_END = /(?<=[.!?…]["'”’)\]]*)\s+|\n+/u;
var CLAUSE_END = /(?<=[,;:—–])\s+/u;
function pack(max) {
  return (runs, piece) => {
    const last = runs.at(-1);
    if (last !== void 0 && last.length + 1 + piece.length <= max)
      runs[runs.length - 1] = `${last} ${piece}`;
    else runs.push(piece);
    return runs;
  };
}
function splitLong(sentence, max) {
  if (sentence.length <= max) return [sentence];
  return sentence.split(CLAUSE_END).flatMap(
    (clause) => clause.length <= max ? [clause] : clause.split(/\s+/).reduce(pack(max), [])
  ).reduce(pack(max), []);
}
var FIRST_SPEECH_PASS_MAX_CHARS = 100;
function openingClauses(sentence, max) {
  const clauses = sentence.split(CLAUSE_END);
  let opening = clauses[0];
  let used = 1;
  while (used < clauses.length && opening.length + 1 + clauses[used].length <= max) {
    opening = `${opening} ${clauses[used]}`;
    used++;
  }
  return [opening, used < clauses.length ? clauses.slice(used).join(" ") : void 0];
}
function speechChunks(text, maxChars = SPEECH_CHUNK_MAX_CHARS) {
  const [head, ...tail] = spokenText(text).split(SENTENCE_END).map((sentence) => sentence.trim()).filter(Boolean);
  if (head === void 0) return [];
  const [opening, restOfHead] = head.length > FIRST_SPEECH_PASS_MAX_CHARS ? openingClauses(head, FIRST_SPEECH_PASS_MAX_CHARS) : [head, void 0];
  const passes = splitLong(opening, maxChars);
  const pieces = [...restOfHead ? [restOfHead] : [], ...tail].flatMap(
    (piece) => splitLong(piece, maxChars)
  );
  let open = false;
  for (const piece of pieces) {
    const last = passes.at(-1);
    const limit = Math.min(maxChars, 2 * (passes.at(-2)?.length ?? last.length));
    if (open && last.length + 1 + piece.length <= limit)
      passes[passes.length - 1] = `${last} ${piece}`;
    else {
      passes.push(piece);
      open = true;
    }
  }
  return passes;
}

// src/live-transcript.ts
var EMPTY_LIVE_TRANSCRIPT = { segments: [] };
function stripBracketed(text, open, close) {
  let start = text.indexOf(open);
  if (start === -1) return text;
  let out = "";
  let cursor = 0;
  while (start !== -1) {
    const end = text.indexOf(close, start + 1);
    if (end === -1) break;
    out += text.slice(cursor, start) + " ";
    cursor = end + 1;
    start = text.indexOf(open, cursor);
  }
  return cursor === 0 ? text : out + text.slice(cursor);
}
function cleanLiveText(raw) {
  if (!raw) return "";
  const noBrackets = stripBracketed(raw, "[", "]");
  const noParens = stripBracketed(noBrackets, "(", ")");
  const stripped = noParens.replace(/\s+/g, " ").trim();
  return /[\p{L}\p{N}]/u.test(stripped) ? stripped : "";
}
function put(transcript, next) {
  const segments = transcript.segments.filter((segment) => segment.id !== next.id);
  segments.push(next);
  segments.sort((a, b) => a.id - b.id);
  return { segments };
}
function find(transcript, id) {
  return transcript.segments.find((segment) => segment.id === id);
}
function withInterim(transcript, id, raw) {
  const current = find(transcript, id);
  if (current?.final) return transcript;
  const text = cleanLiveText(raw);
  if (!text) return current ? transcript : put(transcript, { id, text: "", final: false });
  if (current?.text === text) return transcript;
  return put(transcript, { id, text, final: false });
}
function withFinal(transcript, id, raw) {
  const current = find(transcript, id);
  if (current?.final) return transcript;
  const text = cleanLiveText(raw) || current?.text || "";
  return put(transcript, { id, text, final: true });
}
function settleAll(transcript) {
  if (transcript.segments.every((segment) => segment.final)) return transcript;
  return { segments: transcript.segments.map((segment) => ({ ...segment, final: true })) };
}
function isSettled(transcript) {
  return transcript.segments.every((segment) => segment.final);
}
function liveTranscriptParts(transcript) {
  const parts = [];
  for (const segment of transcript.segments) {
    if (!segment.text) continue;
    const last = parts[parts.length - 1];
    if (last && last.final === segment.final) last.text = `${last.text} ${segment.text}`;
    else parts.push({ text: segment.text, final: segment.final });
  }
  return parts.map((part, index) => index === 0 ? part : { ...part, text: ` ${part.text}` });
}
function liveTranscriptText(transcript) {
  return transcript.segments.map((segment) => segment.text).filter(Boolean).join(" ");
}
function fromRealtimeSlices(slices) {
  const ids = [...slices.keys()].sort((a, b) => a - b);
  const newest = ids[ids.length - 1];
  let transcript = EMPTY_LIVE_TRANSCRIPT;
  for (const id of ids) {
    const text = slices.get(id) ?? "";
    transcript = id === newest ? withInterim(transcript, id, text) : withFinal(transcript, id, text);
  }
  return transcript;
}
var LIVE_SEGMENT_PAUSE_MS = 700;
var LIVE_SEGMENT_MAX_MS = 2e4;
var LIVE_INTERIM_EVERY_MS = 900;
var LIVE_SEGMENT_LOOKBACK_MS = 400;
var LiveSegmenter = class {
  constructor(pauseMs = LIVE_SEGMENT_PAUSE_MS, maxMs = LIVE_SEGMENT_MAX_MS) {
    this.pauseMs = pauseMs;
    this.maxMs = maxMs;
  }
  startedAt = 0;
  heard = false;
  lastSpeechAt = 0;
  /** A new segment begins now. */
  begin(now) {
    this.startedAt = now;
    this.heard = false;
    this.lastSpeechAt = 0;
  }
  /** Whether anyone has spoken in the open segment. A segment of silence is never decoded. */
  hasSpeech() {
    return this.heard;
  }
  observe(speech, now) {
    if (speech) {
      this.heard = true;
      this.lastSpeechAt = now;
    }
    if (!this.heard) {
      this.startedAt = now;
      return "trim";
    }
    if (now - this.lastSpeechAt >= this.pauseMs) return "commit";
    if (now - this.startedAt >= this.maxMs) return "commit";
    return "continue";
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEFAULT_SILENCE_AFTER_SPEECH_MS,
  DEFAULT_SPEAKER_DRAIN_MS,
  EMPTY_LIVE_TRANSCRIPT,
  EMPTY_TURNS_BEFORE_STOP,
  FIRST_SPEECH_PASS_MAX_CHARS,
  I18N_KEYS,
  KOKORO_LANGUAGES,
  KOKORO_VOICE_CATALOG,
  LIVE_INTERIM_EVERY_MS,
  LIVE_SEGMENT_LOOKBACK_MS,
  LIVE_SEGMENT_MAX_MS,
  LIVE_SEGMENT_PAUSE_MS,
  LiveSegmenter,
  RECORDER_MIME_PREFERENCE,
  SILENCE_AFTER_SPEECH_CHOICES_MS,
  SPEAKER_DRAIN_CHOICES_MS,
  SPEECH_CHUNK_MAX_CHARS,
  SPEECH_MODELS,
  SPEECH_ONSET_LOOKBACK_MS,
  SPEECH_TAIL_HANGOVER_MS,
  STREAMING_WAV_DATA_BYTES,
  SpeechEndpointTimer,
  VOICE_DELAY_LABELS,
  VOICE_TURN_LABELS,
  WAV_HEADER_BYTES,
  WAV_HEADER_SCAN_BYTES,
  audioConfigView,
  audioFilename,
  availableKokoroLanguages,
  buildWavHeader,
  bytesPerSecond,
  canArmHandsFreeTurn,
  chooseRecorderMime,
  cleanLiveText,
  createSpeechClient,
  defaultStt,
  defaultTts,
  defaultVoice,
  firstRuntimeVoiceForLanguage,
  floatPcmWav,
  fromRealtimeSlices,
  getSpeechModel,
  initialVoiceSession,
  isSettled,
  joinPcmWavs,
  kokoroVoiceLabel,
  kokoroVoiceLanguage,
  listSpeechModels,
  liveTranscriptParts,
  liveTranscriptText,
  micShouldBeOpen,
  needsMultilingualSpeech,
  nextVoiceSession,
  planWavTrim,
  readWavFormat,
  resolveSttTarget,
  resolveTtsTarget,
  runtimeSpeechLanguages,
  runtimeVoiceLanguage,
  runtimeVoicesForLanguage,
  secondsLabel,
  settleAll,
  speechChunks,
  speechLanguageLabel,
  speechMayPlay,
  spokenText,
  standardKokoroVoices,
  streamingWavChunk,
  transcriptionLanguageFor,
  transcriptionLanguages,
  voiceForAppLanguage,
  whisperModelFor,
  withFinal,
  withInterim
});
