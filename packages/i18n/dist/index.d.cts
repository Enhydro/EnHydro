interface Keyed {
    /** The catalog key. */
    key: string;
    /** The numbers taken out of the text, in order: {0} is nums[0]. */
    nums: string[];
}
declare function keyOf(text: string): Keyed;
/** Whether a text is worth looking up: it has a word, not only digits, marks or a single letter. */
declare function hasWords(text: string): boolean;
/** Puts values back into a translation's {0}, {1}... A missing value leaves an empty string. */
declare function fill(template: string, values: readonly unknown[]): string;
/** The placeholders a text uses, sorted, so a key and its translation can be compared. */
declare function placeholdersOf(text: string): string;

interface Locale {
    code: string;
    tag: string;
    /** The language's name in that language: what the picker shows. */
    name: string;
    /** The language's name in English: the picker's second line and the reply-language prompt. */
    english: string;
}
declare const SOURCE_LOCALE: Locale;
declare const LOCALES: readonly Locale[];
/** The translated locales: every shipped one but the English source. */
declare const TRANSLATED_LOCALES: readonly Locale[];
declare function localeByCode(code: string): Locale | undefined;
/** The shipped locale for one system language tag ("pt-PT" → pt, "es-MX" → es), or undefined. */
declare function matchLocale(tag: string): Locale | undefined;
/**
 * The app language: the one the person picked in Settings → Language when it is shipped; else the first of
 * the system's preferred languages we ship; else English.
 */
declare function resolveLocale(systemPreferred: readonly string[], picked?: string | null): Locale;

type Strings = Readonly<Record<string, string>>;
/**
 * Sets the app language and its strings (the merged common + app catalog). English, or a locale with no
 * strings, turns translation off.
 */
declare function setCatalog(code: string, strings: Strings | null): void;
declare function activeLocale(): Locale;
/** Records every key looked up from now on into `into` (null stops): the gap report in a dev build. */
declare function collectInto(into: Set<string> | null): void;
/** Whether lookups do anything: a translated catalog is set, or keys are being collected. */
declare function isActive(): boolean;
/** The translation of a key, or undefined. Records the key while collecting. */
declare function lookup(key: string): string | undefined;
/**
 * A text as shown in the app language: the key's translation with its numbers put back and the text's own
 * leading and trailing space kept. Text with no words, or with no translation, comes back as it was.
 */
declare function translate(text: string): string;
/**
 * Text built in code (an alert, a toast, a menu, a notification). With values, `text` is the key itself and
 * uses {0}, {1}... for them: t("Delete {0}?", name). Without, numbers in it are keyed as in JSX text.
 */
declare function t(text: string, ...values: unknown[]): string;
/**
 * Text kept in data that renders later: a table of cards, a list of starters, a menu built once. It marks
 * the text for the collect pass and returns it unchanged; the JSX runtime shows it in the app language
 * where it renders, so a language change still reaches it. Text built when it shows uses t() instead.
 */
declare function msg(text: string): string;

/** Props a person reads or hears: the web's and React Native's. */
declare const TEXT_PROPS: readonly ["alt", "title", "aria-label", "placeholder", "label", "accessibilityLabel", "accessibilityHint"];
declare function swapProps<P>(props: P): P;

declare function formatNumber(n: number, options?: Intl.NumberFormatOptions): string;
declare function formatDate(d: Date | number, options?: Intl.DateTimeFormatOptions): string;
type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
    other: string;
};
/** The plural form for n ("one", "few", "many", "other"...), by the app language's rules. */
declare function pluralCategory(n: number, PluralRules?: typeof Intl.PluralRules | undefined): Intl.LDMLPluralRule;
/** Picks the form for n and puts n in its {0}: plural(3, { one: "{0} model", other: "{0} models" }). */
declare function plural(n: number, forms: PluralForms): string;

/** The setting's value when the person never changed it: off in every app language. */
declare function replyLanguageDefault(_code: string): boolean;
/** The setting's value: the person's own choice, else the default for the app language. */
declare function replyLanguageEnabled(code: string, stored: boolean | null | undefined): boolean;
/** The one system-prompt line, or null when the setting is off. English is an app language like any other. */
declare function replyLanguageLine(code: string, enabled: boolean): string | null;
/**
 * The short reminder that rides on the newest user turn (never shown, never stored), or null when the
 * setting is off. Small local models follow the newest turn's language over
 * the system prompt, so the system line alone lets "hola" or "नमस्ते" pull the reply away.
 */
declare function replyLanguageReminder(code: string, enabled: boolean): string | null;

interface CatalogSet {
    /** English keys, per catalog file (common, mobile, desktop, extension). */
    english: Readonly<Record<string, readonly string[]>>;
    /** Per locale code, per catalog file: English key → translation. */
    locales: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;
    /** Keys allowed to be missing in some locale for now. Only shrinks. */
    untranslated: readonly string[];
}
interface CheckResult {
    /** Failures: each one a sentence that says what to do. */
    errors: string[];
    /** Keys on the untranslated list that every locale now translates: remove them from the list. */
    done: string[];
}
declare function checkCatalogs(set: CatalogSet): CheckResult;

export { type CatalogSet, type CheckResult, type Keyed, LOCALES, type Locale, type PluralForms, SOURCE_LOCALE, type Strings, TEXT_PROPS, TRANSLATED_LOCALES, activeLocale, checkCatalogs, collectInto, fill, formatDate, formatNumber, hasWords, isActive, keyOf, localeByCode, lookup, matchLocale, msg, placeholdersOf, plural, pluralCategory, replyLanguageDefault, replyLanguageEnabled, replyLanguageLine, replyLanguageReminder, resolveLocale, setCatalog, swapProps, t, translate };
