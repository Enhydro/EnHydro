// Vault search: one rule for every app. A query is split into words, and an item shows only when
// every word is found in one of its fields (site, title, username or email, then the rest). Items
// are ranked so the closest match comes first: a whole word beats the start of a word, which beats
// a match inside a word, and a site, title or username beats a folder or a note.

import type { VaultSyncItem } from "./vault-sync";

type Text = string | null | undefined;

/** What an item offers to search, grouped by how much a match there counts. */
export interface VaultSearchFields {
  /** The entry's name. */
  title?: Text;
  /** Website addresses or domains; "https://accounts.google.com/x" is found by "google". */
  sites?: readonly Text[];
  /** Who you are on it: username, email, account, cardholder, full name. */
  people?: readonly Text[];
  /** Everything else worth finding by: folder, issuer, notes, address. */
  other?: readonly Text[];
}

const FIELD_WEIGHT = { title: 4, sites: 4, people: 3, other: 1 } as const;
const WHOLE_WORD = 3;
const WORD_START = 2;
const INSIDE_WORD = 1;

/** The words of a query: split on spaces, lower case, empty ones dropped. */
export function vaultQueryWords(query: string): string[] {
  return query.toLocaleLowerCase().split(/\s+/u).filter(Boolean);
}

const tokens = (text: string): string[] => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** How well one word matches one field's text: whole word, start of a word, inside a word, or not. */
function wordInText(word: string, text: string): number {
  if (!text.includes(word)) return 0;
  let best = INSIDE_WORD;
  for (const token of tokens(text)) {
    if (token === word) return WHOLE_WORD;
    if (token.startsWith(word)) best = WORD_START;
  }
  return best;
}

interface PreparedField {
  text: string;
  weight: number;
}

function prepare(fields: VaultSearchFields): PreparedField[] {
  const out: PreparedField[] = [];
  const add = (value: Text, weight: number): void => {
    const text = value?.trim().toLocaleLowerCase();
    if (text) out.push({ text, weight });
  };
  add(fields.title, FIELD_WEIGHT.title);
  for (const value of fields.sites ?? []) add(value, FIELD_WEIGHT.sites);
  for (const value of fields.people ?? []) add(value, FIELD_WEIGHT.people);
  for (const value of fields.other ?? []) add(value, FIELD_WEIGHT.other);
  return out;
}

/**
 * How well an item matches a query: null when any word is missing from every field, otherwise a
 * score where higher is a closer match. An empty query matches everything with score 0.
 */
export function scoreVaultSearch(fields: VaultSearchFields, query: string): number | null {
  const words = vaultQueryWords(query);
  if (words.length === 0) return 0;
  const prepared = prepare(fields);
  let score = 0;
  for (const word of words) {
    let best = 0;
    for (const field of prepared) {
      best = Math.max(best, wordInText(word, field.text) * field.weight);
    }
    if (best === 0) return null;
    score += best;
  }
  // The whole query as typed, inside the title, is the strongest sign this is the one.
  const title = fields.title?.toLocaleLowerCase() ?? "";
  if (words.length > 1 && title.includes(words.join(" "))) score += WHOLE_WORD * FIELD_WEIGHT.title;
  return score;
}

/**
 * The items a query shows, best match first. Items that score the same keep their order, so a
 * caller that sorted favourites first keeps them first among equals. An empty query returns every
 * item in its original order.
 */
export function searchVault<T>(
  items: readonly T[],
  query: string,
  fieldsOf: (item: T) => VaultSearchFields,
): T[] {
  if (vaultQueryWords(query).length === 0) return [...items];
  const scored: { item: T; score: number; index: number }[] = [];
  items.forEach((item, index) => {
    const score = scoreVaultSearch(fieldsOf(item), query);
    if (score !== null) scored.push({ item, score, index });
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.item);
}

/** What a synced vault item offers to search. */
export function vaultSyncItemSearchFields(item: VaultSyncItem): VaultSearchFields {
  const folder = item.folder;
  switch (item.kind) {
    case "login":
      return { title: item.title, sites: item.urls, people: [item.username], other: [folder, item.notes] };
    case "authenticator":
      return { title: item.title, sites: item.urls, people: [item.account], other: [folder, item.issuer] };
    case "card":
      return { title: item.title, people: [item.cardholder], other: [folder, item.brand, item.number.slice(-4)] };
    case "identity":
      return {
        title: item.title,
        people: [item.fullName, item.email, item.phone],
        other: [
          folder,
          item.company,
          item.address1,
          item.address2,
          item.city,
          item.region,
          item.postalCode,
          item.country,
        ],
      };
    default:
      return { title: item.title, other: [folder] };
  }
}
