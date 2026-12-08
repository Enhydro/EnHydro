import {
  LOCALES,
  SOURCE_LOCALE,
  TEXT_PROPS,
  TRANSLATED_LOCALES,
  activeLocale,
  collectInto,
  fill,
  hasWords,
  isActive,
  keyOf,
  localeByCode,
  lookup,
  matchLocale,
  msg,
  placeholdersOf,
  resolveLocale,
  setCatalog,
  swapProps,
  t,
  translate
} from "./chunk-KGUZLIUR.js";

// src/intl.ts
var tag = () => `${activeLocale().tag}-u-nu-latn`;
function formatNumber(n, options) {
  return new Intl.NumberFormat(tag(), options).format(n);
}
function formatDate(d, options) {
  return new Intl.DateTimeFormat(tag(), options).format(d);
}
function pluralCategory(n, PluralRules = Intl.PluralRules) {
  if (typeof PluralRules !== "function") return n === 1 ? "one" : "other";
  return new PluralRules(tag()).select(n);
}
function plural(n, forms) {
  const text = forms[pluralCategory(n)] ?? forms.other;
  return text.replace(/\{0\}/g, formatNumber(n));
}

// src/reply.ts
function replyLanguageDefault(_code) {
  return false;
}
function replyLanguageEnabled(code, stored) {
  return stored ?? replyLanguageDefault(code);
}
function replyLanguageLine(code, enabled) {
  const locale = localeByCode(code);
  if (!enabled || !locale) return null;
  return `Always reply in ${locale.english}, even when the person writes in another language.`;
}
function replyLanguageReminder(code, enabled) {
  const locale = localeByCode(code);
  if (!enabled || !locale) return null;
  return `(Reply in ${locale.english}.)`;
}

// src/check.ts
function staleErrors(locales, english, everyKey) {
  const errors = [];
  for (const [code, files] of Object.entries(locales)) {
    for (const [file, strings] of Object.entries(files)) {
      const known = file === "common" ? everyKey : english.get(file);
      for (const [key, value] of Object.entries(strings)) {
        if (!known?.has(key)) errors.push(`${code}/${file}.json: "${key}" is no longer in the English. Update or remove it.`);
        else if (placeholdersOf(value) !== placeholdersOf(key))
          errors.push(`${code}/${file}.json: "${key}" and its translation use different {n} placeholders.`);
        else if (value.trim() === "") errors.push(`${code}/${file}.json: "${key}" has an empty translation.`);
      }
    }
  }
  return errors;
}
function checkCatalogs(set) {
  const allowed = new Set(set.untranslated);
  const english = /* @__PURE__ */ new Map();
  for (const [file, keys] of Object.entries(set.english)) english.set(file, new Set(keys));
  const everyKey = new Set([...english.values()].flatMap((s) => [...s]));
  const errors = staleErrors(set.locales, english, everyKey);
  const translatedIn = (code, file, key) => {
    const files = set.locales[code];
    return Boolean(files[file]?.[key] ?? files.common?.[key]);
  };
  const codes = Object.keys(set.locales);
  const done = [];
  for (const [file, keys] of english) {
    for (const key of keys) {
      const missing = codes.filter((code) => !translatedIn(code, file, key));
      if (allowed.has(key)) {
        if (missing.length === 0) done.push(key);
      } else if (missing.length > 0) {
        errors.push(`${file}: "${key}" is new and has no translation in ${missing.join(", ")}. Run i18n:draft, or translate it.`);
      }
    }
  }
  for (const key of allowed) if (!everyKey.has(key)) done.push(key);
  if (done.length > 0) errors.push(`${done.length} keys on the untranslated list are done or gone. Remove them from untranslated.json.`);
  return { errors, done: [...new Set(done)].sort() };
}
export {
  LOCALES,
  SOURCE_LOCALE,
  TEXT_PROPS,
  TRANSLATED_LOCALES,
  activeLocale,
  checkCatalogs,
  collectInto,
  fill,
  formatDate,
  formatNumber,
  hasWords,
  isActive,
  keyOf,
  localeByCode,
  lookup,
  matchLocale,
  msg,
  placeholdersOf,
  plural,
  pluralCategory,
  replyLanguageDefault,
  replyLanguageEnabled,
  replyLanguageLine,
  replyLanguageReminder,
  resolveLocale,
  setCatalog,
  swapProps,
  t,
  translate
};
