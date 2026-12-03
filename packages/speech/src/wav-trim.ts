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
export const WAV_HEADER_BYTES = 44;

/** Enough of the start of the file to hold any header we are willing to parse. */
export const WAV_HEADER_SCAN_BYTES = 4096;

export interface WavFormat {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  /** Byte offset of the first PCM sample. */
  dataStart: number;
  /** Length of the PCM payload in bytes, as declared by the data chunk. */
  dataBytes: number;
}

export interface WavTrimPlan {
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

const ascii = (bytes: Uint8Array, at: number): string =>
  String.fromCharCode(bytes[at]!, bytes[at + 1]!, bytes[at + 2]!, bytes[at + 3]!);

const u32 = (bytes: Uint8Array, at: number): number =>
  (bytes[at]! | (bytes[at + 1]! << 8) | (bytes[at + 2]! << 16) | (bytes[at + 3]! << 24)) >>> 0;

const u16 = (bytes: Uint8Array, at: number): number => bytes[at]! | (bytes[at + 1]! << 8);

/**
 * Read the format and locate the PCM, walking the chunk list.
 *
 * Chunk-walking rather than assuming 44 bytes: recorders legitimately insert LIST/fact chunks before
 * `data`, and slicing at a guessed offset would emit noise. Returns undefined for anything unexpected -
 * a caller that cannot plan must keep the original file.
 */
export function readWavFormat(head: Uint8Array): WavFormat | undefined {
  if (head.length < 16) return undefined;
  if (ascii(head, 0) !== 'RIFF' || ascii(head, 8) !== 'WAVE') return undefined;

  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  // Chunks start after "RIFF"(4) + size(4) + "WAVE"(4).
  let at = 12;

  while (at + 8 <= head.length) {
    const id = ascii(head, at);
    const size = u32(head, at + 4);
    const body = at + 8;

    if (id === 'fmt ') {
      if (body + 16 > head.length) return undefined;
      channels = u16(head, body + 2);
      sampleRate = u32(head, body + 4);
      bitsPerSample = u16(head, body + 14);
    } else if (id === 'data') {
      if (!sampleRate || !channels || !bitsPerSample) return undefined;
      return { sampleRate, channels, bitsPerSample, dataStart: body, dataBytes: size };
    }

    // Chunks are word-aligned: an odd size is followed by a pad byte.
    at = body + size + (size % 2);
  }
  return undefined;
}

/** Bytes of PCM per second of audio. */
export const bytesPerSecond = (format: WavFormat): number =>
  format.sampleRate * format.channels * (format.bitsPerSample / 8);

/**
 * The canonical 44-byte PCM header for a payload of `dataBytes`.
 *
 * Rewritten from scratch rather than patched: the sizes in the original describe the untrimmed file,
 * and a header whose declared length disagrees with the payload is what makes a player report the
 * wrong duration or refuse the file outright.
 */
export function buildWavHeader(format: WavFormat, dataBytes: number): Uint8Array {
  const header = new Uint8Array(WAV_HEADER_BYTES);
  const view = new DataView(header.buffer);
  const byteRate = bytesPerSecond(format);
  const blockAlign = format.channels * (format.bitsPerSample / 8);

  const tag = (at: number, text: string): void => {
    for (let i = 0; i < text.length; i += 1) header[at + i] = text.charCodeAt(i);
  };

  tag(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true); // everything after this field
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM fmt chunk body size
  view.setUint16(20, 1, true); // PCM, uncompressed
  view.setUint16(22, format.channels, true);
  view.setUint32(24, format.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, format.bitsPerSample, true);
  tag(36, 'data');
  view.setUint32(40, dataBytes, true);
  return header;
}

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
export function planWavTrim(
  head: Uint8Array,
  keepFromSeconds: number,
  fileBytes: number,
  dropTailSeconds: number = 0,
): WavTrimPlan | undefined {
  const format = readWavFormat(head);
  if (!format) return undefined;

  const rate = bytesPerSecond(format);
  if (rate <= 0) return undefined;

  // Trust the file's real length over the declared size: a recorder killed mid-write leaves a data
  // chunk claiming more than it wrote, and copying that far would read past the end.
  const available = Math.max(0, Math.min(format.dataBytes, fileBytes - format.dataStart));
  if (available <= 0) return undefined;

  const frame = format.channels * (format.bitsPerSample / 8);
  const toAlignedBytes = (seconds: number): number => {
    const requested = Math.floor(Math.max(0, seconds) * rate);
    return Math.floor(requested / frame) * frame;
  };
  const alignedFront = toAlignedBytes(keepFromSeconds);
  const alignedTail = toAlignedBytes(dropTailSeconds);
  if (alignedFront + alignedTail <= 0) return undefined; // nothing to drop

  const copyBytes = available - alignedFront - alignedTail;
  // A trim that would leave nothing means the detection was wrong, not that the audio is empty.
  if (copyBytes < frame) return undefined;

  return {
    format,
    copyFrom: format.dataStart + alignedFront,
    copyBytes,
    header: buildWavHeader(format, copyBytes),
    droppedSeconds: (alignedFront + alignedTail) / rate,
  };
}

/**
 * Several PCM WAVs of the same format as one file, in order: one canonical header, then each
 * file's samples. Speech is made in passes (an engine reads only so much at once), and the listener
 * gets one clip. Returns undefined when any file cannot be read or the formats differ.
 */
export function joinPcmWavs(wavs: readonly Uint8Array[]): Uint8Array | undefined {
  const formats = wavs.map((wav) => readWavFormat(wav.subarray(0, WAV_HEADER_SCAN_BYTES)));
  const first = formats[0];
  if (!first) return undefined;
  const same = (format: WavFormat | undefined): format is WavFormat =>
    !!format &&
    format.sampleRate === first.sampleRate &&
    format.channels === first.channels &&
    format.bitsPerSample === first.bitsPerSample;
  if (!formats.every(same)) return undefined;
  const bodies = wavs.map((wav, i) => {
    const { dataStart, dataBytes } = formats[i]!;
    return wav.subarray(dataStart, Math.min(wav.length, dataStart + dataBytes));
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

/** The size a streaming WAV header declares: unknown, as streaming encoders write it. */
export const STREAMING_WAV_DATA_BYTES = 0xffffffff - 36;

/**
 * One pass of a WAV sent as a stream, sentence by sentence: the first pass carries a header whose
 * sizes say "unknown length", every pass carries its own samples. Played in order, the chunks are
 * one clip. Undefined when the WAV cannot be read.
 */
export function streamingWavChunk(wav: Uint8Array, first: boolean): Uint8Array | undefined {
  const format = readWavFormat(wav.subarray(0, WAV_HEADER_SCAN_BYTES));
  if (!format) return undefined;
  const body = wav.subarray(format.dataStart, Math.min(wav.length, format.dataStart + format.dataBytes));
  if (!first) return body;
  const out = new Uint8Array(WAV_HEADER_BYTES + body.length);
  out.set(buildWavHeader(format, STREAMING_WAV_DATA_BYTES), 0);
  out.set(body, WAV_HEADER_BYTES);
  return out;
}

/**
 * Mono float samples (-1..1, as Web Audio delivers them) as a 16-bit PCM WAV, the format every local
 * speech engine reads without a decoder. Live transcription sends each segment this way.
 */
export function floatPcmWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataBytes = samples.length * 2;
  const wav = new Uint8Array(WAV_HEADER_BYTES + dataBytes);
  wav.set(
    buildWavHeader({ sampleRate, channels: 1, bitsPerSample: 16, dataStart: WAV_HEADER_BYTES, dataBytes }, dataBytes),
    0,
  );
  const view = new DataView(wav.buffer, WAV_HEADER_BYTES);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return wav;
}
