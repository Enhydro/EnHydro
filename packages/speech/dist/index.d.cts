/** Preference order for the recorder container. webm/opus first (Chrome/Firefox), then plain
 *  webm/ogg, then mp4/mpeg (Safari). The empty string result is the universal "let the UA decide". */
declare const RECORDER_MIME_PREFERENCE: readonly string[];
/**
 * Choose a recorder MIME type given a support predicate (MediaRecorder.isTypeSupported). Pure:
 * the predicate is injected so this is testable without a browser. Returns '' when none of the
 * preferred types are supported — the caller then constructs MediaRecorder with no options and
 * lets the UA choose (still valid).
 */
declare function chooseRecorderMime(isSupported: (mime: string) => boolean): string;
/** Map a recorder MIME type to an upload filename with the right extension. The STT backend keys
 *  off the extension, so this must track the container we actually recorded. */
declare function audioFilename(mime: string): string;
interface AudioEnv {
    /** Dedicated on-prem STT service base URL. Empty/undefined → use the gateway. */
    sttUrl?: string;
    /** Dedicated on-prem TTS service base URL. Empty/undefined → use the gateway. */
    ttsUrl?: string;
    /** The on-prem gateway aggregator base. Its /v1/audio/* is the default target. */
    gatewayUrl?: string;
}
/** Which backend a modality resolves to. */
type AudioBackend = 'dedicated' | 'gateway' | 'none';
interface ModalityTarget {
    backend: AudioBackend;
    /** Absolute URL the client should POST to. '' when backend === 'none'. */
    url: string;
    /** Whether this modality is usable (dedicated or gateway present). */
    available: boolean;
    /** Host to SHOW the operator. Mapped by the app-supplied displayHost fn. '' when unavailable. */
    displayHost: string;
}
/**
 * Maps an internal base URL to the host string shown to the operator. The host app injects this so
 * it controls display policy (the console maps loopback/private IP → mDNS host so no raw IP leaks).
 * Defaults to identity when the app doesn't care.
 */
type DisplayHostFn = (url: string) => string;
/**
 * Resolve the STT target: a dedicated service if configured, else the gateway's
 * /v1/audio/transcriptions, else none. Pure.
 */
declare function resolveSttTarget(env: AudioEnv, displayHost?: DisplayHostFn): ModalityTarget;
/**
 * Resolve the TTS target: a dedicated service if configured, else the gateway's /v1/audio/speech,
 * else none. Pure. Server TTS being 'none' is NOT fatal — the host may offer a fully-local browser
 * speechSynthesis fallback (also air-gap-safe), decided by `speakBackend`.
 */
declare function resolveTtsTarget(env: AudioEnv, displayHost?: DisplayHostFn): ModalityTarget;
/** Honest config view handed to the client so it renders the right enabled/disabled + tooltip. */
interface AudioConfigView {
    stt: {
        available: boolean;
        backend: AudioBackend;
        displayHost: string;
    };
    /** TTS: serverAvailable=false still allows the browser fallback (browserFallback always true). */
    tts: {
        serverAvailable: boolean;
        backend: AudioBackend;
        displayHost: string;
        browserFallback: true;
    };
}
/** Build the client-facing config view from env. Pure. */
declare function audioConfigView(env: AudioEnv, displayHost?: DisplayHostFn): AudioConfigView;

/** Failure reasons shared by both modalities. */
type SpeechFailure = {
    ok: false;
    reason: 'not-configured' | 'unavailable';
};
type TranscribeResult = {
    ok: true;
    text: string;
} | SpeechFailure;
type SpeakResult = {
    ok: true;
    body: ReadableStream<Uint8Array>;
    contentType: string;
} | SpeechFailure;
/**
 * Injects auth headers for a resolved target. Return the headers to merge onto the request. The
 * `extra` (e.g. content-type) is passed so the app can merge in one place. Default: no auth.
 */
type AuthHeadersFn = (target: ModalityTarget, extra?: Record<string, string>) => Record<string, string>;
interface SpeechClientOptions {
    /** App-resolved on-prem URLs (dedicated STT/TTS + gateway). */
    env: AudioEnv;
    /** Auth-header injector (app owns credentials). Default: none. */
    authHeaders?: AuthHeadersFn;
    /** Display-host mapper for `target.displayHost` (app display policy). Default: identity. */
    displayHost?: DisplayHostFn;
    /** Upstream timeout in ms. Default 110s (under a typical 120s route budget). */
    timeoutMs?: number;
    /** fetch impl (injectable for tests / non-browser). Default: global fetch. */
    fetchImpl?: typeof fetch;
}
/**
 * Create a speech client bound to an app's env + auth. Both methods are no-throw and return a
 * discriminated result. This is the ONE copy of the audio I/O shared by the console (+ desktop).
 */
