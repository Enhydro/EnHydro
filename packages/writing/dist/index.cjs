"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _interopRequireWildcard(obj) { if (obj && obj.__esModule) { return obj; } else { var newObj = {}; if (obj != null) { for (var key in obj) { if (Object.prototype.hasOwnProperty.call(obj, key)) { newObj[key] = obj[key]; } } } newObj.default = obj; return newObj; } } function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } async function _asyncNullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return await rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; } var _class; var _class2; var _class3; var _class4;// src/engine/types.ts
var SEVERITY_RANK = {
  error: 3,
  warning: 2,
  suggestion: 1
};
var CATEGORY_SEVERITY = {
  spelling: "warning",
  grammar: "warning",
  punctuation: "suggestion",
  style: "suggestion",
  clarity: "suggestion",
  tone: "suggestion",
  "word-choice": "suggestion"
};
function defaultSeverityFor(category) {
  return CATEGORY_SEVERITY[category];
}
var MODE_CATEGORIES = {
  live: /* @__PURE__ */ new Set(["spelling", "grammar", "punctuation"]),
  review: /* @__PURE__ */ new Set([
    "spelling",
    "grammar",
    "punctuation",
    "style",
    "clarity",
    "tone",
    "word-choice"
  ])
};
var REWRITE_ACTIONS = [
  "improve",
  "tone",
  "shorten",
  "expand",
  "simplify",
  "fix-grammar",
  "translate",
  /** Improve, plus the "so what?" x3, "you" over "we" and benefit-first order. */
  "persuasive",
  /** Lay out only, never reword: the same as `layout: 'lay-out'` with no wording action. Kept for
   *  callers that send it; new callers send a wording action (or none) plus `layout`. */
  "structure"
];
var WORDING_ACTIONS = [
  "improve",
  "simplify",
  "shorten",
  "expand",
  "fix-grammar",
  "persuasive",
  "translate"
];
var REWRITE_TONES = ["formal", "casual", "friendly", "confident"];
var REWRITE_LAYOUTS = ["keep", "auto", "lay-out"];
var WORDING_LABELS = {
  improve: "Improve",
  simplify: "Clearer",
  shorten: "Shorter",
  expand: "Longer",
  "fix-grammar": "Fix grammar",
  persuasive: "Persuasive",
  translate: "Translate",
  tone: "Change tone"
};
var TONE_LABELS = {
  formal: "Formal",
  casual: "Casual",
  friendly: "Friendly",
  confident: "Confident"
};
var SAME_TONE_LABEL = "Same tone";
var LAYOUT_LABELS = {
  keep: "Keep layout",
  auto: "Layout as needed",
  "lay-out": "Lay out"
};
var WORDING_OPTIONS = WORDING_ACTIONS.map((id) => ({ id, label: WORDING_LABELS[id] }));
var TONE_OPTIONS = REWRITE_TONES.map((id) => ({ id, label: TONE_LABELS[id] }));

// src/api.ts
var WRITING_API = {
  grammar: "/v1/writing/grammar",
  rewrite: "/v1/writing/rewrite",
  tone: "/v1/writing/tone",
  teachTerm: "/v1/writing/teach-term",
  feedback: "/v1/writing/feedback",
  status: "/v1/writing/status"
};
var REWRITE_STREAM_CONTENT_TYPE = "text/event-stream";
function encodeRewriteEvent(event) {
  return `data: ${JSON.stringify(event)}

`;
}
function parseRewriteEvents(buffer) {
  const events = [];
  const frames = buffer.split(/\r?\n\r?\n/);
  const rest = _nullishCoalesce(frames.pop(), () => ( ""));
  for (const frame of frames) {
    const data = frame.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join("\n");
    if (!data) continue;
    try {
      const e = JSON.parse(data);
      if (e && typeof e === "object" && typeof e.type === "string") events.push(e);
    } catch (e2) {
    }
  }
  return { events, rest };
}

// src/engine/settings.ts
var GROUP_TO_CHECK = {
  style: "style",
  clarity: "clarity",
  punctuation: "punctuation",
  grammar: "grammar"
};
function isRuleEnabled(group, checks) {
  return checks[GROUP_TO_CHECK[group]];
}
var ALL_CHECKS_ON = {
  spelling: true,
  grammar: true,
  punctuation: true,
  style: true,
  clarity: true,
  toneConsistency: true
};
var DEFAULT_WRITING_SETTINGS = {
  enabled: true,
  language: "en-US",
  defaultTone: "neutral",
  audience: "general",
  formality: "neutral",
  domain: "general",
  surfaces: { inApp: true, systemWide: true, inlineOverlay: true },
  appRules: { mode: "all", allow: [], deny: [] },
  trigger: "realtime",
  applyMode: "suggest",
  showDiff: true,
  checks: { ...ALL_CHECKS_ON },
  companion: {
    enabled: true,
    thinkingMode: false,
    useMemoryContext: true,
    createEntities: true
  },
  customDictionary: [],
  hotkey: "Cmd+Alt+Space"
};
var TONES = [
  "neutral",
  "professional",
  "friendly",
  "confident",
  "concise",
  "academic",
  "casual"
];
var AUDIENCES = ["general", "knowledgeable", "expert"];
var FORMALITIES = ["informal", "neutral", "formal"];
var DOMAINS = ["general", "email", "academic", "creative", "technical", "casual"];
var TRIGGERS = ["realtime", "on-pause", "manual"];
var APPLY_MODES = ["suggest", "autofix"];
var APP_RULE_MODES = ["all", "allowlist", "denylist"];
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var strArray = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => x.trim()).filter(Boolean) : [];
var oneOf = (v, allowed, fallback) => allowed.includes(v) ? v : fallback;
var bool = (v, fallback) => typeof v === "boolean" ? v : fallback;
var str = (v, fallback) => typeof v === "string" ? v : fallback;
function sanitizeWritingSettingsPatch(patch, current) {
  if (!isObj(patch)) return {};
  const out = {};
  if ("enabled" in patch) out.enabled = bool(patch.enabled, current.enabled);
  if ("language" in patch) out.language = str(patch.language, current.language);
  if ("translateTo" in patch)
    out.translateTo = typeof patch.translateTo === "string" ? patch.translateTo : void 0;
  if ("defaultTone" in patch) out.defaultTone = oneOf(patch.defaultTone, TONES, current.defaultTone);
  if ("audience" in patch) out.audience = oneOf(patch.audience, AUDIENCES, current.audience);
  if ("formality" in patch) out.formality = oneOf(patch.formality, FORMALITIES, current.formality);
  if ("domain" in patch) out.domain = oneOf(patch.domain, DOMAINS, current.domain);
  if ("customToneNote" in patch)
    out.customToneNote = typeof patch.customToneNote === "string" ? patch.customToneNote : void 0;
  if ("trigger" in patch) out.trigger = oneOf(patch.trigger, TRIGGERS, current.trigger);
  if ("applyMode" in patch) out.applyMode = oneOf(patch.applyMode, APPLY_MODES, current.applyMode);
  if ("showDiff" in patch) out.showDiff = bool(patch.showDiff, current.showDiff);
  if ("hotkey" in patch) out.hotkey = str(patch.hotkey, current.hotkey);
  if ("customDictionary" in patch) out.customDictionary = strArray(patch.customDictionary);
  if ("pausedUntil" in patch)
    out.pausedUntil = typeof patch.pausedUntil === "number" ? patch.pausedUntil : void 0;
  if ("surfaces" in patch && isObj(patch.surfaces)) {
    out.surfaces = {
      inApp: bool(patch.surfaces.inApp, current.surfaces.inApp),
      systemWide: bool(patch.surfaces.systemWide, current.surfaces.systemWide),
      inlineOverlay: bool(patch.surfaces.inlineOverlay, current.surfaces.inlineOverlay)
    };
  }
  if ("appRules" in patch && isObj(patch.appRules)) {
    out.appRules = {
      mode: oneOf(patch.appRules.mode, APP_RULE_MODES, current.appRules.mode),
      allow: "allow" in patch.appRules ? strArray(patch.appRules.allow) : current.appRules.allow,
      deny: "deny" in patch.appRules ? strArray(patch.appRules.deny) : current.appRules.deny
    };
  }
  if ("checks" in patch && isObj(patch.checks)) {
    const c = patch.checks;
    out.checks = {
      spelling: bool(c.spelling, current.checks.spelling),
      grammar: bool(c.grammar, current.checks.grammar),
      punctuation: bool(c.punctuation, current.checks.punctuation),
      style: bool(c.style, current.checks.style),
      clarity: bool(c.clarity, current.checks.clarity),
      toneConsistency: bool(c.toneConsistency, current.checks.toneConsistency)
    };
  }
  if ("companion" in patch && isObj(patch.companion)) {
    const co = patch.companion;
    out.companion = {
      enabled: bool(co.enabled, current.companion.enabled),
      thinkingMode: bool(co.thinkingMode, current.companion.thinkingMode),
      useMemoryContext: bool(co.useMemoryContext, current.companion.useMemoryContext),
      createEntities: bool(co.createEntities, current.companion.createEntities)
    };
  }
  return out;
}
function isActive(s, now) {
  if (!s.enabled) return false;
  if (s.pausedUntil !== void 0 && now < s.pausedUntil) return false;
  return true;
}
function isAllowedApp(rules, appId) {
  if (rules.deny.includes(appId)) return false;
  if (rules.mode === "allowlist") return rules.allow.includes(appId);
  return true;
}

// src/standard.ts
var SLOP_WORDS = {
  delve: "dig into",
  foster: "build",
  leverage: "use",
  utilize: "use",
  facilitate: "help",
  empower: "let",
  streamline: "simplify",
  robust: "strong",
  "cutting-edge": "new",
  "game changer": "",
  tapestry: "mix",
  realm: "area",
  beacon: "example",
  multifaceted: "complex",
  meticulous: "careful",
  intricate: "detailed",
  paramount: "most important",
  transformative: "big",
  elevate: "improve",
  embark: "start",
  supercharge: "speed up",
  harness: "use",
  "ever-evolving": "changing",
  pivotal: "key",
  crucial: "important",
  vital: "important",
  testament: "proof",
  landscape: "market",
  underscore: "show",
  showcase: "show",
  unlock: "open",
  reimagine: "rethink",
  synergies: "",
  holistic: "whole",
  "best-in-class": ""
};
var SLOP_VERBS = /* @__PURE__ */ new Set([
  "delve",
  "foster",
  "leverage",
  "utilize",
  "facilitate",
  "empower",
  "streamline",
  "elevate",
  "embark",
  "supercharge",
  "harness",
  "underscore",
  "showcase",
  "unlock",
  "reimagine"
]);
var EMPTY_PHRASES = [
  { pattern: "it(?:'s| is) worth noting(?: that)?", message: "Empty phrase. Cut it and make the point.", fix: "" },
  { pattern: "it(?:'s| is) important to note(?: that)?", message: "Empty phrase. Cut it and make the point.", fix: "" },
  { pattern: "at the end of the day", message: "Empty phrase. Cut it.", fix: "" },
  { pattern: "when it comes to", message: 'Empty phrase. Say "for" or "about", or start with the subject.', fix: "for" },
  { pattern: "in today's (?:world|fast-paced world|digital age)", message: "Empty phrase. Cut it.", fix: "" },
  { pattern: "the reality is(?: that)?", message: "Empty phrase. State the fact.", fix: "" },
  { pattern: "the truth is(?: that)?", message: "Empty phrase. State the fact.", fix: "" },
  { pattern: "going forward", message: "Empty phrase. Cut it, or name when.", fix: "" },
  { pattern: "moving forward", message: "Empty phrase. Cut it, or name when.", fix: "" },
  { pattern: "at its core", message: "Empty phrase. Cut it.", fix: "" },
  { pattern: "let's dive in", message: "Warm-up. Cut it and start with the point.", fix: "" },
  { pattern: "here's the thing", message: "Warm-up. Cut it and start with the point.", fix: "" },
  {
    pattern: "(?:what|the part) (?:most people|everyone|nobody) (?:miss(?:es)?|gets? wrong|skips?|tells you)",
    message: "Faux-insight setup. Make the claim on its own.",
    fix: null
  },
  {
    pattern: "(?:might|may|could) (?:potentially|possibly|perhaps)",
    message: "Double hedge. Keep one word, or none if you are sure.",
    fix: null
  }
];
var WEASEL_PHRASES = [
  "studies (?:show|have shown|suggest|prove)",
  "research (?:shows|has shown|suggests|proves)",
  "experts (?:agree|say|believe)",
  "many (?:argue|believe|say)",
  "some (?:say|argue)",
  "critics (?:say|argue)",
  "industry reports (?:suggest|show)",
  "it(?:'s| is) widely (?:believed|accepted|known)",
  "widely regarded as"
];
var SUMMARY_OPENERS = [
  "in conclusion",
  "in summary",
  "to sum up",
  "to summarize",
  "to conclude",
  "all in all",
  "overall",
  "ultimately"
];
var ING_ANALYSIS = [
  "highlighting",
  "underscoring",
  "reflecting",
  "showcasing",
  "emphasizing",
  "emphasising",
  "demonstrating",
  "signaling",
  "signalling",
  "illustrating",
  "cementing",
  "solidifying",
  "reinforcing",
  "marking"
];
var CHAT_SHORTHAND = {
  pls: "please",
  plz: "please",
  thx: "thanks",
  thnx: "thanks",
  tx: "thanks",
  ty: "thank you",
  btw: "by the way",
  u: "you",
  ur: "your",
  imo: "in my opinion",
  imho: "in my opinion",
  idk: "I don't know",
  lmk: "let me know",
  tbh: "to be honest",
  afaik: "as far as I know",
  iirc: "if I remember correctly",
  np: "no problem",
  msg: "message",
  rn: "right now",
  fyi: "",
  asap: "",
  eod: "",
  eta: "",
  ooo: "",
  wfh: "",
  tbd: "",
  lol: ""
};
var STANDARD_LIMITS = {
  /** A sentence over this many words is flagged in review. */
  longSentenceWords: 25,
  /** "Long" for the run rule: more than this many words. */
  runSentenceWords: 20,
  /** This many long sentences in a row is flagged. */
  longRun: 3,
  /** Em dashes in one paragraph that make a cluster. */
  dashCluster: 2,
  /** "You" should outnumber "we/I" by this much in text that addresses a reader. */
  youToWe: 2
};
var banned = Object.keys(SLOP_WORDS).join(", ");
var WRITING_STANDARD = `Writing rules. Apply them inside the task below, in the writer's own voice. Never invent facts, names or numbers.
1. Keep the writer's voice: their words, their person (I, we, you), their mood, bluntness, humour and real doubt. A statement stays a statement; never turn it into a command.
2. Keep every sentence's meaning and every claim as the writer made it: synonyms are fine, new claims are not ("moves the top line" never becomes "drives revenue growth"). Keep who does what to whom, and who answers for what ("the outcome we'll be held to" never becomes "the outcome we meet"). Never add a number the text does not have.
3. Keep greetings, thanks, sign-offs, questions and every ask. Keep the order unless a sentence is unclear.
4. Make the minimum effective edit: fix errors, cut filler, prefer short active sentences and direct verbs ("decided", not "made a decision"; "is", not "serves as").
5. No AI tells. Never use: ${banned}. No "it's worth noting", "at the end of the day", "when it comes to", "in order to", "going forward". No "not X, it's Y", "what most people miss", colon reveals, trailing "-ing" commentary, "studies show" without a source, rhetorical questions, mic-drop endings, stacked fragments, em dashes, curly quotes, exclamation stacks, emoji in work writing, or hedges like "might potentially".`;
var PERSUASIVE_STANDARD = `Persuasive mode. Here, and only here, you may reorder and reframe the text's own sentences for the reader. Lead with the point. Write to the reader as "you", about twice as often as "we" or "I". For each claim, ask "so what does the reader get?" and reword that same sentence to say the benefit, not the feature. Add no new sentence: no lead-in, no closer, no ask the text does not have. Keep the length within about 15% of the original. Be specific with the names, numbers and dates the text has; cut sentences that would fit any company. Still keep the thanks, every ask and the meaning. Use only facts in the text.`;
var KEEP_SHAPE = "The text is Markdown. Keep every list exactly: the same items in the same order and list type, each lead label (like **Label:** or *Label:*) word for word with its emphasis. Keep every link and its URL. Rewrite only the wording inside list items. Keep paragraph breaks unless the task asks you to reorder. Never add a list, a heading or bold the text does not have.";
var STRUCTURE_STANDARD = 'Lay out this text for easy reading. Change only the layout: line breaks, blank lines and list markers. Keep every word exactly as written, in the same order, with its spelling, capitals and punctuation. Do not reword, reorder, add or drop a word; you may drop "and" or "or" before the last item of a list you make. Keep every existing list, every lead label (like *Label:* or **Label:**) word for word with its emphasis, all emphasis and every link. Keep a list tight: one item per line, no blank lines between items. Break a paragraph of more than 4 sentences into paragraphs of 2 to 4 sentences that belong together. Turn 3 or more parallel items written inline into "- " bullets, or "1. " for steps; never force prose into bullets when two sentences read better. No headings, no new bold, no emoji.';
var STRUCTURE_FORMAT = {
  markdown: 'Format: Markdown (the field renders it): "- " bullets, "1. " steps, blank lines between paragraphs.',
  plain: 'Format: plain text (the field shows Markdown as symbols): "- " bullets, "1. " steps, no new * or #, real line breaks, a blank line between paragraphs.'
};

// src/engine/segment.ts
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
var WORD_RE = /\p{L}[\p{L}\p{M}]*(?:['’-][\p{L}\p{M}]+)*/gu;
function tokenizeWords(text) {
  const out = [];
  for (const m of text.matchAll(WORD_RE)) {
    const start = _nullishCoalesce(m.index, () => ( 0));
    out.push({ text: m[0], start, end: start + m[0].length });
  }
  return out;
}
var ABBREVIATIONS = /* @__PURE__ */ new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "sr",
  "jr",
  "st",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "a.m",
  "p.m",
  "inc",
  "ltd",
  "co",
  "no",
  "fig",
  "al"
]);
function segmentSentences(text) {
  const out = [];
  let start = 0;
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const ch = text[i];
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    let j = i;
    while (j + 1 < n && (text[j + 1] === "." || text[j + 1] === "!" || text[j + 1] === "?")) j++;
    const after = j + 1;
    if (after < n && !/\s/.test(text[after])) {
      i = j;
      continue;
    }
    if (ch === "." && j === i) {
      const wordStart = lastWordStart(text, i);
      const prev = text.slice(wordStart, i).toLowerCase();
      if (ABBREVIATIONS.has(prev)) continue;
    }
    const end = after;
    const slice = text.slice(start, end);
    if (slice.trim().length > 0) out.push({ text: slice, start, end });
    let k = after;
    while (k < n && /\s/.test(text[k])) k++;
    start = k;
    i = j;
  }
  if (start < n) {
    const slice = text.slice(start, n);
    if (slice.trim().length > 0) out.push({ text: slice, start, end: n });
  }
  return out;
}
function lastWordStart(text, dotIndex) {
  let s = dotIndex;
  while (s > 0 && /[\p{L}\p{M}.]/u.test(text[s - 1])) s--;
  return s;
}

// src/engine/rules/standard.ts
function issue(start, end, category, ruleId, message, replacements = []) {
  return { span: [start, end], category, severity: "suggestion", message, replacements, source: "rules", ruleId };
}
function capitalizeLike(sample, word) {
  return sample[0] && sample[0] !== sample[0].toLowerCase() && word ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}
function paragraphs(text) {
  const out = [];
  for (const m of text.matchAll(/[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g)) {
    if (!/^\s*\|/.test(m[0])) out.push({ text: m[0], start: _nullishCoalesce(m.index, () => ( 0)) });
  }
  return out;
}
var IRREGULAR = {
  dig: { ed: "dug", ing: "digging" },
  build: { ed: "built" },
  let: { ed: "let", ing: "letting" },
  rethink: { ed: "rethought" },
  speed: { ed: "sped" },
  show: { ed: "showed" },
  open: { ed: "opened" }
};
function inflect(word, form) {
  if (form === "base") return word;
  const irregular = _optionalChain([IRREGULAR, 'access', _2 => _2[word], 'optionalAccess', _3 => _3[form]]);
  if (irregular) return irregular;
  const consonantY = /[^aeiou]y$/.test(word);
  if (form === "s") return consonantY ? `${word.slice(0, -1)}ies` : /(?:s|sh|ch|x)$/.test(word) ? `${word}es` : `${word}s`;
  if (form === "ed") return consonantY ? `${word.slice(0, -1)}ied` : word.endsWith("e") ? `${word}d` : `${word}ed`;
  return word.endsWith("e") && !word.endsWith("ee") ? `${word.slice(0, -1)}ing` : `${word}ing`;
}
function inflectFix(fix2, form) {
  if (!fix2) return fix2;
  const [head, ...rest] = fix2.split(" ");
  return [inflect(head, form), ...rest].join(" ");
}
var SLOP_FORMS = (() => {
  const m = /* @__PURE__ */ new Map();
  for (const [base, fix2] of Object.entries(SLOP_WORDS)) {
    if (SLOP_VERBS.has(base)) {
      for (const form of ["base", "s", "ed", "ing"]) m.set(inflect(base, form), { base, fix: inflectFix(fix2, form) });
    } else {
      m.set(base, { base, fix: fix2 });
      if (["tapestry", "realm", "beacon", "testament", "landscape", "game changer"].includes(base)) {
        m.set(inflect(base, "s"), { base, fix: fix2 ? inflect(fix2, "s") : "" });
      }
    }
  }
  return m;
})();
var SLOP_RE = new RegExp(
  `(?<![\\w-])(${[...SLOP_FORMS.keys()].sort((a, b) => b.length - a.length).map((w) => escapeRegExp(w).replace(/ /g, "\\s+")).join("|")})(?![\\w-])`,
  "gi"
);
var NOUN_TOO = /* @__PURE__ */ new Set(["harness", "showcase"]);
var VERB_BEFORE = /\b(?:to|will|would|can|could|should|must|we|you|they|I|let's|and|or|it|that|which|who)\s+$/i;
var slopWords = {
  id: "slop-words",
  group: "style",
  check: ({ text, isKnownTerm }) => {
    const out = [];
    for (const m of text.matchAll(SLOP_RE)) {
      const word = m[0];
      if (isKnownTerm(word)) continue;
      const hit = SLOP_FORMS.get(word.toLowerCase().replace(/\s+/g, " "));
      if (!hit) continue;
      const start = _nullishCoalesce(m.index, () => ( 0));
      if (NOUN_TOO.has(hit.base) && !/(?:ed|ing)$/i.test(word) && !VERB_BEFORE.test(text.slice(Math.max(0, start - 12), start))) {
        continue;
      }
      const message = hit.fix ? `"${word}" reads as filler. Try "${hit.fix}".` : `"${word}" says nothing. Cut it and say what happens.`;
      out.push(issue(start, start + word.length, "style", "slop-words", message, hit.fix ? [capitalizeLike(word, hit.fix)] : []));
    }
    return out;
  }
};
var EMPTY_RES = EMPTY_PHRASES.map((p) => ({
  ...p,
  re: new RegExp(`(?<![\\w'])(?:${p.pattern})(?![\\w'])${p.fix === "" ? ",?[ \\t]?" : ""}`, "gi")
}));
var emptyPhrases = {
  id: "empty-phrases",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const p of EMPTY_RES) {
      for (const m of text.matchAll(p.re)) {
        const start = _nullishCoalesce(m.index, () => ( 0));
        const fix2 = p.fix === null ? [] : [capitalizeLike(m[0], p.fix)];
        out.push(issue(start, start + m[0].length, "clarity", "empty-phrases", p.message, fix2));
      }
    }
    return out;
  }
};
var CONTRAST_RES = [
  /\b(?:it's|it is|this is|that's|that is|this isn't|it isn't)\s+not\s+(?:just\s+|only\s+|about\s+)?[^.,;:!?\n]{1,40}[,.;]\s*(?:it's|it is|this is|but)\b/gi,
  /\b(?:isn't|is not|wasn't|was not|aren't|are not)\s+[^.,;:!?\n]{1,40}[,.;]\s*(?:it's|it is|they're|they are|it was)\b/gi,
  /\bnot\s+(?:just|only|merely)\s+[^.,;:!?\n]{1,40}?,?\s+but(?:\s+also)?\b/gi
];
var notXButY = {
  id: "not-x-but-y",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const re of CONTRAST_RES) {
      for (const m of text.matchAll(re)) {
        const start = _nullishCoalesce(m.index, () => ( 0));
        out.push(issue(start, start + m[0].length, "style", "not-x-but-y", `Contrast setup ("not X, it's Y"). State the second half directly.`));
      }
    }
    return out;
  }
};
var SERVES_AS = { serves: "is", served: "was", serve: "are", stands: "is", stood: "was", stand: "are" };
var servesAs = {
  id: "serves-as",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(/\b(serves|served|serve|stands|stood|stand)\s+as\b/gi)) {
      const start = _nullishCoalesce(m.index, () => ( 0));
      const verb = m[1].toLowerCase();
      const modal = /\b(?:will|would|can|could|should|may|might|must|to)\s+$/i.test(text.slice(Math.max(0, start - 8), start));
      const fix2 = modal ? "be" : SERVES_AS[verb];
      out.push(issue(start, start + m[0].length, "style", "serves-as", `Fake-strong verb. Use "${fix2}".`, [capitalizeLike(m[0], fix2)]));
    }
    return out;
  }
};
var WEASEL_RE = new RegExp(`\\b(?:${WEASEL_PHRASES.join("|")})\\b`, "gi");
var weaselAttribution = {
  id: "weasel-attribution",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const s of segmentSentences(text)) {
      if (/\(|\[|https?:\/\/|\baccording to\b/i.test(s.text)) continue;
      for (const m of s.text.matchAll(WEASEL_RE)) {
        const start = s.start + (_nullishCoalesce(m.index, () => ( 0)));
        out.push(issue(start, start + m[0].length, "clarity", "weasel-attribution", "Who says so? Name the source, or cut the claim."));
      }
    }
    return out;
  }
};
var ING_RE = new RegExp(`,\\s+(?:${ING_ANALYSIS.join("|")})\\b[^.!?\\n]*`, "gi");
var trailingIngAnalysis = {
  id: "trailing-ing-analysis",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(ING_RE)) {
      const start = _nullishCoalesce(m.index, () => ( 0));
      out.push(
        issue(start, start + m[0].length, "style", "trailing-ing-analysis", "Trailing commentary. Cut it, or say what it means for the reader.", [""])
      );
    }
    return out;
  }
};
var SUMMARY_RE = new RegExp(
  `^(\\s*)((?:${SUMMARY_OPENERS.filter((o) => o !== "overall" && o !== "ultimately").join("|")}),?|(?:overall|ultimately),)\\s+(\\S)`,
  "i"
);
var summaryOpener = {
  id: "summary-opener",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const s of segmentSentences(text)) {
      const m = SUMMARY_RE.exec(s.text);
      if (!m) continue;
      const start = s.start + m[1].length;
      const end = s.start + m[0].length;
      const fix2 = m[3].toUpperCase();
      out.push(issue(start, end, "style", "summary-opener", `"${m[2].replace(/,$/, "")}" announces a summary. Cut it; end on the last point.`, [fix2]));
    }
    return out;
  }
};
var dashCluster = {
  id: "dash-cluster",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const p of paragraphs(text)) {
      const dashes = [...p.text.matchAll(/ ?— ?| – | -- /g)];
      if (dashes.length < STANDARD_LIMITS.dashCluster) continue;
      for (const d of dashes) {
        const start = p.start + (_nullishCoalesce(d.index, () => ( 0)));
        out.push(issue(start, start + d[0].length, "style", "dash-cluster", `${dashes.length} dashes in one paragraph. Use a comma or a period.`, [", "]));
      }
    }
    return out;
  }
};
var exclamationStack = {
  id: "exclamation-stack",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const p of paragraphs(text)) {
      const groups = [...p.text.matchAll(/!+(?![=[])/g)];
      if (groups.length < 2) continue;
      for (const g of groups.slice(1)) {
        const start = p.start + (_nullishCoalesce(g.index, () => ( 0)));
        out.push(issue(start, start + g[0].length, "style", "exclamation-stack", "One exclamation mark is plenty. Use a period.", ["."]));
      }
    }
    return out;
  }
};
var words = (s) => tokenizeWords(s).length;
function firstWord(sentence, offset) {
  const t = tokenizeWords(sentence)[0];
  return t ? [offset + t.start, offset + t.end] : null;
}
var longSentence = {
  id: "long-sentence",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const s of segmentSentences(text)) {
      const n = words(s.text);
      if (n <= STANDARD_LIMITS.longSentenceWords) continue;
      const first = firstWord(s.text, s.start);
      if (!first) continue;
      out.push(issue(first[0], first[1], "clarity", "long-sentence", `This sentence has ${n} words. Split it; most read best under 15.`));
    }
    return out;
  }
};
var longRun = {
  id: "long-run",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const p of paragraphs(text)) {
      let run = 0;
      for (const s of segmentSentences(p.text)) {
        run = words(s.text) > STANDARD_LIMITS.runSentenceWords ? run + 1 : 0;
        if (run < STANDARD_LIMITS.longRun) continue;
        const first = firstWord(s.text, p.start + s.start);
        if (first) out.push(issue(first[0], first[1], "clarity", "long-run", `${run} long sentences in a row. Make this one short.`));
      }
    }
    return out;
  }
};
var SHORTHAND_RE = new RegExp(
  `\\b(${Object.keys(CHAT_SHORTHAND).filter((k) => CHAT_SHORTHAND[k]).join("|")})\\b`,
  "gi"
);
var chatShorthand = {
  id: "chat-shorthand",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(SHORTHAND_RE)) {
      const word = m[1];
      if (word.length <= 2 && word !== word.toLowerCase()) continue;
      const full = CHAT_SHORTHAND[word.toLowerCase()];
      const start = _nullishCoalesce(m.index, () => ( 0));
      out.push(issue(start, start + word.length, "style", "chat-shorthand", `Shorthand. Spell out "${full}" in work writing.`, [capitalizeLike(word, full)]));
    }
    return out;
  }
};
var STANDARD_RULES = [
  slopWords,
  emptyPhrases,
  notXButY,
  servesAs,
  weaselAttribution,
  trailingIngAnalysis,
  summaryOpener,
  dashCluster,
  exclamationStack,
  longSentence,
  longRun,
  chatShorthand
];

// src/engine/rules/confusables.ts
function capitalizeLike2(sample, word) {
  return sample[0] && sample[0] !== sample[0].toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}
