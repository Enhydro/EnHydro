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
export interface LiveSegment {
  /** Position in the recording. Pieces are shown in this order, whatever order they settle in. */
  readonly id: number;
  readonly text: string;
  /** Settled: this text will not change again. */
  readonly final: boolean;
}

export interface LiveTranscript {
  /** Sorted by id. */
  readonly segments: readonly LiveSegment[];
}

/** A run of text to draw, settled or still a guess. Adjacent pieces of the same kind are merged. */
export interface LiveTranscriptPart {
  readonly text: string;
  readonly final: boolean;
}

export const EMPTY_LIVE_TRANSCRIPT: LiveTranscript = { segments: [] };

function stripBracketed(text: string, open: string, close: string): string {
  let start = text.indexOf(open);
  if (start === -1) return text;
  let out = '';
  let cursor = 0;
  while (start !== -1) {
    const end = text.indexOf(close, start + 1);
    if (end === -1) break;
    out += text.slice(cursor, start) + ' ';
    cursor = end + 1;
    start = text.indexOf(open, cursor);
  }
  return cursor === 0 ? text : out + text.slice(cursor);
}

/**
 * Whisper's own markers for "nothing said here": [BLANK_AUDIO], [ Silence ], (music), and so on.
 * Stripped from every piece, so a marker is never shown and never sent as the person's words.
 */
export function cleanLiveText(raw: string): string {
  if (!raw) return '';
  const noBrackets = stripBracketed(raw, '[', ']');
  const noParens = stripBracketed(noBrackets, '(', ')');
  const stripped = noParens.replace(/\s+/g, ' ').trim();
  // Only punctuation left: nothing was said. Letters and numbers of any script count as speech.
  return /[\p{L}\p{N}]/u.test(stripped) ? stripped : '';
}

function put(transcript: LiveTranscript, next: LiveSegment): LiveTranscript {
  const segments = transcript.segments.filter((segment) => segment.id !== next.id);
  segments.push(next);
  segments.sort((a, b) => a.id - b.id);
  return { segments };
}

function find(transcript: LiveTranscript, id: number): LiveSegment | undefined {
  return transcript.segments.find((segment) => segment.id === id);
}

/**
 * A newer guess for a piece still being spoken or decoded.
 *
 * Ignored once the piece has settled: a slow interim pass that lands after the final one must not
 * drag the settled text back. An empty guess never clears a guess that had words.
 */
export function withInterim(transcript: LiveTranscript, id: number, raw: string): LiveTranscript {
  const current = find(transcript, id);
  if (current?.final) return transcript;
  const text = cleanLiveText(raw);
  if (!text) return current ? transcript : put(transcript, { id, text: '', final: false });
  if (current?.text === text) return transcript;
  return put(transcript, { id, text, final: false });
}

/**
 * The settled text for a piece. When the final pass hears nothing (or fails, passed as ''), the last
 * guess for that piece is kept and settled instead: what was on screen is never taken away.
 */
export function withFinal(transcript: LiveTranscript, id: number, raw: string): LiveTranscript {
  const current = find(transcript, id);
  if (current?.final) return transcript;
  const text = cleanLiveText(raw) || current?.text || '';
  return put(transcript, { id, text, final: true });
}

/** Settles every piece still showing a guess, keeping its words. For when no final pass will come. */
export function settleAll(transcript: LiveTranscript): LiveTranscript {
  if (transcript.segments.every((segment) => segment.final)) return transcript;
  return { segments: transcript.segments.map((segment) => ({ ...segment, final: true })) };
}

/** True when nothing is still a guess. */
export function isSettled(transcript: LiveTranscript): boolean {
  return transcript.segments.every((segment) => segment.final);
}

/**
 * What to draw, in recording order: settled runs and guessed runs, each joined with single spaces.
 * A settled piece after a guessed one is still drawn in its place, so text never jumps around.
 */
export function liveTranscriptParts(transcript: LiveTranscript): LiveTranscriptPart[] {
  const parts: { text: string; final: boolean }[] = [];
  for (const segment of transcript.segments) {
    if (!segment.text) continue;
    const last = parts[parts.length - 1];
    if (last && last.final === segment.final) last.text = `${last.text} ${segment.text}`;
    else parts.push({ text: segment.text, final: segment.final });
  }
  // Runs after the first are joined to the one before with a leading space, so the parts concatenate
  // into exactly liveTranscriptText().
  return parts.map((part, index) => (index === 0 ? part : { ...part, text: ` ${part.text}` }));
}

/** Everything heard so far, settled and guessed, as one line of text. */
export function liveTranscriptText(transcript: LiveTranscript): string {
  return transcript.segments
    .map((segment) => segment.text)
    .filter(Boolean)
    .join(' ');
}

/**
 * Mobile's realtime slices, as a transcript. whisper.rn re-sends a slice as it grows and moves to the
 * next once the slice is full, so every slice before the newest one is settled.
 */
export function fromRealtimeSlices(slices: ReadonlyMap<number, string>): LiveTranscript {
  const ids = [...slices.keys()].sort((a, b) => a - b);
  const newest = ids[ids.length - 1];
  let transcript = EMPTY_LIVE_TRANSCRIPT;
  for (const id of ids) {
    const text = slices.get(id) ?? '';
    transcript = id === newest ? withInterim(transcript, id, text) : withFinal(transcript, id, text);
  }
  return transcript;
}

/** A pause this long after speech ends a segment: long enough to be a breath, short enough to feel live. */
export const LIVE_SEGMENT_PAUSE_MS = 700;
/** A segment is cut here even mid-speech, so no single decode grows long enough to lag. */
export const LIVE_SEGMENT_MAX_MS = 20_000;
/** How often the open segment gets a fresh guess. */
export const LIVE_INTERIM_EVERY_MS = 900;
/** Audio kept from before speech began, so the first syllable is not clipped off. */
export const LIVE_SEGMENT_LOOKBACK_MS = 400;

export type LiveSegmentAction =
  /** Keep recording into the open segment. */
  | 'continue'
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
export class LiveSegmenter {
  private startedAt = 0;
  private heard = false;
  private lastSpeechAt = 0;

  constructor(
    private readonly pauseMs: number = LIVE_SEGMENT_PAUSE_MS,
    private readonly maxMs: number = LIVE_SEGMENT_MAX_MS,
  ) {}

  /** A new segment begins now. */
  begin(now: number): void {
    this.startedAt = now;
    this.heard = false;
    this.lastSpeechAt = 0;
  }

  /** Whether anyone has spoken in the open segment. A segment of silence is never decoded. */
  hasSpeech(): boolean {
    return this.heard;
  }

  observe(speech: boolean, now: number): LiveSegmentAction {
    if (speech) {
      this.heard = true;
      this.lastSpeechAt = now;
    }
    if (!this.heard) {
      // The segment really starts when speech does: silence before it does not count toward maxMs.
      this.startedAt = now;
      return 'trim';
    }
    if (now - this.lastSpeechAt >= this.pauseMs) return 'commit';
    if (now - this.startedAt >= this.maxMs) return 'commit';
    return 'continue';
  }
}