declare function createSpeechClient(options: SpeechClientOptions): {
    transcribe: (audio: Blob, opts?: {
        filename: string;
        model?: string;
    }) => Promise<TranscribeResult>;
    speak: (text: string, opts?: {
        voice?: string;
        model?: string;
    }) => Promise<SpeakResult>;
};
type SpeechClient = ReturnType<typeof createSpeechClient>;

type SpeechKind = 'stt' | 'tts';
interface SpeechVoice {
    /** Voice id sent to the TTS endpoint. */
    id: string;
    /** Operator-facing voice name. */
    label: string;
    /** BCP-47 language tag derived from the runtime voice id. */
    language?: string;
}
interface SpeechLanguage {
    code: string;
    label: string;
}
interface RuntimeSpeechVoice {
    id: string;
    label?: string;
    /** Prefer runtime metadata. Kokoro id parsing is only a compatibility fallback. */
    language?: string;
    languageLabel?: string;
}
declare const KOKORO_LANGUAGES: readonly SpeechLanguage[];
/**
 * The cross-platform Kokoro voice menu. Apps may show only entries their live
 * runtime serves, but IDs, names, order and language labels always come from here.
 */
declare const KOKORO_VOICE_CATALOG: readonly SpeechVoice[];
/** Resolve the language encoded by a Kokoro voice id such as `af_heart`. */
declare function kokoroVoiceLanguage(voiceId: string): SpeechLanguage | undefined;
/** Return only the languages that the live runtime's voice list can synthesize. */
declare function availableKokoroLanguages(voiceIds: readonly string[]): SpeechLanguage[];
/**
 * Customer-facing language name for a runtime capability.
 *
 * Known product names stay stable. A newer runtime can add a BCP-47 language before the app is
 * updated, so use the platform language-name database instead of hiding that capability or showing
 * only a technical code.
 */
