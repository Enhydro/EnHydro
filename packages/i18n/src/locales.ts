// The languages the apps ship: the same 12 as the website (website/_data/locales.json), the 11 left-to-right
// Indian languages, and the English source. `code` is the catalog folder name (the website's), `tag` is the BCP 47 tag Intl and the stores use.

export interface Locale {
  code: string;
  tag: string;
  /** The language's name in that language: what the picker shows. */
  name: string;
  /** The language's name in English: the picker's second line and the reply-language prompt. */
  english: string;
}

export const SOURCE_LOCALE: Locale = { code: "en", tag: "en", name: "English", english: "English" };

export const LOCALES: readonly Locale[] = [
  SOURCE_LOCALE,
  { code: "de", tag: "de", name: "Deutsch", english: "German" },
  { code: "es", tag: "es-419", name: "Español", english: "Spanish" },
  { code: "fr", tag: "fr", name: "Français", english: "French" },
  { code: "it", tag: "it", name: "Italiano", english: "Italian" },
  { code: "nl", tag: "nl", name: "Nederlands", english: "Dutch" },
  { code: "pl", tag: "pl", name: "Polski", english: "Polish" },
  { code: "pt", tag: "pt-BR", name: "Português", english: "Portuguese (Brazil)" },
  { code: "tr", tag: "tr", name: "Türkçe", english: "Turkish" },
  { code: "id", tag: "id", name: "Bahasa Indonesia", english: "Indonesian" },
  { code: "ru", tag: "ru", name: "Русский", english: "Russian" },
  { code: "ja", tag: "ja", name: "日本語", english: "Japanese" },
  { code: "zh", tag: "zh-CN", name: "简体中文", english: "Chinese (Simplified)" },
  { code: "hi", tag: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "mr", tag: "mr", name: "मराठी", english: "Marathi" },
  { code: "gu", tag: "gu", name: "ગુજરાતી", english: "Gujarati" },
  { code: "te", tag: "te", name: "తెలుగు", english: "Telugu" },
  { code: "ta", tag: "ta", name: "தமிழ்", english: "Tamil" },
  { code: "kn", tag: "kn", name: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ml", tag: "ml", name: "മലയാളം", english: "Malayalam" },
  { code: "bn", tag: "bn", name: "বাংলা", english: "Bengali" },
  { code: "pa", tag: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "or", tag: "or", name: "ଓଡ଼ିଆ", english: "Odia" },
  { code: "as", tag: "as", name: "অসমীয়া", english: "Assamese" },
];

/** The translated locales: every shipped one but the English source. */
export const TRANSLATED_LOCALES: readonly Locale[] = LOCALES.filter((l) => l.code !== SOURCE_LOCALE.code);

export function localeByCode(code: string): Locale | undefined {
  return LOCALES.find((l) => l.code === code);
}

// Chinese written in Traditional characters is not Simplified: those people get English, not zh-CN.
const TRADITIONAL = /^zh-(?:hant|tw|hk|mo)\b/i;

/** The shipped locale for one system language tag ("pt-PT" → pt, "es-MX" → es), or undefined. */
export function matchLocale(tag: string): Locale | undefined {
  const t = tag.trim().replace(/_/g, "-");
  if (!t || TRADITIONAL.test(t)) return undefined;
  const lower = t.toLowerCase();
  const exact = LOCALES.find((l) => l.tag.toLowerCase() === lower);
  if (exact) return exact;
  const lang = lower.split("-")[0];
  return LOCALES.find((l) => l.code === lang);
}

/**
 * The app language: the one the person picked in Settings → Language when it is shipped; else the first of
 * the system's preferred languages we ship; else English.
 */
export function resolveLocale(systemPreferred: readonly string[], picked?: string | null): Locale {
  if (picked) {
    const chosen = localeByCode(picked);
    if (chosen) return chosen;
  }
  for (const tag of systemPreferred) {
    const found = matchLocale(tag);
    if (found) return found;
  }
  return SOURCE_LOCALE;
}
