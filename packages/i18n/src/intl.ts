// Numbers, dates and plurals in the app language, through Intl. Hermes has Intl on both phones; where a
// part is missing (Intl.PluralRules on an old engine), English rules are the fallback, never a crash.

import { activeLocale } from "./catalog";

// Digits stay 0-9 in every language: Marathi, Bengali and Assamese would otherwise switch to their own digits,
// and model sizes, prices and codes must read the same everywhere.
const tag = (): string => `${activeLocale().tag}-u-nu-latn`;

export function formatNumber(n: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(tag(), options).format(n);
}

export function formatDate(d: Date | number, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(tag(), options).format(d);
}

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** The plural form for n ("one", "few", "many", "other"...), by the app language's rules. */
export function pluralCategory(n: number, PluralRules: typeof Intl.PluralRules | undefined = Intl.PluralRules): Intl.LDMLPluralRule {
  if (typeof PluralRules !== "function") return n === 1 ? "one" : "other";
  return new PluralRules(tag()).select(n);
}

/** Picks the form for n and puts n in its {0}: plural(3, { one: "{0} model", other: "{0} models" }). */
export function plural(n: number, forms: PluralForms): string {
  const text = forms[pluralCategory(n)] ?? forms.other;
  return text.replace(/\{0\}/g, formatNumber(n));
}
