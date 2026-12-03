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
export type VoiceTurnMode = 'tap' | 'silence' | 'handsfree';

/**
 * What each mode is called, and what it does, in the user's words.
 *
 * Labelled by what HAPPENS rather than by the technique: "VAD" means nothing to the person choosing
 * it. Here rather than in either app's settings screen, because two surfaces already render this and
 * a third (desktop) is about to.
 */
export const VOICE_TURN_LABELS: Record<VoiceTurnMode, { label: string; description: string }> = {
  // One word each. The row shows three side by side and the selected mode's description sits above
  // them, so a multi-word label only wraps and knocks the row out of alignment without adding meaning.
  tap: { label: 'Manual', description: 'You start the recording and you stop it' },
  silence: { label: 'Auto', description: 'You start it; it ends when you stop speaking' },
  handsfree: { label: 'Hands-free', description: 'Starts when you speak, ends when you stop' },
};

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
export function canArmHandsFreeTurn(state: {
  mode: VoiceTurnMode;
  inVoiceMode: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  isGenerating: boolean;
  isAssistantSpeaking: boolean;
  /** The platform is subtracting our own output from the mic, so the assistant's voice cannot be
   *  mistaken for the person's. Without it the mic has to wait for the assistant to finish. */
  echoCancelled: boolean;
}): boolean {
  if (!state.inVoiceMode || state.mode !== 'handsfree') return false;
  if (state.isRecording || state.isTranscribing || state.isGenerating) return false;
  return state.echoCancelled || !state.isAssistantSpeaking;
}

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
export const DEFAULT_SILENCE_AFTER_SPEECH_MS = 5_000;
export const SILENCE_AFTER_SPEECH_CHOICES_MS: readonly number[] = [1_000, 2_000, 3_000, 5_000];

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
export const DEFAULT_SPEAKER_DRAIN_MS = 2_000;
export const SPEAKER_DRAIN_CHOICES_MS: readonly number[] = [500, 1_000, 2_000, 3_000];

/**
 * The two delays a person may choose, in their words. Here for the same reason as VOICE_TURN_LABELS:
 * more than one surface renders them, and two screens describing one setting differently is drift.
 */
export const VOICE_DELAY_LABELS = {
  silenceAfterSpeech: { label: 'End of turn', description: 'How long a pause ends your turn' },
  speakerDrain: {
    label: 'Listen again',
    description: 'The wait after a reply before the mic reopens. Too short and it hears its own voice.',
  },
} as const;

/** "0.5s", "2s" - one formatter, so every surface prints a delay the same way. */
export const secondsLabel = (ms: number): string => `${ms / 1000}s`;

/**
 * How long to wait when nothing has been said at all.
 *
 * Longer, deliberately: someone who taps record and then thinks for a moment has not finished, they
 * have not started. Ending that turn early sends an empty transcript and looks like a broken button.
 */
const SILENCE_BEFORE_SPEECH_MS = 8_000;

/**
 * How long hands-free waits for someone to start talking.
 *
 * Generous, because in hands-free the whole point is that the turn has not begun yet - ending it
 * because nobody has spoken for eight seconds would defeat it. Capped rather than unlimited so a
 * phone left in a pocket does not hold the microphone open forever.
 */
/**
 * Long, but NOT forever.
 *
 * A hands-free turn that never hears speech has to end by itself, or a mis-calibrated microphone looks
 * exactly like an app that has hung - which is what 120s felt like on device.
 */
const HANDSFREE_WAIT_FOR_SPEECH_MS = 20_000;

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
export const SPEECH_ONSET_LOOKBACK_MS = 400;

/**
 * How much trailing quiet a trimmed recording KEEPS.
 *
 * The end-of-turn window is dead air by definition - the turn only ended because nobody spoke through
 * the whole of it - but cutting flush to the last detected speech clips the tail of the final word
 * exactly the way cutting at the detection point clipped the first. The other end's
 * SPEECH_ONSET_LOOKBACK_MS, mirrored.
 */
export const SPEECH_TAIL_HANGOVER_MS = 300;

