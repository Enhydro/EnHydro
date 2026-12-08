// How the guide's knowledge base is indexed, shared by the build script that writes the shipped
// index (scripts/build-guide-kb.mts) and the app that loads it, so a word is cut the same way on
// both. The index itself is MiniSearch's. No local imports: the build script runs this file as is.

const STOP = new Set(
  "the and for with what how can does do did you your this that there are is was it its cant my me our grid app using get want need about from into have has will would could should when where which who why any all way an to of on in at or be by not no please just there keep".split(
    " ",
  ),
);

/** Words people use for the same thing, folded to one. */
const SAME: Record<string, string> = {
  remove: "delete",
  erase: "delete",
  trash: "delete",
  conversation: "chat",
  quick: "fast",
  quicker: "fast",
  faster: "fast",
  speed: "fast",
  computer: "desktop",
  laptop: "desktop",
  iphone: "phone",
  mobile: "phone",
  picture: "image",
  offline: "internet",
  // What the person wants done is half the question: "make a picture" is not "change picture size".
  create: "make",
  generate: "make",
  disable: "off",
};

/** A word as the index keeps it: lower case, stop words dropped, cut to its stem so "deleting",
 * "deleted" and "deletes" all meet "delete". */
export function guideTerm(raw: string): string | null {
  const word = raw.toLowerCase().replace(/['’]/g, "");
  if (word.length < 2 || STOP.has(word)) return null;
  let s = SAME[word] ?? word;
  if (s.length > 4) s = s.replace(/(ing|ed|es|s)$/, "");
  if (s.length > 4) s = s.replace(/e$/, "");
  return SAME[s] ?? s;
}

/** MiniSearch's options for this index: the same at build and at load. */
export const GUIDE_KB_OPTIONS = {
  fields: ["lead", "body"],
  processTerm: guideTerm,
  // The product's name says nothing about the task, and its "off" is not "turn off".
  tokenize: (text: string) => text.replace(/\boff[- ]?grid(?: ai)?\b/gi, " ").split(/[^A-Za-z0-9'’]+/),
};

/** An entry as MiniSearch indexes it: what it does and how people ask ("lead"), and the rest. */
export function guideKbDoc(
  id: number,
  entry: { task?: string; ask: string[]; steps?: string[]; note?: string; explain?: string; answer?: string },
): { id: number; lead: string; body: string } {
  return {
    id,
    lead: [entry.task ?? "", ...entry.ask].join(" "),
    body: [...(entry.steps ?? []), entry.note ?? "", entry.explain ?? "", entry.answer ?? ""].join(" "),
  };
}

/** Replace parenthetical "(…)" spans with a single space in linear time. */
function stripParentheticals(text: string): string {
  let result = "";
  let cursor = 0;
  while (cursor < text.length) {
    const open = text.indexOf("(", cursor);
    if (open === -1) {
      result += text.slice(cursor);
      break;
    }
    const close = text.indexOf(")", open + 1);
    if (close === -1) {
      result += text.slice(cursor);
      break;
    }
    result += text.slice(cursor, open) + " ";
    cursor = close + 1;
  }
  return result;
}

/** The words of a flow that must appear in its app's code: each step's labels, with actions "(…)"
 * and names the app fills in "<…>" left out and choices "A / B" split; or its own `check` words
 * where a label is built in code. The build and each app's test look for these. */
function splitPlaceholders(s: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let i = 0;
  while (i < s.length) {
    if (s[i] === "…") {
      parts.push(s.slice(start, i));
      start = i + 1;
      i++;
    } else if (s[i] === "<") {
      const close = s.indexOf(">", i + 1);
      if (close !== -1) {
        parts.push(s.slice(start, i));
        start = close + 1;
        i = close + 1;
      } else {
        i++;
      }
    } else {
      i++;
    }
  }
  parts.push(s.slice(start));
  return parts;
}

export function guideFlowLabels(flow: { steps?: string[]; check?: string[] }): string[] {
  if (flow.check) return flow.check;
  return (flow.steps ?? [])
    .flatMap((step) => step.split(" / "))
    .flatMap((alt) => splitPlaceholders(stripParentheticals(alt)))
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
}

/** The texts an entry is found by in meaning: what it does and how people ask. Embedded ahead of
 * time (scripts/embed-guide-kb.mts); the build fails when they change and the vectors do not. */
export function guideKbMeaningTexts(entry: { task?: string; ask: string[] }): string[] {
  return [entry.task ?? "", ...entry.ask].filter((t) => t.trim().length > 0);
}

/** A short fingerprint of an entry's meaning texts (djb2), so stale vectors are caught. */
export function guideKbMeaningHash(entry: { task?: string; ask: string[] }): string {
  const text = guideKbMeaningTexts(entry).join("\n");
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
