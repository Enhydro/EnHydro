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

export type VoiceSessionState = 'listen' | 'speak' | 'stopped' | 'user_forced_stopped';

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
type VoiceSessionPhase =
  | 'idle'
  | 'listening'
  /** Listening AND a voice has been heard, so words are actually being captured. */
  | 'recording'
  | 'transcribing'
  | 'loadingModel'
  | 'thinking'
  | 'talking';

export type VoiceSessionEvent =
  /** The person tapped to begin, or to resume after stopping. */
  | 'userStart'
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
  | 'transcribing'
  | 'loadingModel'
  | 'thinking'
  | 'talking'
  /** Voice mode was left, or the app is starting fresh. */
  | 'reset';

/**
 * How many empty turns in a row before the session gives up and stops.
 *
 * `nothingHeard` returns to LISTEN because it is not the person's doing, which is what the rule
 * requires. Unbounded, that spins: on device it recorded, transcribed nothing and re-listened three
 * times in eight seconds. Two strikes honours the rule and cannot loop.
 */
export const EMPTY_TURNS_BEFORE_STOP = 2;

export interface VoiceSession {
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

export const initialVoiceSession = (handsFree: boolean): VoiceSession => ({
  // Hands-free begins listening; every other mode waits to be asked. The mode chooses the starting
  // state and nothing else - which is why there is one code path for all three modes.
  state: handsFree ? 'listen' : 'stopped',
  phase: handsFree ? 'listening' : 'idle',
  emptyTurns: 0,
});

/**
 * The next session, given an event. PURE: no timers, no I/O, no platform.
 *
 * Unknown or impossible pairings return the session unchanged rather than throwing. A voice UI that
 * crashed on an unexpected event would be worse than one that ignored it, and "ignored" is visible in
 * the log because the caller reports every transition.
 */
export function nextVoiceSession(
  session: VoiceSession,
  event: VoiceSessionEvent,
  handsFree: boolean,
): VoiceSession {
  const userForcedStopOwnsSession =
    session.state === 'user_forced_stopped' ||
    session.replayReturnsTo === 'user_forced_stopped';
  const isUserDrivenEvent =
    event === 'userStart' ||
    event === 'userStop' ||
    event === 'replayStarted' ||
    event === 'replayEnded';
  if (userForcedStopOwnsSession && !isUserDrivenEvent) return session;

  switch (event) {
    case 'userStop':
      // The only way in, and it clears the strike count so a resumed session starts fresh.
      return { state: 'user_forced_stopped', phase: 'idle', emptyTurns: 0 };

    case 'userStart':
      // The only way out of STOPPED - and nothing more. A session already listening is returned
      // UNCHANGED: rewinding `phase` to 'listening' mid-sentence tells every surface the person stopped
      // speaking when they did not, and clearing `emptyTurns` forgives strikes the session had really
      // earned. Barging in from SPEAK still works - their tap may leave any other state.
      return session.state === 'listen'
        ? session
        : { state: 'listen', phase: 'listening', emptyTurns: 0 };

    case 'reset':
      return initialVoiceSession(handsFree);

    case 'turnCaptured':
      // The assistant's turn begins the moment the person's ends. SPEAK covers thinking as well as
      // talking, because in both the assistant holds the floor and the mic must stay shut.
      return session.state === 'listen'
        ? { state: 'speak', phase: 'transcribing', emptyTurns: 0 }
        : session;

    case 'dictationFinished':
      // Dictation only edits a text draft. It never owns a reply/TTS cycle, so
      // completion releases the floor instead of waiting for replyFinished. A
      // stale dictation callback cannot stop hands-free mode or interrupt replay.
      if (handsFree || session.replayReturnsTo) return session;
      return session.state === 'listen' || session.state === 'speak'
        ? { state: 'stopped', phase: 'idle', emptyTurns: 0 }
        : session;

    case 'replyReady':
      // Normally a no-op: the floor was handed over at turnCaptured. It still matters for a reply that
      // arrives with no captured turn behind it - and after a stop it must neither play nor resume.
      return session.state === 'stopped'
        ? session
        : { state: 'speak', phase: 'talking', emptyTurns: 0 };

    case 'replyFinished':
      // A stale drain from an earlier reply must not move the floor out from under a replay.
      if (session.state !== 'speak' || session.replayReturnsTo) return session;
      // Hands-free hands the floor back on its own. Anything else waits to be asked again.
      return handsFree
        ? { state: 'listen', phase: 'listening', emptyTurns: 0 }
        : { state: 'stopped', phase: 'idle', emptyTurns: 0 };

    case 'replayStarted':
      // Where the floor returns is decided NOW, from the state the replay found: a session that was
      // listening resumes listening, everything else comes back stopped. Deciding it at the end would
      // need the end to know the beginning, which is this field's whole job. A replay chained onto a
      // replay - a seek, the next file - keeps the ORIGINAL return address: the detour began where it
      // began, and a seek must not turn "back to listening" into "back to stopped".
      return {
        state: 'speak',
        phase: 'talking',
        emptyTurns: session.emptyTurns,
        replayReturnsTo:
          session.replayReturnsTo ??
          (session.state === 'listen'
            ? 'listen'
            : session.state === 'user_forced_stopped'
              ? 'user_forced_stopped'
              : 'stopped'),
      };

    case 'replayEnded':
      // Only a replay may end a replay. Anything else reporting quiet - a stale player callback after
      // the person already stopped or restarted the session - changes nothing.
      if (session.state !== 'speak' || !session.replayReturnsTo) return session;
      if (session.replayReturnsTo === 'listen') {
        return { state: 'listen', phase: 'listening', emptyTurns: session.emptyTurns };
      }
      return {
        state: session.replayReturnsTo,
        phase: 'idle',
        emptyTurns: 0,
      };

    case 'nothingHeard': {
      // A late empty-transcript verdict must not move the floor out from under a replay either.
      if (
        session.state === 'stopped' ||
        session.state === 'user_forced_stopped' ||
        session.replayReturnsTo
      ) return session;
      const emptyTurns = session.emptyTurns + 1;
      if (!handsFree || emptyTurns >= EMPTY_TURNS_BEFORE_STOP) {
        return { state: 'stopped', phase: 'idle', emptyTurns: 0 };
      }
      return { state: 'listen', phase: 'listening', emptyTurns };
    }

    case 'speechHeard':
      // Relabels the listening state so a surface can say "recording you" instead of "waiting". It does
      // NOT change state: the microphone was already open, which is the only thing state governs.
      return session.state === 'listen' ? { ...session, phase: 'recording' } : session;

    case 'transcribing':
    case 'loadingModel':
    case 'thinking':
    case 'talking':
      // Relabel only, and only while the assistant actually holds the floor - progress reported after a
      // stop must not make a stopped session look busy.
      return session.state === 'speak' ? { ...session, phase: event } : session;

    default:
      return session;
  }
}

/** The microphone may be open only here. */
export const micShouldBeOpen = (session: VoiceSession): boolean => session.state === 'listen';

/** Audio may play only here. */
export const speechMayPlay = (session: VoiceSession): boolean => session.state === 'speak';