function fix(text, re, ruleId, replacement, message, group = 0) {
  const out = [];
  for (const m of text.matchAll(re)) {
    const word = m[group];
    const to = replacement(m);
    if (to === null) continue;
    const start = (_nullishCoalesce(m.index, () => ( 0))) + (group === 0 ? 0 : m[0].indexOf(word));
    out.push({
      span: [start, start + word.length],
      category: "grammar",
      severity: "warning",
      message: message(to),
      replacements: [capitalizeLike2(word, to)],
      source: "rules",
      ruleId
    });
  }
  return out;
}
var OWNED = "own|car|cars|house|houses|home|homes|team|teams|family|families|friend|friends|kids|children|parents|mom|dad|mother|father|dog|dogs|cat|phone|phones|job|jobs|money|office|company|companies|name|names|email|emails|account|accounts|idea|ideas|product|products|customers|clients|business|website|app|data|life|lives|boss|manager";
var EXISTENTIAL_BEFORE = /\b(?:is|are|was|were|isn't|aren't|wasn't|weren't|be|been|being|get|go|went|over|in|out|from|up|down|here and)\s+$/i;
var theirThere = {
  id: "their-there",
  group: "grammar",
  check: ({ text }) => [
    // "their is a few things" → "there"
    ...fix(
      text,
      /\b(their)\s+(?:is|are|was|were|isn't|aren't|wasn't|weren't|has been|have been)\b/gi,
      "their-there",
      () => "there",
      () => 'Did you mean "there"?',
      1
    ),
    // "there car", "there own" → "their" (not after "is there", "over there")
    ...fix(
      text,
      new RegExp(`\\b(there)\\s+(?:${OWNED})\\b`, "gi"),
      "their-there",
      (m) => EXISTENTIAL_BEFORE.test(text.slice(Math.max(0, (_nullishCoalesce(m.index, () => ( 0))) - 14), _nullishCoalesce(m.index, () => ( 0)))) ? null : "their",
      () => 'Did you mean "their" (belongs to them)?',
      1
    ),
    // "they're house" → "their"
    ...fix(text, new RegExp(`\\b(they[\u2019']re)\\s+(?:${OWNED})\\b`, "gi"), "their-there", () => "their", () => 'Did you mean "their" (belongs to them)?', 1),
    // "there going to" → "they're" (not "is there going to be")
    ...fix(
      text,
      /\b(there)\s+(?:going|coming|doing|trying|getting|making|planning)\s+to\b/gi,
      "their-there",
      (m) => EXISTENTIAL_BEFORE.test(text.slice(Math.max(0, (_nullishCoalesce(m.index, () => ( 0))) - 14), _nullishCoalesce(m.index, () => ( 0)))) ? null : "they're",
      () => `Did you mean "they're" (they are)?`,
      1
    ),
    // "their going to" → "they're"
    ...fix(
      text,
      /\b(their)\s+(?:going|coming|doing|trying|getting|making|planning)\s+to\b/gi,
      "their-there",
      () => "they're",
      () => `Did you mean "they're" (they are)?`,
      1
    ),
    // "on the way their." → "there": "their" always owns a next word, so it never ends a clause.
    ...fix(text, /\b(their)(?=\s*[.!?,;:]|\s*$)/gi, "their-there", () => "there", () => 'Did you mean "there" (a place)?', 1)
  ]
};
var MESSAGED = "message|messages|mesage|messege|msg|question|questions|order|orders|file|files|feedback|reply|call|meeting|plan|plans|request|invoice|password|address|number|document|documents|project|projects|photo|photos|help|work|time|email";
var youreYour = {
  id: "youre-your",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    new RegExp(`\\b(you[\u2019']re)\\s+(?:${OWNED}|${MESSAGED})\\b`, "gi"),
    "youre-your",
    () => "your",
    () => 'Did you mean "your" (belongs to you)?',
    1
  )
};
var itsOwn = {
  id: "its-own",
  group: "grammar",
  check: ({ text }) => fix(text, /\b(it[’']s)\s+own\b/gi, "its-own", () => "its", () => 'Did you mean "its" (belongs to it)?', 1)
};
var itsIts = {
  id: "its-its",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    /\b(its)\s+(?:been|not|a|an|going|getting|always|never|already|just|really|very|so|too|still|actually|probably|about|like|ok|okay|fine|true|possible|worth|better(?=\s+(?:to|than|if|that|now)\b|\s*[.,!?]))\b/gi,
    "its-its",
    () => "it's",
    () => `Did you mean "it's" (it is)?`,
    1
  )
};
var tooTo = {
  id: "too-to",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    /\b(to)\s+(?:long|late|much|many|big|small|early|hard|busy|soon|far|expensive|slow|fast|high|low|short|loud|hot|cold|tired|old|young)(?=\s*[.,!?;:]|\s*$|\s+(?:for|to)\b)/gi,
    "too-to",
    () => "too",
    () => 'Did you mean "too" (more than enough)?',
    1
  )
};
var imIm = {
  id: "im-im",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    /\b(im)\s+(?:a|an|the|not|so|going|sure|in|at|on|here|home|fine|good|ok|okay|done|just|really|very|also|still|trying|working|looking|getting|coming|happy|sorry|glad|free|busy|tired|ready|back|out|off)\b/g,
    "im-im",
    () => "I'm",
    () => `Did you mean "I'm" (I am)?`,
    1
  )
};
var CONTRACTIONS = {
  cant: "can't",
  dont: "don't",
  wont: "won't",
  didnt: "didn't",
  doesnt: "doesn't",
  isnt: "isn't",
  wasnt: "wasn't",
  couldnt: "couldn't",
  wouldnt: "wouldn't",
  shouldnt: "shouldn't",
  havent: "haven't"
};
var missingApostrophe = {
  id: "missing-apostrophe",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    new RegExp(`\\b(?:i|you|we|they|he|she|it|who)\\s+(${Object.keys(CONTRACTIONS).join("|")})\\b`, "gi"),
    "missing-apostrophe",
    (m) => _nullishCoalesce(CONTRACTIONS[m[1].toLowerCase()], () => ( null)),
    (to) => `Did you mean "${to}"?`,
    1
  )
};
var BASE_VERBS = "move ask call talk finish start push change schedule reschedule share book cancel confirm check review update plan discuss decide help join add use want try stop pick fix look work open close sign print email text reply answer follow order pay walk visit return turn jump watch listen wait stay accept explain arrange approve prepare deliver complete submit attend invite remind delay postpone";
var DOUBLED = /* @__PURE__ */ new Set(["plan", "stop"]);
function pastOf(base) {
  if (base === "cancel") return ["cancelled", "canceled"];
  if (DOUBLED.has(base)) return [`${base}${base.slice(-1)}ed`];
  if (base.endsWith("e")) return [`${base}d`];
  if (/[^aeiou]y$/.test(base)) return [`${base.slice(0, -1)}ied`];
  return [`${base}ed`];
}
var BASE_OF = new Map(BASE_VERBS.split(" ").flatMap((b) => pastOf(b).map((p) => [p, b])));
var modalBaseForm = {
  id: "modal-base-form",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    /\b(?:can|could|will|would|shall|should|may|might|must)\s+(?:(?:i|you|we|they|he|she|it)\s+)?([a-z]+ed)\b/gi,
    "modal-base-form",
    (m) => _nullishCoalesce(BASE_OF.get(m[1].toLowerCase()), () => ( null)),
    (to) => `After "can", "will" or "should", use "${to}".`,
    1
  )
};
var dayPossessive = {
  id: "day-possessive",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    /\b((?:tomorrow|today|tonight|yesterday)(?:[’']s|s))(?=\s*[.!?,;:]|\s*$)/gi,
    "day-possessive",
    (m) => m[1].replace(/[’']?s$/i, ""),
    (to) => `Did you mean "${to}"?`,
    1
  )
};
var COMPARATIVES = "better|worse|more|less|fewer|greater|bigger|smaller|faster|slower|higher|lower|larger|longer|shorter|older|younger|easier|harder|cheaper|earlier|stronger|weaker|richer|poorer|smarter|safer|simpler|clearer|rather|other";
var thenThan = {
  id: "then-than",
  group: "grammar",
  // "better then" → "than"; a comma or "and" before "then" is a sequence ("do more, then rest").
  check: ({ text }) => fix(text, new RegExp(`\\b(?:${COMPARATIVES})\\s+(then)\\b`, "gi"), "then-than", () => "than", () => 'Did you mean "than" (a comparison)?', 1)
};
var looseLose = {
  id: "loose-lose",
  group: "grammar",
  // "They loose the dogs" (release) is a real verb, so a bare pronoun is not a verb slot here.
  check: ({ text }) => unique([
    // A verb slot: "will loose", "to loose", "loose weight" → "lose"
    ...fix(
      text,
      /\b(?:will|won't|to|can|can't|could|would|might|may|must|don't|didn't|doesn't|never|not|gonna)\s+(loose)\b(?!\s+(?:ends?|fit|change|thread|screw|leaf)\b)/gi,
      "loose-lose",
      () => "lose",
      () => 'Did you mean "lose" (to not keep)?',
      1
    ),
    ...fix(text, /\b(loose)\s+(?:weight|track|money|sleep|interest|focus|the game|the match)\b/gi, "loose-lose", () => "lose", () => 'Did you mean "lose" (to not keep)?', 1),
    // An adjective slot: "a lose end", "too lose" → "loose"
    ...fix(text, /\b(lose)\s+(?:ends?|fit|change|connection|screws?|threads?|leaf|cannon)\b/gi, "loose-lose", () => "loose", () => 'Did you mean "loose" (not tight)?', 1),
    ...fix(text, /\b(?:too|very|so|came|come|comes|break|broke|cut)\s+(lose)\b(?!\s+(?:the|a|an|my|your|our|their|his|her|it|track|weight|money|sleep|interest|focus)\b)/gi, "loose-lose", () => "loose", () => 'Did you mean "loose" (not tight)?', 1)
  ])
};
function unique(issues) {
  const seen = /* @__PURE__ */ new Set();
  return issues.filter((i) => {
    const k = `${i.span[0]}:${i.span[1]}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
var OBJECTS = "the|you|your|our|their|my|his|her|its|it|us|them|me|him|everyone|people|users|customers|sales|performance|results";
var affectEffect = {
  id: "affect-effect",
  group: "grammar",
  check: ({ text }) => [
    // A verb slot before an object: "will effect the" → "affect" ("effect change" means cause, so not before change)
    ...fix(
      text,
      new RegExp(`\\b(?:will|won't|to|can|can't|could|would|might|may|does|did|doesn't|didn't|not|this|that|it)\\s+(effects?|effected)\\s+(?:${OBJECTS})\\b`, "gi"),
      "affect-effect",
      (m) => {
        const w = m[1].toLowerCase();
        return w === "effected" ? "affected" : w === "effects" ? "affects" : "affect";
      },
      (to) => `Did you mean "${to}" (to influence)?`,
      1
    ),
    // "side affects" is always "side effects".
    ...fix(text, /\bside\s+(affects?)\b/gi, "affect-effect", (m) => m[1].toLowerCase().endsWith("s") ? "effects" : "effect", (to) => `Did you mean "${to}" (a result)?`, 1),
    // A noun slot: "an affect on" → "effect"
    ...fix(
      text,
      /\b(?:a|an|the|no|any|positive|negative|big|huge|little|great|significant|real|lasting|desired|net)\s+(affects?)\b(?=\s+(?:on|of)\b|[.,;!?]|$)/gim,
      "affect-effect",
      (m) => m[1].toLowerCase().endsWith("s") ? "effects" : "effect",
      (to) => `Did you mean "${to}" (a result)?`,
      1
    )
  ]
};
var CALENDAR = "monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|september|october|november|december";
var calendarCapitals = {
  id: "calendar-capitals",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    // Lower case only, not part of an identifier, path or tag (friday.md, my_friday, /friday).
    new RegExp(`(?<![\\w./#@-])(?:${CALENDAR})s?(?![\\w/@-]|\\(|\\.[a-z])`, "g"),
    "calendar-capitals",
    (m) => m[0].charAt(0).toUpperCase() + m[0].slice(1),
    (to) => `Day and month names take a capital: "${to}".`
  )
};
var ACRONYMS = "tts|stt|asr|llm|gpu|cpu|npu|api|url|uri|pdf|html|css|json|xml|yaml|sdk|ocr|ssd|usb|faq|csv|ssh|vpn|iot";
var LOWERCASE_ACRONYM = new RegExp(`^(?:${ACRONYMS})s?$`);
var acronymCapitals = {
  id: "acronym-capitals",
  group: "grammar",
  check: ({ text }) => fix(
    text,
    // Lower case only, not part of an identifier, path, tag or file name (tts.ts, /api, #llm).
    new RegExp(`(?<![\\w./#@-])(?:${ACRONYMS})s?(?![\\w/@-]|\\(|\\.[a-z])`, "g"),
    "acronym-capitals",
    (m) => {
      const w = m[0];
      const plural = w.endsWith("s") && LOWERCASE_ACRONYM.test(w.slice(0, -1));
      return plural ? `${w.slice(0, -1).toUpperCase()}s` : w.toUpperCase();
    },
    (to) => `Acronyms take capitals: "${to}".`
  )
};
var NOT_PLURAL = /(?:ss|us|is|news|series|species|physics|mathematics|analytics|economics|means|gas|lens|bus|plus|status|success|process|access|progress)$/i;
var PLURAL_DETERMINERS = "a few|few|several|many|some|two|three|four|five|six|seven|eight|nine|ten|lots of|a lot of|a couple of|a number of|a bunch of|plenty of|loads of|tons of|multiple|various|numerous|both";
var SINGULAR_AFTER_A = /^(?:few|lot|couple|number|bunch|variety|range|set|series|handful|dozen|host|total|pair|great|good|plenty|majority|minority|lot)$/i;
var thereIsAgreement = {
  id: "there-is-agreement",
  group: "grammar",
  check: ({ text }) => [
    // "there is a few things" → "there are"; "there was several" → "were"; "there's a few" → "there are"
    ...fix(
      text,
      new RegExp(`\\b(?:there|their)\\s*(is|was|[\u2019']s)\\s+(?:${PLURAL_DETERMINERS})\\s+(\\w+)\\b`, "gi"),
      "there-is-agreement",
      (m) => {
        const noun = m[2];
        if (!/s$/i.test(noun) || NOT_PLURAL.test(noun)) return null;
        const verb = m[1].toLowerCase();
        return verb === "was" ? "were" : verb === "is" ? "are" : " are";
      },
      (to) => `Agreement: the noun is plural, so "${to.trim()}".`,
      1
    ),
    // "there are a problem" → "there is" (not "a few", "a lot of", "a couple of")
    ...fix(
      text,
      /\b(?:there|their)\s+(are|were)\s+(?:a|an)\s+(\w+)\b(?!\s+of\b)/gi,
      "there-is-agreement",
      (m) => SINGULAR_AFTER_A.test(m[2]) ? null : m[1].toLowerCase() === "were" ? "was" : "is",
      (to) => `Agreement: the noun is singular, so "${to}".`,
      1
    )
  ]
};
var CONFUSABLE_RULES = [theirThere, youreYour, itsOwn, itsIts, tooTo, imIm, missingApostrophe, modalBaseForm, dayPossessive, thenThan, looseLose, affectEffect, calendarCapitals, acronymCapitals, thereIsAgreement];

// src/engine/rules/catalog.ts
function scan(text, re, build) {
  const out = [];
  for (const m of text.matchAll(re)) {
    const start = _nullishCoalesce(m.index, () => ( 0));
    const issue3 = build(m);
    if (issue3) out.push({ ...issue3, span: [start, start + m[0].length], source: "rules" });
  }
  return out;
}
function isTableLine(text, at) {
  const start = text.lastIndexOf("\n", at - 1) + 1;
  const line = text.slice(start, at + 1);
  return /^\s*\|/.test(line) || /^(?: {4}|\t)/.test(line);
}
function capitalizeLike3(sample, word) {
  return sample[0] && sample[0] === sample[0].toUpperCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}
var WORDY = {
  "in order to": "to",
  "due to the fact that": "because",
  "in spite of the fact that": "although",
  "at this point in time": "now",
  "at the present time": "now",
  "a large number of": "many",
  "the majority of": "most",
  "in the event that": "if",
  "has the ability to": "can",
  "is able to": "can",
  "with regard to": "about",
  "in the near future": "soon",
  "a number of": "several",
  "for the purpose of": "to",
  "in the process of": "",
  "it is important to note that": ""
};
var FILLER = [
  "very",
  "really",
  "quite",
  "actually",
  "basically",
  "simply",
  "just",
  "extremely",
  "totally",
  "completely",
  "literally",
  "rather",
  "somewhat"
];
var CLICHES = [
  "at the end of the day",
  "think outside the box",
  "low-hanging fruit",
  "needle in a haystack",
  "back to the drawing board",
  "the fact of the matter is",
  "when all is said and done",
  "in this day and age"
];
var passiveVoice = {
  id: "passive-voice",
  group: "style",
  check: ({ text }) => scan(
    text,
    /\b(is|are|was|were|be|been|being|am)\s+(\w+ed|\w+en|done|made|sent|built|written|shown|taken|given|known|seen|kept|held|told|found|paid|put|set|led|met|felt)\b(?=[^.!?\n]{0,40}?\bby\s+(?!(?:step|hand|default|design|far|then|now|mistake|accident|chance|itself|themselves|himself|herself|myself|yourself|ourselves|email|phone|mail|name|heart|night|day|the\s+way)\b)((?:the\s+|a\s+|an\s+|our\s+|your\s+|their\s+|my\s+)?[\w'-]+))/gi,
    (m) => ({
      category: "style",
      severity: "suggestion",
      message: `Passive voice. Start with "${m[3]}" and say what they did.`,
      replacements: [],
      ruleId: "passive-voice"
    })
  )
};
var fillerWords = {
  id: "filler-words",
  group: "clarity",
  check: ({ text }) => scan(text, new RegExp(`\\b(${FILLER.join("|")})\\b`, "gi"), (m) => ({
    category: "clarity",
    severity: "suggestion",
    message: `"${m[0]}" adds little. Consider removing it.`,
    replacements: [],
    ruleId: "filler-words"
  }))
};
var wordyPhrases = {
  id: "wordy-phrases",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const [phrase, short] of Object.entries(WORDY)) {
      const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "gi");
      out.push(
        ...scan(text, re, (m) => ({
          category: "clarity",
          severity: "suggestion",
          message: short ? `Wordy. Try "${short}".` : "Wordy. Consider cutting this.",
          replacements: short ? [capitalizeLike3(m[0], short)] : [""],
          ruleId: "wordy-phrases"
        }))
      );
    }
    return out;
  }
};
var repeatedWord = {
  id: "repeated-word",
  group: "punctuation",
  check: ({ text }) => scan(text, /\b(\w+)\s+\1\b/gi, (m) => ({
    category: "punctuation",
    severity: "warning",
    message: "Repeated word.",
    replacements: [m[1]],
    ruleId: "repeated-word"
  }))
};
var multipleSpaces = {
  id: "multiple-spaces",
  group: "punctuation",
  check: ({ text }) => scan(text, /(?<=[^\s|]) {2,}(?=[^\s|])/g, (m) => isTableLine(text, _nullishCoalesce(m.index, () => ( 0))) ? null : {
    category: "punctuation",
    severity: "suggestion",
    message: "Multiple spaces.",
    replacements: [" "],
    ruleId: "multiple-spaces"
  })
};
var cliches = {
  id: "cliches",
  group: "style",
  check: ({ text }) => {
    const out = [];
    for (const c of CLICHES) {
      const re = new RegExp(`\\b${escapeRegExp(c)}\\b`, "gi");
      out.push(
        ...scan(text, re, () => ({
          category: "style",
          severity: "suggestion",
          message: "Clich\xE9. Say it plainly.",
          replacements: [],
          ruleId: "cliches"
        }))
      );
    }
    return out;
  }
};
var thereIs = {
  id: "there-is",
  group: "clarity",
  check: ({ text }) => {
    const out = [];
    for (const s of segmentSentences(text)) {
      const m = /^\s*(there\s+(?:is|are|was|were))\b/i.exec(s.text);
      if (!m) continue;
      const start = s.start + (_nullishCoalesce(m.index, () => ( 0))) + (m[0].length - m[1].length);
      out.push({
        span: [start, start + m[1].length],
        category: "clarity",
        severity: "suggestion",
        message: "Wordy opening. Lead with the subject.",
        replacements: [],
        source: "rules",
        ruleId: "there-is"
      });
    }
    return out;
  }
};
var VOWEL_SOUND_EXCEPTIONS = /^(hour|honest|honou?r|heir)/i;
var CONSONANT_SOUND_EXCEPTIONS = /^(uni|use|user|usual|usa|uti|euro|one|once|ubi|eu|ewe)/i;
function startsWithVowelSound(word) {
  if (CONSONANT_SOUND_EXCEPTIONS.test(word)) return false;
  if (VOWEL_SOUND_EXCEPTIONS.test(word)) return true;
  return /^[aeiou]/i.test(word);
}
var aAn = {
  id: "a-an",
  group: "grammar",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(/(?<![\w/.-])(a|an)(\s+)([A-Za-z]+)(?![\w-])/gi)) {
      const article = m[1];
      const next = m[3];
      if (article[0] === "A" && !/(?:^|[.!?:]\s+|\n\s*)$/.test(text.slice(0, _nullishCoalesce(m.index, () => ( 0))))) continue;
      if (next.length === 1) continue;
      if (next === next.toUpperCase()) continue;
      const wantAn = startsWithVowelSound(next);
      const isAn = article.toLowerCase() === "an";
      if (wantAn === isAn) continue;
      const fixed = wantAn ? "an" : "a";
      const start = _nullishCoalesce(m.index, () => ( 0));
      out.push({
        span: [start, start + article.length],
        category: "grammar",
        severity: "warning",
        message: `Use "${fixed}" before "${next}".`,
        replacements: [capitalizeLike3(article, fixed)],
        source: "rules",
        ruleId: "a-an"
      });
    }
    return out;
  }
};
var lowercaseI = {
  id: "lowercase-i",
  group: "grammar",
  check: ({ text }) => scan(text, /(?<![A-Za-z'])i(?![A-Za-z'])/g, () => ({
    category: "grammar",
    severity: "warning",
    message: 'Capitalize "I".',
    replacements: ["I"],
    ruleId: "lowercase-i"
  }))
};
var repeatedPunctuation = {
  id: "repeated-punctuation",
  group: "punctuation",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(/([!?,])\1+/g)) {
      const start = _nullishCoalesce(m.index, () => ( 0));
      out.push({
        span: [start, start + m[0].length],
        category: "punctuation",
        severity: "suggestion",
        message: "Repeated punctuation.",
        replacements: [m[1]],
        source: "rules",
        ruleId: "repeated-punctuation"
      });
    }
    return out;
  }
};
var spaceBeforePunctuation = {
  id: "space-before-punctuation",
  group: "punctuation",
  check: ({ text }) => (
    // Not an ellipsis (" ...") and not punctuation that starts a token (" .env", " :root").
    scan(text, / +([,.!?;:])(?![.\w=])/g, (m) => ({
      category: "punctuation",
      severity: "suggestion",
      message: "Remove the space before punctuation.",
      replacements: [m[1]],
      ruleId: "space-before-punctuation"
    }))
  )
};
var missingSpaceAfterPunctuation = {
  id: "missing-space-after-punctuation",
  group: "punctuation",
  check: ({ text }) => scan(text, /\b([a-z]{2,})([.!?])([A-Z][a-z])/g, (m) => ({
    category: "punctuation",
    severity: "suggestion",
    message: "Add a space after the punctuation.",
    replacements: [`${m[1]}${m[2]} ${m[3]}`],
    ruleId: "missing-space-after-punctuation"
  }))
};
var sentenceCapitalization = {
  id: "sentence-capitalization",
  group: "grammar",
  check: ({ text, isKnownTerm }) => {
    const out = [];
    for (const s of segmentSentences(text)) {
      const m = /^(\s*)([a-z])/.exec(s.text);
      if (!m) continue;
      const wordMatch = /^[A-Za-z']+/.exec(s.text.slice(m[1].length));
      const word = wordMatch ? wordMatch[0] : "";
      if (word && isKnownTerm(word)) continue;
      if (/[A-Z]/.test(word.slice(1))) continue;
      const at = s.start + m[1].length;
      const lineStart = text.lastIndexOf("\n", at - 1) + 1;
      if (/^\s*(?:\d+[.)]|[-*+])\s*$/.test(text.slice(lineStart, at))) continue;
      const lineEnd = text.indexOf("\n", at) === -1 ? text.length : text.indexOf("\n", at);
      const line = text.slice(lineStart, lineEnd);
      if (/^\s*$/.test(text.slice(lineStart, at)) && !/[.!?…]/.test(line)) continue;
      const first = word || m[2];
      out.push({
        span: [at, at + first.length],
        category: "grammar",
        severity: "suggestion",
        message: "Start the sentence with a capital letter.",
        replacements: [first.charAt(0).toUpperCase() + first.slice(1)],
        source: "rules",
        ruleId: "sentence-capitalization"
      });
    }
    return out;
  }
};
var COMMON_MISTAKES = {
  "should of": "should have",
  "could of": "could have",
  "would of": "would have",
  "must of": "must have",
  "might of": "might have",
  alot: "a lot",
  aswell: "as well",
  infront: "in front",
  irregardless: "regardless",
  "could care less": "couldn't care less",
  "for all intensive purposes": "for all intents and purposes",
  "each and every": "every",
  "less items": "fewer items",
  "more better": "better",
  "most unique": "unique",
  "very unique": "unique"
};
var commonMistakes = {
  id: "common-mistakes",
  group: "grammar",
  check: ({ text }) => {
    const out = [];
    for (const [wrong, right] of Object.entries(COMMON_MISTAKES)) {
      const re = new RegExp(`\\b${escapeRegExp(wrong)}\\b`, "gi");
      out.push(
        ...scan(text, re, (m) => ({
          category: "grammar",
          severity: "warning",
          message: `Did you mean "${right}"?`,
          replacements: [capitalizeLike3(m[0], right)],
          ruleId: "common-mistakes"
        }))
      );
    }
    return out;
  }
};
var itsItis = {
  id: "its-contraction",
  group: "grammar",
  check: ({ text }) => scan(text, /\bits(?=\s+(?:a|an|the|been|going|not|only|now|just|so|too|very)\b)/gi, (m) => ({
    category: "grammar",
    severity: "warning",
    message: `Did you mean "it's" (it is / it has)?`,
    replacements: [capitalizeLike3(m[0], "it's")],
    ruleId: "its-contraction"
  }))
};
var yourYoure = {
  id: "your-contraction",
  group: "grammar",
  check: ({ text }) => scan(
    text,
    /\byour(?=\s+(?:welcome|right|wrong|correct|going|gonna|getting|being|about to|not|so|very|really)\b)/gi,
    (m) => ({
      category: "grammar",
      severity: "warning",
      message: `Did you mean "you're" (you are)?`,
      replacements: [capitalizeLike3(m[0], "you're")],
      ruleId: "your-contraction"
    })
  )
};
var SVA_FIXES = [
  // was -> were for plural/second-person subjects
  { re: /\b(we|they|you)\s+(was)\b/gi, fix: "were" },
  // is -> are for plural/second-person subjects
  { re: /\b(we|they|you)\s+(is)\b/gi, fix: "are" },
  // is -> am for "I"
  { re: /\b(I)\s+(is)\b/g, fix: "am" },
  // are -> is for third-person singular
  { re: /\b(he|she|it)\s+(are)\b/gi, fix: "is" },
  // don't -> doesn't for third-person singular
  { re: /\b(he|she|it)\s+(don't)\b/gi, fix: "doesn't" },
  // have -> has for third-person singular, but NOT "have to" (leave that alone)
  { re: /\b(he|she|it)\s+(have)\b(?!\s+to\b)/gi, fix: "has" }
];
var subjectVerbAgreement = {
  id: "subject-verb-agreement",
  group: "grammar",
  check: ({ text }) => {
    const out = [];
    for (const { re, fix: fix2 } of SVA_FIXES) {
      for (const m of text.matchAll(re)) {
        const verb = m[2];
        const verbStart = (_nullishCoalesce(m.index, () => ( 0))) + m[0].length - verb.length;
        out.push({
          span: [verbStart, verbStart + verb.length],
          category: "grammar",
          severity: "warning",
          message: `Subject-verb agreement: did you mean "${fix2}"?`,
          replacements: [capitalizeLike3(verb, fix2)],
          source: "rules",
          ruleId: "subject-verb-agreement"
        });
      }
    }
    return out;
  }
};
var DOUBLE_NEGATIVES = [
  // "don't/doesn't/didn't have no X" -> "... have any X" (replace trailing "no" with "any")
  {
    re: /\b(do|does|did)n't\s+have\s+no\b/gi,
    fix: (m) => [`${m[0].slice(0, m[0].length - 2)}any`]
  },
  // "can't/couldn't get no X" -> "... get any X"
  { re: /\b(ca|could)n't\s+get\s+no\b/gi, fix: (m) => [`${m[0].slice(0, m[0].length - 2)}any`] },
  // "didn't do nothing" -> "didn't do anything"
  {
    re: /\b(do|does|did)n't\s+do\s+nothing\b/gi,
    fix: (m) => [`${m[0].slice(0, m[0].length - "nothing".length)}anything`]
  }
];
var doubleNegatives = {
  id: "double-negatives",
  group: "grammar",
  check: ({ text }) => {
    const out = [];
    for (const { re, fix: fix2 } of DOUBLE_NEGATIVES) {
      for (const m of text.matchAll(re)) {
        const start = _nullishCoalesce(m.index, () => ( 0));
        const replacements = fix2(m).map((r) => capitalizeLike3(m[0], r));
        out.push({
          span: [start, start + m[0].length],
          category: "grammar",
          severity: "warning",
          message: "Double negative. Consider the positive form.",
          replacements,
          source: "rules",
          ruleId: "double-negatives"
        });
      }
    }
    return out;
  }
};
var COMMA_SPLICE_RIGHT = /,\s+(I|he|she|we|they|you|it)\s+([a-z]+)\b/g;
var CLAUSE_VERBS = /* @__PURE__ */ new Set([
  "is",
  "was",
  "are",
  "were",
  "am",
  "has",
  "have",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "can",
  "could",
  "went",
  "said",
  "saw",
  "got",
  "made",
  "came",
  "took",
  "left",
  "ran",
  "ate",
  "slept",
  "wrote",
  "read",
  "found",
  "felt",
  "knew",
  "thought"
]);
var LEFT_SUBJECT = /\b(I|he|she|we|they|you|it|the|a|an)\s+\w+/i;
var commaSplice = {
  id: "comma-splice",
  group: "grammar",
  check: ({ text }) => {
    const out = [];
    for (const m of text.matchAll(COMMA_SPLICE_RIGHT)) {
      const secondVerb = m[2].toLowerCase();
      if (!CLAUSE_VERBS.has(secondVerb)) continue;
      const commaAt = _nullishCoalesce(m.index, () => ( 0));
      const left = text.slice(0, commaAt);
      if (!LEFT_SUBJECT.test(left)) continue;
      out.push({
        span: [commaAt, commaAt + 1],
        category: "grammar",
        severity: "suggestion",
        message: "Possible comma splice. Use a period, or join with 'and'.",
        replacements: [],
        source: "rules",
        ruleId: "comma-splice"
      });
    }
    return out;
  }
};
var AI_VOCAB = [
  "delve",
  "delves",
  "delving",
  "tapestry",
  "testament",
  "underscore",
  "underscores",
  "boasts",
  "pivotal",
  "vibrant",
  "multifaceted",
  "nuanced",
  "realm",
  "showcase",
  "showcases",
  "showcasing",
  "foster",
  "fostering",
  "leverage",
  "leveraging",
  "garner",
  "garnered",
  "meticulous",
  "meticulously",
  "intricate",
  "intricacies",
  "seamless",
  "seamlessly",
  "robust",
  "commendable",
  "noteworthy",
  "paramount"
];
var AI_PHRASES = [
  "it is important to note",
  "it's important to note",
  "it is worth noting",
  "plays a (?:vital|key|crucial|significant|pivotal) role",
  "stands as a",
  "serves as a",
  "a testament to",
  "in the ever-evolving",
  "in the realm of",
  "when it comes to",
  "not only [^,.]{1,40} but also",
  "it's not just [^,.]{1,40} it's",
  "navigating the"
];
var aiTells = {
  id: "ai-tells",
  group: "style",
  check: ({ text, isKnownTerm }) => {
    const out = [];
    out.push(
      ...scan(text, new RegExp(`\\b(${AI_VOCAB.join("|")})\\b`, "gi"), (m) => ({
        category: "style",
        severity: "suggestion",
        message: `"${m[0]}" is a common AI tell. Prefer a plainer word.`,
        replacements: [],
        ruleId: "ai-tells"
      })).filter((i) => !isKnownTerm(text.slice(i.span[0], i.span[1])))
    );
    out.push(
      ...scan(text, new RegExp(`\\b(${AI_PHRASES.join("|")})`, "gi"), (_m) => ({
        category: "style",
        severity: "suggestion",
        message: "Reads like AI writing. Say it plainly.",
        replacements: [],
        ruleId: "ai-tells"
      }))
    );
    return out;
  }
};
var DEFAULT_RULES = [
  // The writing standard first: it wins an overlap with ai-tells and gives a fix.
  ...STANDARD_RULES,
  ...CONFUSABLE_RULES,
  aiTells,
  passiveVoice,
  fillerWords,
  wordyPhrases,
  repeatedWord,
  multipleSpaces,
  cliches,
  thereIs,
  aAn,
  lowercaseI,
  repeatedPunctuation,
  spaceBeforePunctuation,
  missingSpaceAfterPunctuation,
  sentenceCapitalization,
  commonMistakes,
  itsItis,
  yourYoure,
  subjectVerbAgreement,
  doubleNegatives
];
function runRules(ctx, rules = DEFAULT_RULES) {
  const out = [];
  for (const r of rules) out.push(...r.check(ctx));
  return out;
}

// src/engine/merge.ts
function priority(i) {
  return SEVERITY_RANK[i.severity] * 10 + (i.source === "rules" ? 1 : 0);
}
function overlaps(a, b) {
  return a.span[0] < b.span[1] && b.span[0] < a.span[1];
}
function mergeIssues(issues) {
  const ranked = [...issues].sort((a, b) => {
    const p = priority(b) - priority(a);
    if (p !== 0) return p;
    return a.span[1] - a.span[0] - (b.span[1] - b.span[0]);
  });
  const kept = [];
  for (const cand of ranked) {
    if (kept.some((k) => overlaps(k, cand))) continue;
    kept.push(cand);
  }
  return kept.sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1]);
}

// src/engine/morphology.ts
function candidateStems(word) {
  const w = word.toLowerCase();
  const out = /* @__PURE__ */ new Set([w]);
  const add = (s) => {
    if (s.length >= 2) out.add(s);
  };
  if (w.endsWith("es")) {
    add(w.slice(0, -2));
    if (w.endsWith("ies")) add(w.slice(0, -3) + "y");
    add(w.slice(0, -1));
  } else if (w.endsWith("s") && !w.endsWith("ss")) {
    add(w.slice(0, -1));
  }
  if (w.endsWith("ed")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    if (w.endsWith("ied")) add(w.slice(0, -3) + "y");
    if (w.length >= 5 && w[w.length - 3] === w[w.length - 4]) add(w.slice(0, -3));
  }
  if (w.endsWith("ing")) {
    add(w.slice(0, -3));
    add(w.slice(0, -3) + "e");
    if (w.length >= 6 && w[w.length - 4] === w[w.length - 5]) add(w.slice(0, -4));
  }
  if (w.endsWith("ly")) add(w.slice(0, -2));
  if (w.endsWith("er")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
  }
  if (w.endsWith("est")) {
    add(w.slice(0, -3));
    add(w.slice(0, -2));
  }
  return [...out];
}
var PREFIXES = [
  "counter",
  "inter",
  "multi",
  "over",
  "under",
  "super",
  "auto",
  "post",
  "semi",
  "anti",
  "self",
  "non",
  "pre",
  "sub",
  "mis",
  "dis",
  "out",
  "un",
  "re",
  "de",
  "co",
  "in",
  "im"
];
var SUFFIXES = [
  "ability",
  "ibility",
  "ization",
  "isation",
  "ations",
  "ation",
  "ments",
  "ment",
  "ness",
  "able",
  "ible",
  "less",
  "ful",
  "ize",
  "ise",
  "ity",
  "ive",
  "ist",
  "ism",
  "ish",
  "ers",
  "er",
  "al",
  "ly",
  "ed",
  "ing",
  "es",
  "s"
];
function isDerivedWord(word, isWord, depth = 2) {
  const w = word.toLowerCase();
  const known = (s) => s.length >= 3 && (isWord(s) || candidateStems(s).some((c) => c.length >= 3 && isWord(c)));
  if (known(w)) return true;
  if (depth <= 0) return false;
  const derived = (s) => known(s) || isDerivedWord(s, isWord, depth - 1);
  for (const p of PREFIXES) if (w.startsWith(p) && w.length - p.length >= 3 && derived(w.slice(p.length))) return true;
  for (const sfx of SUFFIXES) {
    if (!w.endsWith(sfx) || w.length - sfx.length < 3) continue;
    const stem = w.slice(0, -sfx.length);
    const last = stem[stem.length - 1];
    const forms = [stem, `${stem}e`, `${stem}y`, stem.endsWith("i") ? `${stem.slice(0, -1)}y` : ""];
    if (last && last === stem[stem.length - 2]) forms.push(stem.slice(0, -1));
    if (forms.some((f) => f && derived(f))) return true;
  }
  for (let i = 3; i <= w.length - 3; i++) if (known(w.slice(0, i)) && derived(w.slice(i))) return true;
  return false;
}

// src/protect.ts
var INLINE_RE = new RegExp(
  [
    "`+[^`\\n]+?`+",
    // inline code (any backtick run)
    "</?[a-zA-Z][^>\\n]*>",
    // HTML tags (opening and closing) and <autolinks>
    "\\[\\[[^\\]\\n]*\\]\\]",
    // [[wikilinks]] and ![[embeds]]
    '\\]\\([^)\\s]*(?:\\s+"[^"]*")?\\)',
    // the (url "title") half of a Markdown link or image
    "^\\s*\\[[^\\]\\n]+\\]:\\s*\\S+.*$",
    // [ref]: url
    "https?://\\S+",
    // scheme URLs
    "www\\.\\S+",
    // www URLs
    "[^\\s@()<>]+@[^\\s@()<>]+\\.[^\\s@()<>]+",
    // emails
    "\\b[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)*\\.(?:com|org|net|io|co|is|ai|dev|app|gov|edu|xyz|me|so|sh|in|uk|us|de|fr)\\b",
    // bare domains
    "\\b[\\w-]+\\.(?:c|h|cc|cpp|hpp|m|mm|ts|tsx|js|jsx|mjs|cjs|json|jsonl|md|mdx|py|rs|go|swift|kt|java|rb|php|sh|zsh|yml|yaml|toml|ini|cfg|conf|txt|log|csv|tsv|pdf|png|jpe?g|gif|svg|webp|heic|mp4|mov|wav|mp3|m4a|pptx?|docx?|xlsx?|zip|tar|gz|dmg|apk|ipa|exe|msi|gguf|onnx|bin|safetensors|html?|css|scss|sql|db|sqlite|lock|env|plist|xml|wasm)\\b",
    // file names
    "[a-zA-Z]:\\\\\\S+|(?:~|\\.{1,2})?/[\\w.-]+(?:/[\\w.-]+)+",
    // file paths
    "(?<![\\w&])[@#][\\p{L}\\p{N}_][\\p{L}\\p{N}_./-]*",
    // @handles and #tags
    "\\^[a-zA-Z0-9-]+$",
    // Obsidian block ids
    "\\$[^$\\n]+\\$",
    // inline math
    "^\\s{0,3}>\\s*\\[![\\w-]+\\][+-]?",
    // callout markers
    "&[a-zA-Z]+;|&#\\d+;"
    // HTML entities
  ].join("|"),
  "gmu"
);
function protectedRanges(text) {
  const out = [];
  for (const m of text.matchAll(INLINE_RE)) {
    const start = _nullishCoalesce(m.index, () => ( 0));
    if (m[0].length) out.push([start, start + m[0].length]);
  }
  return out;
}
function protectedBlocks(text) {
  const out = [];
  const fm = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(text);
  if (fm) out.push([0, fm[0].length]);
  let open = null;
  let pos = 0;
  for (const line of text.split("\n")) {
    const lineEnd = pos + line.length;
    if (fm && pos < fm[0].length) {
      pos = lineEnd + 1;
      continue;
    }
    const t = line.trimStart();
    if (open) {
      if (t.startsWith(open.fence) && t.slice(open.fence.length).trim() === "") {
        out.push([open.start, lineEnd]);
        open = null;
      }
    } else {
      const m = /^(`{3,}|~{3,}|\$\$)/.exec(t);
      if (m) {
        if (m[1] === "$$" && t.length > 2 && t.trimEnd().endsWith("$$") && t.trim() !== "$$") {
          out.push([pos, lineEnd]);
        } else {
          open = { start: pos, fence: m[1] };
        }
      } else if (isTableSeparatorRow(t)) {
        out.push([pos, lineEnd]);
      }
    }
    pos = lineEnd + 1;
  }
  if (open) out.push([open.start, text.length]);
  for (const m of text.matchAll(/<!--[\s\S]*?(?:-->|$)/g)) {
    const start = _nullishCoalesce(m.index, () => ( 0));
    out.push([start, start + m[0].length]);
  }
  return out;
}
function isTableSeparatorRow(t) {
  let s = t.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  if (!s.includes("-")) return false;
  return s.split("|").every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
}

// src/engine/proofread.ts
var CLITICS = /* @__PURE__ */ new Set(["ll", "ve", "re", "d", "s", "m", "t", "clock"]);
var CONTRACTION_HEADS = /* @__PURE__ */ new Set(["i", "we", "he", "she", "it", "you", "they", "who", "that", "do", "ca", "wo", "ai", "let", "y", "o"]);
function isContraction(lc, headOk) {
  const m = lc.match(/^(.+?)['’]([a-z]+)$/);
  if (!m) return false;
  const head = m[1];
  const clitic = m[2];
  if (!CLITICS.has(clitic)) return false;
  return CONTRACTION_HEADS.has(head) || headOk(head);
}
var RUN_TOGETHER = {
  alot: "a lot",
  aswell: "as well",
  infront: "in front",
  inspite: "in spite",
  eachother: "each other",
  everytime: "every time",
  incase: "in case",
  atleast: "at least",
  thankyou: "thank you",
  noone: "no one"
};
var SHORTHAND = {
  hw: "how",
  abt: "about"
};
var UNKNOWN_WORD_MESSAGE = "Not a word Scribe knows.";
var ENGLISH_ONSET = /^(?:bl|br|ch|chr|cl|cr|dr|dw|fl|fr|gl|gn|gr|kl|kn|kr|ph|phr|pl|pr|ps|sc|sch|scr|sh|shr|sk|sl|sm|sn|sp|sph|spl|spr|sq|st|str|sw|th|thr|tr|tw|wh|wr)$/;
function unknownWordCandidate(text, start, end) {
  const w = text.slice(start, end);
  if (!/^[a-z]+$/.test(w)) return false;
  if (/([a-z])\1\1/.test(w)) return false;
  const onset = _optionalChain([/^[^aeiouy]{2,}/, 'access', _4 => _4.exec, 'call', _5 => _5(w), 'optionalAccess', _6 => _6[0]]);
  if (onset && !ENGLISH_ONSET.test(onset)) return false;
  if (/[^aeiouy]{4}/.test(w)) return false;
  const before = _nullishCoalesce(text[start - 1], () => ( ""));
  const after = _nullishCoalesce(text[end], () => ( ""));
  if (/[\d_/\\@#$%^&=+<>{}|~`]/.test(before) || /[\d_/\\@#$%^&=+<>{}|~`]/.test(after)) return false;
  if (/[.:]/.test(before) && /[\p{L}\d:]/u.test(_nullishCoalesce(text[start - 2], () => ( "")))) return false;
  if (/[.:]/.test(after) && /[\p{L}\d:]/u.test(_nullishCoalesce(text[end + 1], () => ( "")))) return false;
  return true;
}
function unknownWord(start, end) {
  return {
    span: [start, end],
    category: "spelling",
    severity: "warning",
    message: UNKNOWN_WORD_MESSAGE,
    replacements: [],
    source: "rules",
    ruleId: "unknown-word"
  };
}
var DEFAULT_MAX_ISSUES = 500;
var RuleProofreader = class {
  
  
  /** `spell` null: rules only, no spelling (the dictionary is still loading). */
  constructor(spell, rules = DEFAULT_RULES) {
    this.spell = spell;
    this.rules = rules;
  }
  check(text, opts = {}) {
    const known = _nullishCoalesce(opts.isKnownTerm, () => ( (() => false)));
    const isValid = _nullishCoalesce(opts.isValidWord, () => ( (() => false)));
    const checks = _nullishCoalesce(opts.checks, () => ( ALL_CHECKS_ON));
    const issues = [];
    if (checks.spelling && this.spell) issues.push(...this.spelling(this.spell, text, known, isValid));
    const activeRules = this.rules.filter((r) => isRuleEnabled(r.group, checks));
    if (activeRules.length) issues.push(...runRules({ text, isKnownTerm: known }, activeRules));
    const merged = mergeIssues(issues);
    const cap2 = _nullishCoalesce(opts.maxIssues, () => ( DEFAULT_MAX_ISSUES));
    return merged.length > cap2 ? merged.slice(0, cap2) : merged;
  }
  spelling(spell, text, known, isValid) {
    const sentenceStarts = /* @__PURE__ */ new Set();
    for (const s of segmentSentences(text)) {
      const first = tokenizeWords(s.text)[0];
      if (first) sentenceStarts.add(s.start + first.start);
    }
    const out = [];
    const protray = protectedRanges(text);
    const inProtected = (s, e) => protray.some(([ps, pe]) => s < pe && e > ps);
    for (const tok of tokenizeWords(text)) {
      const w = tok.text;
      const short = SHORTHAND[w.toLowerCase()];
      if (w.length < 3 && !short) continue;
      if (/\d/.test(w)) continue;
      if (inProtected(tok.start, tok.end)) continue;
      if (known(w)) continue;
      if (LOWERCASE_ACRONYM.test(w)) continue;
      const lc = w.toLowerCase();
      if (lc in CHAT_SHORTHAND) continue;
      if (spell.has(lc)) continue;
      if (isValid(lc)) continue;
      if (lc.includes("-")) {
        const parts = lc.split("-").filter(Boolean);
        const wordOk = (p) => p.length < 3 || spell.has(p) || isValid(p) || known(p);
        if (parts.length > 1 && parts.every(wordOk)) continue;
      }
      if (isContraction(lc, (base) => spell.has(base) || isValid(base))) continue;
      const capitalized = w[0] !== _optionalChain([w, 'access', _7 => _7[0], 'optionalAccess', _8 => _8.toLowerCase, 'call', _9 => _9()]);
      const isSentenceStart = sentenceStarts.has(tok.start);
      if (capitalized && !isSentenceStart) continue;
      if (w.length > 1 && w === w.toUpperCase()) continue;
      if (/\p{Lu}/u.test(w.slice(1))) continue;
      const together = RUN_TOGETHER[lc];
      const fixed = _nullishCoalesce(together, () => ( short));
      const sugg = fixed ? [fixed] : spell.suggest(lc, 3);
      if (sugg.length === 0) {
        const isWord = (p) => spell.has(p) || isValid(p) || known(p);
        if (!capitalized && unknownWordCandidate(text, tok.start, tok.end) && !isDerivedWord(lc, isWord)) {
          out.push(unknownWord(tok.start, tok.end));
        }
        continue;
      }
      const replacements = sugg.map((s) => capitalized ? s.charAt(0).toUpperCase() + s.slice(1) : s);
      out.push({
        span: [tok.start, tok.end],
        category: "spelling",
        severity: "error",
        message: `"${w}" may be misspelled.`,
        replacements,
        source: "rules",
        ruleId: "spelling"
      });
    }
    return out;
  }
};

// src/language.ts
var EN_FUNCTION_WORDS = new Set(
  "the a an and or but if of to in on at for with from by as is are was were be been being am i you he she it we they me him her us them my your his its our their this that these those not no do does did have has had will would can could should shall may might must there here what which who when where why how all any some so than then too very just also about into up out over after before because while yes ok okay hi hey thanks please".split(" ")
);
var NON_EN_FUNCTION_WORDS = new Set(
  "le la les des du un une est et pas pour dans qui que avec sur ce cette mais der die das und ist nicht ein eine ich du wir sie mit auf f\xFCr von zu den dem el los las del una es por para con como pero m\xE1s muy esta este il della di che \xE8 non per una sono gli o os da do em um uma n\xE3o com mais het een en van ik je niet dat zijn op och att jag det \xE4r inte p\xE5 ya na ki hai kya nahi aur mein ".split(" ")
);
var WORD_RE2 = /\p{L}+(?:['’]\p{L}+)?/gu;
function detectLanguage(text) {
  const letters = text.match(/\p{L}/gu);
  if (!letters || letters.length === 0) return "en";
  const latin = letters.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  if (latin / letters.length < 0.8) return null;
  const words4 = (_nullishCoalesce(text.match(WORD_RE2), () => ( []))).map((w) => w.toLowerCase());
  if (words4.length < 4) return "en";
  let en = 0;
  let other = 0;
  for (const w of words4) {
    if (EN_FUNCTION_WORDS.has(w)) en++;
    else if (NON_EN_FUNCTION_WORDS.has(w)) other++;
  }
  if (en + other < 2) return "en";
  if (other > en) return null;
  const accented = letters.filter((c) => /[À-ÖØ-öø-ÿĀ-ž]/.test(c)).length;
  if (accented / letters.length > 0.03 && other > 0) return null;
  return "en";
}

// src/engine/spell/symspell.ts
var SymSpell = (_class = class {
  
  
  /** How many deletes are indexed per word. Below maxEdit, the index is far smaller and lookups
   *  still find nearly every candidate within maxEdit: a query delete meets a word delete. */
  
  __init() {this.words = /* @__PURE__ */ new Map()}
  /** delete -> word, or words when several share it (most deletes have one word). */
  __init2() {this.deletes = /* @__PURE__ */ new Map()}
  __init3() {this.maxWordLen = 0}
  constructor(maxEdit = 2, prefixLength = 7, indexDepth = maxEdit) {;_class.prototype.__init.call(this);_class.prototype.__init2.call(this);_class.prototype.__init3.call(this);
    this.maxEdit = maxEdit;
    this.prefixLength = prefixLength;
    this.indexDepth = Math.min(indexDepth, maxEdit);
  }
  get size() {
    return this.words.size;
  }
  has(word) {
    return this.words.has(word.toLowerCase());
  }
  add(word, count2 = 1) {
    const w = word.toLowerCase();
    const existing = this.words.get(w);
    if (existing !== void 0) {
      this.words.set(w, existing + count2);
      return;
    }
    this.words.set(w, count2);
    if (w.length > this.maxWordLen) this.maxWordLen = w.length;
    for (const d of this.editsPrefix(w, this.indexDepth)) this.index(d, w);
    this.index(this.prefix(w), w);
  }
  load(entries) {
    for (const [w, c] of entries) this.add(w, c);
  }
  /** Suggestions for a term, best-first (distance asc, then frequency desc). */
  lookup(term, maxEdit = this.maxEdit) {
    const input = term.toLowerCase();
    const edit = Math.min(maxEdit, this.maxEdit);
    if (this.words.has(input)) {
      return [{ term: input, distance: 0, count: this.words.get(input) }];
    }
    if (input.length - this.maxWordLen > edit) return [];
    const considered = /* @__PURE__ */ new Set();
    const candidates = this.editsPrefix(input, edit);
    candidates.add(this.prefix(input));
    for (const d of candidates) {
      const bucket = this.deletes.get(d);
      if (bucket === void 0) continue;
      if (typeof bucket === "string") considered.add(bucket);
      else for (const w of bucket) considered.add(w);
    }
    const results = [];
    for (const w of considered) {
      if (Math.abs(w.length - input.length) > edit) continue;
      const dist = damerauLevenshtein(input, w, edit);
      if (dist >= 0 && dist <= edit) {
        results.push({ term: w, distance: dist, count: this.words.get(w) });
      }
    }
    results.sort(
      (a, b) => a.distance - b.distance || b.count - a.count || (a.term < b.term ? -1 : 1)
    );
    return results;
  }
  prefix(word) {
    return word.length <= this.prefixLength ? word : word.slice(0, this.prefixLength);
  }
  index(d, w) {
    const bucket = this.deletes.get(d);
    if (bucket === void 0) this.deletes.set(d, w);
    else if (typeof bucket === "string") {
      if (bucket !== w) this.deletes.set(d, [bucket, w]);
    } else if (bucket[bucket.length - 1] !== w) bucket.push(w);
  }
  /** All delete-variants of `word` up to `depth`, over its prefix (SymSpell prefix optimization). */
  editsPrefix(word, depth) {
    const out = /* @__PURE__ */ new Set();
    this.editsRec(this.prefix(word), depth, out);
    return out;
  }
  editsRec(word, depth, acc) {
    if (depth <= 0 || word.length === 0) return;
    for (let i = 0; i < word.length; i++) {
      const deleted = word.slice(0, i) + word.slice(i + 1);
      if (!acc.has(deleted)) {
        acc.add(deleted);
        this.editsRec(deleted, depth - 1, acc);
      }
    }
  }
}, _class);
function damerauLevenshtein(a, b, max = Infinity) {
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb <= max ? lb : -1;
  if (lb === 0) return la <= max ? la : -1;
  if (Math.abs(la - lb) > max) return -1;
  let prevPrev = new Array(lb + 1).fill(0);
  let prev = new Array(lb + 1);
  let curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ai = a[i - 1];
    for (let j = 1; j <= lb; j++) {
      const cost = ai === b[j - 1] ? 0 : 1;
      let v = Math.min(
        prev[j] + 1,
        // deletion
        curr[j - 1] + 1,
        // insertion
        prev[j - 1] + cost
        // substitution
      );
      if (i > 1 && j > 1 && ai === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      curr[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return -1;
    const tmp = prevPrev;
    prevPrev = prev;
    prev = curr;
    curr = tmp;
  }
  const d = prev[lb];
  return d <= max ? d : -1;
}

// src/dictionary.ts
var consonants = (w) => w.replace(/[aeiou]/g, "");
function createSpeller(words4, opts = {}) {
  const set = /* @__PURE__ */ new Set();
  for (const w of words4) set.add(w.toLowerCase());
  const top = Math.min(_nullishCoalesce(opts.suggestTop, () => ( words4.length)), words4.length);
  const extra = [];
  let index = null;
  const build = () => {
    const s = new SymSpell(_nullishCoalesce(opts.maxEdit, () => ( 2)), _nullishCoalesce(opts.prefixLength, () => ( 5)), _nullishCoalesce(opts.indexDepth, () => ( 1)));
    for (let i = 0; i < top; i++) s.add(words4[i], words4.length - i);
    for (const w of extra) s.add(w, 1);
    return s;
  };
  return {
    get size() {
      return set.size;
    },
    has: (w) => set.has(w.toLowerCase()),
    suggest(w, max = 3) {
      index ??= build();
      const lc = w.toLowerCase();
      const skeleton = consonants(lc);
      const ranked = index.lookup(w).filter((s) => s.distance > 0 && (s.term.length >= 2 || s.term === "a" || s.term === "i")).map((s, order) => ({
        term: s.term,
        order,
        rank: [consonants(s.term) === skeleton && s.term.length > lc.length ? 0 : 1, s.distance, s.term.length >= lc.length ? 0 : 1]
      })).sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.rank[2] - b.rank[2] || a.order - b.order);
      return ranked.slice(0, max).map((s) => s.term);
    },
    add(w) {
      const lc = w.toLowerCase();
      if (set.has(lc)) return;
      set.add(lc);
      extra.push(lc);
      _optionalChain([index, 'optionalAccess', _10 => _10.add, 'call', _11 => _11(lc, 1)]);
    }
  };
}
var english = null;
var source = null;
function setEnglishDictionarySource(loader) {
  source = loader;
  english = null;
}
function spellerFromWordList(text, opts = {}) {
  return createSpeller(text.trim().split(/\s+/), opts);
}
function loadEnglishDictionary(opts = {}) {
  english ??= source ? source().then((t) => spellerFromWordList(t, opts)) : Promise.resolve().then(() => _interopRequireWildcard(require("./dictionary-data-GHNNHRT3.cjs"))).then((m) => createSpeller(m.WORDS.split(" "), opts));
  english.catch(() => {
    english = null;
  });
  return english;
}

// src/checker.ts
function splitParagraphs(text) {
  const out = [];
  const re = /[^\n]+/g;
  for (const m of text.matchAll(re)) {
    const start = _nullishCoalesce(m.index, () => ( 0));
    if (m[0].trim()) out.push({ text: m[0], start, end: start + m[0].length });
  }
  return out;
}
function checkable(text) {
  const blocks = protectedBlocks(text);
  const ps = splitParagraphs(text);
  if (blocks.length === 0) return ps;
  return ps.filter((p) => !blocks.some(([s, e]) => p.start < e && p.end > s));
}
function leadingSpace(s) {
  return s.length - s.trimStart().length;
}
function continuesSentence(text, prev, p) {
  if (!prev || text.slice(prev.end, p.start).split("\n").length - 1 !== 1) return false;
  if (/[.!?:…]["'”’)\]*_`]*\s*$/.test(prev.text)) return false;
  return !/^\s*(?:[-*+>|#]|\d+[.)])/.test(p.text);
}
function sentenceFinished(p) {
  return /[.!?…]["'”’)\]]*\s*$/.test(p);
}
var Checker = (_class2 = class {
  
  
  
  
  
  __init4() {this.cache = /* @__PURE__ */ new Map()}
  
  __init5() {this.speller = null}
  
  constructor(opts) {;_class2.prototype.__init4.call(this);_class2.prototype.__init5.call(this);_class2.prototype.__init6.call(this);
    this._mode = _nullishCoalesce(opts.mode, () => ( "live"));
    this.checks = _nullishCoalesce(opts.checks, () => ( ALL_CHECKS_ON));
    this.dictionary = opts.dictionary;
    this.dictVersion = _nullishCoalesce(_optionalChain([opts, 'access', _15 => _15.dictionary, 'optionalAccess', _16 => _16.version]), () => ( 0));
    this.cacheSize = _nullishCoalesce(opts.cacheSize, () => ( 512));
    this.proof = new RuleProofreader(null);
    const src = _nullishCoalesce(opts.speller, () => ( (() => loadEnglishDictionary())));
    if (typeof src === "function") {
      this.loading = src().then(
        (s) => this.useSpeller(s),
        () => void 0
        // no dictionary: rules only
      );
    } else {
      this.useSpeller(src);
      this.loading = Promise.resolve();
    }
  }
  useSpeller(s) {
    this.speller = s;
    this.proof = new RuleProofreader(s);
  }
  get mode() {
    return this._mode;
  }
  setMode(mode) {
    if (mode !== this._mode) {
      this._mode = mode;
      this.cache.clear();
    }
  }
  setChecks(checks) {
    this.checks = checks;
    this.cache.clear();
  }
  clear() {
    this.cache.clear();
  }
  ready() {
    return this.loading;
  }
  __init6() {this.isKnown = (w) => _nullishCoalesce(_optionalChain([this, 'access', _17 => _17.dictionary, 'optionalAccess', _18 => _18.has, 'call', _19 => _19(w)]), () => ( false))}
  paragraph(p) {
    const hit = this.cache.get(p);
    if (hit && (hit.spelled || !this.speller)) {
      this.cache.delete(p);
      this.cache.set(p, hit);
      return hit;
    }
    let issues = [];
    if (detectLanguage(p) !== null) {
      const allowed = MODE_CATEGORIES[this._mode];
      const prot = protectedRanges(p);
      issues = this.proof.check(p, { isKnownTerm: this.isKnown, checks: this.checks }).filter((i) => allowed.has(i.category)).filter((i) => !prot.some(([s, e]) => i.span[0] < e && i.span[1] > s));
    }
    const entry = { issues, spelled: this.speller !== null };
    this.cache.set(p, entry);
    if (this.cache.size > this.cacheSize) {
      const first = this.cache.keys().next().value;
      if (first !== void 0) this.cache.delete(first);
    }
    return entry;
  }
  syncDictionary() {
    const v = _nullishCoalesce(_optionalChain([this, 'access', _20 => _20.dictionary, 'optionalAccess', _21 => _21.version]), () => ( 0));
    if (v !== this.dictVersion) {
      this.dictVersion = v;
      this.cache.clear();
    }
  }
  check(text) {
    this.syncDictionary();
    const out = [];
    let prev = null;
    for (const p of checkable(text)) {
      const wrapped = continuesSentence(text, prev, p);
      for (const i of this.paragraph(p.text).issues) {
        if (wrapped && i.span[0] === leadingSpace(p.text) && i.ruleId === "sentence-capitalization") continue;
        out.push(shift(i, p.start));
      }
      prev = p;
    }
    return out;
  }
  async checkWithModel(text, model) {
    this.syncDictionary();
    const out = [];
    let prev = null;
    const allowed = MODE_CATEGORIES[this._mode];
    for (const p of checkable(text)) {
      const entry = this.paragraph(p.text);
      if (entry.model === void 0 && model.ready() && sentenceFinished(p.text) && detectLanguage(p.text) !== null) {
        try {
          const prot = protectedRanges(p.text);
          entry.model = (await model.check(p.text)).filter(
            (i) => allowed.has(i.category) && !prot.some(([s, e]) => i.span[0] < e && i.span[1] > s)
          );
        } catch (e3) {
          entry.model = void 0;
        }
      }
      const merged = entry.model ? mergeIssues([...entry.issues, ...entry.model]) : entry.issues;
      const wrapped = continuesSentence(text, prev, p);
      for (const i of merged) {
        if (wrapped && i.span[0] === leadingSpace(p.text) && i.ruleId === "sentence-capitalization") continue;
        out.push(shift(i, p.start));
      }
      prev = p;
    }
    return out;
  }
}, _class2);
function shift(i, by) {
  return by === 0 ? i : { ...i, span: [i.span[0] + by, i.span[1] + by] };
}
function createChecker(opts = {}) {
  return new Checker(opts);
}
function createDictionaryProvider(words4 = []) {
  let set = new Set([...words4].map((w) => w.toLowerCase()));
  let version = 1;
  return {
    has: (w) => set.has(w.toLowerCase()),
    get version() {
      return version;
    },
    add(w) {
      set.add(w.toLowerCase());
      version++;
    },
    remove(w) {
      set.delete(w.toLowerCase());
      version++;
    },
    replace(ws) {
      set = new Set([...ws].map((w) => w.toLowerCase()));
      version++;
    }
  };
}

// src/markdown.ts
var ITEM_MARKER_RE = /^([-*+•◦▪‣]|\d+[.)])[ \t]+/;
function parseListItem(line) {
  const trimmed = line.trimStart();
  const m = ITEM_MARKER_RE.exec(trimmed);
  if (!m) return null;
  return {
    indent: line.slice(0, line.length - trimmed.length),
    marker: m[1],
    rest: trimmed.slice(m[0].length)
  };
}
var LABEL_RE = /^((?:\*\*|__)[^*_\n]{1,80}?:?(?:\*\*|__):?|(?:\*|_)(?![*_\s])[^*_\n]{1,80}?:?(?:\*|_):?|(?:[^\s:*_][^:\n]{0,60}?):(?!\/\/))(?=\s|$)/;
function labelOf(text) {
  const m = LABEL_RE.exec(text);
  if (!m) return { label: "", body: text };
  const label = m[1];
  const plain = !/^[*_]/.test(label);
  if (plain && label.split(/\s+/).length > 6) return { label: "", body: text };
  if (!plain && !label.includes(":")) return { label: "", body: text };
  return { label, body: text.slice(label.length).replace(/^[ \t]/, "") };
}
function markdownBlocks(md) {
  const blocks = [];
  const lines = md.split("\n");
  let i = 0;
  let pos = 0;
  const offsets = [];
  for (const l of lines) {
    offsets.push(pos);
    pos += l.length + 1;
  }
  const blank = (k) => (_nullishCoalesce(lines[k], () => ( ""))).trim() === "";
  const push = (kind2, from, to, extra = {}) => {
    const raw = lines.slice(from, to + 1).join("\n");
    blocks.push({ kind: kind2, raw, start: offsets[from], ...extra });
  };
  while (i < lines.length) {
    if (blank(i)) {
      i++;
      continue;
    }
    const line = lines[i];
    const t = line.trimStart();
    if (/^(`{3,}|~{3,})/.test(t)) {
      const fence = /^(`{3,}|~{3,})/.exec(t)[1];
      let j2 = i + 1;
      while (j2 < lines.length && !lines[j2].trimStart().startsWith(fence)) j2++;
      push("code", i, Math.min(j2, lines.length - 1));
      i = j2 + 1;
      continue;
    }
    if (/^#{1,6}\s/.test(t)) {
      push("heading", i, i, { level: /^#+/.exec(t)[0].length });
      i++;
      continue;
    }
    if (/^(?:[-*_][ \t]*){3,}$/.test(t)) {
      push("rule", i, i);
      i++;
      continue;
    }
    let j = i;
    if (parseListItem(line)) {
      const items = [];
      const ordered = /^\s*\d/.test(line);
      while (j < lines.length) {
        const l = lines[j];
        const m = parseListItem(l);
        if (m) {
          const { label, body } = labelOf(m.rest);
          items.push({ indent: m.indent, marker: m.marker, label, body });
        } else if (!blank(j) && items.length) {
          const last = items[items.length - 1];
          last.body += `
${l.trim()}`;
        } else if (blank(j)) {
          if (j + 1 < lines.length && parseListItem(lines[j + 1])) {
            j++;
            continue;
          }
          break;
        }
        j++;
      }
      push("list", i, j - 1, { ordered, items });
      i = j;
      continue;
    }
    const kind2 = t.startsWith(">") ? "quote" : t.startsWith("|") ? "table" : "paragraph";
    while (j + 1 < lines.length && !blank(j + 1)) {
      const next = lines[j + 1].trimStart();
      if (kind2 === "paragraph" && (parseListItem(lines[j + 1]) || /^#{1,6}\s/.test(next) || /^(`{3,}|~{3,})/.test(next))) break;
      j++;
    }
    push(kind2, i, j);
    i = j + 1;
  }
  return blocks;
}
function linkTargets(md) {
  const targets = [];
  let i = 0;
  while (i < md.length) {
    if (md.startsWith("](", i)) {
      let j = i + 2;
      while (j < md.length && !/[\s)]/.test(md[j])) j++;
      if (j > i + 2) {
        if (md[j] === ")") {
          targets.push(md.slice(i + 2, j));
          i = j + 1;
          continue;
        }
        if (j < md.length && /\s/.test(md[j])) {
          let k = j;
          while (k < md.length && /\s/.test(md[k])) k++;
          if (md[k] === '"') {
            const q = md.indexOf('"', k + 1);
            if (q !== -1 && md[q + 1] === ")") {
              targets.push(md.slice(i + 2, j));
              i = q + 2;
              continue;
            }
          }
        }
      }
    } else if (md[i] === "<" && (md.startsWith("<http://", i) || md.startsWith("<https://", i))) {
      let j = i + 1;
      while (j < md.length && !/[\s>]/.test(md[j])) j++;
      const minLen = md.startsWith("<https://", i) ? 9 : 8;
      if (md[j] === ">" && j > i + minLen) {
        targets.push(md.slice(i + 1, j));
        i = j + 1;
        continue;
      }
    } else if ((md.startsWith("http://", i) || md.startsWith("https://", i)) && (i === 0 || !/[(\w<]/.test(md[i - 1]))) {
      let j = i;
      while (j < md.length && !/[\s)>\]]/.test(md[j])) j++;
      const minLen = md.startsWith("https://", i) ? 8 : 7;
      if (j > i + minLen) {
        targets.push(md.slice(i, j));
        i = j;
        continue;
      }
    }
    i++;
  }
  return targets;
}
function blockShape(md) {
  const blocks = markdownBlocks(md);
  return {
    kinds: blocks.map((b) => b.kind),
    lists: blocks.filter((b) => b.kind === "list").map((b) => ({ ordered: Boolean(b.ordered), count: b.items.length, labels: b.items.map((it) => it.label) })),
    links: linkTargets(md)
  };
}
function compareShape(source2, rewritten, opts = {}) {
  const a = blockShape(source2);
  const b = blockShape(rewritten);
  const differences = [];
  if (b.lists.length < a.lists.length) differences.push(`${a.lists.length - b.lists.length} of ${a.lists.length} lists are gone`);
  else if (b.lists.length > a.lists.length) differences.push(`${b.lists.length - a.lists.length} new lists appeared`);
  a.lists.forEach((l, k) => {
    const o = b.lists[k];
    if (!o) return;
    if (o.ordered !== l.ordered) differences.push(`list ${k + 1} changed between numbered and bulleted`);
    if (o.count !== l.count) differences.push(`list ${k + 1} has ${o.count} items, not ${l.count}`);
    if (opts.labels !== false) l.labels.forEach((label, n) => {
      if (label && o.labels[n] !== label) differences.push(`list ${k + 1} item ${n + 1} lost its label "${label}"`);
    });
  });
  for (const link of a.links) if (!b.links.includes(link)) differences.push(`link ${link} is missing`);
  return { same: differences.length === 0, differences };
}
function rebuildList(block, bodies) {
  return (_nullishCoalesce(block.items, () => ( []))).map((it, k) => {
    const body = (_nullishCoalesce(bodies[k], () => ( it.body))).trim().replace(/\n/g, `
${it.indent}  `);
    return `${it.indent}${it.marker} ${it.label ? `${it.label} ` : ""}${body}`;
  }).join("\n");
}
function replaceBlocks(md, blocks, replacements) {
  let out = "";
  let at = 0;
  blocks.forEach((b, k) => {
    out += md.slice(at, b.start);
    out += _nullishCoalesce(replacements.get(k), () => ( b.raw));
    at = b.start + b.raw.length;
  });
  return out + md.slice(at);
}
function itemSentence(item) {
  const plain = `${item.label ? `${item.label} ` : ""}${item.body}`.replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(?<![\w*])([*_])(?!\s)(.+?)\1(?![\w*])/g, "$2").replace(/\s*\n\s*/g, " ").trim();
  if (!plain) return "";
  const cap2 = plain[0].toUpperCase() + plain.slice(1);
  return /[.!?…:]$/.test(cap2) ? cap2 : `${cap2}.`;
}
function undoAddedStructure(source2, rewritten) {
  const src = markdownBlocks(source2);
  const undone = [];
  let text = rewritten;
  if (!src.some((b) => b.kind === "list")) {
    const out = markdownBlocks(text);
    const lists = out.filter((b) => b.kind === "list");
    if (lists.length) {
      const map = /* @__PURE__ */ new Map();
      out.forEach((b, k) => {
        if (b.kind === "list") map.set(k, (_nullishCoalesce(b.items, () => ( []))).map(itemSentence).filter(Boolean).join(" "));
      });
      text = replaceBlocks(text, out, map);
      undone.push(`${lists.length} added list${lists.length > 1 ? "s" : ""} turned back into prose`);
    }
  }
  if (!src.some((b) => b.kind === "heading")) {
    const before = text;
    text = text.split("\n").map((line) => {
      const m = /^ {0,3}#{1,6}[ \t]+/.exec(line);
      if (!m) return line;
      const rest = line.slice(m[0].length);
      if (!rest) return line;
      let end = rest.length;
      while (end > 1 && (rest[end - 1] === " " || rest[end - 1] === "	")) end--;
      while (end > 1 && rest[end - 1] === "#") end--;
      while (end > 1 && (rest[end - 1] === " " || rest[end - 1] === "	")) end--;
      const h = rest.slice(0, end);
      return /[.!?…:]$/.test(h) ? h : `${h}.`;
    }).join("\n");
    if (text !== before) undone.push("added headings turned into sentences");
  }
  if (!/(\*\*|__)\S/.test(source2)) {
    const before = text;
    text = stripBoldRuns(text, true);
    if (text !== before) undone.push("added bold removed");
  }
  return { text, undone };
}
var LIST_JOINERS = /* @__PURE__ */ new Set(["and", "or"]);
function wordsOf(md) {
  return _nullishCoalesce(md.replace(/^[ \t]*(?:[-*+•◦▪‣]|\d+[.)])[ \t]+/gm, "").replace(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, "]").replace(/[’‘]/g, "'").toLowerCase().match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu), () => ( []));
}
function keepsWords(source2, laidOut, joinersMayGo = 0) {
  const all = wordsOf(source2);
  const got = wordsOf(laidOut);
  const a = all.filter((w) => !LIST_JOINERS.has(w));
  const b = got.filter((w) => !LIST_JOINERS.has(w));
  const n = Math.min(a.length, b.length);
  for (let k = 0; k < n; k++) {
    if (a[k] !== b[k]) {
      const near = a.slice(Math.max(0, k - 3), k + 1).join(" ");
      return { same: false, difference: `words changed at "${near}" (got "${b.slice(Math.max(0, k - 3), k + 1).join(" ")}")` };
    }
  }
  if (b.length < a.length) return { same: false, difference: `${a.length - b.length} words dropped from "${a.slice(n, n + 4).join(" ")}"` };
  if (b.length > a.length) return { same: false, difference: `${b.length - a.length} words added: "${b.slice(n, n + 4).join(" ")}"` };
  const dropped = all.length - a.length - (got.length - b.length);
  if (dropped > joinersMayGo) return { same: false, difference: `dropped ${dropped} "and"/"or" outside a new list` };
  if (dropped < 0) return { same: false, difference: `added ${-dropped} "and"/"or"` };
  return { same: true };
}
var TIGHT_ITEM_RE = /^[ \t]*(?:[-*+•◦▪‣]|\d+[.)])[ \t]+/;
function tightenLists(md) {
  const lines = md.split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    out.push(line);
    if (TIGHT_ITEM_RE.test(line)) {
      let j = i + 1;
      while (j < lines.length && /^[ \t]*$/.test(lines[j])) j++;
      if (j > i + 1 && j < lines.length && TIGHT_ITEM_RE.test(lines[j])) {
        i = j;
        continue;
      }
    }
    i++;
  }
  return out.join("\n");
}
var plainLabel = (label) => label.replace(/[*_]/g, "").trim();
function compareLayout(source2, laidOut) {
  const differences = [];
  const a = blockShape(source2);
  const b = blockShape(laidOut);
  const items = (s) => s.lists.reduce((sum, l) => sum + l.count, 0);
  const words4 = keepsWords(source2, laidOut, Math.max(0, items(b) - items(a)));
  if (!words4.same) differences.push(words4.difference);
  const outLabels = b.lists.flatMap((l) => l.labels);
  const outText = laidOut;
  a.lists.forEach((l, k) => {
    const o = _nullishCoalesce(b.lists.find((x) => x.labels.join("|") === l.labels.join("|")), () => ( b.lists[k]));
    if (!o) {
      differences.push(`list ${k + 1} is no longer a list`);
      return;
    }
    if (o.count < l.count) differences.push(`list ${k + 1} has ${o.count} items, not ${l.count}`);
  });
  for (const label of a.lists.flatMap((l) => l.labels).filter(Boolean)) {
    if (!outLabels.includes(label) && !outText.includes(label)) differences.push(`lost the label "${plainLabel(label)}" or its emphasis`);
  }
  for (const link of a.links) if (!b.links.includes(link)) differences.push(`link ${link} is missing`);
  const headings = (md) => markdownBlocks(md).filter((x) => x.kind === "heading").length;
  if (headings(laidOut) > headings(source2)) differences.push("added a heading");
  return { same: differences.length === 0, differences };
}
var TYPED_BULLET = /^(\s*)([•◦▪▫‣⁃–—·])[ \t]+/;
function bulletsToMarkdown(text) {
  let bullet = null;
  const markdown = text.split("\n").map((line) => {
    const m = TYPED_BULLET.exec(line);
    if (!m) return line;
    bullet ??= m[2];
    return `${m[1]}- ${line.slice(m[0].length)}`;
  }).join("\n");
  return { markdown, bullet };
}
function markdownToBullets(markdown, bullet) {
  if (!bullet) return markdown;
  return markdown.split("\n").map((line) => line.replace(/^(\s*)[-*+][ \t]+/, `$1${bullet} `)).join("\n");
}
function stripBoldRuns(text, requireNonSpaceEdges) {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if ((ch === "*" || ch === "_") && text[i + 1] === ch) {
      const delim = ch === "*" ? "**" : "__";
      const next = text[i + 2];
      if (next !== void 0 && (!requireNonSpaceEdges || !/\s/.test(next))) {
        const nl = text.indexOf("\n", i + 2);
        const lineEnd = nl === -1 ? text.length : nl;
        let close = text.indexOf(delim, i + 3);
        if (requireNonSpaceEdges) {
          while (close !== -1 && close < lineEnd && /\s/.test(text[close - 1])) {
            close = text.indexOf(delim, close + 1);
          }
        }
        if (close !== -1 && close < lineEnd) {
          out += text.slice(i + 2, close);
          i = close + 2;
          continue;
        }
      }
    }
    out += ch;
    i++;
  }
  return out;
}
var PLAIN_ITEM_RE = /^(?:([-*+•])|(\d+)[.)])[ \t]+/;
function markdownPlain(md) {
  return md.split("\n").map((line) => {
    const trimmed = line.trimStart();
    const item = PLAIN_ITEM_RE.exec(trimmed);
    const indent = item ? line.slice(0, line.length - trimmed.length) : "";
    const body = item ? `${indent}${item[2] !== void 0 ? `${item[2]}.` : "\u2022"} ${trimmed.slice(item[0].length)}` : line.replace(/^#{1,6}\s+/, "").replace(/^>\s?/, "");
    return stripBoldRuns(body, false).replace(/(?<![\w*])([*_])(?!\s)(.+?)\1(?![\w*])/g, "$2").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => label === href ? href : `${label} (${href})`).replace(/`([^`]+)`/g, "$1").replace(/\\([\\*_[\]`])/g, "$1");
  }).join("\n");
}

// src/dictation.ts
function formatDictation(text, target) {
  const corrected = applySpokenCorrections(text);
  const blocks = toBlocks(corrected);
  return render(blocks, target);
}
var CORRECTION_RE = /\b(?:no,?\s+(?:wait,?\s+)?I\s+meant|sorry,?\s+I\s+meant|I\s+mean|scratch\s+that,?\s+(?:make\s+it|I\s+meant)|actually,?\s+make\s+(?:it|that)|no,?\s+make\s+(?:it|that)|correction,?)\s+([^\s,.;!?\n][^,.;!?\n]*)/gi;
function applySpokenCorrections(text) {
  let out = text;
  let guard = 0;
  for (; ; ) {
    CORRECTION_RE.lastIndex = 0;
    const m = CORRECTION_RE.exec(out);
    if (!m || guard++ > 20) break;
    let beforeEnd = m.index;
    while (beforeEnd > 0 && /\s/.test(out[beforeEnd - 1])) beforeEnd--;
    if (beforeEnd > 0 && ",.;".includes(out[beforeEnd - 1])) beforeEnd--;
    const before = out.slice(0, beforeEnd);
    let repl = m[1].trim();
    const tailMatch = /(?:instead|then)$/i.exec(repl);
    if (tailMatch && tailMatch.index > 0 && /\s/.test(repl[tailMatch.index - 1])) {
      repl = repl.slice(0, tailMatch.index).trimEnd();
    }
    const after = out.slice(m.index + m[0].length);
    out = replaceTail(before, repl) + after;
  }
  return out;
}
var DAYS = /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|tonight|yesterday)$/i;
var MONTHS = /^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/i;
var NUMBERISH = /^(?:\d[\d:.,]*(?:am|pm)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)$/i;
function kind(w) {
  const c = w.replace(/[^\p{L}\p{N}:.]/gu, "");
  if (DAYS.test(c)) return "day";
  if (MONTHS.test(c)) return "month";
  if (NUMBERISH.test(c)) return "number";
  if (/^\p{Lu}/u.test(c)) return "name";
  return "word";
}
function replaceTail(before, repl) {
  const words4 = [...before.matchAll(/\S+/g)];
  const rw = repl.split(/\s+/).filter(Boolean);
  if (words4.length === 0) return repl;
  const n = Math.min(rw.length, words4.length);
  const firstKind = kind(rw[0]);
  if (firstKind !== "word") {
    for (let i = words4.length - n; i >= Math.max(0, words4.length - 8); i--) {
      if (kind(words4[i][0]) === firstKind) {
        const start2 = _nullishCoalesce(words4[i].index, () => ( 0));
        const endWord = words4[i + n - 1];
        const end = (_nullishCoalesce(endWord.index, () => ( 0))) + endWord[0].length;
        const trailing = before.slice(end).replace(/[\s,]+$/, "");
        const punct = _nullishCoalesce(_optionalChain([/[^\p{L}\p{N}]+$/u, 'access', _22 => _22.exec, 'call', _23 => _23(endWord[0]), 'optionalAccess', _24 => _24[0]]), () => ( ""));
        return before.slice(0, start2) + repl + (punct && !/^[,]$/.test(punct) ? punct : "") + trailing;
      }
    }
  }
  const start = _nullishCoalesce(words4[words4.length - n].index, () => ( 0));
  return before.slice(0, start) + repl;
}
var NEW_PARAGRAPH = /\b(?:new paragraph|next paragraph)\b[.,]?\s*/gi;
var NEW_LINE = /\b(?:new line|next line)\b[.,]?\s*/gi;
var TOPIC_SHIFT = /^(?:anyway|moving on|on another note|separately|also,? on|next,? about|one more thing|another thing|switching gears|by the way)\b/i;
var ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
var ORDINAL_RE = new RegExp(`^(?:${ORDINALS.join("|")}|firstly|secondly|thirdly|lastly|finally|next|then|and then)\\b,?\\s*`, "i");
var NUMBER_ITEM_RE = /^(?:number\s+(\w+)|(\d+)[.)])[,:.]?\s+/i;
var BULLET_CUE = /^(?:bullet(?: point)?|point|dash|item)[,:.]?\s+/i;
var SUB_CUE = /^(?:sub[- ]?point|sub[- ]?bullet|sub[- ]?item)[,:.]?\s+/i;
var LIST_HEAD = /\b(?:following|things|items|points|steps|reasons|options|questions|list|agenda|checklist|to-?dos?)\b[^:]*:\s*\S/i;
var LIST_INTRO = /\b(?:(?:the )?following|a few things|these things|(?:a|my|the) (?:list|to-?do list|checklist|agenda)|(?:two|three|four|five|six|seven|eight|nine|ten|\d+) (?:things|items|points|steps|reasons|options|questions))\b[^.:!?]*[:.]\s*$/i;
var QUOTE_LEAD_RE = /\b((?:\p{Lu}[\p{L}'-]*|she|he|they|I|you|we)\s+(?:said|says|wrote|writes|asked|asks|told me|replied))[,:]?\s+(?:quote[,:]?\s+)?/iu;
function matchSpokenQuote(s) {
  let body = s;
  if (body.length > 0 && ".!?".includes(body[body.length - 1])) body = body.slice(0, -1);
  const endQuote = /(?<=\s)(?:end quote|unquote|close quote)$/i.exec(body);
  if (endQuote && endQuote.index > 0) {
    body = body.slice(0, endQuote.index).trimEnd();
    if (body.length > 0 && ",.".includes(body[body.length - 1])) body = body.slice(0, -1);
  }
  const m = QUOTE_LEAD_RE.exec(body);
  if (!m) return null;
  const lead = body.slice(0, m.index) + m[1];
  const quote = body.slice(m.index + m[0].length);
  if (!quote) return null;
  return { lead, quote };
}
function splitSentences(text) {
  return text.split(/(?<=[.!?])\s+(?=\S)/).map((s) => s.trim()).filter(Boolean);
}
function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
function cleanItem(s) {
  let t = s.trimEnd();
  if (t.endsWith(",")) t = t.slice(0, -1).trimEnd();
  else if (t.toLowerCase().endsWith("and")) t = t.slice(0, -3).trimEnd();
  if (t.length > 0 && ".;,".includes(t[t.length - 1])) t = t.slice(0, -1).trimEnd();
  return cap(t.trim());
}
function toBlocks(text, spoken = true) {
  const blocks = [];
  const paragraphs2 = (spoken ? text.replace(NEW_PARAGRAPH, "\n\n").replace(NEW_LINE, "\n") : text).split(/\n{2,}/);
  for (const para of paragraphs2) {
    let current = [];
    const flush = () => {
      if (current.length) blocks.push({ type: "para", text: current.join(" ") });
      current = [];
    };
    let list = null;
    let expectList = false;
    for (const raw of para.split("\n").flatMap(splitSentences)) {
      const s = raw.trim();
      if (!s) continue;
      const sub = SUB_CUE.exec(s);
      const num = NUMBER_ITEM_RE.exec(s);
      const ord = ORDINAL_RE.exec(s);
      const bullet = BULLET_CUE.exec(s);
      const isItem = sub || num || bullet || ord && (list || expectList || /^(?:first|firstly)\b/i.test(s));
      if (isItem) {
        flush();
        const ordered = Boolean(num || ord);
        if (!list) {
          list = { type: "list", ordered, items: [] };
          blocks.push(list);
        }
        const m = _nullishCoalesce(_nullishCoalesce(_nullishCoalesce(sub, () => ( num)), () => ( ord)), () => ( bullet));
        const rest = s.slice(m[0].length);
        list.items.push({ text: cleanItem(rest), depth: sub ? 1 : 0 });
        expectList = false;
        continue;
      }
      if (list && /^(?:and|also|plus)\b/i.test(s) && s.length < 80) {
        list.items.push({ text: cleanItem(s.replace(/^(?:and|also|plus)\b,?\s*/i, "")), depth: 0 });
        continue;
      }
      list = null;
      const q = spoken ? matchSpokenQuote(s) : null;
      if (q && q.quote.split(/\s+/).length >= 2) {
        flush();
        const lead = q.lead.trim();
        if (lead) blocks.push({ type: "para", text: cap(lead) + ":" });
        blocks.push({ type: "quote", text: cap(q.quote.trim()) });
        continue;
      }
      if (TOPIC_SHIFT.test(s) && current.length) flush();
      current.push(s);
      const inline = LIST_HEAD.test(s) ? inlineList(s) : null;
      if (inline) {
        current[current.length - 1] = inline.lead;
        flush();
        blocks.push({ type: "list", ordered: false, items: inline.items.map((t) => ({ text: t, depth: 0 })) });
      } else if (LIST_INTRO.test(s)) {
        expectList = true;
      }
    }
    flush();
  }
  return blocks;
}
function inlineList(s) {
  const colon = s.indexOf(":");
  if (colon < 0) return null;
  const tail = s.slice(colon + 1).trim();
  const parts = tail.replace(/[.!]$/, "").split(/,|\s(?:and|or)(?=\s)/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  return { lead: s.slice(0, colon + 1), items: parts.map(cleanItem) };
}
function render(blocks, target, plainBullet = "\u2022") {
  const md = target === "markdown";
  const out = [];
  for (const b of blocks) {
    if (b.type === "para") out.push(b.text);
    else if (b.type === "quote") out.push(md ? `> ${b.text}` : `\u201C${b.text.replace(/[.]$/, "")}.\u201D`);
    else {
      let n = 0;
      const lines = b.items.map((it) => {
        const indent = (md ? "  " : "    ").repeat(it.depth);
        if (b.ordered && it.depth === 0) return `${indent}${++n}. ${it.text}`;
        return `${indent}${md ? "-" : plainBullet} ${it.text}`;
      });
      out.push(lines.join("\n"));
    }
  }
  return out.join("\n\n").trim();
}
var MAX_SENTENCES = 4;
function chunk(text) {
  const sentences2 = splitSentences(text);
  if (sentences2.length <= MAX_SENTENCES) return [text];
  const out = [[]];
  for (const s of sentences2) {
    const cur = out[out.length - 1];
    if (cur.length >= 3 || cur.length >= 2 && TOPIC_SHIFT.test(s)) out.push([s]);
    else cur.push(s);
  }
  return out.map((c) => c.join(" "));
}
function structureText(text, target) {
  const out = [];
  for (const block of text.split(/\n\s*\n/)) {
    const t = block.trim();
    if (!t) continue;
    if (/^\s*(?:[-*+•] |\d+[.)] |#|>|\||```|~~~)/m.test(t) || t.includes("\n")) {
      out.push(t);
      continue;
    }
    const joined = t.split("\n").map((line) => line.trim()).filter(Boolean).join(" ");
    const blocks = toBlocks(joined, false).flatMap(
      (b) => b.type === "para" ? chunk(b.text).map((c) => ({ type: "para", text: c })) : [b]
    );
    out.push(render(blocks, target, "-"));
  }
  return out.join("\n\n");
}
function formatSpoken(text, target) {
  return formatDictation(applySpokenCorrections(text), target);
}

// src/format-targets.ts
var DEFAULT_FORMAT_TARGETS = {
  notes: "markdown",
  "app.slack.com": "markdown",
  "com.tinyspeck.slackmacgap": "markdown",
  "github.com": "markdown",
  "gitlab.com": "markdown",
  "notion.so": "markdown",
  "www.notion.so": "markdown",
  "notion.id": "markdown",
  "linear.app": "markdown",
  "discord.com": "markdown",
  "com.hnc.discord": "markdown",
  "md.obsidian": "markdown",
  "mail.google.com": "plain",
  "outlook.office.com": "plain",
  "outlook.live.com": "plain",
  "com.apple.mail": "plain",
  "com.microsoft.outlook": "plain",
  "com.apple.mobilesms": "plain",
  "web.whatsapp.com": "plain",
  "linkedin.com": "plain",
  "x.com": "plain",
  "twitter.com": "plain"
};
function formatTargetFor(surface, overrides = {}) {
  if (!surface) return "plain";
  const s = surface.toLowerCase();
  const table = { ...DEFAULT_FORMAT_TARGETS, ...overrides };
  if (table[s]) return table[s];
  for (const [key2, target] of Object.entries(table)) {
    if (s.endsWith(`.${key2}`) || s === key2) return target;
  }
  return "plain";
}

// src/html.ts
var ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  hellip: "\u2026",
  mdash: "\u2014",
  ndash: "\u2013",
  bull: "\u2022"
};
function decodeEntities(t) {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return _nullishCoalesce(ENTITIES[e.toLowerCase()], () => ( m));
  });
}
var BLOCK = /* @__PURE__ */ new Set(["p", "div", "section", "article", "header", "footer", "main", "aside", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "table", "tr", "hr"]);
var SKIP = /* @__PURE__ */ new Set(["script", "style", "head", "title", "template", "noscript"]);
function attr(attrs, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  return m ? decodeEntities(_nullishCoalesce(_nullishCoalesce(m[1], () => ( m[2])), () => ( m[3]))) : void 0;
}
function styleMarks(attrs) {
  const style = (_nullishCoalesce(attr(attrs, "style"), () => ( ""))).toLowerCase();
  const bold = /font-weight\s*:\s*(?:bold|[6-9]00)/.test(style);
  const italic = /font-style\s*:\s*italic/.test(style);
  return `${bold ? "**" : ""}${italic ? "*" : ""}`;
}
function htmlToMarkdown(html) {
  const out = [];
  let line = "";
  const lists = [];
  const inline = [];
  let skip = 0;
  let pre = 0;
  let blankPending = false;
  const flushLine = () => {
    const t = line.replace(/[ \t]+$/g, "");
    if (t.trim()) {
      if (blankPending && out.length) out.push("");
      out.push(t);
      blankPending = false;
    }
    line = "";
  };
  const blockBreak = () => {
    flushLine();
    if (lists.length === 0) blankPending = true;
  };
  const text = (raw) => {
    if (skip) return;
    let t = decodeEntities(raw);
    if (!pre) t = t.replace(/\s+/g, " ");
    if (!line.trim()) t = t.replace(/^ +/, "");
    line += t;
  };
  const open = (tag) => {
    const n = tag.name;
    if (SKIP.has(n)) {
      skip++;
      return;
    }
    if (skip) return;
    if (n === "br") {
      flushLine();
      return;
    }
    if (n === "ul" || n === "ol") {
      flushLine();
      if (lists.length === 0) blankPending = true;
      lists.push({ ordered: n === "ol", n: 0 });
      return;
    }
    if (n === "li") {
      flushLine();
      const l = _nullishCoalesce(lists[lists.length - 1], () => ( { ordered: false, n: 0 }));
      l.n++;
      if (lists.length === 0) lists.push(l);
      if (blankPending && out.length) out.push("");
      blankPending = false;
      line = `${"  ".repeat(Math.max(0, lists.length - 1))}${l.ordered ? `${l.n}.` : "-"} `;
      return;
    }
    if (n === "hr") {
      blockBreak();
      out.push("---");
      blankPending = true;
      return;
    }
    if (BLOCK.has(n)) {
      blockBreak();
      if (/^h[1-6]$/.test(n)) line = `${"#".repeat(Number(n[1]))} `;
      else if (n === "blockquote") line = "> ";
      else if (n === "pre") pre++;
      return;
    }
    const mark = n === "b" || n === "strong" ? "**" : n === "i" || n === "em" ? "*" : n === "code" && !pre ? "`" : n === "span" ? styleMarks(tag.attrs) : "";
    if (n === "a") {
      inline.push({ name: n, mark: "[", href: attr(tag.attrs, "href"), at: line.length });
      line += "[";
      return;
    }
    inline.push({ name: n, mark, at: line.length });
    line += mark;
  };
  const close = (name) => {
    if (SKIP.has(name)) {
      skip = Math.max(0, skip - 1);
      return;
    }
    if (skip) return;
    if (name === "ul" || name === "ol") {
      flushLine();
      lists.pop();
      if (lists.length === 0) blankPending = true;
      return;
    }
    if (name === "li") {
      flushLine();
      return;
    }
    if (BLOCK.has(name)) {
      if (name === "pre") pre = Math.max(0, pre - 1);
      blockBreak();
      return;
    }
    let k = inline.length - 1;
    while (k >= 0 && inline[k].name !== name) k--;
    if (k < 0) return;
    const [entry] = inline.splice(k, 1);
    const inner = line.slice(entry.at + entry.mark.length);
    if (entry.name === "a") {
      const label = inner.trim();
      const href = entry.href;
      line = line.slice(0, entry.at) + (href && /^(?:https?:|mailto:)/i.test(href) ? label === href ? href : `[${label}](${href})` : label) + (/\s$/.test(inner) ? " " : "");
      return;
    }
    if (!entry.mark) return;
    if (!inner.trim()) {
      line = line.slice(0, entry.at) + inner;
      return;
    }
    const lead = /^\s*/.exec(inner)[0];
    const trail = /\s*$/.exec(inner)[0];
    const marks = entry.mark;
    const closing = marks.split("").reverse().join("");
    line = `${line.slice(0, entry.at)}${lead}${marks}${inner.trim()}${closing}${trail}`;
  };
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      text(html.slice(i));
      break;
    }
    if (lt > i) text(html.slice(i, lt));
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      if (end !== -1) {
        i = end + 3;
        continue;
      }
    }
    const gt = html.indexOf(">", lt + 1);
    if (gt !== -1) {
      const m = /^<(\/?)([a-zA-Z][\w-]*)([\s\S]*)$/.exec(html.slice(lt, gt));
      if (m) {
        const name = m[2].toLowerCase();
        if (m[1]) close(name);
        else open({ name, attrs: _nullishCoalesce(m[3], () => ( "")) });
        i = gt + 1;
        continue;
      }
    }
    text("<");
    i = lt + 1;
  }
  flushLine();
  return out.join("\n").replace(/\*\*\*\*/g, "").replace(/\n{3,}/g, "\n\n").trim();
}
function escapeHtml(t) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
var SAFE_HREF = /^(?:https?:\/\/|mailto:)[^\s<>"'\u0000-\u001f]*$/i;
function linkAt(md, at) {
  if (md[at] !== "[") return null;
  const close = md.indexOf("](", at + 1);
  if (close < 0 || md.slice(at + 1, close).includes("]")) return null;
  let depth = 1;
  let k = close + 2;
  for (; k < md.length && depth > 0; k++) {
    const c = md[k];
    if (/\s/.test(c)) return null;
    if (c === "(") depth++;
    else if (c === ")") depth--;
  }
  if (depth !== 0) return null;
  return { label: md.slice(at + 1, close), href: md.slice(close + 2, k - 1), end: k };
}
function inlineHtml(md) {
  const out = [];
  let plain = "";
  const flush = () => {
    if (plain) out.push(emphasis(escapeHtml(plain)));
    plain = "";
  };
  let k = 0;
  while (k < md.length) {
    const link = linkAt(md, k);
    if (link) {
      flush();
      const label = emphasis(escapeHtml(link.label));
      out.push(SAFE_HREF.test(link.href) ? `<a href="${escapeHtml(link.href)}">${label}</a>` : label);
      k = link.end;
      continue;
    }
    const bare = /^https?:\/\/[^\s<>"\]]+/.exec(md.slice(k));
    if (bare && !/[\w/]$/.test(plain)) {
      flush();
      let end = bare[0].length;
      while (end > 0 && ".,;:!?)".includes(bare[0][end - 1])) end--;
      const url = bare[0].slice(0, end);
      out.push(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
      k += url.length;
      continue;
    }
    plain += md[k];
    k++;
  }
  flush();
  return out.join("");
}
function emphasis(t) {
  return t.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/(\*\*|__)(?=\S)(.+?\S)\1/g, "<strong>$2</strong>").replace(/(?<![\w*])([*_])(?=\S)(.+?\S)\1(?![\w*])/g, "<em>$2</em>");
}
var ITEM_MARKER_RE2 = /^([-*+•◦▪‣]|\d+[.)])[ \t]+/;
function markdownToHtml(md) {
  const html = [];
  const stack = [];
  let para = [];
  const flushPara = () => {
    if (para.length) html.push(`<p>${para.map(inlineHtml).join("<br>")}</p>`);
    para = [];
  };
  const closeLists = (to = 0) => {
    while (stack.length > to) html.push(`</li></${stack.pop().tag}>`);
  };
  for (const line of md.split("\n")) {
    const trimmed = line.trimStart();
    const item = ITEM_MARKER_RE2.exec(trimmed);
    if (item) {
      flushPara();
      const indent = line.length - trimmed.length;
      const tag = /\d/.test(item[1]) ? "ol" : "ul";
      while (stack.length && indent < stack[stack.length - 1].indent) html.push(`</li></${stack.pop().tag}>`);
      const top = stack[stack.length - 1];
      if (!top || indent > top.indent) {
        html.push(`<${tag}>`);
        stack.push({ tag, indent });
      } else if (top.tag !== tag) {
        html.push(`</li></${stack.pop().tag}><${tag}>`);
        stack.push({ tag, indent });
      } else html.push("</li>");
      html.push(`<li>${inlineHtml(trimmed.slice(item[0].length))}`);
      continue;
    }
    if (!line.trim()) {
      flushPara();
      closeLists();
      continue;
    }
    if (stack.length && /^\s+\S/.test(line)) {
      html.push(`<br>${inlineHtml(line.trim())}`);
      continue;
    }
    closeLists();
    const h = /^(#{1,6})\s+/.exec(line);
    if (h) {
      flushPara();
      html.push(`<h${h[1].length}>${inlineHtml(line.slice(h[0].length))}</h${h[1].length}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushPara();
      html.push(`<blockquote>${inlineHtml(line.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }
    para.push(line);
  }
  flushPara();
  closeLists();
  return html.join("").replace(/<li><\/li>/g, "");
}

// src/request.ts
function rewriteParts(req) {
  const tone = _optionalChain([req, 'access', _25 => _25.tone, 'optionalAccess', _26 => _26.trim, 'call', _27 => _27()]) || null;
  if (req.action === "structure") return { wording: null, tone: null, layout: "lay-out" };
  return { wording: req.action, tone, layout: req.layout === "lay-out" || req.layout === "auto" ? req.layout : "keep" };
}
function composeRewriteRequest(choice) {
  const tone = _optionalChain([choice, 'access', _28 => _28.tone, 'optionalAccess', _29 => _29.trim, 'call', _30 => _30()]) || void 0;
  const layout = _nullishCoalesce(choice.layout, () => ( "keep"));
  const action = _nullishCoalesce(choice.action, () => ( (tone ? "tone" : layout === "lay-out" ? "structure" : null)));
  if (!action) return null;
  return {
    text: choice.text,
    action,
    ...choice.html ? { html: choice.html } : {},
    ...tone ? { tone } : {},
    ...layout !== "keep" && action !== "structure" ? { layout } : {},
    ...choice.format ? { format: choice.format } : {},
    ...choice.surface ? { surface: choice.surface } : {},
    ...choice.targetLanguage ? { targetLanguage: choice.targetLanguage } : {},
    ...choice.voice ? { voice: choice.voice } : {},
    ...choice.destination ? { destination: choice.destination } : {},
    ..._optionalChain([choice, 'access', _31 => _31.previous, 'optionalAccess', _32 => _32.length]) ? { previous: choice.previous } : {},
    ..._optionalChain([choice, 'access', _33 => _33.context, 'optionalAccess', _34 => _34.trim, 'call', _35 => _35()]) ? { context: choice.context } : {},
    ..._optionalChain([choice, 'access', _36 => _36.direction, 'optionalAccess', _37 => _37.trim, 'call', _38 => _38()]) ? { direction: choice.direction.trim() } : {}
  };
}
var MAX_TEXT = 1e5;
var MAX_DIRECTION = 2e3;
var MAX_FACTS = 6e3;
var str2 = (v, max = 200) => typeof v === "string" && v.trim() && v.length <= max ? v : void 0;
function parseRewriteApiRequest(body) {
  const b = _nullishCoalesce(body, () => ( {}));
  const text = typeof b.text === "string" && b.text.length <= MAX_TEXT ? b.text : void 0;
  const html = typeof b.html === "string" && b.html.length <= MAX_TEXT * 4 ? b.html : void 0;
  if (!_optionalChain([text, 'optionalAccess', _39 => _39.trim, 'call', _40 => _40()]) && !_optionalChain([html, 'optionalAccess', _41 => _41.trim, 'call', _42 => _42()])) return { error: "Send the text to rewrite." };
  const action = b.action;
  if (!REWRITE_ACTIONS.includes(action)) return { error: "That rewrite is not known." };
  const previous = Array.isArray(b.previous) && b.previous.every((p) => typeof p === "string") ? b.previous : void 0;
  const tone = str2(b.tone);
  const targetLanguage = str2(b.targetLanguage);
  const voice = str2(b.voice);
  const destination = str2(b.destination);
  const surface = str2(b.surface, 500);
  const context = typeof b.context === "string" && b.context.trim() && b.context.length <= MAX_TEXT ? b.context : void 0;
  const direction = _optionalChain([str2, 'call', _43 => _43(b.direction, MAX_DIRECTION), 'optionalAccess', _44 => _44.trim, 'call', _45 => _45()]);
  const facts = str2(b.facts, MAX_FACTS);
  return {
    request: {
      text: _nullishCoalesce(text, () => ( "")),
      action,
      options: b.options === 3 ? 3 : 1,
      ...html ? { html } : {},
      ...tone ? { tone } : {},
      ...b.layout === "lay-out" || b.layout === "auto" || b.layout === "keep" ? { layout: b.layout } : {},
      ...b.format === "markdown" || b.format === "plain" ? { format: b.format } : {},
      ...targetLanguage ? { targetLanguage } : {},
      ...voice ? { voice } : {},
      ...destination ? { destination } : {},
      ...surface ? { surface } : {},
      ..._optionalChain([previous, 'optionalAccess', _46 => _46.length]) ? { previous } : {},
      ...context ? { context } : {},
      ...direction ? { direction } : {},
      ...direction && facts ? { facts } : {}
    }
  };
}
function requestMarkdown(req) {
  if (_optionalChain([req, 'access', _47 => _47.html, 'optionalAccess', _48 => _48.trim, 'call', _49 => _49()])) {
    const md = htmlToMarkdown(req.html);
    if (md.trim()) return md;
  }
  return req.text;
}
function toRewriteRequest(req) {
  const parts = rewriteParts(req);
  return {
    text: requestMarkdown(req),
    action: req.action,
    ...req.tone ? { tone: req.tone } : {},
    ...parts.layout !== "keep" && req.action !== "structure" ? { layout: parts.layout } : {},
    ...parts.layout !== "keep" ? { format: _nullishCoalesce(req.format, () => ( formatTargetFor(req.surface))) } : {},
    ...req.targetLanguage ? { targetLanguage: req.targetLanguage } : {},
    ...req.voice ? { voice: req.voice } : {},
    ...req.destination ? { destination: req.destination } : {},
    ..._optionalChain([req, 'access', _50 => _50.previous, 'optionalAccess', _51 => _51.length]) ? { previous: req.previous } : {},
    ...req.context ? { context: req.context } : {},
    ..._optionalChain([req, 'access', _52 => _52.direction, 'optionalAccess', _53 => _53.trim, 'call', _54 => _54()]) ? { direction: req.direction.trim() } : {},
    ..._optionalChain([req, 'access', _55 => _55.direction, 'optionalAccess', _56 => _56.trim, 'call', _57 => _57()]) && _optionalChain([req, 'access', _58 => _58.facts, 'optionalAccess', _59 => _59.trim, 'call', _60 => _60()]) ? { facts: req.facts.trim() } : {}
  };
}

// src/engine/score.ts
var WEIGHT = SEVERITY_RANK;
function scoreText(text, issues) {
  const words4 = tokenizeWords(text).length;
  if (words4 === 0) return 100;
  const penalty = issues.reduce((sum, i) => sum + WEIGHT[i.severity], 0);
  const raw = 100 - Math.round(penalty / Math.max(words4, 12) * 100);
  return Math.max(0, Math.min(100, raw));
}

// src/review.ts
var YOU_RE = /\b(?:you|your|yours|yourself|yourselves)\b/gi;
var WE_CI_RE = /\b(?:we|us|our|ours|ourselves|me|my|mine|myself)\b/gi;
function youWeRatio(text) {
  if (detectLanguage(text) === null) return null;
  const words4 = _nullishCoalesce(_optionalChain([text, 'access', _61 => _61.match, 'call', _62 => _62(/\p{L}+/gu), 'optionalAccess', _63 => _63.length]), () => ( 0));
  const you = _nullishCoalesce(_optionalChain([text, 'access', _64 => _64.match, 'call', _65 => _65(YOU_RE), 'optionalAccess', _66 => _66.length]), () => ( 0));
  if (you === 0 || words4 < 40) return null;
  const capitalI = (_nullishCoalesce(text.match(/\bI\b/g), () => ( []))).length;
  const we = (_nullishCoalesce(_optionalChain([text, 'access', _67 => _67.match, 'call', _68 => _68(WE_CI_RE), 'optionalAccess', _69 => _69.length]), () => ( 0))) + capitalI;
  const target = STANDARD_LIMITS.youToWe;
  const ratio = we === 0 ? null : you / we;
  return { you, we, ratio, target, meetsTarget: ratio === null || ratio >= target };
}
var SO_WHAT_SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          paragraph: { type: "number" },
          claim: { type: "string" },
          why: { type: "string" },
          rewrite: { type: ["string", "null"] }
        },
        required: ["paragraph", "claim", "why", "rewrite"]
      }
    }
  },
  required: ["findings"]
};
var SO_WHAT_TASK = 'Task: a "So what?" review. For each numbered paragraph, find claims or features that do not say what the reader gets. For each, ask "so what does the reader get?" up to three times. Return the claim quoted exactly as written, one short line on why it misses the reader, and the paragraph rewritten benefit first. The rewrite may use only facts already in the text; when the benefit would need a fact the text lacks, set rewrite to null and say in "why" what to add (for example "add how much time this saves"). Skip paragraphs that already lead with the benefit. Return at most one finding per paragraph.';
function proseParagraphs(text) {
  const out = [];
  let index = 0;
  for (const b of markdownBlocks(text)) {
    if (b.kind !== "paragraph") continue;
    if ((_nullishCoalesce(_optionalChain([b, 'access', _70 => _70.raw, 'access', _71 => _71.match, 'call', _72 => _72(/\p{L}+/gu), 'optionalAccess', _73 => _73.length]), () => ( 0))) < 8) continue;
    out.push({ index: ++index, text: b.raw, start: b.start, end: b.start + b.raw.length });
  }
  return out;
}
function buildSoWhatPrompt(paragraphs2) {
  const body = paragraphs2.map((p) => `[${p.index}]
${p.text}`).join("\n\n");
  return { prompt: `${WRITING_STANDARD}

${SO_WHAT_TASK}

Paragraphs:
${body}`, schema: SO_WHAT_SCHEMA };
}
function parseSoWhat(answer, paragraphs2) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const f of _nullishCoalesce(answer.findings, () => ( []))) {
    const p = paragraphs2.find((x) => x.index === f.paragraph);
    if (!p || seen.has(p.index) || typeof f.claim !== "string" || typeof f.why !== "string") continue;
    const claim = f.claim.trim();
    const at = claim ? p.text.indexOf(claim) : -1;
    if (at < 0) continue;
    const rewrite = typeof f.rewrite === "string" && f.rewrite.trim() && f.rewrite.trim() !== p.text.trim() ? f.rewrite.trim() : null;
    seen.add(p.index);
    out.push({
      span: [p.start + at, p.start + at + claim.length],
      claim,
      why: f.why.trim(),
      rewrite,
      paragraphSpan: [p.start, p.end]
    });
  }
  return out;
}
async function soWhatReview(text, client) {
  if (detectLanguage(text) === null) return [];
  const paragraphs2 = proseParagraphs(text);
  if (paragraphs2.length === 0) return [];
  const { prompt, schema } = buildSoWhatPrompt(paragraphs2);
  try {
    const answer = await client.json(prompt, schema, { maxTokens: 300 * paragraphs2.length + 200 });
    return parseSoWhat(answer, paragraphs2);
  } catch (e4) {
    return [];
  }
}
var WALL_OF_TEXT_WORDS = 90;
var ITEM = "[^,.;:!?\\n]{1,40}";
var INLINE_LIST_RE = new RegExp(
  `(?:^|[:;]\\s*|\\b(?:including|like|such as)\\s+)((?:${ITEM},\\s+)+${ITEM}?\\s+(?:and|or)\\s+${ITEM}|(?:${ITEM},\\s+){2,}${ITEM})`,
  "gi"
);
var CLAUSE_START = /^(?:with|without|in|on|at|by|for|from|to|of|into|onto|over|under|after|before|then|so|but|because|which|that|who|where|when|while|as|if|though|although|unless|until)\b/i;
function inlineListItems(sentence) {
  let best = 0;
  for (const m of sentence.matchAll(INLINE_LIST_RE)) {
    const items = m[1].split(/,\s+(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map((x) => x.trim()).filter(Boolean);
    if (items.length < 3 || !items.every((x) => x.split(/\s+/).length <= 5)) continue;
    if (items.slice(1).some((x) => CLAUSE_START.test(x))) continue;
    best = Math.max(best, items.length);
  }
  return best;
}
function wallOfText(text) {
  if (detectLanguage(text) === null) return [];
  const out = [];
  for (const p of proseParagraphs(text)) {
    let at = p.start;
    const lines = p.text.split("\n");
    const parts = lines.length >= 3 ? lines.map((l) => ({ text: l, start: (at += l.length + 1) - l.length - 1 })) : [{ text: p.text, start: p.start }];
    for (const part of parts) {
      const span = [part.start, part.start + part.text.length];
      const words4 = _nullishCoalesce(_optionalChain([part, 'access', _74 => _74.text, 'access', _75 => _75.match, 'call', _76 => _76(/\p{L}+/gu), 'optionalAccess', _77 => _77.length]), () => ( 0));
      if (words4 > WALL_OF_TEXT_WORDS) {
        out.push({ span, reason: "long-paragraph", words: words4, suggest: "structure" });
        continue;
      }
      const items = Math.max(0, ...part.text.split(/(?<=[.!?])\s+/).map(inlineListItems));
      if (items >= 3) out.push({ span, reason: "inline-list", words: words4, items, suggest: "structure" });
    }
  }
  return out;
}
function isCleanReview(review) {
  const { issues, signals } = review;
  return issues.length === 0 && signals.wallOfText.length === 0 && (_nullishCoalesce(_optionalChain([signals, 'access', _78 => _78.soWhat, 'optionalAccess', _79 => _79.length]), () => ( 0))) === 0 && (_nullishCoalesce(_optionalChain([signals, 'access', _80 => _80.youWe, 'optionalAccess', _81 => _81.meetsTarget]), () => ( true)));
}
function scoreReview(text, issues, signals) {
  const signalCount = signals.wallOfText.length + (_nullishCoalesce(_optionalChain([signals, 'access', _82 => _82.soWhat, 'optionalAccess', _83 => _83.length]), () => ( 0))) + (signals.youWe && !signals.youWe.meetsTarget ? 1 : 0);
  const asIssues = Array.from({ length: signalCount }, () => ({
    span: [0, 0],
    category: "clarity",
    severity: "suggestion",
    message: "",
    replacements: [],
    source: "rules"
  }));
  const score = scoreText(text, [...issues, ...asIssues]);
  return isCleanReview({ issues, signals }) ? score : Math.min(99, score);
}
function needsLayout(text) {
  if (wallOfText(text).length) return true;
  return proseParagraphs(text).some((p) => p.text.split(/(?<=[.!?])\s+/).filter((x) => /\p{L}/u.test(x)).length > 4);
}
var rec = (v) => typeof v === "object" && v !== null ? v : {};
function spanIn(raw, length) {
  if (!Array.isArray(raw) || raw.length !== 2) return null;
  const [s, e] = raw;
  return Number.isInteger(s) && Number.isInteger(e) && s >= 0 && e > s && e <= length ? [s, e] : null;
}
function parseReviewSignals(raw, length) {
  const r = rec(raw);
  const yw = rec(r.youWe);
  let youWe = null;
  if (typeof yw.you === "number" && typeof yw.we === "number") {
    const target = typeof yw.target === "number" ? yw.target : STANDARD_LIMITS.youToWe;
    const ratio = yw.we === 0 ? null : yw.you / yw.we;
    youWe = { you: yw.you, we: yw.we, ratio, target, meetsTarget: ratio === null || ratio >= target };
  }
  const list = (v, read) => Array.isArray(v) ? v.map(read).filter((x) => x !== null) : [];
  const wallOfText2 = list(r.wallOfText, (x) => {
    const w = rec(x);
    const span = spanIn(w.span, length);
    if (!span || w.reason !== "long-paragraph" && w.reason !== "inline-list" || typeof w.words !== "number") return null;
    return { span, reason: w.reason, words: w.words, ...typeof w.items === "number" ? { items: w.items } : {}, suggest: "structure" };
  });
  const out = { youWe, wallOfText: wallOfText2 };
  if (Array.isArray(r.soWhat)) {
    out.soWhat = list(r.soWhat, (x) => {
      const f = rec(x);
      const span = spanIn(f.span, length);
      const paragraphSpan = _nullishCoalesce(spanIn(f.paragraphSpan, length), () => ( span));
      if (!span || !paragraphSpan || typeof f.claim !== "string" || typeof f.why !== "string") return null;
      return { span, claim: f.claim, why: f.why, rewrite: typeof f.rewrite === "string" && f.rewrite.trim() ? f.rewrite : null, paragraphSpan };
    });
  }
  return out;
}
var NO_SIGNALS = { youWe: null, wallOfText: [] };
function mergeReview(desktop, local, text) {
  const kept = [];
  for (const issue3 of [..._nullishCoalesce(_optionalChain([desktop, 'optionalAccess', _84 => _84.issues]), () => ( [])), ...local]) {
    if (!kept.some((k) => issue3.span[0] < k.span[1] && k.span[0] < issue3.span[1])) kept.push(issue3);
  }
  kept.sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1]);
  const signals = _nullishCoalesce(_optionalChain([desktop, 'optionalAccess', _85 => _85.signals]), () => ( NO_SIGNALS));
  const ours = scoreReview(text, kept, signals);
  const score = typeof _optionalChain([desktop, 'optionalAccess', _86 => _86.score]) === "number" ? Math.min(desktop.score, ours) : ours;
  return { issues: kept, signals, score: Math.round(score), clean: isCleanReview({ issues: kept, signals }) };
}