const SPEECH_OVER_FLOOR = 3;
const SPEECH_FLOOR_MARGIN = 0.006;

/** The floor follows quiet quickly and loud slowly, so a long sentence cannot drag it up into speech. */
/**
 * Buffers used to calibrate the noise floor, taking the QUIETEST rather than the first.
 *
 * The floor was seeded from buffer one. Open the mic just after the assistant spoke - a tail still in
 * the air, or a loud Android speaker - and that one buffer sets a floor so high the person's speech
 * never reaches 3x it. No speech means the end-of-speech timer never starts, so the turn does not end:
 * on device Android simply never stopped listening.
 *
 * A minimum over half a second cannot be poisoned by one loud buffer.
 */
const FLOOR_CALIBRATION_BUFFERS = 5;

/**
 * The loudest a NOISE floor is ever allowed to be.
 *
 * Calibrating on the quietest of five buffers fixed a loud tail poisoning the floor, but not the
 * opposite case: hands-free opens the mic immediately before someone talks, so if all five buffers are
 * their VOICE, the floor calibrates to speech and nothing can then exceed 3x it. The turn detects
 * nothing and waits out its timeout - which on device read as "VAD didn't trigger".
 *
 * A room's noise floor sits around 0.001-0.01; speech is an order of magnitude above. Anything past
 * this is not a floor, it is someone talking, so it is clamped and speech stays detectable.
 */
const FLOOR_CEILING = 0.015;

/**
 * The quietest a NOISE floor is ever allowed to be - the mirror of FLOOR_CEILING.
 *
 * A room sits around 0.001-0.01, so anything an order of magnitude below that is not a room: it is the
 * recorder warming up. Seen on Android with a standing fan running: the floor calibrated to 0.0001, so
 * the speech test collapsed to the bare margin (0.0063), the fan's own 0.008-0.04 cleared it on every
 * buffer, and `speech` was true forever. The turn then never ended - device logs showed quietMs never
 * passing 1.3s of a 5s window, and no ENDING line at all.
 *
 * There is already a guard for this exact shape one decimal place lower: `rms <= 0` was added when
 * Android's first buffer arrived as 0.0000. It now arrives as 0.0001, which is the same warm-up
 * silence and slips straight past it. A minimum is the guard that does not depend on the exact value.
 *
 * This one clamp is the whole fix, and it is enough because the floor can then MOVE: at 0.001 the bar
 * is 0.009, the quieter fan buffers fall under it, and those are the ones that let the floor rise until
 * it sits on the fan (measured: it converges to 0.0097 and the turn ends after 9s instead of never).
 *
 * Replayed against the device trace, it does NOT cost sustained speech: 12s of continuous talking at
 * 0.03, 0.05 and 0.09 all stay detected throughout and end ~4.9s after the speaker stops. An earlier
 * attempt let the floor climb through any unbroken "speech" after 3s instead - that ended a normal
 * 0.05 utterance 4.4s in, which is the very bug `alpha = speech ? 0` exists to prevent.
 */
const FLOOR_MINIMUM = 0.001;

const FLOOR_FALL = 0.25;
const FLOOR_RISE = 0.02;

/** How often the turn is re-checked. Silence delivers buffers too, but a device that stops
 *  delivering them entirely would otherwise never re-evaluate and never end the turn. */
const CHECK_EVERY_MS = 250;

export interface SpeechEndpointReading {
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
export type VoiceTurnLog = (line: string) => void;

export class SpeechEndpointTimer {
  private floor: number | null = null;
  private floorSamples = 0;
  private handsFree = false;
  private heardSpeech = false;
  private lastSpeechAt = 0;
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ended = true;
  private levelLogAt = 0;
  private silenceAfterSpeechMs = DEFAULT_SILENCE_AFTER_SPEECH_MS;

