// Text as every full-text index sees it, and the one FTS5 query builder. Shared by every corpus
// (documents, screen moments, actions, chats…) so the same words match the same way everywhere.
//
// Devanagari and other Indic scripts: FTS5's default unicode61 tokenizer treats vowel signs, virama
// and nukta (Unicode marks) as separators, so "कील" (nail) matched "कुल" (total). Adding the mark
// categories keeps whole words (SQLite fts5_tokenize.c; `categories` exists since 3.25). FTS5 does
// no normalisation, so text and queries are NFC-normalised and zero-width joiners (which split words
// even with marks enabled) are removed.

import { STOPWORDS } from '../documents/broad';

/** The tokenizer clause for every FTS5 table: `tokenize = "${FTS_TOKENIZE}"`. */
export const FTS_TOKENIZE = "unicode61 remove_diacritics 2 categories 'L* N* Co M*'";

/** Bump when FTS_TOKENIZE or normaliseForIndex changes, so hosts rebuild their FTS tables. */
export const FTS_SCHEMA_VERSION = 2;

const ZERO_WIDTH = /\u200B|\u200C|\u200D|\u2060|\uFEFF/g;

/** Text exactly as it is indexed and queried: NFC, no zero-width characters. */
export function normaliseForIndex(text: string): string {
  return text.normalize('NFC').replace(ZERO_WIDTH, '');
}

/** Words of a query: letters, marks and digits, lower-cased, deduplicated. */
function queryWords(text: string): string[] {
  return [...new Set(normaliseForIndex(text).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean))];
}

const quote = (term: string): string => `"${term.replace(/"/g, '""')}"`;

/**
 * An FTS5 MATCH expression for a question: quoted phrases kept whole, then the meaningful terms
 * (two letters and up, so "AI", "HR", "UX" count; stop-words dropped), any of which may match —
 * bm25 ranks the items that match more. `prefix` also matches word starts. Null when nothing is
 * searchable.
 */
export function ftsQuery(text: string, options: { prefix?: boolean } = {}): string | null {
  const normalised = normaliseForIndex(text);
  const phrases = [...normalised.matchAll(/"([^"]{2,})"/g)].map((match) => quote(match[1]!.trim()));
  const terms = queryWords(normalised.replace(/"[^"]*"/g, ' '))
    .filter((word) => [...word].length >= 2 && !STOPWORDS.has(word))
    .map((term) => `${quote(term)}${options.prefix ? '*' : ''}`);
  const all = [...phrases, ...terms];
  return all.length ? all.join(' OR ') : null;
}

/**
 * An FTS5 MATCH expression for a search box as the user types: every word must match (AND), each
 * as a word start ("invo" finds "invoice"), no length floor and no stop-word removal, so adding a
 * word narrows the results. Null when nothing is typed.
 */
export function ftsTypeahead(text: string): string | null {
  const words = queryWords(text).slice(0, 12);
  return words.length ? words.map((word) => `${quote(word)}*`).join(' AND ') : null;
}

/**
 * Scripts written without spaces between words (Chinese, Japanese, Thai, Lao, Khmer, Burmese).
 * unicode61 makes one token of a whole run of them, so a word inside the run never matches. Text in
 * these scripts is also indexed with FTS5's built-in trigram tokenizer (SQLite ≥ 3.34), which
 * matches any substring of three characters or more.
 */
const NO_SPACE_SCRIPTS =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/** The tokenizer clause for the trigram twin of an FTS5 table. */
export const FTS_TRIGRAM_TOKENIZE = 'trigram';

/** Does the text contain a script that needs the trigram index? */
export function needsTrigram(text: string): boolean {
  return NO_SPACE_SCRIPTS.test(text);
}

/** A question's no-space-script runs, for a trigram twin index. */
export interface TrigramQuery {
  /** Trigram MATCH over the runs of three characters or more; null when every run is shorter. */
  match: string | null;
  /** Runs of one or two characters, which the trigram index cannot match. */
  short: string[];
}

/**
 * Trigram MATCH for the no-space-script parts of a question: each run of three or more characters
 * as a phrase (a substring match), any of which may match. Runs shorter than three characters cannot
 * use the trigram index; `short` lists them so the host can fall back to a LIKE scan over the
 * matched rows' text. Null when the question has no such run.
 */
export function ftsTrigramQuery(text: string): TrigramQuery | null {
  const runs = [...normaliseForIndex(text).matchAll(new RegExp(`(?:${NO_SPACE_SCRIPTS.source})+`, 'gu'))].map(
    (run) => run[0]
  );
  if (!runs.length) return null;
  const long = [...new Set(runs.filter((run) => [...run].length >= 3))];
  const short = [...new Set(runs.filter((run) => [...run].length < 3))];
  return { match: long.length ? long.map(quote).join(' OR ') : null, short };
}
