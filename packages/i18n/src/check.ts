// The ratchet. Every shipped locale must translate every English key, except the keys on the untranslated
// list, and that list can only get shorter. So a new English string fails CI until it is translated in all
// 12 languages (decided call C1: all 12 ship together), and old gaps close one by one.

import { placeholdersOf } from "./key";

export interface CatalogSet {
  /** English keys, per catalog file (common, mobile, desktop, extension). */
  english: Readonly<Record<string, readonly string[]>>;
  /** Per locale code, per catalog file: English key → translation. */
  locales: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;
  /** Keys allowed to be missing in some locale for now. Only shrinks. */
  untranslated: readonly string[];
}

export interface CheckResult {
  /** Failures: each one a sentence that says what to do. */
  errors: string[];
  /** Keys on the untranslated list that every locale now translates: remove them from the list. */
  done: string[];
}

type Locales = CatalogSet["locales"];

/** Translations whose key left the English, whose placeholders differ, or that are empty. */
function staleErrors(locales: Locales, english: Map<string, Set<string>>, everyKey: Set<string>): string[] {
  const errors: string[] = [];
  for (const [code, files] of Object.entries(locales)) {
    for (const [file, strings] of Object.entries(files)) {
      // A common translation serves every app, so its key may be in any English file.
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

export function checkCatalogs(set: CatalogSet): CheckResult {
  const allowed = new Set(set.untranslated);
  const english = new Map<string, Set<string>>();
  for (const [file, keys] of Object.entries(set.english)) english.set(file, new Set(keys));
  const everyKey = new Set([...english.values()].flatMap((s) => [...s]));
  const errors = staleErrors(set.locales, english, everyKey);

  const translatedIn = (code: string, file: string, key: string): boolean => {
    const files = set.locales[code]!;
    return Boolean(files[file]?.[key] ?? files.common?.[key]);
  };
  const codes = Object.keys(set.locales);
  const done: string[] = [];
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