  constructor(
    private readonly onEnded: () => void,
    private readonly log: VoiceTurnLog = () => undefined,
  ) {}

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
  begin(
    now: number = Date.now(),
    opts: { handsFree?: boolean; silenceAfterSpeechMs?: number } = {},
  ): void {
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
  observeLevel(rms: number, now: number = Date.now()): SpeechEndpointReading {
    if (!Number.isFinite(rms) || rms < 0) return { speech: false, floor: this.floor ?? 0 };
    // A buffer of exact silence is the recorder warming up, not the room. On device Android's first
    // buffer arrived as rms=0.0000, which set floor=0.0000 and reduced the speech test to the bare
    // margin - so almost any sound counted as someone talking. Ignore it and wait for real audio.
    if (rms <= 0) return { speech: false, floor: this.floor ?? 0 };
    // Calibrating: keep the QUIETEST reading seen, so one loud buffer cannot set the floor.
    if (this.floor === null) {
      this.floor = rms;
      this.floorSamples = 1;
    } else if (this.floorSamples < FLOOR_CALIBRATION_BUFFERS) {
      this.floor = Math.min(this.floor, rms);
      this.floorSamples += 1;
    }
    // Never let a floor sit at speech level, however it got there - nor below what a room can be.
    if (this.floor > FLOOR_CEILING) this.floor = FLOOR_CEILING;
    if (this.floor < FLOOR_MINIMUM) this.floor = FLOOR_MINIMUM;
    // Classified against the CURRENT floor, before the floor moves.
    const speech = rms > this.floor * SPEECH_OVER_FLOOR + SPEECH_FLOOR_MARGIN;
    // The floor tracks the ROOM, not the speaker. It always follows quiet down, but speech is never
    // allowed to drag it up: on device a sustained sentence pushed it from 0.012 to 0.052, and a long
    // enough one would raise the bar above the speaker's own voice and end the turn mid-sentence.
    const alpha = rms < this.floor ? FLOOR_FALL : speech ? 0 : FLOOR_RISE;
    this.floor += alpha * (rms - this.floor);
    // Throttled: buffers arrive ~10x a second and the interesting thing is the trend.
    if (now - this.levelLogAt >= 1_000) {
      this.levelLogAt = now;
      this.log(
        `[VAD] rms=${rms.toFixed(4)} floor=${this.floor.toFixed(4)} speech=${speech} heard=${this.heardSpeech} quietMs=${this.heardSpeech ? now - this.lastSpeechAt : now - this.startedAt}`,
      );
    }
    if (speech) {
      this.heardSpeech = true;
      this.lastSpeechAt = now;
    }
    return { speech, floor: this.floor };
  }

  /** Whether the turn should end now. Public so it can be checked without waiting on a timer. */
  hasEnded(now: number = Date.now()): boolean {
    if (this.heardSpeech) return now - this.lastSpeechAt >= this.silenceAfterSpeechMs;
    return (
      now - this.startedAt >=
      (this.handsFree ? HANDSFREE_WAIT_FOR_SPEECH_MS : SILENCE_BEFORE_SPEECH_MS)
    );
  }

  /** True once speech has been heard at all - the difference between "paused" and "never started". */
  hasHeardSpeech(): boolean {
    return this.heardSpeech;
  }

  /**
   * Seconds of trailing quiet since speech was last heard, less the hangover - the dead air a
   * recording that stops NOW carries at its end. 0 until someone has spoken. Read at stop time
   * rather than stored, because the tail keeps growing until the moment the recorder closes; when
   * the turn ended on silence this is the person's whole chosen window, whatever they set it to.
   */
  quietTailSeconds(now: number = Date.now()): number {
    if (!this.heardSpeech) return 0;
    const quietMs = now - this.lastSpeechAt - SPEECH_TAIL_HANGOVER_MS;
    return quietMs > 0 ? quietMs / 1000 : 0;
  }

  /** Forget the turn. Called whenever transcription stops, however it stopped. */
  cancel(): void {
    this.clear();
    this.ended = true;
  }

  private check(now: number): void {
    if (this.ended || !this.hasEnded(now)) return;
    this.log(`[VAD] ENDING turn - heardSpeech=${this.heardSpeech}`);
    this.ended = true;
    this.clear();
    this.onEnded();
  }

  private clear(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }
}
