// The key rule, the same one the website uses (website/preview-ui/i18n/runtime.mjs): the English text with
// surrounding space trimmed, runs of space collapsed, and each number ("3", "$34.99", "250,000+", "40%")
// written as {0}, {1}... in order. A translation uses the same placeholders. One rule for the website, the
// apps and the editor, so a key means the same thing everywhere.

const NUM = /\$?\d[\d,]*(?:\.\d+)?\+?%?/g;
const PLACEHOLDER = /\{(\d+)\}/g;

export interface Keyed {
  /** The catalog key. */
  key: string;
  /** The numbers taken out of the text, in order: {0} is nums[0]. */
  nums: string[];
}

export function keyOf(text: string): Keyed {
  const nums: string[] = [];
  const key = text
    .trim()
    .replace(/\s+/g, " ")
    .replace(NUM, (m) => `{${nums.push(m) - 1}}`);
  return { key, nums };
}

/** Whether a text is worth looking up: it has a word, not only digits, marks or a single letter. */
export function hasWords(text: string): boolean {
  return /\p{L}{2}/u.test(text);
}

/** Puts values back into a translation's {0}, {1}... A missing value leaves an empty string. */
export function fill(template: string, values: readonly unknown[]): string {
  return template.replace(PLACEHOLDER, (_, i: string) => {
    const v = values[Number(i)];
    return v == null ? "" : String(v);
  });
}

/** The placeholders a text uses, sorted, so a key and its translation can be compared. */
export function placeholdersOf(text: string): string {
  return (text.match(PLACEHOLDER) ?? []).sort().join();
}
