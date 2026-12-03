// "Reply in my language" (decided call C4, 18 Nov 2026: Mac, "sure, but this should be a toggleable option").
// Opt-in, never forced (Mac, 25 Nov 2026): off until the person turns it on, so the model answers in the
// language they write in. On, it always answers in the app language, whatever they write in (Mac, 30 Nov
// 2026: Spanish on, "hi" and "आप कैसे हैं" both got answered in their own language). One owner for the setting's rule and the system-prompt line, so desktop and mobile
// behave the same.

import { localeByCode } from "./locales";

/** The setting's value when the person never changed it: off in every app language. */
export function replyLanguageDefault(_code: string): boolean {
  return false;
}

/** The setting's value: the person's own choice, else the default for the app language. */
export function replyLanguageEnabled(code: string, stored: boolean | null | undefined): boolean {
  return stored ?? replyLanguageDefault(code);
}

/** The one system-prompt line, or null when the setting is off. English is an app language like any other. */
export function replyLanguageLine(code: string, enabled: boolean): string | null {
  const locale = localeByCode(code);
  if (!enabled || !locale) return null;
  return `Always reply in ${locale.english}, even when the person writes in another language.`;
}

/**
 * The short reminder that rides on the newest user turn (never shown, never stored), or null when the
 * setting is off. Small local models follow the newest turn's language over
 * the system prompt, so the system line alone lets "hola" or "नमस्ते" pull the reply away.
 */
export function replyLanguageReminder(code: string, enabled: boolean): string | null {
  const locale = localeByCode(code);
  if (!enabled || !locale) return null;
  return `(Reply in ${locale.english}.)`;
}
