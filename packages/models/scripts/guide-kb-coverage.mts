// Which of the apps' controls the guide's knowledge base covers. The KB was written screen by screen
// along the main path, so a control off that path ("Add manually" for a computer on another network)
// had no flow, and the guide answered with a different feature (18 Nov). This lists every labelled
// control in each app's code; build-guide-kb.mts holds the list of uncovered ones to a ratchet: it can
// only get shorter, and a new control must be covered by a flow or ignored with a reason.

import { readFileSync } from "node:fs";

export type CoverageApp = "mobile" | "desktop" | "extension";

/** src/guide-kb/coverage.json: controls left out on purpose, and the uncovered ones still to write. */
export interface CoverageFile {
  _about?: string;
  /** Label → why the guide does not need a flow for it ("generic: part of the flow it sits in"). */
  ignore: Record<string, string>;
  /** Per app, the labels no flow covers yet. Only ever shrinks. */
  uncovered: Record<CoverageApp, string[]>;
}

// A control's label as the person reads it: a prop that names it, or a button's own text.
const PROP = /\b(?:title|label|aria-label|accessibilityLabel)=(?:"([^"{}<>\n]+)"|'([^'{}<>\n]+)'|\{\s*["'`]([^"'`{}<>$\n]+)["'`]\s*\})/g;
const BUTTON_TEXT = /<(?:Button|button|MenuItem|DropdownMenuItem|ContextMenuItem|TabsTrigger|IconAction)\b[^>]*>\s*([A-Z][^<>{}\n]{2,48}?)\s*</g;

/** Whether a string reads as a control's label: a capital, a few letters, no code. */
function isLabel(text: string): boolean {
  const t = text.trim();
  return t.length >= 3 && t.length <= 60 && /^[A-Z]/.test(t) && /[a-z]/.test(t) && !/[=;()[\]]|=>|\.\w+\(/.test(t);
}

/** Every labelled control in these source files, by label, with the first file it is in. */
export function controlLabels(files: string[]): Map<string, string> {
  const found = new Map<string, string>();
  for (const file of files) {
    if (!file.endsWith(".tsx") || /\.(test|spec)\.tsx$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    for (const re of [PROP, BUTTON_TEXT])
      for (const m of text.matchAll(re)) {
        const label = (m[1] ?? m[2] ?? m[3] ?? "").trim();
        if (isLabel(label) && !found.has(label)) found.set(label, file);
      }
  }
  return found;
}

const norm = (s: string): string => s.toLowerCase().replace(/&amp;/g, "&").replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

/** Whether any of the flows' step labels names this control. */
export function coveredBy(label: string, stepLabels: Set<string>): boolean {
  const l = norm(label);
  if (stepLabels.has(l)) return true;
  // A step can name a control with its device's name filled in: "Private address for <device>".
  if (l.length >= 6) for (const s of stepLabels) if (s.includes(l)) return true;
  return false;
}

export interface CoverageResult {
  /** Uncovered controls the file does not list yet: new gaps. Each fails the build. */
  fresh: string[];
  /** Labels the file lists as uncovered that a flow now covers (or that are gone): to drop. */
  settled: string[];
  /** The uncovered list as it should now be. */
  uncovered: string[];
}

/** One app's controls against its flows and the coverage file. */
export function checkCoverage(
  controls: Map<string, string>,
  stepLabels: Set<string>,
  file: CoverageFile,
  app: CoverageApp,
): CoverageResult {
  const ignored = new Set(Object.keys(file.ignore).map(norm));
  const listed = new Set(file.uncovered[app] ?? []);
  const uncovered = [...controls.keys()].filter((l) => !ignored.has(norm(l)) && !coveredBy(l, stepLabels)).sort();
  const now = new Set(uncovered);
  return {
    fresh: uncovered.filter((l) => !listed.has(l)).map((l) => `${l} (${controls.get(l)})`),
    settled: [...listed].filter((l) => !now.has(l)),
    uncovered,
  };
}