declare function speechLanguageLabel(code: string, runtimeLabel?: string): string;
/** Resolve a runtime voice language without making either app own Kokoro rules. */
declare function runtimeVoiceLanguage(voice: RuntimeSpeechVoice): SpeechLanguage | undefined;
/** Derive the selector from the active runtime. Unknown future languages remain visible. */
declare function runtimeSpeechLanguages(voices: readonly RuntimeSpeechVoice[]): SpeechLanguage[];
declare function runtimeVoicesForLanguage<T extends RuntimeSpeechVoice>(voices: readonly T[], language: string): T[];
declare function firstRuntimeVoiceForLanguage<T extends RuntimeSpeechVoice>(voices: readonly T[], language: string): T | undefined;
/** Stable customer-facing fallback name when a runtime supplies only a technical voice id. */
declare function kokoroVoiceLabel(voiceId: string): string;
/** Keep the shared voice order while excluding voices a runtime does not provide. */
declare function standardKokoroVoices(voiceIds: readonly string[]): SpeechVoice[];
/** Languages that the active transcription engine/model can accept as a hint. */
declare function transcriptionLanguages(engine: string, modelId?: string | null): readonly SpeechLanguage[];
interface SpeechModel {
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
/** The full catalog — STT then TTS. */
declare const SPEECH_MODELS: readonly SpeechModel[];
/** Default STT model id (preferred when the gateway serves it). */
declare const defaultStt = "parakeet";
/** Default TTS model id (preferred when the gateway serves it). */
declare const defaultTts = "orpheus";
/** List the catalog models for one modality (stt|tts). Pure. */
declare function listSpeechModels(kind: SpeechKind): readonly SpeechModel[];
/** Look up a model by id (any kind). Pure. */
declare function getSpeechModel(id: string): SpeechModel | undefined;
/** The default voice id for a TTS model (its first voice), or undefined for STT / no voices. */
declare function defaultVoice(modelId: string): string | undefined;
/**
 * The language names the voice settings show from this data. They are data, not JSX, so the apps'
 * translation collect pass reads this list: `offgrid-i18n collect ... --keys @offgrid/speech`.
 */
declare const I18N_KEYS: string[];

/**
 * The transcription language to use: the person's own pick when the model accepts it; else the app
 * language when the model accepts it; else auto-detect when the model offers it; else the model's only
 * language (an English-only model).
 */
declare function transcriptionLanguageFor(appCode: string, languages: readonly SpeechLanguage[], picked?: string | null): string;
/** True when dictation in this app language needs a multilingual model (every language but English). */
declare function needsMultilingualSpeech(appCode: string): boolean;
/**
 * The Whisper model id the quick download offers: the English-only build (`base.en`) for an English app,
 * the multilingual one (`base`) for every other language.
 */
declare function whisperModelFor(appCode: string, size?: string): string;
/**
 * The first voice that speaks the app language, in the runtime's order; undefined when none does.
 * Matches on the language alone, so app `en` takes an `en-US` voice and app `pt` a `pt-BR` one.
 */
declare function voiceForAppLanguage<T extends RuntimeSpeechVoice>(voices: readonly T[], appCode: string): T | undefined;

/**
 * When has the speaker finished talking?
 *
 * Decided from the AUDIO, not from the transcript.
 *
 * The first version of this watched the transcript settle, and it does not work. Whisper's realtime
 * mode re-decodes the whole accumulated buffer on every 3s slice, so the text keeps shifting while
 * the room is silent - punctuation moves, a word gets corrected - and "the transcript stopped
 * changing" never becomes true. It passed on a short clean phrase in a quiet room and failed on real
 * speech, which is the worst way for a check to be wrong.
 *
 * whisper.rn's own `useVad` does not end a turn either. In `rn-whisper.cpp`, `vad_simple` only gates
 * whether a slice gets DECODED, and `vad()` returns true outright whenever transcription is already
 * running. Nothing in the native path stops the recorder, so the decision has to be made here.
 *
 * So this listens to the microphone's loudness - an RMS per buffer from audioRecorderService, which
 * already runs alongside the realtime transcription - and ends the turn when the room goes quiet.
 */
/**
 * How a voice turn begins and ends. Defined ONCE, so the two apps cannot offer different modes or
 * describe the same mode differently.
 *
 *  - 'tap'       you start the recording and you stop it
 *  - 'silence'   you start it; it ends when you stop speaking
 *  - 'handsfree' you start listening; it begins when you speak and ends when you stop
 */
type VoiceTurnMode = 'tap' | 'silence' | 'handsfree';
/**
 * What each mode is called, and what it does, in the user's words.
 *
 * Labelled by what HAPPENS rather than by the technique: "VAD" means nothing to the person choosing
 * it. Here rather than in either app's settings screen, because two surfaces already render this and
 * a third (desktop) is about to.
 */
declare const VOICE_TURN_LABELS: Record<VoiceTurnMode, {
    label: string;
    description: string;
}>;
/** Silence after speech. Short, because this can only fire once someone has actually spoken. */
/**
 * Whether a hands-free turn may open the microphone right now.
 *
 * Hands-free means nobody taps anything, so SOMETHING has to decide when listening begins again once
 * a turn is over. Without this the mode was indistinguishable from tap-to-start: the first turn only
 * began because the person tapped, and after it ended on silence the microphone stayed shut.
 *
 * Every condition below is a reason NOT to arm:
 *  - not voice mode, or not hands-free: the person is driving the recorder themselves.
 *  - already recording: a turn is in flight.
 *  - transcribing or generating: the answer is still being produced. Opening the mic here records the
 *    room while nobody is listening to it, and arming silences speech that is about to start.
 *  - the assistant is speaking AND input is not echo-cancelled: the mic would hear the assistant's
 *    OWN voice, read it as the person talking, and end the turn on the assistant's words. With
 *    platform echo cancellation the speaker is subtracted from the mic, so listening THROUGH the
 *    assistant is safe - and that is what makes interrupting it possible at all.
 */
declare function canArmHandsFreeTurn(state: {
    mode: VoiceTurnMode;
    inVoiceMode: boolean;
    isRecording: boolean;
    isTranscribing: boolean;
    isGenerating: boolean;
    isAssistantSpeaking: boolean;
    /** The platform is subtracting our own output from the mic, so the assistant's voice cannot be
     *  mistaken for the person's. Without it the mic has to wait for the assistant to finish. */
    echoCancelled: boolean;
}): boolean;
/**
 * How long the room must stay quiet before a turn is over - the DEFAULT.
 *
 * Tuned DOWN to 900ms to cut perceived lag, which was wrong: on two devices talking to each other the
 * turns cut each other off mid-thought - device traces showed replies ending after 1.6s and 3.7s of
 * recording. A person pausing to think mid-sentence needs the recorder to wait, and so does another
 * device pausing between sentences. Latency is recoverable; a truncated question is not.
 *
 * That trade is the person's to make, not ours: quick questions want 1s, thinking aloud wants 5s. So
 * the default stays the patient one and settings offer these choices - defined here so every surface
 * offers the same ones.
 */
declare const DEFAULT_SILENCE_AFTER_SPEECH_MS = 5000;
declare const SILENCE_AFTER_SPEECH_CHOICES_MS: readonly number[];
/**
 * How long after the assistant stops before the microphone may open - the DEFAULT.
 *
 * A TTS engine reports "stopped" when it has finished handing samples to the audio device - not when
 * the last of them has physically left the speaker, and not when the room has stopped ringing. On
 * Android, with a loud speaker and no echo cancellation, opening the mic on that report captured the
 * assistant's own tail and fed it back as the person's next question.
 *
 * Not a race being papered over: the session already forbids a mic while the assistant speaks. This is
 * the physical difference between an engine going idle and a room going quiet, and 2s is what it took
 * on device - a shorter wait had Android recording its own tail. The person may shorten it; the floor
 * is 500ms rather than 0 because 0 reproduces that bug on every loud speaker.
 */
declare const DEFAULT_SPEAKER_DRAIN_MS = 2000;
declare const SPEAKER_DRAIN_CHOICES_MS: readonly number[];
/**
 * The two delays a person may choose, in their words. Here for the same reason as VOICE_TURN_LABELS:
 * more than one surface renders them, and two screens describing one setting differently is drift.
 */
declare const VOICE_DELAY_LABELS: {
    readonly silenceAfterSpeech: {
        readonly label: "End of turn";
        readonly description: "How long a pause ends your turn";
    };
    readonly speakerDrain: {
        readonly label: "Listen again";
        readonly description: "The wait after a reply before the mic reopens. Too short and it hears its own voice.";
    };
};
/** "0.5s", "2s" - one formatter, so every surface prints a delay the same way. */
declare const secondsLabel: (ms: number) => string;
/**
 * How far above the noise floor counts as speech.
 *
 * Relative rather than absolute: a phone on a desk in a quiet room and the same phone in a cafe have
 * very different floors, and one fixed number cannot serve both. The additive margin stops a silent
 * room, where the floor sits near zero, from hearing its own hiss as speech.
 */
/**
 * How far BEFORE the moment speech was confirmed a recording should really start.
 *
 * Speech is only confirmed after SPEECH_OVER_FLOOR consecutive buffers above the floor, so the moment
 * we notice is already several buffers behind the moment it began. Cutting a file at the noticing
 * point removes the first syllable - short openers ("no", "hey") lose most of themselves and get
 * transcribed wrong. Looking back covers the detection delay plus a little room to breathe.
 *
 * Lives here because the delay is a property of THIS decision, not of any host's recorder.
 */
declare const SPEECH_ONSET_LOOKBACK_MS = 400;
/**
 * How much trailing quiet a trimmed recording KEEPS.
 *
 * The end-of-turn window is dead air by definition - the turn only ended because nobody spoke through
 * the whole of it - but cutting flush to the last detected speech clips the tail of the final word
 * exactly the way cutting at the detection point clipped the first. The other end's
 * SPEECH_ONSET_LOOKBACK_MS, mirrored.
 */
declare const SPEECH_TAIL_HANGOVER_MS = 300;
interface SpeechEndpointReading {
    /** Whether this buffer sounded like speech. */
    speech: boolean;
    /** The adapting noise floor, exposed so a decision can be explained. */
    floor: number;
}
/**
 * Hears the room and decides when the turn is over.
 *
 * Separate from WhisperService because ending a turn is a decision about audio, and the service is
 * about transcription. The timer lives with the state that justifies it, so a stale timer cannot
 * fire against fresh state.
 */
/** Where the decision narrates itself. Injected, because a shared module has no host logger. */
type VoiceTurnLog = (line: string) => void;
declare class SpeechEndpointTimer {
    private readonly onEnded;
    private readonly log;
    private floor;
    private floorSamples;
    private handsFree;
    private heardSpeech;
    private lastSpeechAt;
    private startedAt;
    private timer;
    private ended;
    private levelLogAt;
    private silenceAfterSpeechMs;
    constructor(onEnded: () => void, log?: VoiceTurnLog);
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
    begin(now?: number, opts?: {
        handsFree?: boolean;
        silenceAfterSpeechMs?: number;
    }): void;
    /** One buffer of microphone loudness. */
    observeLevel(rms: number, now?: number): SpeechEndpointReading;
    /** Whether the turn should end now. Public so it can be checked without waiting on a timer. */
    hasEnded(now?: number): boolean;
    /** True once speech has been heard at all - the difference between "paused" and "never started". */
    hasHeardSpeech(): boolean;
    /**
     * Seconds of trailing quiet since speech was last heard, less the hangover - the dead air a
     * recording that stops NOW carries at its end. 0 until someone has spoken. Read at stop time
     * rather than stored, because the tail keeps growing until the moment the recorder closes; when
     * the turn ended on silence this is the person's whole chosen window, whatever they set it to.
     */
    quietTailSeconds(now?: number): number;
    /** Forget the turn. Called whenever transcription stops, however it stopped. */
    cancel(): void;
    private check;
    private clear;
}

/**
 * Trimming the silence off BOTH ENDS of a recorded WAV.
 *
 * Hands-free opens the microphone before anyone speaks, so the person's first word is never clipped -
 * the cost is a note that begins with however long they took to start. And a turn that ends on
 * silence ends because nobody spoke for the WHOLE end-of-turn window, so the note carries that window
 * as dead air at its end - a 0:02 label over a seven-second file. Voice notes are real artifacts here:
 * they play back and they sync, so that dead air is not cosmetic.
 *
 * PURE and platform-free: bytes and numbers in, bytes and numbers out. The host reads and writes the
 * file. It lives in the shared package because a recorder that opens early is not a mobile idea - the
 * desktop recorder has the same problem and must not grow a second answer to it.
 *
 * Deliberately NOT a general audio library: this parses enough of a RIFF/WAVE header to find the PCM
 * and rewrites a canonical 44-byte header in front of the part we keep. Anything it does not
 * understand it refuses, so a file we cannot reason about is left exactly as it was.
 */
/** A canonical PCM WAV header is 44 bytes: RIFF(12) + fmt (24) + data(8). */
declare const WAV_HEADER_BYTES = 44;
/** Enough of the start of the file to hold any header we are willing to parse. */
declare const WAV_HEADER_SCAN_BYTES = 4096;
interface WavFormat {
    sampleRate: number;
    channels: number;
    bitsPerSample: number;
    /** Byte offset of the first PCM sample. */
    dataStart: number;
    /** Length of the PCM payload in bytes, as declared by the data chunk. */
    dataBytes: number;
}
interface WavTrimPlan {
    format: WavFormat;
    /** Byte offset to start copying from — always sample-aligned. */
    copyFrom: number;
    /** How many bytes of PCM the trimmed file keeps. */
    copyBytes: number;
    /** The 44-byte header describing the kept payload. */
    header: Uint8Array;
    /** How much audio was actually dropped, for logging honestly. */
    droppedSeconds: number;
}
/**
 * Read the format and locate the PCM, walking the chunk list.
 *
 * Chunk-walking rather than assuming 44 bytes: recorders legitimately insert LIST/fact chunks before
 * `data`, and slicing at a guessed offset would emit noise. Returns undefined for anything unexpected -
 * a caller that cannot plan must keep the original file.
 */
declare function readWavFormat(head: Uint8Array): WavFormat | undefined;
/** Bytes of PCM per second of audio. */
declare const bytesPerSecond: (format: WavFormat) => number;
/**
 * The canonical 44-byte PCM header for a payload of `dataBytes`.
 *
 * Rewritten from scratch rather than patched: the sizes in the original describe the untrimmed file,
 * and a header whose declared length disagrees with the payload is what makes a player report the
 * wrong duration or refuse the file outright.
 */
declare function buildWavHeader(format: WavFormat, dataBytes: number): Uint8Array;
/**
 * What to keep, given when speech actually started and how much dead air trails it.
 *
 * `keepFromSeconds` (the front cut) and `dropTailSeconds` (the end cut) are clamped into the file and
 * snapped DOWN to a frame boundary: cutting mid-sample shifts every following byte into the wrong
 * channel/half-sample and turns speech into static.
 *
 * Returns undefined when there is nothing worth doing - unparsable header, nothing to drop, or a trim
 * that would leave no audio. The caller then keeps the original file, which is always safe.
 */
declare function planWavTrim(head: Uint8Array, keepFromSeconds: number, fileBytes: number, dropTailSeconds?: number): WavTrimPlan | undefined;
/**
 * Several PCM WAVs of the same format as one file, in order: one canonical header, then each
 * file's samples. Speech is made in passes (an engine reads only so much at once), and the listener
 * gets one clip. Returns undefined when any file cannot be read or the formats differ.
 */
declare function joinPcmWavs(wavs: readonly Uint8Array[]): Uint8Array | undefined;
/** The size a streaming WAV header declares: unknown, as streaming encoders write it. */
declare const STREAMING_WAV_DATA_BYTES: number;
/**
 * One pass of a WAV sent as a stream, sentence by sentence: the first pass carries a header whose
 * sizes say "unknown length", every pass carries its own samples. Played in order, the chunks are
 * one clip. Undefined when the WAV cannot be read.
 */
declare function streamingWavChunk(wav: Uint8Array, first: boolean): Uint8Array | undefined;
/**
 * Mono float samples (-1..1, as Web Audio delivers them) as a 16-bit PCM WAV, the format every local
 * speech engine reads without a decoder. Live transcription sends each segment this way.
 */
declare function floatPcmWav(samples: Float32Array, sampleRate: number): Uint8Array;

/**
 * A voice session is in exactly ONE of four states.
 *
 *   LISTEN  - the microphone is open
 *   SPEAK   - the assistant has the floor: transcribing, thinking, then talking
 *   STOPPED - nothing is happening after an automatic or mode-driven stop
 *   USER_FORCED_STOPPED - the person stopped hands-free mode; automation cannot leave this state
 *
 * That is the whole model, and it is deliberately smaller than what it replaces. Exclusion between
 * listening and speaking used to be enforced with a lock: tokens, a waiter queue, a drain flag, a
 * module-level owner, and separate booleans for "suspended", "awaiting speech" and "reply in flight" -
 * nine pieces of state describing three. Nine booleans have hundreds of combinations, and each illegal
 * one had to be found on a device and patched: a reply that kept a token, a mic that queued behind
 * itself, an arm that never fired.
 *
 * A variable cannot hold two values at once, so exclusion here is free. There is nothing to acquire,
 * nothing to release, and no combination to get wrong.
 *
 * The one rule that is not symmetric: leaving STOPPED is only ever the person's doing. A stop means
 * stop - the session must never talk itself back into listening.
 */
type VoiceSessionState = 'listen' | 'speak' | 'stopped' | 'user_forced_stopped';
/**
 * What the assistant is DOING while it holds the floor.
 *
 * A label, not a state. `state` decides who may use the microphone and the speaker; `phase` only says
 * what to show a person - "Transcribing", "Loading the model", "Thinking", "Speaking" - and it is what
 * other devices need in order to follow along, since a peer seeing only "speak" learns nothing about
 * progress.
 *
 * Deliberately NOT more states: adding transcribing/loading/thinking as states would multiply the
 * combinations that broke this before, and none of them change who owns the audio.
 */
type VoiceSessionPhase = 'idle' | 'listening'
/** Listening AND a voice has been heard, so words are actually being captured. */
 | 'recording' | 'transcribing' | 'loadingModel' | 'thinking' | 'talking';
type VoiceSessionEvent = 
/** The person tapped to begin, or to resume after stopping. */
'userStart'
/**
 * The person's turn ended with audio to work on - by silence or by their finger.
 *
 * This is what hands the floor over, and it happens BEFORE any reply exists. Without it the session
 * still claimed to be listening while it transcribed and generated, so a reply could arrive while a
 * microphone was open - the only reason anything needed queueing.
 */
 | 'turnCaptured'
/** Text-mode dictation finished or was cancelled; no assistant turn follows. */
 | 'dictationFinished'
/** The person tapped stop. The only route into USER_FORCED_STOPPED. */
 | 'userStop'
/** A reply is ready to be spoken. */
 | 'replyReady'
/** The reply has finished playing, and the speaker has drained. */
 | 'replyFinished'
/** A captured turn yielded no transcript, so there is nothing to reply to. */
 | 'nothingHeard'
/** A voice was heard, so the open microphone is now capturing someone rather than waiting. */
 | 'speechHeard'
/**
 * The person pressed play on a SAVED message. Their tap - so, like userStart, it may leave any
 * state, including stopped. It takes the floor because the speaker is one resource: the mic must
 * shut while anything at all is playing, or the recorder hears the replay as a person.
 */
 | 'replayStarted'
/** The replay went quiet - finished, paused, or stopped. Returns the floor where it was borrowed. */
 | 'replayEnded'
/** Progress WITHIN the assistant's turn. Each only relabels; none change who owns the audio. */
 | 'transcribing' | 'loadingModel' | 'thinking' | 'talking'
/** Voice mode was left, or the app is starting fresh. */
 | 'reset';
/**
 * How many empty turns in a row before the session gives up and stops.
 *
 * `nothingHeard` returns to LISTEN because it is not the person's doing, which is what the rule
 * requires. Unbounded, that spins: on device it recorded, transcribed nothing and re-listened three
 * times in eight seconds. Two strikes honours the rule and cannot loop.
 */
declare const EMPTY_TURNS_BEFORE_STOP = 2;
interface VoiceSession {
    state: VoiceSessionState;
    /** What to show, and what to tell other devices. Never governs the microphone or the speaker. */
    phase: VoiceSessionPhase;
    /** Consecutive turns that produced no transcript. Reset by any real progress. */
    emptyTurns: number;
    /**
     * Present exactly while a MANUAL REPLAY of a saved message holds the floor: where the floor goes
     * back when the replay ends. A replay is a detour, not a turn - a stopped session must come back
     * stopped, and a hands-free session that was listening goes back to listening. Every transition
     * that hands the floor elsewhere constructs a fresh session without this field, so it cannot
     * outlive the replay it describes.
     */
    replayReturnsTo?: 'listen' | 'stopped' | 'user_forced_stopped';
}
declare const initialVoiceSession: (handsFree: boolean) => VoiceSession;
/**
 * The next session, given an event. PURE: no timers, no I/O, no platform.
 *
 * Unknown or impossible pairings return the session unchanged rather than throwing. A voice UI that
 * crashed on an unexpected event would be worse than one that ignored it, and "ignored" is visible in
 * the log because the caller reports every transition.
 */
declare function nextVoiceSession(session: VoiceSession, event: VoiceSessionEvent, handsFree: boolean): VoiceSession;
/** The microphone may be open only here. */
declare const micShouldBeOpen: (session: VoiceSession) => boolean;
/** Audio may play only here. */
declare const speechMayPlay: (session: VoiceSession) => boolean;

/** The text with pictographs removed and the spacing they leave behind tidied. */
declare function spokenText(text: string): string;
/**
 * Most characters one speech pass takes. Kokoro reads at most 510 phoneme tokens per pass and
 * silently drops the rest; English runs about one token per character (measured 2026-10-15: 113
 * chars → 125 tokens, 317 → 310, 1050 → cut at 512). 300 leaves room for numbers and names that
 * phonemize long.
 */
declare const SPEECH_CHUNK_MAX_CHARS = 300;
/**
 * Longest first pass before a long opening sentence starts with its first clause instead. The
 * first pass is what the listener waits for: measured 2026-10-15 in the live app, a 27-character
 * opening was ready in 0.64 s and a 130-character one in 2.7-3.0 s.
 */
declare const FIRST_SPEECH_PASS_MAX_CHARS = 100;
/**
 * The spoken text cut into passes a speech engine reads whole, in order, losing nothing.
 *
 * Cut at sentence ends, then at clause punctuation, then between words. The first pass is the
 * first sentence (a long one: its opening clauses), so the voice starts as soon as that is ready.
 * Each later pass holds at most twice the previous one, up to `maxChars`: a pass is then made while
 * the one before it plays, instead of the voice stopping after one short sentence to wait for a
 * long one (measured: a 27-character opening followed by a 290-character pass left ~4.5 s of
 * silence). PURE: text in, passes out.
 */
declare function speechChunks(text: string, maxChars?: number): string[];

/**
 * Live transcription: words on screen while the person is still speaking.
 *
 * PURE and platform-free. Each app feeds it what its local engine hears, in its own pieces:
 *  - desktop cuts the microphone into segments at pauses and runs whisper on each one;
 *  - mobile gets whisper.rn's realtime slices.
 * Both are the same shape: numbered pieces whose text is first a guess (interim) and later settled
 * (final). This module owns that shape, so the two apps cannot disagree about what is shown or what
 * gets sent.
 *
 * The one promise it keeps: words never vanish. An interim guess is replaced only by better text for
 * the same piece. A final pass that hears nothing keeps the last guess instead of erasing it, and an
 * empty interim never clears one that already had words.
 */
/** One piece of the recording and what was heard in it. */
interface LiveSegment {
    /** Position in the recording. Pieces are shown in this order, whatever order they settle in. */
    readonly id: number;
    readonly text: string;
    /** Settled: this text will not change again. */
    readonly final: boolean;
}
interface LiveTranscript {
    /** Sorted by id. */
    readonly segments: readonly LiveSegment[];
}
/** A run of text to draw, settled or still a guess. Adjacent pieces of the same kind are merged. */
interface LiveTranscriptPart {
    readonly text: string;
    readonly final: boolean;
}
declare const EMPTY_LIVE_TRANSCRIPT: LiveTranscript;
/**
 * Whisper's own markers for "nothing said here": [BLANK_AUDIO], [ Silence ], (music), and so on.
 * Stripped from every piece, so a marker is never shown and never sent as the person's words.
 */
declare function cleanLiveText(raw: string): string;
/**
 * A newer guess for a piece still being spoken or decoded.
 *
 * Ignored once the piece has settled: a slow interim pass that lands after the final one must not
 * drag the settled text back. An empty guess never clears a guess that had words.
 */
declare function withInterim(transcript: LiveTranscript, id: number, raw: string): LiveTranscript;
/**
 * The settled text for a piece. When the final pass hears nothing (or fails, passed as ''), the last
 * guess for that piece is kept and settled instead: what was on screen is never taken away.
 */
declare function withFinal(transcript: LiveTranscript, id: number, raw: string): LiveTranscript;
/** Settles every piece still showing a guess, keeping its words. For when no final pass will come. */
declare function settleAll(transcript: LiveTranscript): LiveTranscript;
/** True when nothing is still a guess. */
declare function isSettled(transcript: LiveTranscript): boolean;
/**
 * What to draw, in recording order: settled runs and guessed runs, each joined with single spaces.
 * A settled piece after a guessed one is still drawn in its place, so text never jumps around.
 */
declare function liveTranscriptParts(transcript: LiveTranscript): LiveTranscriptPart[];
/** Everything heard so far, settled and guessed, as one line of text. */
declare function liveTranscriptText(transcript: LiveTranscript): string;
/**
 * Mobile's realtime slices, as a transcript. whisper.rn re-sends a slice as it grows and moves to the
 * next once the slice is full, so every slice before the newest one is settled.
 */
declare function fromRealtimeSlices(slices: ReadonlyMap<number, string>): LiveTranscript;
/** A pause this long after speech ends a segment: long enough to be a breath, short enough to feel live. */
declare const LIVE_SEGMENT_PAUSE_MS = 700;
/** A segment is cut here even mid-speech, so no single decode grows long enough to lag. */
declare const LIVE_SEGMENT_MAX_MS = 20000;
/** How often the open segment gets a fresh guess. */
declare const LIVE_INTERIM_EVERY_MS = 900;
/** Audio kept from before speech began, so the first syllable is not clipped off. */
declare const LIVE_SEGMENT_LOOKBACK_MS = 400;
type LiveSegmentAction = 
/** Keep recording into the open segment. */
'continue'
/** The open segment is done: settle it and start the next. */
 | 'commit'
/** Nothing has been said in this segment: drop its audio except the lookback. */
 | 'trim';
/**
 * Where to cut the microphone into segments, from whether each buffer sounded like speech.
 *
 * It takes the speech/no-speech verdict rather than loudness, so the one noise-floor rule in
 * SpeechEndpointTimer stays the only judge of what counts as speech.
 */
declare class LiveSegmenter {
    private readonly pauseMs;
    private readonly maxMs;
    private startedAt;
    private heard;
    private lastSpeechAt;
    constructor(pauseMs?: number, maxMs?: number);
    /** A new segment begins now. */
    begin(now: number): void;
    /** Whether anyone has spoken in the open segment. A segment of silence is never decoded. */
    hasSpeech(): boolean;
    observe(speech: boolean, now: number): LiveSegmentAction;
}

export { type AudioBackend, type AudioConfigView, type AudioEnv, type AuthHeadersFn, DEFAULT_SILENCE_AFTER_SPEECH_MS, DEFAULT_SPEAKER_DRAIN_MS, type DisplayHostFn, EMPTY_LIVE_TRANSCRIPT, EMPTY_TURNS_BEFORE_STOP, FIRST_SPEECH_PASS_MAX_CHARS, I18N_KEYS, KOKORO_LANGUAGES, KOKORO_VOICE_CATALOG, LIVE_INTERIM_EVERY_MS, LIVE_SEGMENT_LOOKBACK_MS, LIVE_SEGMENT_MAX_MS, LIVE_SEGMENT_PAUSE_MS, type LiveSegment, type LiveSegmentAction, LiveSegmenter, type LiveTranscript, type LiveTranscriptPart, type ModalityTarget, RECORDER_MIME_PREFERENCE, type RuntimeSpeechVoice, SILENCE_AFTER_SPEECH_CHOICES_MS, SPEAKER_DRAIN_CHOICES_MS, SPEECH_CHUNK_MAX_CHARS, SPEECH_MODELS, SPEECH_ONSET_LOOKBACK_MS, SPEECH_TAIL_HANGOVER_MS, STREAMING_WAV_DATA_BYTES, type SpeakResult, type SpeechClient, type SpeechClientOptions, type SpeechEndpointReading, SpeechEndpointTimer, type SpeechFailure, type SpeechKind, type SpeechLanguage, type SpeechModel, type SpeechVoice, type TranscribeResult, VOICE_DELAY_LABELS, VOICE_TURN_LABELS, type VoiceSession, type VoiceSessionEvent, type VoiceSessionState, type VoiceTurnLog, type VoiceTurnMode, WAV_HEADER_BYTES, WAV_HEADER_SCAN_BYTES, type WavFormat, type WavTrimPlan, audioConfigView, audioFilename, availableKokoroLanguages, buildWavHeader, bytesPerSecond, canArmHandsFreeTurn, chooseRecorderMime, cleanLiveText, createSpeechClient, defaultStt, defaultTts, defaultVoice, firstRuntimeVoiceForLanguage, floatPcmWav, fromRealtimeSlices, getSpeechModel, initialVoiceSession, isSettled, joinPcmWavs, kokoroVoiceLabel, kokoroVoiceLanguage, listSpeechModels, liveTranscriptParts, liveTranscriptText, micShouldBeOpen, needsMultilingualSpeech, nextVoiceSession, planWavTrim, readWavFormat, resolveSttTarget, resolveTtsTarget, runtimeSpeechLanguages, runtimeVoiceLanguage, runtimeVoicesForLanguage, secondsLabel, settleAll, speechChunks, speechLanguageLabel, speechMayPlay, spokenText, standardKokoroVoices, streamingWavChunk, transcriptionLanguageFor, transcriptionLanguages, voiceForAppLanguage, whisperModelFor, withFinal, withInterim };