// src/engine/auxiliaries.ts
var AUXILIARIES = "has|have|had|will|would|shall";
var NOT_A_VERB = /* @__PURE__ */ new Set(["not", "never", "the", "and", "any", "all", "been", "its", "our", "your", "their", "this", "that", "some", "one", "two"]);
var KEEPS_TENSE = /* @__PURE__ */ new Set(["improve", "simplify", "shorten", "fix-grammar"]);
function keepsTense(action) {
  return KEEPS_TENSE.has(action);
}
var count = (text, re) => _nullishCoalesce(_optionalChain([text, 'access', _87 => _87.match, 'call', _88 => _88(re), 'optionalAccess', _89 => _89.length]), () => ( 0));
function restoreAuxiliaries(source2, output) {
  const restored = [];
  let text = output;
  const pairs = /* @__PURE__ */ new Map();
  for (const m of source2.matchAll(new RegExp(`\\b(${AUXILIARIES})\\s+([a-z]{3,})\\b`, "gi"))) {
    const verb = m[2].toLowerCase();
    if (!NOT_A_VERB.has(verb)) pairs.set(`${m[1].toLowerCase()} ${verb}`, { aux: m[1].toLowerCase(), verb });
  }
  for (const { aux, verb } of pairs.values()) {
    const pairRe = new RegExp(`\\b${aux}\\s+${verb}\\b`, "gi");
    const verbRe = new RegExp(`\\b${verb}\\b`, "gi");
    const inSource = count(source2, pairRe);
    if (count(source2, verbRe) !== inSource) continue;
    const lost = inSource - count(text, pairRe);
    if (lost <= 0 || count(text, verbRe) - count(text, pairRe) !== lost) continue;
    const behindAux = new RegExp(`\\b(?:${AUXILIARIES})\\s+(?:(?:\\w+ly|already|just|not|never|also|since)\\s+)?$`, "i");
    text = text.replace(verbRe, (word, offset, whole) => {
      if (behindAux.test(whole.slice(0, offset))) return word;
      restored.push(`${aux} ${verb}`);
      return `${aux} ${word}`;
    });
  }
  return { text, restored };
}

