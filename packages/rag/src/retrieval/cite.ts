// Citations: one numbering for everything a turn can cite, and the validators that keep generated
// text to what it can cite.
//
// CitationRegistry numbers sources in the order the model first sees them: the turn's own document
// passages first, then whatever tools return. A source already numbered keeps its number, so the same
// passage cited by the turn and by a tool is one [S#].
//
// keepCitedSentences (moved from desktop pro crm/cite.ts): the model returns sentences with the ids
// they rest on; a sentence is kept only when it cites at least one id and every id was given. Ids
// may use any prefix (S#, O#, E#…), so CRM prompts keep their tuned labels.

export class CitationRegistry<T extends { key: string }> {
  private readonly order: T[] = [];
  private readonly index = new Map<string, number>();

  constructor(initial: T[] = []) {
    for (const source of initial) this.cite(source);
  }

  /** The 1-based number of `source`, adding it when new. */
  cite(source: T): number {
    const known = this.index.get(source.key);
    if (known !== undefined) return known;
    this.order.push(source);
    this.index.set(source.key, this.order.length);
    return this.order.length;
  }

  get sources(): T[] {
    return [...this.order];
  }

  get size(): number {
    return this.order.length;
  }
}

export interface CitedSentence {
  text: string;
  cites: string[];
}

export const CITED_SENTENCES_SCHEMA = {
  type: 'object',
  properties: {
    sentences: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          cites: { type: 'array', items: { type: 'string' } },
        },
        required: ['text', 'cites'],
        additionalProperties: false,
      },
    },
  },
  required: ['sentences'],
  additionalProperties: false,
} as const;

export const CITED_SENTENCES_FORMAT = {
  type: 'json_schema',
  json_schema: { name: 'cited_sentences', schema: CITED_SENTENCES_SCHEMA, strict: true },
};

/** Parse the model reply and keep only sentences whose citations are all known ids. */
export function keepCitedSentences(reply: string, ids: ReadonlySet<string>): CitedSentence[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  } catch {
    return [];
  }
  const sentences = (parsed as { sentences?: unknown }).sentences;
  if (!Array.isArray(sentences)) return [];
  return sentences.flatMap((sentence): CitedSentence[] => {
    const text = typeof sentence?.text === 'string' ? sentence.text.trim() : '';
    const cites = Array.isArray(sentence?.cites)
      ? sentence.cites.filter((cite: unknown): cite is string => typeof cite === 'string')
      : [];
    if (!text || cites.length === 0 || !cites.every((cite: string) => ids.has(cite))) return [];
    const clean = stripInlineCites(text);
    return clean ? [{ text: clean, cites }] : [];
  });
}

const INLINE_CITES = /\s*\[\s*"?[A-Z]\d+"?(?:\s*,\s*"?[A-Z]\d+"?)*\s*\]/g;
// A model that writes ["S12"] inside the JSON string ends the string at the first quote, leaving a
// dangling "[" (or "[\"") on the sentence.
const DANGLING_CITE = /\s*\[\s*"?\s*$/;

/** Citations belong in `cites`; remove any the model also wrote into the sentence text. */
function stripInlineCites(text: string): string {
  const stripped = text.replace(INLINE_CITES, '');
  if (!DANGLING_CITE.test(stripped)) return stripped.trim();
  const cut = stripped.replace(DANGLING_CITE, '').trim();
  return cut && /[\p{L}\p{N}]$/u.test(cut) ? `${cut}.` : cut;
}

/**
 * Does `quote` appear in `text`, ignoring case, punctuation and spacing? The gate for "quote the
 * evidence" outputs (meeting action items, CRM proposals): a quote that is not in its source is dropped.
 */
export function quoteAppears(quote: string, text: string): boolean {
  const squash = (value: string): string =>
    value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const needle = squash(quote);
  return needle.length > 0 && squash(text).includes(needle);
}
