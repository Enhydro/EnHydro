// The active catalog, and the one lookup the JSX runtime and t() share. With no catalog (English) and no
// collector, translate() hands the text back untouched, so an English build behaves exactly as before.

import { fill, hasWords, keyOf } from "./key";
import { SOURCE_LOCALE, localeByCode, type Locale } from "./locales";

export type Strings = Readonly<Record<string, string>>;

interface State {
  locale: Locale;
  strings: Strings | null;
  collect: Set<string> | null;
}

// One state per JS realm, even when a bundler gives the JSX runtime and the app their own copy of this module.
const STATE = Symbol.for("offgrid.i18n.state");
const realm = globalThis as unknown as Record<symbol, State | undefined>;
const state: State = (realm[STATE] ??= { locale: SOURCE_LOCALE, strings: null, collect: null });

/**
 * Sets the app language and its strings (the merged common + app catalog). English, or a locale with no
 * strings, turns translation off.
 */
export function setCatalog(code: string, strings: Strings | null): void {
  const locale = localeByCode(code) ?? SOURCE_LOCALE;
  state.locale = locale;
  state.strings = locale.code === SOURCE_LOCALE.code ? null : strings;
}

export function activeLocale(): Locale {
  return state.locale;
}

/** Records every key looked up from now on into `into` (null stops): the gap report in a dev build. */
export function collectInto(into: Set<string> | null): void {
  state.collect = into;
}

/** Whether lookups do anything: a translated catalog is set, or keys are being collected. */
export function isActive(): boolean {
  return state.strings !== null || state.collect !== null;
}

/** The translation of a key, or undefined. Records the key while collecting. */
export function lookup(key: string): string | undefined {
  state.collect?.add(key);
  return state.strings?.[key];
}

/**
 * A text as shown in the app language: the key's translation with its numbers put back and the text's own
 * leading and trailing space kept. Text with no words, or with no translation, comes back as it was.
 */
export function translate(text: string): string {
  if (!isActive() || !hasWords(text)) return text;
  const { key, nums } = keyOf(text);
  const out = lookup(key);
  if (out == null) return text;
  const lead = text.slice(0, text.length - text.trimStart().length);
  const tail = text.slice(text.trimEnd().length);
  return lead + fill(out, nums) + tail;
}

/**
 * Text built in code (an alert, a toast, a menu, a notification). With values, `text` is the key itself and
 * uses {0}, {1}... for them: t("Delete {0}?", name). Without, numbers in it are keyed as in JSX text.
 */
export function t(text: string, ...values: unknown[]): string {
  if (values.length === 0) return translate(text);
  const out = isActive() ? lookup(text.trim().replace(/\s+/g, " ")) : undefined;
  return fill(out ?? text, values);
}

/**
 * Text kept in data that renders later: a table of cards, a list of starters, a menu built once. It marks
 * the text for the collect pass and returns it unchanged; the JSX runtime shows it in the app language
 * where it renders, so a language change still reaches it. Text built when it shows uses t() instead.
 */
export function msg(text: string): string {
  return text;
}