// src/model-output.ts
var THINK_OPENS = ["<think>", "<ifm|think>"];
var THINK_CLOSE = /<\/(?:ifm\|)?think>/i;
function insideThinking(streamed) {
  const head = streamed.trimStart().toLowerCase();
  if (THINK_OPENS.some((open) => head.startsWith(open))) return !THINK_CLOSE.test(streamed);
  return THINK_OPENS.some((open) => open.startsWith(head));
}
function stripThinking(raw) {
  return raw.replace(/^\s*<(?:ifm\|)?think>[\s\S]*?(?:<\/(?:ifm\|)?think>\s*|$)/i, "");
}
var PREAMBLE_ACK = /^(?:sure|certainly|of course|okay|ok|absolutely|got it)[,.!]?/i;
var PREAMBLE_INTRO = /^(?:here(?:'s| is| are)|below (?:is|are))\b[^\n:]*:/i;
var PREAMBLE_LABEL_MOD = /^(?:rewritten|revised|improved|laid[- ]out|new|updated)\b/i;
var PREAMBLE_LABEL_NOUN = /^(?:text|version|sentences?|paragraphs?)[ \t]*:/i;
function skipWsWithNewline(s, pos) {
  let lastNl = -1;
  let i = pos;
  while (i < s.length && /\s/.test(s[i])) {
    if (s[i] === "\n") lastNl = i;
    i++;
  }
  return lastNl === -1 ? null : lastNl + 1;
}
function stripPreamble(raw) {
  const s = raw.trimStart();
  let pos = 0;
  const ack = PREAMBLE_ACK.exec(s);
  if (ack) {
    pos = ack[0].length;
    while (pos < s.length && /\s/.test(s[pos])) pos++;
  }
  const intro = PREAMBLE_INTRO.exec(s.slice(pos));
  if (intro) {
    const after = skipWsWithNewline(s, pos + intro[0].length);
    if (after !== null) pos = after;
  }
  let labelPos = pos;
  const mod = PREAMBLE_LABEL_MOD.exec(s.slice(labelPos));
  if (mod) {
    labelPos += mod[0].length;
    while (labelPos < s.length && /\s/.test(s[labelPos])) labelPos++;
  }
  const noun = PREAMBLE_LABEL_NOUN.exec(s.slice(labelPos));
  if (noun) {
    const after = skipWsWithNewline(s, labelPos + noun[0].length);
    if (after !== null) pos = after;
  }
  if (pos === 0) return raw;
  const matched = s.slice(0, pos);
  if (!/[:\n]/.test(matched)) return raw;
  const rest = s.slice(pos);
  return rest.trim() ? rest : raw;
}
function withoutThinking(onToken) {
  let streamed = "";
  let shown = 0;
  return (token) => {
    streamed += token;
    if (insideThinking(streamed)) return;
    const visible = stripThinking(streamed);
    if (visible.length > shown) onToken(visible.slice(shown));
    shown = visible.length;
  };
}
function classifyVersion(source2, version, previous = []) {
  const v = version.trim();
  if (!v) return "empty";
  if (v === source2.trim()) return "unchanged";
  if (previous.some((p) => p.trim() === v)) return "repeat";
  return "fresh";
}

// src/engine/asks.ts
var STOP = new Set(
  "about above after again also below could does done each from have here into just know like make more most much need only other over please provide same send share should some such than that their them then there these they this those very want what when where which while will with would your youre youd additional details detail etc".split(" ")
);
function stems(text) {
  return (_nullishCoalesce(text.toLowerCase().replace(/['’]/g, "").match(/[a-z]{4,}/g), () => ( []))).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 5));
}
var BULLET = /^(?:[-*•]|\d+[.)])\s+/;
var INLINE_DASH = /\s-\s*|-\s+/;
function stripParentheticals(text) {
  let out = "";
  let pos = 0;
  while (pos < text.length) {
    const open = text.indexOf("(", pos);
    if (open === -1) {
      out += text.slice(pos);
      break;
    }
    const close = text.indexOf(")", open + 1);
    if (close === -1) {
      out += text.slice(pos);
      break;
    }
    out += text.slice(pos, open) + " ";
    pos = close + 1;
  }
  return out;
}
function draftAsks(draft) {
  const asks = [];
  for (const line of stripParentheticals(draft).split("\n")) {
    const trimmed = line.trimStart();
    const bullet = BULLET.exec(trimmed);
    if (bullet) {
      const rest = trimmed.slice(bullet[0].length).trim();
      if (rest) asks.push(rest);
      continue;
    }
    const parts = line.split(INLINE_DASH);
    if (parts.length >= 3) asks.push(...parts.slice(1).map((p) => p.trim()));
  }
  const real = asks.filter((a) => stems(a).length > 0);
  return real.length >= 2 ? real : [];
}
function missingAsks(draft, version) {
  const have = new Set(stems(version));
  return draftAsks(draft).filter((ask) => !stems(ask).some((s) => have.has(s)));
}

// src/engine/rewrite.ts
var ACTION_INSTRUCTION = {
  improve: 'Improve this with the minimum effective edit: fix errors and tighten the wording, sentence by sentence. Cut only filler. Keep every verb in its tense and form, with its helper word ("will receive", "has shipped": never "shipped"), and every idiom ("on track", "held to") as written. Keep it the same length or shorter',
  tone: "Rewrite this in the requested tone",
  shorten: "Make this shorter and tighter without losing the point. Cut filler and repetition, never the greeting, the thanks, a question or an ask",
  expand: "Expand this with a little more detail, same voice",
  simplify: "Rewrite this in plain, simple language, sentence by sentence, keeping each sentence's meaning. Keep who does what for whom, every fact and the thanks. Add no blame, debt or duty the text does not have",
  "fix-grammar": "Fix grammar, spelling, and punctuation only. Do not change the meaning or style",
  translate: "Translate this",
  persuasive: "Rewrite this to persuade the reader, benefit first. Keep it within about 15% of the original length",
  structure: "Lay this out"
};
var DIRECTED_INSTRUCTION = "Write the finished version of this draft so it does what the writer wants (below). The direction is their goal in their own shorthand: never copy its wording into the text. Keep every fact, name and promise in the draft and add nothing untrue. Ask each question so the reader knows what to send, with a short example where it helps. Use a short list when there are three or more items. Open with a greeting and close with a sign-off line (Best, Thanks) and the name from the draft or the writer's voice; with no name known, end at the sign-off word. Never write a placeholder like [Name]. Keep it as short as the direction allows";
var REPLY_INSTRUCTION = ". It answers the message below: if that message says someone introduced its sender, thank that person by the name it gives; use its specifics (products, platforms, dates) in the questions; and answer what it asked for (a call, a time, a file), saying what happens next and when";
var PLACEHOLDER_LINE = /^[ \t]*\[[^\]\n]{1,40}\][ \t]*$/gm;
function withoutPlaceholders(text) {
  return text.replace(PLACEHOLDER_LINE, "").replace(/\n{3,}/g, "\n\n").trimEnd();
}
function toneClause(s) {
  const bits = [`tone: ${s.defaultTone}`, `formality: ${s.formality}`, `audience: ${s.audience}`];
  if (s.domain !== "general") bits.push(`context: ${s.domain}`);
  if (s.customToneNote) bits.push(`extra: ${s.customToneNote}`);
  return bits.join(", ");
}
var NO_AI_TELLS = WRITING_STANDARD;
function buildRewritePrompt(req, settings, styleContext = "") {
  const parts = rewriteParts(req);
  if (!parts.wording) return buildLayoutPrompt(req.text, req.format);
  const out = [];
  if (parts.wording !== "translate") out.push(WRITING_STANDARD);
  if (parts.wording === "persuasive" || /^persuasive$/i.test(_nullishCoalesce(parts.tone, () => ( "")))) out.push(PERSUASIVE_STANDARD);
  const direction = _optionalChain([req, 'access', _90 => _90.direction, 'optionalAccess', _91 => _91.trim, 'call', _92 => _92()]);
  if (!direction) out.push(KEEP_SHAPE);
  if (styleContext.trim()) {
    out.push(
      `The writer's voice and context (match it, do not quote it):
${styleContext.trim()}`
    );
  }
  let instr = direction ? DIRECTED_INSTRUCTION : ACTION_INSTRUCTION[parts.wording];
  if (parts.wording === "tone") {
    instr += parts.tone ? ` (tone: ${parts.tone}, formality: ${settings.formality}, audience: ${settings.audience})` : ` (${toneClause(settings)})`;
  } else if (parts.tone && !direction) {
    instr += `. Write it in a ${parts.tone} tone`;
  }
  if (parts.wording === "translate")
    instr += ` to ${_nullishCoalesce(_nullishCoalesce(req.targetLanguage, () => ( settings.translateTo)), () => ( "English"))}`;
  if (req.voice) out.push(`Write in the voice of ${req.voice}. Emulate the craft, not a caricature.`);
  if (req.destination) out.push(channelGuidance(req.destination));
  if (direction) {
    out.push(`${instr}${_optionalChain([req, 'access', _93 => _93.context, 'optionalAccess', _94 => _94.trim, 'call', _95 => _95()]) ? REPLY_INSTRUCTION : ""}.`);
    if (_optionalChain([req, 'access', _96 => _96.context, 'optionalAccess', _97 => _97.trim, 'call', _98 => _98()]))
      out.push(`The message this answers, or the text around it (read only: use it, never repeat it):
${req.context.trim()}`);
    if (_optionalChain([req, 'access', _99 => _99.facts, 'optionalAccess', _100 => _100.trim, 'call', _101 => _101()]))
      out.push(`What the writer's own records say (read only: use what helps, never say where it came from):
${req.facts.trim()}`);
    out.push(`The writer's draft:
${req.text}`);
    let goal = `The writer's goal, in their own shorthand (do what it means, never quote it): ${direction}`;
    if (parts.tone) goal += `
Write it in a ${parts.tone} tone.`;
    if (parts.wording === "translate") goal += `
Write it in ${_nullishCoalesce(_nullishCoalesce(req.targetLanguage, () => ( settings.translateTo)), () => ( "English"))}.`;
    out.push(`${goal}

Return only the finished text, no preamble, no quotes.`);
  } else {
    out.push(
      `${instr}. Return only the rewritten text, no preamble, no quotes.

Text:
${req.text}`
    );
    if (_optionalChain([req, 'access', _102 => _102.context, 'optionalAccess', _103 => _103.trim, 'call', _104 => _104()]))
      out.push(`The text around it, so your version fits (read only: do not rewrite, repeat or return it):
${req.context.trim()}`);
  }
  if (_optionalChain([req, 'access', _105 => _105.previous, 'optionalAccess', _106 => _106.length])) out.push(previousBlock(req.previous));
  return out.join("\n\n");
}
function buildLayoutPrompt(text, format = "plain") {
  return `${STRUCTURE_STANDARD}

${STRUCTURE_FORMAT[format]}

${ACTION_INSTRUCTION.structure}. Return only the laid-out text, no preamble, no quotes.

Text:
${text}`;
}
function previousBlock(previous) {
  return "Versions already shown (do not repeat them; write a different one under the same rules):\n" + previous.map((p, k) => `[${k + 1}]
${p.trim()}`).join("\n\n");
}
var CHANNEL_GUIDANCE = {
  "Landing page": "For a landing page: lead with the outcome for the reader, scannable, one clear idea per line, a strong benefit-first headline feel.",
  Email: "For an email: a clear subject-worthy first line, short paragraphs, one ask, conversational but tight.",
  WhatsApp: "For WhatsApp: very short, casual, plain, a line or two, no formal sign-off.",
  "Twitter/X": "For Twitter/X: under 280 characters, punchy, no hashtags unless essential, one idea.",
  LinkedIn: "For LinkedIn: professional but human, a hook first line, short paragraphs, no buzzword salad.",
  SMS: "For an SMS: one or two short sentences, plain and direct.",
  Slack: "For Slack: brief, direct, informal, no salutations."
};
function channelGuidance(destination) {
  return _nullishCoalesce(CHANNEL_GUIDANCE[destination], () => ( `Tailor this for ${destination}: match its usual length, format, and register.`));
}
function buildCompanionPrompt(userPrompt, selection = "", styleContext = "") {
  const parts = [
    WRITING_STANDARD,
    "You are the writer's companion. Be brief and concrete. Help them say their point better."
  ];
  if (styleContext.trim())
    parts.push(`What you know about the writer and their work:
${styleContext.trim()}`);
  if (selection.trim()) parts.push(`The text they are working on:
${selection.trim()}`);
  parts.push(userPrompt.trim());
  return parts.join("\n\n");
}
var PROOFREAD_SCHEMA = {
  type: "object",
  properties: {
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          start: { type: "number" },
          end: { type: "number" },
          category: { type: "string" },
          message: { type: "string" },
          replacement: { type: "string" }
        },
        required: ["start", "end", "message"]
      }
    }
  },
  required: ["issues"]
};
var LLM_CATEGORIES = /* @__PURE__ */ new Set([
  "spelling",
  "grammar",
  "punctuation",
  "style",
  "clarity",
  "tone",
  "word-choice"
]);
var LlmProofreader = class {
  constructor(client) {
    this.client = client;
  }
  async check(text) {
    const prompt = "Find grammar, clarity, and word-choice problems in the text. Return character offsets (start, end) into the exact text given, a short message, and a replacement when you have one.\n\nText:\n" + text;
    const res = await this.client.json(prompt, PROOFREAD_SCHEMA, {
      maxTokens: 1024
    });
    const out = [];
    for (const r of _nullishCoalesce(res.issues, () => ( []))) {
      if (!Number.isFinite(r.start) || !Number.isFinite(r.end) || r.end <= r.start) continue;
      if (r.start < 0 || r.end > text.length) continue;
      const category = LLM_CATEGORIES.has(r.category) ? r.category : "grammar";
      out.push({
        span: [r.start, r.end],
        category,
        severity: defaultSeverityFor(category),
        message: r.message,
        replacements: r.replacement ? [r.replacement] : [],
        source: "llm"
      });
    }
    return out;
  }
};
var LlmRewriter = class {
  constructor(client) {
    this.client = client;
  }
  /** One version, streamed, keeping the Markdown block shape (see rewriteKeepingShape). */
  rewrite(req, settings, styleContext, onToken, onReset = () => {
  }) {
    return rewriteKeepingShape(this.client, req, settings, styleContext, onToken, onReset);
  }
};
function unwrap(out) {
  const t = stripPreamble(out).trim();
  const fence = /^```(?:markdown|md)?\n([\s\S]*?)\n```$/.exec(t);
  if (fence) return fence[1];
  const quoted = /^["“]([\s\S]*)["”]$/.exec(t);
  return quoted && !/["“”]/.test(quoted[1]) ? quoted[1] : t;
}
async function rewriteKeepingShape(client, req, settings, styleContext, onToken, onReset = () => {
}) {
  const parts = rewriteParts(req);
  if (!parts.wording) return layOut(client, req.text, req.format, onToken, onReset);
  const worded = await rewordKeepingShape(client, req, settings, styleContext, onToken, onReset);
  if (parts.layout === "keep" || !needsLayout(worded)) return worded;
  onReset(["laying out the rewrite"]);
  return layOut(client, worded, req.format, onToken, onReset);
}
async function rewordKeepingShape(client, req, settings, styleContext, onToken, onReset) {
  const prompt = buildRewritePrompt(req, settings, styleContext);
  if (_optionalChain([req, 'access', _107 => _107.direction, 'optionalAccess', _108 => _108.trim, 'call', _109 => _109()])) {
    const maxTokens2 = Math.max(700, req.text.length * 4);
    const out = unwrap(await client.stream(prompt, onToken, { maxTokens: maxTokens2 }));
    const clean = withoutPlaceholders(out);
    const missing = missingAsks(req.text, clean);
    if (missing.length) {
      onReset([`kept ${missing.length === 1 ? "an ask" : "the asks"} it left out`]);
      const again = `${prompt}

A first version left out ${missing.length === 1 ? "this ask" : "these asks"} from the draft: ${missing.map((m) => `"${m}"`).join(", ")}. Write the whole text again with every ask in it.`;
      const raw = unwrap(await client.stream(again, onToken, { maxTokens: maxTokens2 }));
      const redo = withoutPlaceholders(raw);
      if (!redo) {
        onToken(clean);
        return clean;
      }
      if (redo !== raw) onToken(redo);
      return redo;
    }
    if (clean !== out) {
      onReset(["removed a placeholder"]);
      onToken(clean);
    }
    return clean;
  }
  const maxTokens = Math.max(256, req.text.length);
  const streamed = unwrap(await client.stream(prompt, onToken, { maxTokens }));
  const shapeOpts = { labels: req.action !== "translate" };
  const local = undoAddedStructure(req.text, streamed);
  const tense = keepsTense(req.action) ? restoreAuxiliaries(req.text, local.text) : { text: local.text, restored: [] };
  const first = tense.text;
  const check = compareShape(req.text, first, shapeOpts);
  if (check.same) {
    const fixed = [...local.undone, ...tense.restored.map((p) => `restored "${p}"`)];
    if (fixed.length) {
      onReset(fixed);
      onToken(first);
    }
    return first;
  }
  onReset(check.differences);
  const strict = `${prompt}

Your last answer changed the structure (${check.differences.join("; ")}). Answer again with exactly the same list items, labels and links as the text.`;
  const secondRaw = undoAddedStructure(req.text, unwrap(await client.stream(strict, onToken, { maxTokens }))).text;
  const second = keepsTense(req.action) ? restoreAuxiliaries(req.text, secondRaw).text : secondRaw;
  const secondCheck = compareShape(req.text, second, shapeOpts);
  if (secondCheck.same) return second;
  onReset(secondCheck.differences);
  const piece = async (text) => {
    if (!/\p{L}{2}/u.test(text)) return text;
    const out = unwrap(await client.stream(buildRewritePrompt({ ...req, text, previous: void 0, context: void 0, layout: "keep" }, settings, styleContext), () => {
    }, { maxTokens: Math.max(128, text.length * 2) }));
    return out.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").replace(/\s*\n\s*\n\s*/g, " ").trim() || text;
  };
  const blocks = markdownBlocks(req.text);
  const replaced = /* @__PURE__ */ new Map();
  for (const [k, b] of blocks.entries()) {
    if (b.kind === "list") {
      const bodies = [];
      for (const it of _nullishCoalesce(b.items, () => ( []))) bodies.push(await piece(it.body));
      replaced.set(k, rebuildList(b, bodies));
    } else if (b.kind === "paragraph") {
      replaced.set(k, await piece(b.raw));
    }
  }
  const assembled = replaceBlocks(req.text, blocks, replaced);
  const final = compareShape(req.text, assembled, shapeOpts).same ? assembled : req.text;
  onToken(final);
  return final;
}
function tidyLayout(source2, out) {
  const tight = tightenLists(out);
  return /(\*\*|__)\S/.test(source2) ? tight : tight.replace(/(\*\*|__)(\S(?:.*?\S)?)\1/g, "$2");
}
async function layOut(client, source2, format = "plain", onToken, onReset = () => {
}) {
  if (!needsLayout(source2)) {
    onToken(source2);
    return source2;
  }
  const maxTokens = Math.max(256, source2.length);
  const prompt = buildLayoutPrompt(source2, format);
  const streamed = unwrap(await client.stream(prompt, onToken, { maxTokens }));
  const first = tidyLayout(source2, streamed);
  const check = compareLayout(source2, first);
  if (check.same) {
    if (first !== streamed) {
      onReset(["tidied the layout"]);
      onToken(first);
    }
    return first;
  }
  onReset(check.differences);
  const strict = `${prompt}

Your last answer changed the text (${check.differences.join("; ")}). Answer again with exactly the same words in the same order. Change only line breaks and list markers.`;
  const secondRaw = unwrap(await client.stream(strict, onToken, { maxTokens }));
  const second = tidyLayout(source2, secondRaw);
  const secondCheck = compareLayout(source2, second);
  if (secondCheck.same) {
    if (second !== secondRaw) {
      onReset(["tidied the layout"]);
      onToken(second);
    }
    return second;
  }
  onReset(secondCheck.differences);
  const byRules = structureText(source2, format);
  const final = compareLayout(source2, byRules).same ? byRules : source2;
  onToken(final);
  return final;
}
var REWRITE_OPTION_SEPARATOR = "---";
function buildRewriteOptionsPrompt(req, settings, styleContext = "", count2 = 3) {
  const single = buildRewritePrompt(req, settings, styleContext);
  const ask = `Write ${count2} different versions. They must differ in wording and structure, not only in a word or two. Put a line with only ${REWRITE_OPTION_SEPARATOR} between versions. No numbering, no labels, no preamble.`;
  const at = single.lastIndexOf(". Return only the rewritten text");
  if (at < 0) return `${ask}

${single}`;
  return `${single.slice(0, at)}. ${ask}${single.slice(at + 1)}`;
}
function parseRewriteOptions(output) {
  return output.split(/^\s*-{3,}\s*$/m).map(
    (o) => o.trim().replace(/^(?:(?:version|option)\s*\d+\s*[:.)-]\s*|\d+[.)]\s+)/i, "").replace(/^["“](.*)["”]$/s, "$1").trim()
  ).filter(Boolean);
}
var RewriteOptionsSplitter = (_class3 = class {constructor() { _class3.prototype.__init7.call(this);_class3.prototype.__init8.call(this);_class3.prototype.__init9.call(this); }
  __init7() {this.option = 0}
  __init8() {this.pending = ""}
  __init9() {this.texts = [""]}
  /** Feed a token; returns the text to emit now for each option it touched. */
  push(token) {
    this.pending += token;
    const out = [];
    for (; ; ) {
      const nl = this.pending.indexOf("\n");
      if (nl < 0) break;
      const line = this.pending.slice(0, nl + 1);
      this.pending = this.pending.slice(nl + 1);
      if (/^\s*-{3,}\s*$/.test(line)) {
        this.option++;
        this.texts.push("");
        continue;
      }
      this.emit(line, out);
    }
    if (this.pending && !/^\s*-*\s*$/.test(this.pending)) {
      this.emit(this.pending, out);
      this.pending = "";
    }
    return out;
  }
  /** Flush and return the final options. */
  finish() {
    if (this.pending && !/^\s*-{3,}\s*$/.test(this.pending)) this.texts[this.option] += this.pending;
    this.pending = "";
    return parseRewriteOptions(this.texts.join(`
${REWRITE_OPTION_SEPARATOR}
`));
  }
  emit(text, out) {
    this.texts[this.option] += text;
    const last = out[out.length - 1];
    if (last && last.option === this.option) last.text += text;
    else out.push({ option: this.option, text });
  }
}, _class3);
function softerRequest(text) {
  return { text, action: "tone", tone: "softer and kinder, same point, no blame" };
}

