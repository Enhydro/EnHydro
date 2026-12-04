// What a voice actually says for a piece of text. Emoji and other pictographs are left out, so the
// voice does not read "smiling face" aloud and every timing that follows the voice (the follow-along
// highlight) is measured on the same words the listener hears. PURE: one rule for every speaker.

const PICTOGRAPHS =
  /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{FE0E}|\u{200D}|\u{20E3}/gu

/** The text with pictographs removed and the spacing they leave behind tidied. */
export function spokenText(text: string): string {
  return text
    .replace(PICTOGRAPHS, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,!?;:])/g, '$1')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .trim()
}

/**
 * Most characters one speech pass takes. Kokoro reads at most 510 phoneme tokens per pass and
 * silently drops the rest; English runs about one token per character (measured 2026-10-15: 113
 * chars → 125 tokens, 317 → 310, 1050 → cut at 512). 300 leaves room for numbers and names that
 * phonemize long.
 */
export const SPEECH_CHUNK_MAX_CHARS = 300;

const SENTENCE_END = /(?<=[.!?…]["'”’)\]]*)\s+|\n+/u;
const CLAUSE_END = /(?<=[,;:—–])\s+/u;

/** Joins pieces with a space into runs of at most `max` characters; a longer piece stands alone. */
function pack(max: number) {
  return (runs: string[], piece: string): string[] => {
    const last = runs.at(-1);
    if (last !== undefined && last.length + 1 + piece.length <= max) runs[runs.length - 1] = `${last} ${piece}`;
    else runs.push(piece);
    return runs;
  };
}

/** A sentence longer than `max`: cut at clause punctuation, then between words. */
function splitLong(sentence: string, max: number): string[] {
  if (sentence.length <= max) return [sentence];
  return sentence
    .split(CLAUSE_END)
    .flatMap((clause) => (clause.length <= max ? [clause] : clause.split(/\s+/).reduce(pack(max), [])))
    .reduce(pack(max), []);
}

/**
 * Longest first pass before a long opening sentence starts with its first clause instead. The
 * first pass is what the listener waits for: measured 2026-10-15 in the live app, a 27-character
 * opening was ready in 0.64 s and a 130-character one in 2.7-3.0 s.
 */
export const FIRST_SPEECH_PASS_MAX_CHARS = 100;

/** The opening clauses of `sentence` up to `max` characters (at least one), and the rest. */
function openingClauses(sentence: string, max: number): [string, string | undefined] {
  const clauses = sentence.split(CLAUSE_END);
  let opening = clauses[0]!;
  let used = 1;
  while (used < clauses.length && opening.length + 1 + clauses[used]!.length <= max) {
    opening = `${opening} ${clauses[used]}`;
    used++;
  }
  return [opening, used < clauses.length ? clauses.slice(used).join(' ') : undefined];
}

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
export function speechChunks(text: string, maxChars: number = SPEECH_CHUNK_MAX_CHARS): string[] {
  const [head, ...tail] = spokenText(text)
    .split(SENTENCE_END)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (head === undefined) return [];
  const [opening, restOfHead] =
    head.length > FIRST_SPEECH_PASS_MAX_CHARS
      ? openingClauses(head, FIRST_SPEECH_PASS_MAX_CHARS)
      : [head, undefined];
  const passes = splitLong(opening, maxChars);
  const pieces = [...(restOfHead ? [restOfHead] : []), ...tail].flatMap((piece) =>
    splitLong(piece, maxChars)
  );
  let open = false;
  for (const piece of pieces) {
    const last = passes.at(-1)!;
    const limit = Math.min(maxChars, 2 * (passes.at(-2)?.length ?? last.length));
    if (open && last.length + 1 + piece.length <= limit) passes[passes.length - 1] = `${last} ${piece}`;
    else {
      passes.push(piece);
      open = true;
    }
  }
  return passes;
}
