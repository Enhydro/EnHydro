// Builds the guide's "how do I…" knowledge base, ahead of time, into src/guide-kb.generated.ts.
//
//   node scripts/build-guide-kb.mts           check every flow against the apps' code, then write
//   node scripts/build-guide-kb.mts --check   fail if the shipped file is out of date or a label drifted
//   node scripts/build-guide-kb.mts --init-coverage   write src/guide-kb/coverage.json from today's gaps
//
// Coverage (guide-kb-coverage.mts): every labelled control in each app is covered by a flow, ignored
// with a reason in coverage.json, or listed there as still to write. That list only shrinks; a new
// control on none of them fails the build.
//
// The sources are src/guide-kb/*.json, one file per app plus cross-device flows. A flow ships only
// when each of its step labels appears in its app's source (mobile, desktop, browser-extension
// beside this repo) and the file it cites exists. An app not checked out here is skipped, with a
// note; each app's own test checks the shipped flows against its code in its CI.
//
// The search index (MiniSearch) is built here too and shipped; the app only loads it.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import MiniSearch from "minisearch";
import { GUIDE_KB_OPTIONS, guideFlowLabels, guideKbDoc, guideKbMeaningHash } from "../src/guide-terms.ts";
import { type CoverageApp, type CoverageFile, checkCoverage, controlLabels } from "./guide-kb-coverage.mts";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, "..");
const workspace = join(pkg, "..", "..", "..");
const KB_DIR = join(pkg, "src", "guide-kb");
const OUT = join(pkg, "src", "guide-kb.generated.ts");
const check = process.argv.includes("--check");

type Surface = "desktop" | "mobile" | "extension" | "cross";
type Entry = {
  id: string;
  surface: Surface;
  task?: string;
  ask: string[];
  steps?: string[];
  note?: string;
  explain?: string;
  answer?: string;
  instead?: string;
  topic: string;
  pro?: boolean;
  only?: string[];
  check?: string[];
  source: string;
  requires?: Array<{ when: string; otherwise: string }>;
  next?: string[];
};

/** A note that states a condition ("must be on the same Wi-Fi", "needs an image model"). Such a
 * flow lists it in `requires` with the entry for when it fails, or `requires: []` when the condition
 * is met inside the flow itself. */
const CONDITION = /same wi-?fi|same network|must|needs?\b|only when|requires|has to|shows only|otherwise/i;

/** Each app's repo and the folders its words live in. */
const APPS: Record<Exclude<Surface, "cross">, { repo: string; roots: string[] }> = {
  mobile: { repo: "mobile", roots: ["src", "pro", "android/app/src/main/res", "ios/ImproveShare"] },
  desktop: { repo: "desktop", roots: ["src", "pro"] },
  extension: { repo: "browser-extension", roots: ["src", "public", "scripts"] },
};
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "coverage", "docs", "e2e", "__tests__", "test", "tests", "Pods", ".git"]);
const SOURCE_FILE = /\.(tsx?|jsx?|mjs|json|xml|plist|strings|html|swift|kt)$/;
const PLATFORMS = new Set(["ios", "android", "mac", "windows", "linux", "chrome", "firefox"]);