// src/engine/decorate.ts
function toSegments(text, issues) {
  const sorted = [...issues].filter((i) => i.span[0] >= 0 && i.span[1] <= text.length && i.span[1] > i.span[0]).sort((a, b) => a.span[0] - b.span[0]);
  const out = [];
  let cursor = 0;
  for (const issue3 of sorted) {
    const [s, e] = issue3.span;
    if (s < cursor) continue;
    if (s > cursor) out.push({ text: text.slice(cursor, s), start: cursor, end: s });
    out.push({ text: text.slice(s, e), start: s, end: e, issue: issue3 });
    cursor = e;
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), start: cursor, end: text.length });
  return out;
}
function removeSpan(text, issue3) {
  let [s, e] = issue3.span;
  if (text[e] === " ") e += 1;
  else if (s > 0 && text[s - 1] === " ") s -= 1;
  return { text: text.slice(0, s) + text.slice(e), caret: s };
}
function applyReplacement(text, issue3, replacement) {
  const [s, e] = issue3.span;
  return { text: text.slice(0, s) + replacement + text.slice(e), caret: s + replacement.length };
}
function replaceRange(text, start, end, replacement) {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  return { text: text.slice(0, s) + replacement + text.slice(e), caret: s + replacement.length };
}

// src/engine/syllables.ts
var VOWEL_GROUP_RE = /[aeiouy]+/g;
function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length === 0) return 1;
  let groups = _nullishCoalesce(_optionalChain([w, 'access', _110 => _110.match, 'call', _111 => _111(VOWEL_GROUP_RE), 'optionalAccess', _112 => _112.length]), () => ( 0));
  if (w.endsWith("e") && !w.endsWith("le") && groups > 1) groups -= 1;
  return Math.max(1, groups);
}

// src/engine/report.ts
var STOPWORDS = /* @__PURE__ */ new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "but",
  "if",
  "then",
  "so",
  "as",
  "of",
  "to",
  "in",
  "on",
  "at",
  "by",
  "for",
  "with",
  "about",
  "from",
  "into",
  "over",
  "after",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "am",
  "do",
  "does",
  "did",
  "have",
  "has",
  "had",
  "this",
  "that",
  "these",
  "those",
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "me",
  "him",
  "her",
  "us",
  "them",
  "my",
  "your",
  "his",
  "its",
  "our",
  "their",
  "not",
  "no",
  "yes",
  "can",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "must",
  "shall",
  "up",
  "down",
  "out",
  "off",
  "than",
  "too",
  "very",
  "just",
  "also",
  "there",
  "here",
  "when",
  "where",
  "which",
  "who",
  "what",
  "how",
  "why"
]);
var LONG_SENTENCE_WORDS = 30;
var MAX_REPEATED = 4;
var MAX_LONG_SENTENCES = 3;
var REPEAT_MIN_COUNT = 3;
function stdev(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}
function round(n, places = 2) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}
function analyzeDocument(text) {
  const allWords = tokenizeWords(text);
  const sentences2 = segmentSentences(text);
  const wordCount2 = allWords.length;
  const sentenceCount2 = sentences2.length;
  const empty = {
    words: wordCount2,
    sentences: sentenceCount2,
    averageSentenceLength: 0,
    sentenceLengthVariety: 0,
    readingEase: 100,
    readingGrade: 0,
    repeatedWords: [],
    longestSentences: []
  };
  if (wordCount2 === 0) return empty;
  const perSentenceCounts = sentenceCount2 > 0 ? sentences2.map((s) => tokenizeWords(s.text).length) : [wordCount2];
  const effectiveSentences = perSentenceCounts.length;
  const averageSentenceLength = round(wordCount2 / effectiveSentences);
  const sentenceLengthVariety = round(stdev(perSentenceCounts));
  const syllables = allWords.reduce((sum, t) => sum + countSyllables(t.text), 0);
  const wordsPerSentence = wordCount2 / effectiveSentences;
  const syllablesPerWord = syllables / wordCount2;
  const rawEase = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;
  const readingEase = round(Math.max(0, Math.min(100, rawEase)));
  const readingGrade = round(0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59);
  const freq = /* @__PURE__ */ new Map();
  for (const t of allWords) {
    const key2 = t.text.toLowerCase();
    if (STOPWORDS.has(key2) || key2.length < 3) continue;
    freq.set(key2, (_nullishCoalesce(freq.get(key2), () => ( 0))) + 1);
  }
  const repeatedWords = [...freq.entries()].filter(([, count2]) => count2 >= REPEAT_MIN_COUNT).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, MAX_REPEATED).map(([word, count2]) => ({ word, count: count2 }));
  const longestSentences = sentences2.map((s) => ({ text: s.text.trim(), words: tokenizeWords(s.text).length })).filter((s) => s.words > LONG_SENTENCE_WORDS).sort((a, b) => b.words - a.words).slice(0, MAX_LONG_SENTENCES);
  return {
    words: wordCount2,
    sentences: sentenceCount2,
    averageSentenceLength,
    sentenceLengthVariety,
    readingEase,
    readingGrade,
    repeatedWords,
    longestSentences
  };
}

// src/engine/readability-spans.ts
var NON_ADVERB_LY = /* @__PURE__ */ new Set([
  "family",
  "reply",
  "apply",
  "supply",
  "imply",
  "comply",
  "multiply",
  "only",
  "early",
  "holy",
  "italy",
  "ally",
  "rely",
  "fly",
  "ugly",
  "jelly",
  "belly",
  "rally",
  "bully",
  "lily",
  "lonely",
  "likely",
  "lovely",
  "friendly",
  "daily",
  "silly",
  "deadly",
  "homely",
  "costly",
  "orderly",
  "elderly",
  "monopoly",
  "melancholy",
  "anomaly",
  "assembly",
  "butterfly",
  "gully",
  "rally",
  "tally",
  "folly",
  "dolly",
  "gravely"
  // (kept out to avoid ambiguity; rare enough)
]);
function readabilitySpans(text) {
  const out = [];
  for (const sentence of segmentSentences(text)) {
    const words4 = tokenizeWords(sentence.text).map((t) => t.text);
    const wordCount2 = words4.length;
    if (wordCount2 === 0) continue;
    const totalSyllables = words4.reduce((sum, w) => sum + countSyllables(w), 0);
    const avgSyllables = totalSyllables / wordCount2;
    const veryHard = wordCount2 >= 25 || wordCount2 >= 14 && avgSyllables >= 1.9;
    const hard = wordCount2 >= 18 || wordCount2 >= 10 && avgSyllables >= 1.8;
    if (veryHard) {
      out.push({
        span: [sentence.start, sentence.end],
        kind: "very-hard",
        note: "Very hard to read - split this up."
      });
    } else if (hard) {
      out.push({
        span: [sentence.start, sentence.end],
        kind: "hard",
        note: "Hard to read - consider shortening or splitting."
      });
    }
  }
  for (const tok of tokenizeWords(text)) {
    const word = tok.text;
    const lc = word.toLowerCase();
    if (lc.length < 4) continue;
    if (!lc.endsWith("ly")) continue;
    if (NON_ADVERB_LY.has(lc)) continue;
    out.push({
      span: [tok.start, tok.end],
      kind: "adverb",
      note: `"${word}" - an adverb often weakens the sentence.`
    });
  }
  return out;
}

// src/engine/style.ts
var DEFAULT_BUDGET = 2400;
function activeGuides(guides, domain) {
  return guides.filter((g) => g.enabled && (g.scope === "always" || g.scope === domain));
}
function composeStyleContext(input) {
  const budget = _nullishCoalesce(input.budget, () => ( DEFAULT_BUDGET));
  const sections = [];
  const guides = activeGuides(_nullishCoalesce(input.guides, () => ( [])), input.domain);
  if (guides.length) {
    const body = guides.map((g) => `# ${g.name}
${g.content.trim()}`).join("\n\n");
    sections.push(`STYLE GUIDE (authoritative \u2014 follow this above all else):
${body}`);
  }
  if (_optionalChain([input, 'access', _113 => _113.learned, 'optionalAccess', _114 => _114.trim, 'call', _115 => _115()])) {
    sections.push(`WHAT I'VE LEARNED ABOUT YOUR WRITING:
${input.learned.trim()}`);
  }
  if (_optionalChain([input, 'access', _116 => _116.observed, 'optionalAccess', _117 => _117.trim, 'call', _118 => _118()])) {
    sections.push(
      `HOW YOU USUALLY WRITE (samples, match the voice \u2014 do not quote):
${input.observed.trim()}`
    );
  }
  let out = "";
  for (const s of sections) {
    if (out.length + s.length + 2 > budget) {
      if (!out) out = s.slice(0, budget);
      break;
    }
    out = out ? `${out}

${s}` : s;
  }
  return out;
}

// src/engine/gector/decode.ts
var KEEP = "$KEEP";
var DELETE = "$DELETE";
var PUNCT = /^[,.;:!?]$/;
function parseVerbVocab(text) {
  const decode = /* @__PURE__ */ new Map();
  for (const line of text.split("\n")) {
    const s = line.trim();
    if (!s) continue;
    const colon = s.lastIndexOf(":");
    if (colon < 0) continue;
    const words4 = s.slice(0, colon);
    const tags = s.slice(colon + 1);
    const us = words4.indexOf("_");
    const ut = tags.indexOf("_");
    if (us < 0 || ut < 0) continue;
    const w1 = words4.slice(0, us);
    const w2 = words4.slice(us + 1);
    const t1 = tags.slice(0, ut);
    const t2 = tags.slice(ut + 1);
    const key2 = `${w1}_${t1}_${t2}`;
    if (!decode.has(key2)) decode.set(key2, w2);
  }
  return decode;
}
function capitalize(w) {
  return w.length === 0 ? w : w[0].toUpperCase() + w.slice(1).toLowerCase();
}
function convertCase(token, action) {
  if (action.endsWith("LOWER")) return token.toLowerCase();
  if (action.endsWith("UPPER")) return token.toUpperCase();
  if (action.endsWith("CAPITAL_1")) return token.length ? token[0] + capitalize(token.slice(1)) : token;
  if (action.endsWith("UPPER_-1")) return token.length ? token.slice(0, -1).toUpperCase() + token.slice(-1) : token;
  if (action.endsWith("CAPITAL")) return capitalize(token);
  return token;
}
function convertPlural(token, action) {
  if (action.endsWith("PLURAL")) return token + "s";
  if (action.endsWith("SINGULAR")) return token.slice(0, -1);
  return token;
}
function applyLabel(word, label, verbDecode) {
  if (!label || label === KEEP) return null;
  if (label.startsWith("$TRANSFORM_CASE")) {
    const out = convertCase(word, label);
    return out === word ? null : out;
  }
  if (label.startsWith("$TRANSFORM_VERB_")) {
    const enc = `${word}_${label.slice("$TRANSFORM_VERB_".length)}`;
    return _nullishCoalesce(verbDecode.get(enc), () => ( null));
  }
  if (label.startsWith("$TRANSFORM_SPLIT")) {
    return word.includes("-") ? word.split("-").join(" ") : null;
  }
  if (label.startsWith("$TRANSFORM_AGREEMENT")) {
    const out = convertPlural(word, label);
    return out === word ? null : out;
  }
  if (label.startsWith("$REPLACE_")) return label.slice("$REPLACE_".length);
  return null;
}
function categoryForLabel(label, payload) {
  if ((label.startsWith("$APPEND_") || label.startsWith("$REPLACE_")) && PUNCT.test(payload)) {
    return "punctuation";
  }
  return "grammar";
}
function issue2(span, category, message, replacement) {
  return {
    span,
    category,
    severity: defaultSeverityFor(category),
    message,
    replacements: replacement === "" ? [""] : [replacement],
    source: "model"
  };
}
function decodeEdits(words4, labels, verbDecode) {
  const out = [];
  for (let i = 0; i < words4.length; i++) {
    const w = words4[i];
    const label = _nullishCoalesce(labels[i + 1], () => ( KEEP));
    if (!label || label === KEEP) continue;
    if (label === DELETE) {
      out.push(issue2([w.start, w.end], "grammar", `Remove "${w.text}".`, ""));
      continue;
    }
    if (label.startsWith("$APPEND_")) {
      const add = label.slice("$APPEND_".length);
      const cat2 = categoryForLabel(label, add);
      const joined = PUNCT.test(add) ? `${w.text}${add}` : `${w.text} ${add}`;
      out.push(issue2([w.start, w.end], cat2, `Insert "${add}".`, joined));
      continue;
    }
    if (label.startsWith("$MERGE_")) {
      const next = words4[i + 1];
      if (!next) continue;
      const joiner = label.endsWith("HYPHEN") ? "-" : "";
      out.push(issue2([w.start, next.end], "grammar", "Join these.", `${w.text}${joiner}${next.text}`));
      continue;
    }
    const fixed = applyLabel(w.text, label, verbDecode);
    if (fixed === null || fixed === w.text) continue;
    const cat = categoryForLabel(label, fixed);
    out.push(issue2([w.start, w.end], cat, `"${w.text}" may be incorrect.`, fixed));
  }
  return out;
}