function walk(path: string, into: string[]): void {
  if (!existsSync(path)) return;
  if (statSync(path).isFile()) {
    // JSX writes "&" as "&amp;", and a style can capitalize a tab named in lower case: match the
    // words as the person reads them, in any case.
    if (SOURCE_FILE.test(path) && !/\.(test|spec)\./.test(path)) {
      const entities: Record<string, string> = { amp: "&", apos: "'", "#39": "'", rsquo: "'", quot: '"' };
      into.push(
        readFileSync(path, "utf8")
          .replace(/&(amp|apos|#39|rsquo|quot);/g, (m, k: string) => entities[k] ?? m)
          .toLowerCase(),
      );
    }
    return;
  }
  for (const name of readdirSync(path)) if (!SKIP_DIRS.has(name)) walk(join(path, name), into);
}

const corpora = new Map<string, string[] | null>();
/** Every source text of an app, or null when its repo is not beside this one. */
function corpus(app: keyof typeof APPS): string[] | null {
  if (!corpora.has(app)) {
    const root = join(workspace, APPS[app].repo);
    if (!existsSync(join(root, "package.json")) && !existsSync(join(root, "manifest.json"))) corpora.set(app, null);
    else {
      const texts: string[] = [];
      for (const r of APPS[app].roots) walk(join(root, r), texts);
      corpora.set(app, texts);
    }
  }
  return corpora.get(app)!;
}

/** Which app a cross-device source path belongs to ("mobile/src/…"). */
function appOf(entry: Entry, source: string): keyof typeof APPS {
  if (entry.surface !== "cross") return entry.surface;
  const repo = source.split("/")[0];
  const app = (Object.keys(APPS) as Array<keyof typeof APPS>).find((a) => APPS[a].repo === repo);
  if (!app) throw new Error(`${entry.id}: a cross-device source starts with its repo (mobile/, desktop/, browser-extension/)`);
  return app;
}

let shared: string[] | null = null;
/** The shared packages' sources, beside this script. */
function sharedCorpus(): string[] {
  if (!shared) {
    shared = [];
    for (const name of readdirSync(join(pkg, ".."))) walk(join(pkg, "..", name, "src"), shared);
  }
  return shared;
}

const problems: string[] = [];
const skipped = new Set<string>();

function verify(entry: Entry): void {
  const app = appOf(entry, entry.source);
  const sourcePath = entry.surface === "cross" ? entry.source.split("/").slice(1).join("/") : entry.source;
  // A cross-device flow names labels on each device, and some of them live in the shared packages.
  const texts =
    entry.surface === "cross" ? [...(Object.keys(APPS) as Array<keyof typeof APPS>).map(corpus), sharedCorpus()] : [corpus(app)];
  if (texts.some((t) => t === null) || corpus(app) === null) {
    skipped.add(APPS[app].repo);
    return;
  }
  const file = join(workspace, APPS[app].repo, sourcePath.replace(/:\d+$/, ""));
  if (!existsSync(file)) problems.push(`${entry.id}: source ${entry.source} does not exist`);
  const words = guideFlowLabels(entry);
  for (const w of words)
    if (!texts.some((t) => t!.some((text) => text.includes(w.toLowerCase())))) problems.push(`${entry.id}: "${w}" is not in the ${entry.surface} code`);
}

function validate(entry: Entry, file: string, kind: "flow" | "not-supported", ids: Set<string>): void {
  const where = `${file} ${entry.id ?? "?"}`;
  if (!entry.id || ids.has(entry.id)) problems.push(`${where}: id missing or used twice`);
  ids.add(entry.id);
  if (!entry.topic || !entry.source || !entry.ask?.length) problems.push(`${where}: needs topic, source and ask`);
  if (kind === "flow" && (!entry.task || !entry.steps?.length)) problems.push(`${where}: a flow needs task and steps`);
  if (kind === "not-supported" && (!entry.answer || !entry.instead)) problems.push(`${where}: needs answer and instead`);
  for (const p of entry.only ?? []) if (!PLATFORMS.has(p)) problems.push(`${where}: unknown platform ${p}`);
}

const flows: Entry[] = [];
const notSupported: Entry[] = [];
const ids = new Set<string>();
for (const name of readdirSync(KB_DIR).filter((n) => n.endsWith(".json")).sort()) {
  const data = JSON.parse(readFileSync(join(KB_DIR, name), "utf8")) as { flows?: Entry[]; notSupported?: Entry[] };
  for (const f of data.flows ?? []) {
    validate(f, name, "flow", ids);
    flows.push(f);
  }
  for (const n of data.notSupported ?? []) {
    validate(n, name, "not-supported", ids);
    notSupported.push(n);
  }
}
for (const e of [...flows, ...notSupported]) verify(e);

// The flow graph: every condition has its branch, and every link goes to an entry that exists.
for (const f of flows) {
  if (f.note && CONDITION.test(f.note) && !f.requires)
    problems.push(`${f.id}: its note states a condition; list it in "requires" with the entry for when it fails (or "requires": [] when the flow meets it)`);
  for (const r of f.requires ?? []) {
    if (!r.when?.trim()) problems.push(`${f.id}: a requirement needs "when"`);
    if (!ids.has(r.otherwise) || r.otherwise === f.id) problems.push(`${f.id}: requires.otherwise "${r.otherwise}" is not another entry`);
  }
  for (const n of f.next ?? []) if (!ids.has(n) || n === f.id) problems.push(`${f.id}: next "${n}" is not another entry`);
}

// Coverage: each app's controls against every flow's step labels.
const COVERAGE = join(KB_DIR, "coverage.json");
const initCoverage = process.argv.includes("--init-coverage");
const coverage: CoverageFile = existsSync(COVERAGE)
  ? (JSON.parse(readFileSync(COVERAGE, "utf8")) as CoverageFile)
  : { ignore: {}, uncovered: { mobile: [], desktop: [], extension: [] } };
const stepLabels = new Set(
  flows.flatMap((f) => [...(f.steps ?? []), ...(f.check ?? [])]).map((s) => s.toLowerCase().replace(/\s+/g, " ").trim()),
);
function tsxFiles(path: string, into: string[]): string[] {
  if (!existsSync(path)) return into;
  if (statSync(path).isFile()) {
    if (path.endsWith(".tsx") && !/\.(test|spec)\./.test(path)) into.push(path);
    return into;
  }
  for (const name of readdirSync(path)) if (!SKIP_DIRS.has(name)) tsxFiles(join(path, name), into);
  return into;
}
let coverageChanged = false;
const coverageNotes: string[] = [];
for (const app of Object.keys(APPS) as CoverageApp[]) {
  if (corpus(app) === null) continue;
  const root = join(workspace, APPS[app].repo);
  const controls = controlLabels(APPS[app].roots.flatMap((r) => tsxFiles(join(root, r), [])));
  const result = checkCoverage(controls, stepLabels, coverage, app);
  if (initCoverage) {
    coverage.uncovered[app] = result.uncovered;
    coverageChanged = true;
    continue;
  }
  for (const f of result.fresh) problems.push(`coverage: ${app} control "${f}" is in no flow; write its flow, or add it to coverage.json "ignore" with a reason`);
  if (result.settled.length > 0) {
    coverageNotes.push(`coverage: ${app}: ${result.settled.length} control(s) now covered or gone, dropped from the to-write list`);
    coverage.uncovered[app] = result.uncovered;
    coverageChanged = true;
  }
  coverageNotes.push(`coverage: ${app}: ${controls.size} controls, ${result.uncovered.length} still to write`);
}
if (coverageChanged) {
  if (check) problems.push("coverage: coverage.json lists controls that are now covered; run npm run build:guide-kb");
  else writeFileSync(COVERAGE, `${JSON.stringify(coverage, null, 2)}\n`);
}
for (const n of coverageNotes) console.log(n);

// The index, built once here and shipped: the app loads it and never builds it.
const search = new MiniSearch(GUIDE_KB_OPTIONS);
search.addAll([...flows, ...notSupported].map((e, i) => guideKbDoc(i, e)));
const index = JSON.stringify(search);

const out = `// Generated by scripts/build-guide-kb.mts from src/guide-kb/*.json. Do not edit: change the JSON
// and run \`npm run build:guide-kb\`.
import type { GuideFlow, GuideNotSupported } from "./guide-howto";

export const GUIDE_FLOWS: GuideFlow[] = ${JSON.stringify(flows, null, 0).replace(/\},\{/g, "},\n  {").replace(/^\[/, "[\n  ").replace(/\]$/, ",\n]")};

export const GUIDE_NOT_SUPPORTED: GuideNotSupported[] = ${JSON.stringify(notSupported, null, 0).replace(/\},\{/g, "},\n  {").replace(/^\[/, "[\n  ").replace(/\]$/, ",\n]")};

/** MiniSearch's index of the entries above, flows first, by position, as its own JSON. A string:
 * as a literal it is too large for TypeScript to type. */
export const GUIDE_KB_INDEX: string = ${JSON.stringify(index)};
`;

// Each entry's meaning vectors (scripts/embed-guide-kb.mts) must be from its current texts: a
// changed ask with old vectors would be found by what it used to say.
const VECTORS = join(pkg, "src", "guide-kb-vectors.generated.ts");
const vectors: Record<string, { h: string }> = existsSync(VECTORS)
  ? ((await import(pathToFileURL(VECTORS).href)) as { GUIDE_KB_VECTORS: Record<string, { h: string }> }).GUIDE_KB_VECTORS
  : {};
const stale = [...flows, ...notSupported].filter((e) => vectors[e.id]?.h !== guideKbMeaningHash(e)).map((e) => e.id);
// Writing the knowledge base comes first and embedding after, so only the check fails on these.
const vectorProblems: string[] = [];
if (stale.length > 0)
  vectorProblems.push(`meaning vectors are out of date for ${stale.length} entr${stale.length === 1 ? "y" : "ies"} (${stale.slice(0, 5).join(", ")}${stale.length > 5 ? ", …" : ""}); run npm run embed:guide-kb`);
const gone = Object.keys(vectors).filter((id) => !ids.has(id));
if (gone.length > 0) vectorProblems.push(`meaning vectors for entries that no longer exist (${gone.slice(0, 5).join(", ")}); run npm run embed:guide-kb`);

for (const repo of skipped) console.warn(`guide-kb: ${repo} is not beside shared; its flows were not checked against its code`);
if (problems.length > 0) {
  console.error(`guide-kb: ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
  process.exit(1);
}
if (check) problems.push(...vectorProblems);
else for (const p of vectorProblems) console.warn(`guide-kb: ${p}`);
if (problems.length > 0) {
  console.error(`guide-kb: ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
  process.exit(1);
}
if (check) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== out) {
    console.error(`guide-kb: ${relative(process.cwd(), OUT)} is out of date; run npm run build:guide-kb`);
    process.exit(1);
  }
  console.log(`guide-kb: up to date, ${flows.length} flows and ${notSupported.length} not-supported answers`);
} else {
  writeFileSync(OUT, out);
  console.log(`guide-kb: wrote ${flows.length} flows and ${notSupported.length} not-supported answers`);
}