// src/service.ts
var WritingService = (_class4 = class {
  
  
  
  
  
  
  
  
  
  
  __init10() {this.knownTerms = /* @__PURE__ */ new Set()}
  constructor(deps = {}) {;_class4.prototype.__init10.call(this);_class4.prototype.__init11.call(this);
    this.ruleProof = new RuleProofreader(_nullishCoalesce(deps.spell, () => ( null)));
    this.loading = deps.spell ? Promise.resolve() : loadEnglishDictionary().then(
      (s) => {
        this.ruleProof = new RuleProofreader(s);
      },
      () => void 0
    );
    this.settings = _nullishCoalesce(deps.settings, () => ( DEFAULT_WRITING_SETTINGS));
    this.store = deps.store;
    this.completion = deps.completion;
    this.persist = deps.persist;
    this.isValidWord = deps.isValidWord;
    this.grammar = deps.grammar;
    if (deps.completion) {
      this.llmProof = new LlmProofreader(deps.completion);
      this.rewriter = new LlmRewriter(deps.completion);
    }
  }
  /** Resolves when the dictionary is loaded; spelling is skipped before. */
  ready() {
    return this.loading;
  }
  /** Is the grammar model downloaded + loaded? Drives the opt-in download UI. */
  grammarReady() {
    return _nullishCoalesce(_optionalChain([this, 'access', _119 => _119.grammar, 'optionalAccess', _120 => _120.ready, 'call', _121 => _121()]), () => ( false));
  }
  /** Update settings (partial), persist, and refresh anything derived. The patch may
   *  arrive over IPC from the renderer, so validate it before merging — a malformed
   *  patch (null arrays/objects, bad enums) must never crash the main process. */
  async updateSettings(patch) {
    this.settings = { ...this.settings, ...sanitizeWritingSettingsPatch(patch, this.settings) };
    await _optionalChain([this, 'access', _122 => _122.persist, 'optionalCall', _123 => _123(this.settings)]);
    await this.refreshDictionary();
    return this.settings;
  }
  /** Refresh the never-flag dictionary from the shared brain + custom dictionary. */
  async refreshDictionary() {
    const fromStore = await _asyncNullishCoalesce(await _optionalChain([this, 'access', _124 => _124.store, 'optionalAccess', _125 => _125.knownTerms, 'call', _126 => _126()]), async () => ( /* @__PURE__ */ new Set()));
    this.knownTerms = new Set(
      [...fromStore, ...this.settings.customDictionary].map((t) => t.toLowerCase())
    );
  }
  __init11() {this.isKnownTerm = (word) => this.knownTerms.has(word.toLowerCase())}
  /** Instant, offline, model-free. Safe to call on every keystroke. */
  checkSync(text) {
    if (!isActive(this.settings, Date.now())) return [];
    if (detectLanguage(text) === null) return [];
    return dropProtected(
      text,
      this.ruleProof.check(text, {
        isKnownTerm: this.isKnownTerm,
        isValidWord: this.isValidWord,
        checks: this.settings.checks
      })
    );
  }
  /**
   * The LIVE pass for the in-app editor: instant rules, plus the on-device grammar model when it's
   * downloaded + ready. Rules give immediate feedback; the model adds the grammar the rule catalog
   * can't (agreement, verb forms, its/it's, missing commas). Merged so overlapping flags don't
   * double-underline. Falls back to rules alone when the model isn't ready or errors.
   */
  async check(text) {
    const rules = this.checkSync(text);
    if (!_optionalChain([this, 'access', _127 => _127.grammar, 'optionalAccess', _128 => _128.ready, 'call', _129 => _129()]) || !isActive(this.settings, Date.now())) return rules;
    let model = [];
    try {
      model = dropProtected(text, await this.grammar.check(text));
    } catch (e5) {
      return rules;
    }
    return mergeIssues([...rules, ...model]);
  }
  /** Rules + deeper model pass. On-demand. */
  async checkFull(text) {
    const rules = this.checkSync(text);
    if (!this.llmProof) return rules;
    let llm = [];
    try {
      llm = dropProtected(text, await this.llmProof.check(text));
    } catch (e6) {
      return rules;
    }
    return mergeIssues([...rules, ...llm]);
  }
  /**
   * The review panel: every issue (rules, plus the LLM pass when a model is configured), the score,
   * the writing-standard signals and `clean` (nothing found: the only time to say "Looks good").
   * `soWhat` adds the model "So what?" pass. Send formatted text as Markdown (`requestMarkdown`), so
   * a list is read as a list.
   */
  async review(text, opts = {}) {
    const issues = await this.checkFull(text);
    const signals = { youWe: youWeRatio(text), wallOfText: wallOfText(text) };
    if (opts.soWhat && this.completion) signals.soWhat = await soWhatReview(text, this.completion);
    return { issues, score: scoreReview(text, issues, signals), signals, clean: isCleanReview({ issues, signals }) };
  }
  /** Rewrite / tone / shorten / translate, streamed. */
  async rewrite(req, onToken = () => {
  }, onReset = () => {
  }) {
    if (!this.rewriter) throw new Error("Rewrite needs a model (no CompletionClient configured).");
    const styleContext = this.settings.companion.useMemoryContext ? await _asyncNullishCoalesce(await _optionalChain([this, 'access', _130 => _130.store, 'optionalAccess', _131 => _131.styleContext, 'call', _132 => _132(this.settings.domain)]), async () => ( "")) : "";
    return this.rewriter.rewrite(req, this.settings, styleContext, onToken, onReset);
  }
  /** Several distinct rewrites in one completion, for the "pick one of 3" flow. Streams raw
   *  tokens (with `---` lines between versions); resolves with the parsed options. */
  async rewriteOptions(req, count2 = 3, onToken = () => {
  }) {
    if (!this.completion) throw new Error("Rewrite needs a model (no CompletionClient configured).");
    const styleContext = this.settings.companion.useMemoryContext ? await _asyncNullishCoalesce(await _optionalChain([this, 'access', _133 => _133.store, 'optionalAccess', _134 => _134.styleContext, 'call', _135 => _135(this.settings.domain)]), async () => ( "")) : "";
    const parts = rewriteParts(req);
    if (!parts.wording) return [await this.rewrite(req, onToken)];
    const prompt = buildRewriteOptionsPrompt(req, this.settings, styleContext, count2);
    const out = await this.completion.stream(prompt, onToken, {
      maxTokens: Math.max(384, req.text.length * count2)
    });
    const kept = parseRewriteOptions(out).slice(0, count2).map((o) => undoAddedStructure(req.text, o).text).map((o) => keepsTense(req.action) ? restoreAuxiliaries(req.text, o).text : o).filter((o) => compareShape(req.text, o, { labels: req.action !== "translate" }).same);
    if (kept.length === 0) return [await this.rewrite(req)];
    if (parts.layout === "keep") return kept;
    return kept.map((o) => {
      const laid = structureText(o, _nullishCoalesce(req.format, () => ( "plain")));
      return compareLayout(o, laid).same ? laid : o;
    });
  }
  /** Companion: brainstorm / think-with-me, grounded in the writer's data. */
  async companion(prompt, opts = {}) {
    if (!this.completion)
      throw new Error("Companion needs a model (no CompletionClient configured).");
    const styleContext = this.settings.companion.useMemoryContext ? await _asyncNullishCoalesce(await _optionalChain([this, 'access', _136 => _136.store, 'optionalAccess', _137 => _137.styleContext, 'call', _138 => _138(this.settings.domain)]), async () => ( "")) : "";
    const full = buildCompanionPrompt(prompt, opts.selection, styleContext);
    return this.completion.stream(full, _nullishCoalesce(opts.onToken, () => ( (() => {
    }))), { maxTokens: 1024 });
  }
  async acceptEdit(edit) {
    if (this.settings.companion.createEntities) await _optionalChain([this, 'access', _139 => _139.store, 'optionalAccess', _140 => _140.recordAccepted, 'call', _141 => _141(edit)]);
  }
  async recordFeedback(feedback) {
    await _optionalChain([this, 'access', _142 => _142.store, 'optionalAccess', _143 => _143.recordFeedback, 'call', _144 => _144(feedback)]);
  }
  /** Undo of teachTerm: the word may be flagged again. */
  async forgetTerm(term) {
    const t = term.trim();
    if (!t) return;
    this.knownTerms.delete(t.toLowerCase());
    const lc = t.toLowerCase();
    if (this.settings.customDictionary.some((w) => w.toLowerCase() === lc)) {
      this.settings = {
        ...this.settings,
        customDictionary: this.settings.customDictionary.filter((w) => w.toLowerCase() !== lc)
      };
      await _optionalChain([this, 'access', _145 => _145.persist, 'optionalCall', _146 => _146(this.settings)]);
    }
  }
  async teachTerm(term) {
    const t = term.trim();
    if (!t) return;
    this.knownTerms.add(t.toLowerCase());
    if (!this.settings.customDictionary.includes(t)) {
      this.settings = {
        ...this.settings,
        customDictionary: [...this.settings.customDictionary, t]
      };
      await _optionalChain([this, 'access', _147 => _147.persist, 'optionalCall', _148 => _148(this.settings)]);
    }
    await _optionalChain([this, 'access', _149 => _149.store, 'optionalAccess', _150 => _150.teachTerm, 'call', _151 => _151(t)]);
  }
}, _class4);
function dropProtected(text, issues) {
  const ranges = [...protectedRanges(text), ...protectedBlocks(text)];
  if (ranges.length === 0) return issues;
  return issues.filter((i) => !ranges.some(([s, e]) => i.span[0] < e && i.span[1] > s));
}

// src/reply-facts.ts
function replyFacts(input) {
  const lines = [];
  const name = _optionalChain([input, 'access', _152 => _152.writerName, 'optionalAccess', _153 => _153.trim, 'call', _154 => _154()]);
  if (name) lines.push(`The writer's name: ${name}`);
  for (const e of _nullishCoalesce(input.entities, () => ( []))) {
    const summary = _optionalChain([e, 'access', _155 => _155.summary, 'optionalAccess', _156 => _156.replace, 'call', _157 => _157(/\s+/g, " "), 'access', _158 => _158.trim, 'call', _159 => _159()]);
    if (!summary) continue;
    lines.push(`${e.name}${e.type ? ` (${e.type})` : ""}: ${summary.slice(0, 280)}`);
  }
  if (_optionalChain([input, 'access', _160 => _160.slots, 'optionalAccess', _161 => _161.length])) {
    const zone = input.zone ? ` (${input.zone})` : "";
    lines.push(`Times the writer is free${zone}; offer these as written: ${input.slots.join("; ")}`);
  }
  return lines.length ? lines.join("\n") : void 0;
}
var TIME_ASK = /\b(call|meet(ing)?|chat|catch[- ]up|available|availability|schedule|slot|time to talk|next week|tomorrow|this week|demo)\b/i;
function wantsTimes(...texts) {
  return texts.some((t) => !!t && TIME_ASK.test(t));
}
var STOP2 = new Set(
  "Hi Hello Hey Dear Thanks Thank Best Regards Cheers Please Could Would I The We You This That Looking Let Once Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December iOS".split(
    " "
  )
);
function candidateNames(text, max = 8) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (n) => {
    const k = n.toLowerCase();
    if (seen.has(k) || out.length >= max) return;
    seen.add(k);
    out.push(n);
  };
  const re = /\b([A-Z][a-z]+(?:[ -][A-Z][a-z]+)?)\b/g;
  for (const m of text.matchAll(re)) {
    const words4 = m[1].split(/[ -]/).filter((w) => !STOP2.has(w));
    if (!words4.length) continue;
    if (words4.length === 2) add(words4.join(" "));
    for (const w of words4) if (w.length > 2) add(w);
  }
  return out;
}
function zoneLabel(timeZone, at = Date.now()) {
  const part = new Intl.DateTimeFormat("en-US", {
    timeZoneName: "short",
    ...timeZone ? { timeZone } : {}
  }).formatToParts(at).find((p) => p.type === "timeZoneName");
  return _optionalChain([part, 'optionalAccess', _162 => _162.value]);
}
function freeSlots(busy, opts) {
  const count2 = _nullishCoalesce(opts.count, () => ( 3));
  const minutes = _nullishCoalesce(opts.minutes, () => ( 30));
  const startHour = _nullishCoalesce(opts.dayStartHour, () => ( 10));
  const endHour = _nullishCoalesce(opts.dayEndHour, () => ( 18));
  const fmt = new Intl.DateTimeFormat(_nullishCoalesce(opts.locale, () => ( "en-GB")), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...opts.timeZone ? { timeZone: opts.timeZone } : {}
  });
  const clashes = (s, e) => busy.some((b) => b.start * 1e3 < e && b.end * 1e3 > s);
  const slots = [];
  const day = new Date(opts.now);
  day.setHours(0, 0, 0, 0);
  const preferred = [11, 15, 10, 14, 16, 12].filter(
    (h) => h >= startHour && h + minutes / 60 <= endHour
  );
  for (let i = 1; i <= (_nullishCoalesce(opts.days, () => ( 10))) && slots.length < count2; i++) {
    const d = new Date(day);
    d.setDate(day.getDate() + i);
    const weekday = d.getDay();
    if (weekday === 0 || weekday === 6) continue;
    const order = slots.length % 2 ? [...preferred.filter((h) => h >= 14), ...preferred.filter((h) => h < 14)] : preferred;
    for (const h of order) {
      const s = new Date(d);
      s.setHours(h, 0, 0, 0);
      const e = s.getTime() + minutes * 6e4;
      if (!clashes(s.getTime(), e)) {
        slots.push(fmt.format(s).replace(/,? (\d{2}:\d{2})$/, ", $1"));
        break;
      }
    }
  }
  return slots;
}

// src/grammar-diff.ts
var WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu;
var PUNCT2 = /^[^\p{L}\p{N}]+$/u;
var MAX_CHANGED = 0.4;
function wordSpans(text, offset = 0) {
  return [...text.matchAll(WORD)].map((m) => ({
    text: m[0],
    start: offset + m.index,
    end: offset + m.index + m[0].length
  }));
}
function joinWords(words4) {
  let out = "";
  for (const w of words4) {
    if (!out || /^[.,;:!?%)\]}’”]/.test(w) || /[([{‘“]$/.test(out)) out += w;
    else out += ` ${w}`;
  }
  return out;
}
function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}
function categoryOf(from, to) {
  if ([...from, ...to].every((w) => PUNCT2.test(w))) return "punctuation";
  if (from.length === 1 && to.length === 1) {
    const [a, b] = [from[0].toLowerCase(), to[0].toLowerCase()];
    if (a !== b && editDistance(a, b) <= 2 && !PUNCT2.test(a)) return "spelling";
  }
  return "grammar";
}
function diffToIssues(original, corrected) {
  const to = wordSpans(corrected).map((w) => w.text);
  const from = original.map((w) => w.text);
  const n = from.length;
  const m = to.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i2 = n - 1; i2 >= 0; i2--)
    for (let j2 = m - 1; j2 >= 0; j2--)
      dp[i2][j2] = from[i2] === to[j2] ? dp[i2 + 1][j2 + 1] + 1 : Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
  if (n === 0 || (n - dp[0][0]) / n > MAX_CHANGED) return [];
  const issues = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && from[i] === to[j]) {
      i++;
      j++;
      continue;
    }
    const i0 = i;
    const j0 = j;
    while ((i < n || j < m) && !(i < n && j < m && from[i] === to[j])) {
      if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) i++;
      else j++;
    }
    const removed = from.slice(i0, i);
    const added = to.slice(j0, j);
    const anchor = removed.length ? null : _nullishCoalesce(original[i0 - 1], () => ( original[i0]));
    const span = removed.length ? [original[i0].start, original[i - 1].end] : [anchor.start, anchor.end];
    const replacement = removed.length ? joinWords(added) : anchor === original[i0 - 1] ? joinWords([anchor.text, ...added]) : joinWords([...added, anchor.text]);
    const category = categoryOf(removed.length ? removed : [], added);
    issues.push({
      span,
      category,
      severity: category === "spelling" || category === "grammar" ? "error" : "warning",
      message: removed.length === 0 ? `Add "${joinWords(added)}".` : added.length === 0 ? `Remove "${joinWords(removed)}".` : `"${joinWords(removed)}" may be incorrect.`,
      replacements: [replacement],
      source: "model"
    });
  }
  return issues;
}

// src/choice.ts
var isMarkdownShaped = (text) => markdownBlocks(text).some((b) => b.kind === "list" || b.kind === "quote");
function firstChoice(_text) {
  return { action: "improve", tone: null, layout: "auto" };
}
var norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
var IT = "(?:this|it|that)";
var SPOKEN = [
  [new RegExp(`^(?:make ${IT} )?(?:shorter|more concise)$|^(?:shorten|trim) ${IT}$`), { action: "shorten" }],
  [new RegExp(`^(?:make ${IT} )?longer$|^(?:expand|lengthen) ${IT}$`), { action: "expand" }],
  [new RegExp(`^(?:make ${IT} )?(?:simpler|clearer)$|^simplify ${IT}$`), { action: "simplify" }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?persuasive$`), { action: "persuasive" }],
  [new RegExp(`^(?:fix|correct) (?:the )?(?:grammar|spelling|${IT})$`), { action: "fix-grammar" }],
  [new RegExp(`^(?:improve|rewrite|rephrase|polish) ${IT}$`), { action: "improve" }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?formal$`), { tone: "formal" }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?(?:casual|relaxed)$`), { tone: "casual" }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?friendly$|^(?:make ${IT} )?friendlier$`), { tone: "friendly" }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?confident$`), { tone: "confident" }],
  [new RegExp(`^(?:lay ${IT} out|lay out ${IT}|make (?:${IT} )?(?:a )?list|bullet ${IT}|(?:make|turn) ${IT} (?:into )?bullets)$`), { layout: "lay-out" }]
];
function voiceEditFor(spoken) {
  const said = norm(spoken);
  if (!said) return null;
  const translate = new RegExp(`^(?:translate|put) (?:${IT} )?(?:in|into|to) ([\\p{L} ]+)$`, "u").exec(said);
  if (_optionalChain([translate, 'optionalAccess', _163 => _163[1]])) return { action: "translate", tone: null, layout: "keep", targetLanguage: translate[1].trim() };
  const out = { action: null, tone: null, layout: "keep" };
  const parts = said.split(/ and (?:also )?(?:make (?:it|this|that) )?/);
  for (const part of parts) {
    const hit = SPOKEN.find(([re]) => re.test(part));
    if (!hit) return null;
    const edit = hit[1];
    if (edit.action) out.action = edit.action;
    if (edit.tone) out.tone = edit.tone;
    if (edit.layout) out.layout = edit.layout;
  }
  return out;
}

// src/fields.ts
var OPT_OUT_ATTRIBUTES = [
  ["data-scribe", "off"],
  ["data-gramm", "false"],
  ["data-gramm_editor", "false"],
  ["data-enable-grammarly", "false"],
  ["data-lt-active", "false"]
];
var QUIET_ATTRIBUTES = [["writingsuggestions", "false"]];
var SECRET_LABEL = /(?:^|[^a-z])(?:password|passcode|pin|otp|one ?time|2fa|totp|cvc|cvv|card|iban|ssn|api ?key|token|secret)s?(?:[^a-z]|$)/i;
var MIN_HEIGHT = 38;
var PROSE_INPUT_TYPES = /* @__PURE__ */ new Set(["text", ""]);
var FORM_DATA_AUTOCOMPLETE = /\b(?:cc-[\w-]+|one-time-code|current-password|new-password|username|name|honorific-prefix|given-name|additional-name|family-name|honorific-suffix|nickname|organization|organization-title|street-address|address-line\d|address-level\d|country|country-name|postal-code|bday[\w-]*|sex|tel[\w-]*|email|impp|url|photo|transaction-[\w-]+|language)\b/i;
var NON_PROSE_ROLE = /^(?:searchbox|combobox|spinbutton|AXSearchField|AXComboBox|AXSecureTextField|AXPopUpButton|search)$/i;
var NON_PROSE_LABEL = new RegExp(
  "(?:^|[^a-z])(?:" + [
    // secrets
    "password",
    "passcode",
    "pin",
    "otp",
    "one.?time",
    "2fa",
    "totp",
    "cvc",
    "cvv",
    "card",
    "iban",
    "ssn",
    "api.?key",
    "token",
    "secret",
    // people and places in a form
    "first.?name",
    "last.?name",
    "full.?name",
    "given.?name",
    "family.?name",
    "middle.?name",
    "surname",
    "user.?name",
    "login",
    "name",
    "nickname",
    "company",
    "organi[sz]ation",
    "job.?title",
    "address",
    "street",
    "city",
    "town",
    "state",
    "province",
    "county",
    "region",
    "zip",
    "post.?code",
    "postal",
    "country",
    "phone",
    "mobile",
    "tel",
    "fax",
    "e.?mail",
    "birthday",
    "dob",
    "date",
    // queries and filters
    "search",
    "filter",
    "find",
    "query",
    "lookup",
    "jump.?to",
    "go.?to",
    // names and addresses of things
    "rename",
    "file.?name",
    "filename",
    "folder",
    "directory",
    "path",
    "url",
    "link",
    "website",
    "domain",
    "host",
    "port",
    "tag",
    "tags",
    "label",
    "slug",
    "key",
    "id",
    "code",
    "command",
    "regex",
    "title",
    "version",
    "sku",
    "amount",
    "price",
    "quantity",
    "number"
  ].join("|") + ")s?(?:[^a-z]|$)",
  "i"
);
var PROSE_LABEL = new RegExp(
  "(?:^|[^a-z])(?:" + [
    "subject",
    "headline",
    "caption",
    "summary",
    "message",
    "comment",
    "reply",
    "status",
    "description",
    "note",
    "post",
    "bio",
    "tagline",
    "feedback",
    "question",
    "answer",
    "body",
    "prompt",
    "chat",
    "write",
    "compose",
    "draft"
  ].join("|") + ")s?(?:[^a-z]|$)",
  "i"
);
var words2 = (labels) => labels.join(" ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_\-.[\]/:]+/g, " ").toLowerCase();
var SECRET = /password|one-time-code|cc-|AXSecureTextField/i;
function nonProseReason(f, opts = {}) {
  if (f.optedOut) return "opted out";
  if (f.readOnly) return "read-only";
  if (f.kind === "input" && (_nullishCoalesce(f.inputType, () => ( ""))).toLowerCase() === "password" || SECRET.test(`${_nullishCoalesce(f.autocomplete, () => ( ""))} ${_nullishCoalesce(f.role, () => ( ""))}`) || SECRET_LABEL.test(words2(_nullishCoalesce(f.labels, () => ( []))))) {
    return "a secret";
  }
  if (opts.invoked) return null;
  if (f.suggestionsOff) return "suggestions off";
  if (f.inCodeOrGrid) return "code, terminal or grid";
  const oneLine = f.kind === "input" || f.kind === "native-single-line";
  if (f.inPicker && oneLine || f.inSearch || f.role && NON_PROSE_ROLE.test(f.role)) {
    return "search, list or picker";
  }
  if (f.inHeading) return "a title";
  if (f.kind === "input" && !PROSE_INPUT_TYPES.has((_nullishCoalesce(f.inputType, () => ( ""))).toLowerCase())) {
    return "not a text input";
  }
  if (f.autocomplete && FORM_DATA_AUTOCOMPLETE.test(f.autocomplete)) return "form data";
  const named = words2(_nullishCoalesce(f.labels, () => ( [])));
  if (PROSE_LABEL.test(named)) return null;
  if (NON_PROSE_LABEL.test(named)) return "form data, a query or a name";
  if (f.kind === "rich" && f.role !== "textbox" && f.size && f.size.height < MIN_HEIGHT) return "too small";
  if (f.kind === "input" || f.kind === "native-single-line") return "single line";
  return null;
}
function isProseField(f, opts = {}) {
  return nonProseReason(f, opts) === null;
}

// src/copy.ts
var CATEGORY_LABELS = {
  spelling: "Spelling",
  grammar: "Grammar",
  punctuation: "Punctuation",
  "word-choice": "Word choice",
  clarity: "Clarity",
  style: "Style",
  tone: "Tone"
};
var ERROR_COPY = {
  "not-running": "Off Grid AI isn't running.",
  unpaired: "Pair this device with Off Grid AI first.",
  "not-pro": "Writing help needs Off Grid AI Pro.",
  "no-model": "Rewrites need a model. Load one in Off Grid AI.",
  busy: "Off Grid AI is busy. Try again in a moment.",
  "bad-request": "That did not work. Try again.",
  internal: "That did not work. Try again."
};
var SCRIBE_COPY = {
  /** Inside Off Grid itself, where "load one in Off Grid" would point at the screen you are on. */
  needsModel: "Rewrites need a model.",
  grammarDownloading: "Grammar checks start after the download.",
  wrong: "Wrong",
  addWord: "Add to dictionary",
  ignore: "Ignore",
  reviewAll: "Review all",
  fixAll: (count2) => `Fix ${count2}`,
  fixed: (count2) => `${count2} fixed`,
  rewrite: "Rewrite",
  rewriting: "Rewriting",
  anotherVersion: "Another version",
  replace: "Replace",
  copy: "Copy",
  noFix: "No one-tap fix",
  nothingToChange: "Nothing to change",
  issues: (count2) => count2 === 0 ? "No writing issues" : `${count2} writing ${count2 === 1 ? "issue" : "issues"}`
};
function learnedLine(learned) {
  if (_optionalChain([learned, 'optionalAccess', _164 => _164.kind]) === "term") return `Won't flag "${learned.term}" again`;
  if (_optionalChain([learned, 'optionalAccess', _165 => _165.kind]) === "rule-muted") return "Won't show this kind of fix again";
  return "Noted";
}
var I18N_KEYS = [
  .../* @__PURE__ */ new Set([
    ...Object.values(CATEGORY_LABELS),
    ...Object.values(ERROR_COPY),
    ...Object.values(SCRIBE_COPY).flatMap(
      (line) => typeof line === "string" ? [line] : [line(0), line(1), line(2)]
    ),
    learnedLine({ kind: "rule-muted", ruleId: "" }),
    learnedLine(null),
    ...Object.values(TONE_LABELS),
    ...Object.values(WORDING_LABELS),
    ...Object.values(LAYOUT_LABELS),
    SAME_TONE_LABEL
  ])
];

// src/issues.ts
var ISSUE_GROUP = {
  spelling: "correctness",
  grammar: "correctness",
  punctuation: "correctness",
  clarity: "clarity",
  style: "style",
  "word-choice": "style",
  tone: "tone"
};
var issueGroup = (category) => ISSUE_GROUP[category];
var isLive = (issue3) => MODE_CATEGORIES.live.has(issue3.category);
function issueAt(issues, caret) {
  return _nullishCoalesce(issues.find((i) => i.span[0] <= caret && caret <= i.span[1]), () => ( null));
}
function ignoreKey(text, issue3) {
  return `${_nullishCoalesce(issue3.ruleId, () => ( issue3.category))}:${text.slice(issue3.span[0], issue3.span[1]).toLowerCase()}`;
}
function stillValid(text, issue3, flagged) {
  const [start, end] = issue3.span;
  if (start < 0 || end > text.length || end <= start) return false;
  return flagged === void 0 || text.slice(start, end) === flagged;
}
function shiftIssues(issues, edit) {
  const delta = edit.inserted - (edit.end - edit.start);
  const out = [];
  for (const issue3 of issues) {
    if (issue3.span[1] <= edit.start) out.push(issue3);
    else if (issue3.span[0] >= edit.end) out.push({ ...issue3, span: [issue3.span[0] + delta, issue3.span[1] + delta] });
  }
  return out;
}
function fixAllOrder(issues) {
  const out = [];
  let floor = Infinity;
  for (const issue3 of [...issues].filter((i) => i.replacements.length > 0).sort((a, b) => b.span[0] - a.span[0])) {
    if (issue3.span[1] > floor) continue;
    out.push(issue3);
    floor = issue3.span[0];
  }
  return out;
}
function fixAll(text, issues) {
  let next = text;
  const order = fixAllOrder(issues);
  for (const issue3 of order) next = next.slice(0, issue3.span[0]) + issue3.replacements[0] + next.slice(issue3.span[1]);
  return { text: next, fixed: order.length };
}
function applySureFixes(text, issues) {
  const sure = issues.filter(
    (i) => i.severity === "error" && i.replacements.length === 1 && (i.category === "spelling" || i.category === "punctuation")
  );
  return fixAll(text, sure).text;
}

// src/paragraph.ts
var MIN_SENTENCES = 2;
var MIN_WORDS = 25;
var CONTEXT_CHARS = 600;
var SENTENCE_END = /[.!?…]["'”’)\]]*(?=\s|$)/g;
function sentenceCount(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const ends = [...trimmed.matchAll(SENTENCE_END)];
  const last = ends.at(-1);
  const tail = last ? trimmed.slice((_nullishCoalesce(last.index, () => ( 0))) + last[0].length).trim() : trimmed;
  return ends.length + (tail ? 1 : 0);
}
var wordCount = (text) => _nullishCoalesce(_optionalChain([text, 'access', _166 => _166.match, 'call', _167 => _167(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu), 'optionalAccess', _168 => _168.length]), () => ( 0));
var worthImproving = (text) => sentenceCount(text) >= MIN_SENTENCES || wordCount(text) >= MIN_WORDS;
function lineAt(text, caret) {
  const at = Math.max(0, Math.min(caret, text.length));
  const start = text.lastIndexOf("\n", at - 1) + 1;
  const next = text.indexOf("\n", at);
  return [start, next < 0 ? text.length : next];
}
var REWRITABLE = /* @__PURE__ */ new Set(["paragraph", "list", "quote", "heading"]);
var WHOLE = /* @__PURE__ */ new Set(["list", "quote"]);
function blockAt(text, caret) {
  for (const block of markdownBlocks(text)) {
    const end = block.start + block.raw.replace(/\s+$/, "").length;
    const spaces = _nullishCoalesce(_optionalChain([/^[ \t]*/, 'access', _169 => _169.exec, 'call', _170 => _170(text.slice(end)), 'optionalAccess', _171 => _171[0], 'access', _172 => _172.length]), () => ( 0));
    if (caret < block.start || caret > end + spaces) continue;
    if (!REWRITABLE.has(block.kind)) return null;
    if (WHOLE.has(block.kind)) return [block.start, end];
    const [lineStart, lineEnd] = lineAt(text, caret);
    return [Math.max(lineStart, block.start), Math.min(lineEnd, end)];
  }
  return null;
}
function selectionAt(text, start, end) {
  let from = Math.min(start, end);
  let to = Math.max(start, end);
  while (from < to && /\s/.test(_nullishCoalesce(text[from], () => ( "")))) from++;
  while (to > from && /\s/.test(_nullishCoalesce(text[to - 1], () => ( "")))) to--;
  const first = blockAt(text, from);
  const last = blockAt(text, Math.max(from, to - 1));
  return [first ? first[0] : from, last ? last[1] : to];
}
function paragraphAt(text, caret) {
  if (caret < 0 || caret > text.length) return null;
  const span = blockAt(text, caret);
  if (!span) return null;
  const raw = text.slice(span[0], span[1]);
  const lead = raw.length - raw.trimStart().length;
  const body = raw.trim();
  if (!worthImproving(body)) return null;
  return { start: span[0] + lead, end: span[0] + lead + body.length, text: body };
}
function contextAround(text, p) {
  const before = text.slice(Math.max(0, p.start - CONTEXT_CHARS), p.start);
  const after = text.slice(p.end, p.end + CONTEXT_CHARS);
  return `${before}[\u2026]${after}`.trim();
}
var finishedSentence = (text) => /[.!?…]["'”’)\]]*\s*$/.test(text);

// src/tone.ts
var SIGNALS = [
  { re: /\b(?:you always|you never|you didn'?t even|how many times|for the last time|i told you)\b/i, label: "harsh", weight: 3, why: "blame" },
  { re: /\b(?:ridiculous|unacceptable|pathetic|useless|incompetent|stupid|idiot\w*|absurd|terrible|awful|disgrace\w*|lazy|careless|sloppy)\b/i, label: "harsh", weight: 3, why: "harsh words" },
  { re: /\b(?:obviously|clearly you|as i (?:already )?said|per my last (?:email|message)|again,? i|seriously\??)\b/i, label: "harsh", weight: 2, why: "impatience" },
  { re: /\b(?:immediately|asap|right now|no excuses|i expect|you need to|you must|you have to)\b/i, label: "harsh", weight: 1.5, why: "demands" },
  { re: /\b(?:damn|hell|wtf|crap|shit\w*|fuck\w*)\b/i, label: "harsh", weight: 3, why: "swearing" },
  { re: /!{2,}|\?{2,}|[?!]{3,}/, label: "harsh", weight: 1.5, why: "stacked punctuation" },
  { re: /\b(?:sorry to bother|just wondering|i think maybe|if that'?s ok(?:ay)?|i might be wrong|not sure if|hopefully|i hate to ask|no worries if not|just checking)\b/i, label: "hesitant", weight: 1.5, why: "hedging" },
  { re: /\b(?:thanks so much|thank you so much|appreciate (?:it|you|this)|love (?:this|it)|happy to|glad to|great to|hope you'?re well|cheers)\b/i, label: "friendly", weight: 1.5, why: "warmth" },
  { re: /🙂|😊|😀|😃|😄|🙏|❤️|👍|🎉|:\)|:-\)/u, label: "friendly", weight: 1, why: "emoji" },
  { re: /\b(?:dear|sincerely|kind regards|best regards|regarding|pursuant|herewith|furthermore|moreover|accordingly|please find attached|i am writing to)\b/i, label: "formal", weight: 1.5, why: "formal phrasing" },
  { re: /\b(?:hey|yeah|yep|nope|gonna|wanna|kinda|lol|haha|btw|tbh|imo|np)\b/i, label: "casual", weight: 1.5, why: "casual words" },
  { re: /\b(?:i'?m confident|i recommend|we will|i will|let'?s|the plan is|definitely|certainly)\b/i, label: "confident", weight: 1, why: "decisive" }
];
function readTone(text) {
  const words4 = _nullishCoalesce(text.match(/\p{L}+/gu), () => ( []));
  if (words4.length < 3 || detectLanguage(text) === null) return null;
  const score = /* @__PURE__ */ new Map();
  const signals = [];
  for (const s of SIGNALS) {
    const hits = text.match(new RegExp(s.re.source, s.re.flags.includes("g") ? s.re.flags : s.re.flags + "g"));
    if (!hits) continue;
    score.set(s.label, (_nullishCoalesce(score.get(s.label), () => ( 0))) + s.weight * Math.min(hits.length, 3));
    signals.push(s.why);
  }
  const caps = words4.filter((w) => w.length >= 3 && w === w.toUpperCase() && /\p{Lu}/u.test(w));
  if (caps.length >= 2 && caps.length / words4.length > 0.15) {
    score.set("harsh", (_nullishCoalesce(score.get("harsh"), () => ( 0))) + 2.5);
    signals.push("ALL CAPS");
  }
  let label = "neutral";
  let best = 0;
  for (const [l, v] of score) {
    if (v > best || v === best && l === "harsh") {
      best = v;
      label = l;
    }
  }
  const harshScore = _nullishCoalesce(score.get("harsh"), () => ( 0));
  if (harshScore >= 3) label = "harsh";
  const density = best / Math.max(6, words4.length / 4);
  const confidence = label === "neutral" ? 0.5 : Math.min(0.95, 0.4 + density);
  return {
    label,
    harsh: label === "harsh",
    confidence: Number(confidence.toFixed(2)),
    signals: [...new Set(signals)],
    source: "heuristic"
  };
}
var TONE_LABELS2 = ["neutral", "friendly", "formal", "casual", "confident", "hesitant", "harsh"];
var TONE_SCHEMA = {
  type: "object",
  properties: {
    label: { type: "string", enum: TONE_LABELS2 },
    confidence: { type: "number" },
    signals: { type: "array", items: { type: "string" } }
  },
  required: ["label", "confidence", "signals"]
};
function buildTonePrompt(text) {
  return {
    prompt: "Read the tone of a message before it is sent. Pick one label: " + TONE_LABELS2.join(", ") + '. "harsh" means the reader is likely to feel blamed, attacked or talked down to. Give a confidence from 0 to 1 and up to 3 short signals (a few words each, quoting the text).\n\nMessage:\n' + text,
    schema: TONE_SCHEMA
  };
}
async function readToneDeep(text, client) {
  const quick = readTone(text);
  if (quick === null) return null;
  try {
    const { prompt, schema } = buildTonePrompt(text);
    const r = await client.json(prompt, schema, {
      maxTokens: 160
    });
    if (!TONE_LABELS2.includes(r.label)) return quick;
    const label = r.label;
    return {
      label,
      harsh: label === "harsh",
      confidence: Number.isFinite(r.confidence) ? Math.max(0, Math.min(1, r.confidence)) : 0.5,
      signals: Array.isArray(r.signals) ? r.signals.filter((s) => typeof s === "string").slice(0, 3) : [],
      source: "llm"
    };
  } catch (e7) {
    return quick;
  }
}
var BADGE_TONES = /* @__PURE__ */ new Set(["neutral", "friendly", "confident", "formal", "casual", "harsh"]);
function badgeTone(text) {
  const reading = readTone(text);
  if (!reading) return void 0;
  if (reading.harsh) return "harsh";
  return BADGE_TONES.has(reading.label) ? reading.label : "neutral";
}

// src/eval.ts
var WHAT_WE_DO = "What we do:\n- *Discovery & use-case identification:* We run workshops to show what's possible, then find the use cases where AI moves the top line.\n- *Problem definition:* We get specific about the problem and what a real win looks like.\n- *Plan for execution:* We map what has to change, in what order, and the outcome we'll be held to.\n- *Build in sprints:* We ship in production, with governance and data protection built in.";
var WHAT_WE_DO_KEEP = [["workshop"], ["top line"], ["problem"], ["win"], ["order"], ["held to"], ["production"], ["governance"], ["data protection"]];
var REWRITE_EVAL_CASES = [
  {
    id: "thanks-and-errors",
    action: "improve",
    text: "Thanks for the update on the launch. I read teh notes yesterday and their is a few things to decide before friday, like the price and which teams get the the beta first.",
    keep: [["thank"], ["notes"], ["price"], ["beta"]]
  },
  {
    id: "email-greeting-question-signoff",
    action: "improve",
    text: "Hi Sam,\n\nThanks for sending the deck. I think slide 4 is to dense and the pricing table is hard to read. Could you split it into two slides before Thursday?\n\nBest,\nPriya",
    keep: [["Sam"], ["thank"], ["slide 4", "fourth slide"], ["pricing", "price"], ["Thursday"], ["Priya"]]
  },
  {
    id: "labelled-list",
    action: "improve",
    text: "How we work:\n\n- *Discovery:* We run workshops to find where AI moves the top line.\n- *Pilot:* We ship a pilot in four weeks.\n- *Support:* We stay on call after launch.",
    keep: [["workshop"], ["top line"], ["pilot"], ["four weeks", "4 weeks"], ["on call"]]
  },
  {
    id: "opinion-first-person",
    action: "improve",
    text: "Honestly, I don't think we should ship on Friday. The sync bug isn't fixed and support is already stretched. I'd rather slip a week than burn out the team.",
    keep: [["Friday"], ["sync"], ["support"], ["week"], ["team"]]
  },
  {
    id: "questions",
    action: "improve",
    text: "Quick question: did the vendor confirm the delivery date? If not, should we call them today or wait for there email?",
    keep: [["vendor"], ["delivery"], ["call"], ["email"]]
  },
  {
    id: "status-numbers",
    action: "improve",
    text: "Update: we closed 14 of 20 tickets this week. The other 6 are blocked on the API change. I'll follow up with the platform team on monday.",
    keep: [["14"], ["20"], ["6"], ["API"], ["platform"], ["Monday"]]
  },
  {
    id: "apology-shorter",
    action: "shorten",
    text: "Hey team, sorry for the really late reply on this. I was out sick on Monday and didn't see the thread. I've now read the whole thread and I agree with Ravi's plan. Thanks so much for covering for me.",
    keep: [["sorry", "apolog"], ["sick"], ["Ravi"], ["thank"]]
  },
  {
    id: "thank-you-shorter",
    action: "shorten",
    text: "Hi Ana, thank you so much for taking the time to meet with us yesterday, we really appreciated it. As discussed, I will send the contract over by Friday. Let me know if you have any questions in the meantime.\n\nCheers,\nTom",
    keep: [["Ana"], ["thank", "appreciat"], ["contract"], ["Friday"], ["question"], ["Tom"]]
  },
  {
    id: "jargon-clearer",
    action: "simplify",
    text: "We utilize a multi-tenant architecture that facilitates the isolation of customer data across logically partitioned schemas. This means each customer can only see their own records.",
    keep: [["customer"], ["own records", "their records", "their own"]]
  },
  {
    // Gemma's Improve dropped "will", "has" and the idiom ("The plan tracks"): a meaning change.
    id: "tense-and-idiom",
    action: "improve",
    text: "I will recieve the files tomorow and send the notes after lunch. The plan is on track and the team has shipped the billing fix. We are close to done.",
    keep: [["will receive"], ["on track"], ["has shipped"], ["close to done"]]
  },
  {
    // LFM2.5 8B's Clearer turned a thank-you into a debt: "You still owe that promise, thanks."
    id: "clearer-promise",
    action: "simplify",
    text: "Their is the report I promised you yesterday thanks",
    keep: [["report"], ["promised you"], ["yesterday"], ["thank"]],
    avoid: ["their is", "owe", "owes", "still", "remains", "must", "should", "need to"]
  },
  {
    id: "features-persuasive",
    action: "persuasive",
    text: "Our tool syncs notes across devices. It works offline. It costs $8 a month. Teams at Acme use it every day.",
    keep: [["sync"], ["offline"], ["$8"], ["Acme"]]
  },
  // Ali's list: Improve keeps the labels; Lay out keeps every word; combined keeps the labels.
  { id: "what-we-do-improve", action: "improve", text: WHAT_WE_DO, keep: WHAT_WE_DO_KEEP },
  { id: "what-we-do-layout", action: "structure", text: WHAT_WE_DO, keep: WHAT_WE_DO_KEEP, format: "plain" },
  {
    id: "what-we-do-clearer-formal-layout",
    action: "simplify",
    tone: "formal",
    layout: "lay-out",
    format: "plain",
    text: WHAT_WE_DO,
    // Clearer may use a plain synonym (the standard allows it); a new claim still fails.
    keep: WHAT_WE_DO_KEEP.map((g) => g[0] === "win" ? ["win", "success"] : g[0] === "order" ? ["order", "sequence"] : g)
  },
  {
    id: "wall-layout",
    action: "structure",
    format: "plain",
    text: "Here is the plan for the launch. We email the press on Monday. Then we update the site. After that we brief sales. Finally we post on LinkedIn. Before Friday I need three things: a deck, a demo and a date.",
    keep: [["press"], ["site"], ["sales"], ["LinkedIn"], ["deck"], ["demo"], ["date"]]
  }
];
var words3 = (t) => _nullishCoalesce(_optionalChain([t, 'access', _173 => _173.match, 'call', _174 => _174(/[\p{L}\p{N}$]+/gu), 'optionalAccess', _175 => _175.length]), () => ( 0));
function sentences(t) {
  return t.replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => /\p{L}{2}/u.test(s));
}
var COURTESY = [
  ["greeting", /(?:^|\n)\s*(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))\b/i],
  ["thanks", /\b(?:thanks|thank you|thx|appreciate[ds]?)\b/i],
  ["apology", /\b(?:sorry|apolog\w*)\b/i],
  ["sign-off", /(?:^|\n)\s*(?:best|regards|best regards|kind regards|cheers|thanks|talk soon|see you)[,!.]?\s*\n\s*\S+\s*$/i]
];
var IMPERATIVE = /^(?:you (?:must|need to|have to|should)|make sure|be sure|ensure|please|decide|set|pick|choose|send|review|consider|remember|note|confirm|finalize|finalise|schedule|prioriti[sz]e|focus|stop|start)\b/i;
var LENGTH = {
  improve: [0, 1.05],
  "fix-grammar": [0.9, 1.1],
  shorten: [0, 0.99],
  simplify: [0, 1.25],
  persuasive: [0.85, 1.15]
};
function checkRewrite(c, output) {
  const failures = [];
  const out = output.trim();
  if (!out) failures.push("empty output");
  for (const [kind2, re] of COURTESY) {
    if (re.test(c.text) && !re.test(out)) failures.push(`dropped the ${kind2}`);
  }
  if (c.action !== "persuasive") {
    const before = sentences(c.text).filter((s) => IMPERATIVE.test(s)).length;
    const after = sentences(out).filter((s) => IMPERATIVE.test(s)).length;
    if (after > before) failures.push(`turned ${after - before} statement(s) into commands`);
  }
  const lower = out.toLowerCase();
  c.keep.forEach((alts, k) => {
    if (!alts.some((a) => lower.includes(a.toLowerCase()))) failures.push(`dropped sentence content ${k + 1} (${alts.join(" / ")})`);
  });
  if (c.action === "improve" || c.action === "simplify" || c.action === "fix-grammar") {
    const src = sentences(c.text).length;
    const got = sentences(out).length;
    if (got < src - 1) failures.push(`${src - got} fewer sentences (${got} of ${src})`);
  }
  const ratio = words3(out) / Math.max(1, words3(c.text));
  const bound = LENGTH[c.action];
  if (bound && (ratio < bound[0] || ratio > bound[1])) {
    failures.push(`length ${Math.round(ratio * 100)}% of the source (allowed ${Math.round(bound[0] * 100)}\u2013${Math.round(bound[1] * 100)}%)`);
  }
  if (c.text.includes("?") && !out.includes("?")) failures.push("dropped the question");
  for (const a of _nullishCoalesce(c.avoid, () => ( []))) {
    if (new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(out)) failures.push(`added "${a}"`);
  }
  const parts = rewriteParts(c);
  if (!parts.wording) {
    failures.push(...compareLayout(c.text, out).differences);
  } else if (parts.layout === "lay-out") {
    const labels = blockShape(c.text).lists.flatMap((l) => l.labels).filter(Boolean);
    for (const label of labels) if (!out.includes(label)) failures.push(`lost the label "${label}"`);
    for (const link of blockShape(c.text).links) if (!out.includes(link)) failures.push(`link ${link} is missing`);
  } else {
    const shape = compareShape(c.text, out);
    if (!shape.same) failures.push(...shape.differences);
  }
  return { id: c.id, action: c.action, output: out, pass: failures.length === 0, failures, lengthRatio: Number(ratio.toFixed(2)) };
}
async function runRewriteEval(rewrite, cases = REWRITE_EVAL_CASES) {
  const results = [];
  for (const c of cases) {
    try {
      const req = {
        text: c.text,
        action: c.action,
        ...c.tone ? { tone: c.tone } : {},
        ...c.layout ? { layout: c.layout } : {},
        ...c.format ? { format: c.format } : {}
      };
      results.push(checkRewrite(c, await rewrite(req)));
    } catch (e) {
      results.push({ id: c.id, action: c.action, output: "", pass: false, failures: [`threw: ${String(_nullishCoalesce(_optionalChain([e, 'optionalAccess', _176 => _176.message]), () => ( e)))}`], lengthRatio: 0 });
    }
  }
  return { results, passed: results.filter((r) => r.pass).length, total: results.length };
}

// src/quality.ts
function parseM2(text) {
  const out = [];
  for (const block of text.split(/\r?\n\s*\r?\n/)) {
    const lines = block.split(/\r?\n/).filter(Boolean);
    const s = lines.find((l) => l.startsWith("S "));
    if (!s) continue;
    const tokens = s.slice(2).split(" ");
    const byAnnotator = /* @__PURE__ */ new Map();
    for (const l of lines) {
      if (!l.startsWith("A ")) continue;
      const parts = l.slice(2).split("|||");
      const [start, end] = (_nullishCoalesce(parts[0], () => ( ""))).split(" ").map(Number);
      const type = _nullishCoalesce(parts[1], () => ( ""));
      const annotator = Number(_nullishCoalesce(parts[5], () => ( 0)));
      const list = _nullishCoalesce(byAnnotator.get(annotator), () => ( []));
      byAnnotator.set(annotator, list);
      if (type === "noop" || start === -1) continue;
      list.push({ start, end, correction: _nullishCoalesce(parts[2], () => ( "")) });
    }
    out.push({ tokens, annotators: byAnnotator.size ? [...byAnnotator.values()] : [[]] });
  }
  return out;
}
function issuesToEdits(tokens, issues) {
  const starts = [];
  let pos = 0;
  for (const t of tokens) {
    starts.push(pos);
    pos += t.length + 1;
  }
  const tokenAt = (offset, end) => {
    for (let i = 0; i < tokens.length; i++) {
      const s = starts[i];
      const e = s + tokens[i].length;
      if (!end && offset < e) return i;
      if (end && offset <= e) return i + 1;
    }
    return tokens.length;
  };
  const edits = [];
  for (const i of issues) {
    const r = i.replacements[0];
    if (r === void 0) continue;
    const start = tokenAt(i.span[0], false);
    const end = Math.max(start, tokenAt(i.span[1], true));
    const text = tokens.join(" ");
    const sliceStart = _nullishCoalesce(starts[start], () => ( text.length));
    const sliceEnd = end > start ? starts[end - 1] + tokens[end - 1].length : sliceStart;
    const before = text.slice(sliceStart, Math.max(sliceStart, i.span[0]));
    const after = text.slice(Math.min(i.span[1], sliceEnd), sliceEnd);
    const correction = `${before}${r}${after}`.replace(/\s+/g, " ").trim();
    edits.push({ start, end, correction });
  }
  return edits;
}
var key = (e) => `${e.start}:${e.end}:${e.correction}`;
function scoreSentence(predicted, gold) {
  let best = null;
  let bestF = -1;
  for (const ann of gold.annotators) {
    const g = new Set(ann.map(key));
    const p = new Set(predicted.map(key));
    let tp = 0;
    for (const k of p) if (g.has(k)) tp++;
    const c = { tp, fp: p.size - tp, fn: g.size - tp };
    const f = fBeta(c);
    if (f > bestF || f === bestF && best && c.tp > best.tp) {
      best = c;
      bestF = f;
    }
  }
  return _nullishCoalesce(best, () => ( { tp: 0, fp: predicted.length, fn: 0 }));
}
function fBeta(c, beta = 0.5) {
  const p = c.tp + c.fp === 0 ? 1 : c.tp / (c.tp + c.fp);
  const r = c.tp + c.fn === 0 ? 1 : c.tp / (c.tp + c.fn);
  if (p + r === 0) return 0;
  const b2 = beta * beta;
  return (1 + b2) * p * r / (b2 * p + r);
}
async function scoreM2(sentences2, check) {
  const total = { tp: 0, fp: 0, fn: 0 };
  for (const s of sentences2) {
    const issues = await check(s.tokens.join(" "));
    const c = scoreSentence(issuesToEdits(s.tokens, issues), s);
    total.tp += c.tp;
    total.fp += c.fp;
    total.fn += c.fn;
  }
  return {
    ...total,
    precision: total.tp + total.fp === 0 ? 1 : total.tp / (total.tp + total.fp),
    recall: total.tp + total.fn === 0 ? 1 : total.tp / (total.tp + total.fn),
    f05: fBeta(total),
    sentences: sentences2.length
  };
}
async function scoreFalseFlags(documents, check) {
  let words4 = 0;
  let flags = 0;
  const samples = [];
  for (const d of documents) {
    words4 += (_nullishCoalesce(d.match(/\p{L}+/gu), () => ( []))).length;
    const issues = await check(d);
    flags += issues.length;
    for (const i of issues) {
      if (samples.length < 50) samples.push({ text: d.slice(i.span[0], i.span[1]), message: i.message });
    }
  }
  return { words: words4, flags, per1k: words4 === 0 ? 0 : flags * 1e3 / words4, samples };
}
function compareToBaseline(now, baseline, tolerance = 2e-3) {
  const failures = [];
  const lower = (k) => {
    const a = now[k];
    const b = baseline[k];
    if (a !== void 0 && b !== void 0 && a < b - tolerance) failures.push(`${k} ${a.toFixed(4)} < ${b.toFixed(4)}`);
  };
  lower("bea2019DevF05");
  lower("conll2014F05");
  const ff = now.falseFlagsPer1k;
  const fb = baseline.falseFlagsPer1k;
  if (ff !== void 0 && fb !== void 0 && ff > fb + tolerance * 100) failures.push(`falseFlagsPer1k ${ff.toFixed(2)} > ${fb.toFixed(2)}`);
  return { pass: failures.length === 0, failures };
}



































































































































































































exports.ALL_CHECKS_ON = ALL_CHECKS_ON; exports.CATEGORY_LABELS = CATEGORY_LABELS; exports.CATEGORY_SEVERITY = CATEGORY_SEVERITY; exports.CHAT_SHORTHAND = CHAT_SHORTHAND; exports.CONTEXT_CHARS = CONTEXT_CHARS; exports.DEFAULT_FORMAT_TARGETS = DEFAULT_FORMAT_TARGETS; exports.DEFAULT_RULES = DEFAULT_RULES; exports.DEFAULT_WRITING_SETTINGS = DEFAULT_WRITING_SETTINGS; exports.EMPTY_PHRASES = EMPTY_PHRASES; exports.ERROR_COPY = ERROR_COPY; exports.GROUP_TO_CHECK = GROUP_TO_CHECK; exports.I18N_KEYS = I18N_KEYS; exports.ING_ANALYSIS = ING_ANALYSIS; exports.ISSUE_GROUP = ISSUE_GROUP; exports.KEEP_SHAPE = KEEP_SHAPE; exports.LAYOUT_LABELS = LAYOUT_LABELS; exports.LlmProofreader = LlmProofreader; exports.LlmRewriter = LlmRewriter; exports.MIN_SENTENCES = MIN_SENTENCES; exports.MIN_WORDS = MIN_WORDS; exports.MODE_CATEGORIES = MODE_CATEGORIES; exports.NO_AI_TELLS = NO_AI_TELLS; exports.NO_SIGNALS = NO_SIGNALS; exports.OPT_OUT_ATTRIBUTES = OPT_OUT_ATTRIBUTES; exports.PERSUASIVE_STANDARD = PERSUASIVE_STANDARD; exports.QUIET_ATTRIBUTES = QUIET_ATTRIBUTES; exports.REWRITE_ACTIONS = REWRITE_ACTIONS; exports.REWRITE_EVAL_CASES = REWRITE_EVAL_CASES; exports.REWRITE_LAYOUTS = REWRITE_LAYOUTS; exports.REWRITE_OPTION_SEPARATOR = REWRITE_OPTION_SEPARATOR; exports.REWRITE_STREAM_CONTENT_TYPE = REWRITE_STREAM_CONTENT_TYPE; exports.REWRITE_TONES = REWRITE_TONES; exports.RewriteOptionsSplitter = RewriteOptionsSplitter; exports.RuleProofreader = RuleProofreader; exports.SAME_TONE_LABEL = SAME_TONE_LABEL; exports.SCRIBE_COPY = SCRIBE_COPY; exports.SEVERITY_RANK = SEVERITY_RANK; exports.SLOP_VERBS = SLOP_VERBS; exports.SLOP_WORDS = SLOP_WORDS; exports.STANDARD_LIMITS = STANDARD_LIMITS; exports.STANDARD_RULES = STANDARD_RULES; exports.STRUCTURE_FORMAT = STRUCTURE_FORMAT; exports.STRUCTURE_STANDARD = STRUCTURE_STANDARD; exports.SUMMARY_OPENERS = SUMMARY_OPENERS; exports.SymSpell = SymSpell; exports.TONE_LABELS = TONE_LABELS; exports.TONE_OPTIONS = TONE_OPTIONS; exports.UNKNOWN_WORD_MESSAGE = UNKNOWN_WORD_MESSAGE; exports.WALL_OF_TEXT_WORDS = WALL_OF_TEXT_WORDS; exports.WEASEL_PHRASES = WEASEL_PHRASES; exports.WORDING_ACTIONS = WORDING_ACTIONS; exports.WORDING_LABELS = WORDING_LABELS; exports.WORDING_OPTIONS = WORDING_OPTIONS; exports.WRITING_API = WRITING_API; exports.WRITING_STANDARD = WRITING_STANDARD; exports.WritingService = WritingService; exports.activeGuides = activeGuides; exports.analyzeDocument = analyzeDocument; exports.applyLabel = applyLabel; exports.applyReplacement = applyReplacement; exports.applySpokenCorrections = applySpokenCorrections; exports.applySureFixes = applySureFixes; exports.badgeTone = badgeTone; exports.blockAt = blockAt; exports.blockShape = blockShape; exports.buildCompanionPrompt = buildCompanionPrompt; exports.buildLayoutPrompt = buildLayoutPrompt; exports.buildRewriteOptionsPrompt = buildRewriteOptionsPrompt; exports.buildRewritePrompt = buildRewritePrompt; exports.buildSoWhatPrompt = buildSoWhatPrompt; exports.buildTonePrompt = buildTonePrompt; exports.bulletsToMarkdown = bulletsToMarkdown; exports.candidateNames = candidateNames; exports.candidateStems = candidateStems; exports.checkRewrite = checkRewrite; exports.classifyVersion = classifyVersion; exports.commaSplice = commaSplice; exports.compareLayout = compareLayout; exports.compareShape = compareShape; exports.compareToBaseline = compareToBaseline; exports.composeRewriteRequest = composeRewriteRequest; exports.composeStyleContext = composeStyleContext; exports.contextAround = contextAround; exports.countSyllables = countSyllables; exports.createChecker = createChecker; exports.createDictionaryProvider = createDictionaryProvider; exports.createSpeller = createSpeller; exports.damerauLevenshtein = damerauLevenshtein; exports.decodeEdits = decodeEdits; exports.defaultSeverityFor = defaultSeverityFor; exports.detectLanguage = detectLanguage; exports.diffToIssues = diffToIssues; exports.draftAsks = draftAsks; exports.encodeRewriteEvent = encodeRewriteEvent; exports.fBeta = fBeta; exports.finishedSentence = finishedSentence; exports.firstChoice = firstChoice; exports.fixAll = fixAll; exports.fixAllOrder = fixAllOrder; exports.formatDictation = formatDictation; exports.formatSpoken = formatSpoken; exports.formatTargetFor = formatTargetFor; exports.freeSlots = freeSlots; exports.htmlToMarkdown = htmlToMarkdown; exports.ignoreKey = ignoreKey; exports.insideThinking = insideThinking; exports.isActive = isActive; exports.isAllowedApp = isAllowedApp; exports.isCleanReview = isCleanReview; exports.isContraction = isContraction; exports.isDerivedWord = isDerivedWord; exports.isLive = isLive; exports.isMarkdownShaped = isMarkdownShaped; exports.isProseField = isProseField; exports.isRuleEnabled = isRuleEnabled; exports.issueAt = issueAt; exports.issueGroup = issueGroup; exports.issuesToEdits = issuesToEdits; exports.joinWords = joinWords; exports.keepsTense = keepsTense; exports.keepsWords = keepsWords; exports.layOut = layOut; exports.learnedLine = learnedLine; exports.lineAt = lineAt; exports.linkTargets = linkTargets; exports.loadEnglishDictionary = loadEnglishDictionary; exports.markdownBlocks = markdownBlocks; exports.markdownPlain = markdownPlain; exports.markdownToBullets = markdownToBullets; exports.markdownToHtml = markdownToHtml; exports.mergeIssues = mergeIssues; exports.mergeReview = mergeReview; exports.missingAsks = missingAsks; exports.needsLayout = needsLayout; exports.nonProseReason = nonProseReason; exports.paragraphAt = paragraphAt; exports.parseM2 = parseM2; exports.parseReviewSignals = parseReviewSignals; exports.parseRewriteApiRequest = parseRewriteApiRequest; exports.parseRewriteEvents = parseRewriteEvents; exports.parseRewriteOptions = parseRewriteOptions; exports.parseSoWhat = parseSoWhat; exports.parseVerbVocab = parseVerbVocab; exports.proseParagraphs = proseParagraphs; exports.protectedBlocks = protectedBlocks; exports.protectedRanges = protectedRanges; exports.readTone = readTone; exports.readToneDeep = readToneDeep; exports.readabilitySpans = readabilitySpans; exports.rebuildList = rebuildList; exports.removeSpan = removeSpan; exports.replaceBlocks = replaceBlocks; exports.replaceRange = replaceRange; exports.replyFacts = replyFacts; exports.requestMarkdown = requestMarkdown; exports.restoreAuxiliaries = restoreAuxiliaries; exports.rewriteKeepingShape = rewriteKeepingShape; exports.rewriteParts = rewriteParts; exports.runRewriteEval = runRewriteEval; exports.runRules = runRules; exports.sanitizeWritingSettingsPatch = sanitizeWritingSettingsPatch; exports.scoreFalseFlags = scoreFalseFlags; exports.scoreM2 = scoreM2; exports.scoreReview = scoreReview; exports.scoreSentence = scoreSentence; exports.scoreText = scoreText; exports.segmentSentences = segmentSentences; exports.selectionAt = selectionAt; exports.sentenceCount = sentenceCount; exports.setEnglishDictionarySource = setEnglishDictionarySource; exports.shiftIssues = shiftIssues; exports.soWhatReview = soWhatReview; exports.softerRequest = softerRequest; exports.spellerFromWordList = spellerFromWordList; exports.splitParagraphs = splitParagraphs; exports.stillValid = stillValid; exports.stripPreamble = stripPreamble; exports.stripThinking = stripThinking; exports.structureText = structureText; exports.tightenLists = tightenLists; exports.toRewriteRequest = toRewriteRequest; exports.toSegments = toSegments; exports.tokenizeWords = tokenizeWords; exports.undoAddedStructure = undoAddedStructure; exports.voiceEditFor = voiceEditFor; exports.wallOfText = wallOfText; exports.wantsTimes = wantsTimes; exports.withoutThinking = withoutThinking; exports.wordCount = wordCount; exports.wordSpans = wordSpans; exports.wordsOf = wordsOf; exports.worthImproving = worthImproving; exports.youWeRatio = youWeRatio; exports.zoneLabel = zoneLabel;
