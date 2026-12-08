"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/records/index.ts
var records_exports = {};
__export(records_exports, {
  CITED_SENTENCES_FORMAT: () => CITED_SENTENCES_FORMAT,
  CITED_SENTENCES_SCHEMA: () => CITED_SENTENCES_SCHEMA,
  CitationRegistry: () => CitationRegistry,
  DAY_MS: () => DAY,
  FTS_SCHEMA_VERSION: () => FTS_SCHEMA_VERSION,
  FTS_TOKENIZE: () => FTS_TOKENIZE,
  FTS_TRIGRAM_TOKENIZE: () => FTS_TRIGRAM_TOKENIZE,
  Int8Index: () => Int8Index,
  MEETING_MAP_FORMAT: () => MEETING_MAP_FORMAT,
  MEETING_MAP_SCHEMA: () => MEETING_MAP_SCHEMA,
  MEETING_SUMMARY_FORMAT: () => MEETING_SUMMARY_FORMAT,
  MEETING_SUMMARY_SCHEMA: () => MEETING_SUMMARY_SCHEMA,
  MeetingDigest: () => MeetingDigest,
  RRF_K60: () => RRF_K60,
  RecordSearchService: () => RecordSearchService,
  calibrate: () => calibrate,
  combinedScore: () => combinedScore,
  describeRecordStatus: () => describeRecordStatus,
  fillByBudget: () => fillByBudget,
  formatDay: () => formatDay,
  formatItemTime: () => formatItemTime,
  formatTurnTime: () => formatTurnTime,
  ftsQuery: () => ftsQuery,
  ftsTrigramQuery: () => ftsTrigramQuery,
  ftsTypeahead: () => ftsTypeahead,
  fuseLists: () => fuseLists,
  groupLines: () => groupLines,
  jaccard: () => jaccard,
  keepCitedSentences: () => keepCitedSentences,
  meetingDocumentText: () => meetingDocumentText,
  meetingMapPrompt: () => meetingMapPrompt,
  meetingReducePrompt: () => meetingReducePrompt,
  meetingTurns: () => meetingTurns,
  mmr: () => mmr,
  needsTrigram: () => needsTrigram,
  normaliseForIndex: () => normaliseForIndex,
  packTurns: () => packTurns,
  parseMeetingMap: () => parseMeetingMap,
  parseMeetingSummary: () => parseMeetingSummary,
  parseTimeWindow: () => parseTimeWindow,
  parseTranscriptLine: () => parseTranscriptLine,
  quantize: () => quantize,
  quoteAppears: () => quoteAppears,
  rankSeed: () => rankSeed,
  recencyOf: () => recencyOf,
  recordBlock: () => recordBlock,
  reduceMeetingNotes: () => reduceMeetingNotes,
  renderTurn: () => renderTurn,
  resolveDatesRule: () => resolveDatesRule,
  resolveDueAt: () => resolveDueAt,
  setJaccard: () => setJaccard,
  summaryWordTarget: () => summaryWordTarget,
  temporalProximity: () => temporalProximity,
  timeAnchor: () => timeAnchor,
  transcriptLine: () => transcriptLine,
  withoutTimePhrase: () => withoutTimePhrase,
  wordSet: () => wordSet
});
module.exports = __toCommonJS(records_exports);

// src/records/ports.ts
function describeRecordStatus(status) {
  return status.kind === "searching" ? "Searching your memory\u2026" : `Ranking ${status.results} result${status.results === 1 ? "" : "s"}\u2026`;
}

// src/retrieval/rank.ts
var RRF_K60 = 60;
function fuseLists(lists, key, k = RRF_K60) {
  const fused = /* @__PURE__ */ new Map();
  for (const list2 of lists) {
    const weight = list2.weight ?? 1;
    if (!weight) continue;
    list2.items.forEach((item, index) => {
      const id = key(item);
      const entry = fused.get(id) ?? { item, score: 0 };
      entry.score += weight / (k + index + 1);
      fused.set(id, entry);
    });
  }
  return [...fused.values()].sort((a, b) => b.score - a.score);
}
function recencyOf(ts, now) {
  if (!ts) return 0.5;
  const days = Math.max(0, (now - ts) / 864e5);
  return Math.max(0.1, Math.min(1, 1 - days / 365));
}
function temporalProximity(ts, window) {
  if (!window || !ts) return 0.5;
  const mid = (window.start + window.end) / 2;
  const half = Math.max(1, (window.end - window.start) / 2);
  return 1 - Math.min(Math.abs(ts - mid) / half, 1);
}
function combinedScore(input) {
  const factor = (value, weight) => 1 + weight * ((value ?? 0.5) - 0.5);
  return input.relevance * factor(input.recency, 0.2) * factor(input.temporal, 0.2) * factor(input.evidence, 0.1);
}
function rankSeed(rank, count) {
  return count > 1 ? 1 - 0.9 * rank / (count - 1) : 1;
}
function wordSet(text) {
  return new Set(text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter((word) => word.length > 1));
}
function setJaccard(left, right) {
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared++;
  return shared / (left.size + right.size - shared);
}
function jaccard(a, b) {
  return setJaccard(wordSet(a), wordSet(b));
}
function mmr(items, relevance, similarity, limit, lambda = 0.7) {
  const pool = [...items];
  const picked = [];
  while (pool.length && picked.length < limit) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      const redundancy = picked.length ? Math.max(...picked.map((chosen) => similarity(candidate, chosen))) : 0;
      const score = lambda * relevance(candidate) - (1 - lambda) * redundancy;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    picked.push(pool.splice(best, 1)[0]);
  }
  return picked;
}
function fillByBudget(items, tokens, budget) {
  const kept = [];
  let used = 0;
  for (const item of items) {
    const cost = tokens(item);
    if (used + cost > budget && kept.length) continue;
    kept.push(item);
    used += cost;
  }
  return kept;
}

// src/documents/broad.ts
var STOPWORDS = new Set(
  "the a an and or but of to in on at by for with from into onto about above after again also are was were be been being is it its this that these those there here what whats which who whom whose when where why how do does did doing done can could would should will shall may might must have has had having not no yes you your yours me my mine we our us they them their he him his she her i am so if then than too very just only any all some each more most other such please tell give show explain say said file document doc pdf attached attachment page pages one two \u0939\u0948 \u0939\u0948\u0902 \u0925\u093E \u0925\u0947 \u0925\u0940 \u0915\u094D\u092F\u093E \u092F\u0939 \u092F\u0947 \u0935\u0939 \u0935\u0947 \u092E\u0947\u0902 \u0915\u093E \u0915\u0940 \u0915\u0947 \u0915\u094B \u0914\u0930 \u0938\u0947 \u0907\u0938 \u0909\u0938 \u092A\u0930 \u092D\u0940 \u0924\u094B \u0939\u0940 \u0915\u093F \u090F\u0915 \u0932\u093F\u090F \u0915\u0930 \u0915\u0930\u0947\u0902 \u092C\u0924\u093E\u0913 \u092C\u0924\u093E\u0907\u090F \u0938\u092E\u091D\u093E\u0913".split(/\s+/)
);

// src/retrieval/text.ts
var FTS_TOKENIZE = "unicode61 remove_diacritics 2 categories 'L* N* Co M*'";
var FTS_SCHEMA_VERSION = 2;
var ZERO_WIDTH = /\u200B|\u200C|\u200D|\u2060|\uFEFF/g;
function normaliseForIndex(text) {
  return text.normalize("NFC").replace(ZERO_WIDTH, "");
}
function queryWords(text) {
  return [...new Set(normaliseForIndex(text).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean))];
}
var quote = (term) => `"${term.replace(/"/g, '""')}"`;
function ftsQuery(text, options = {}) {
  const normalised = normaliseForIndex(text);
  const phrases = [...normalised.matchAll(/"([^"]{2,})"/g)].map((match) => quote(match[1].trim()));
  const terms = queryWords(normalised.replace(/"[^"]*"/g, " ")).filter((word) => [...word].length >= 2 && !STOPWORDS.has(word)).map((term) => `${quote(term)}${options.prefix ? "*" : ""}`);
  const all = [...phrases, ...terms];
  return all.length ? all.join(" OR ") : null;
}
function ftsTypeahead(text) {
  const words = queryWords(text).slice(0, 12);
  return words.length ? words.map((word) => `${quote(word)}*`).join(" AND ") : null;
}
var NO_SPACE_SCRIPTS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
var FTS_TRIGRAM_TOKENIZE = "trigram";
function needsTrigram(text) {
  return NO_SPACE_SCRIPTS.test(text);
}
function ftsTrigramQuery(text) {
  const runs = [...normaliseForIndex(text).matchAll(new RegExp(`(?:${NO_SPACE_SCRIPTS.source})+`, "gu"))].map(
    (run) => run[0]
  );
  if (!runs.length) return null;
  const long = [...new Set(runs.filter((run) => [...run].length >= 3))];
  const short = [...new Set(runs.filter((run) => [...run].length < 3))];
  return { match: long.length ? long.map(quote).join(" OR ") : null, short };
}

// src/retrieval/time.ts
var DAY = 864e5;
function startOfDay(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function addDays(ms, days) {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}
function dayWindow(dayStart2, days = 1) {
  return [dayStart2, addDays(dayStart2, days)];
}
function startOfWeek(ms) {
  const d = new Date(startOfDay(ms));
  const offset = (d.getDay() + 6) % 7;
  return addDays(d.getTime(), -offset);
}
function monthWindow(year, month) {
  return [new Date(year, month, 1).getTime(), new Date(year, month + 1, 1).getTime()];
}
var MONTHS = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
  \u091C\u0928\u0935\u0930\u0940: 0,
  \u092B\u0930\u0935\u0930\u0940: 1,
  \u092B\u093C\u0930\u0935\u0930\u0940: 1,
  \u092E\u093E\u0930\u094D\u091A: 2,
  \u0905\u092A\u094D\u0930\u0948\u0932: 3,
  \u092E\u0908: 4,
  \u091C\u0942\u0928: 5,
  \u091C\u0941\u0932\u093E\u0908: 6,
  \u0905\u0917\u0938\u094D\u0924: 7,
  \u0938\u093F\u0924\u0902\u092C\u0930: 8,
  \u0938\u093F\u0924\u092E\u094D\u092C\u0930: 8,
  \u0905\u0915\u094D\u091F\u0942\u092C\u0930: 9,
  \u0928\u0935\u0902\u092C\u0930: 10,
  \u0928\u0935\u092E\u094D\u092C\u0930: 10,
  \u0926\u093F\u0938\u0902\u092C\u0930: 11,
  \u0926\u093F\u0938\u092E\u094D\u092C\u0930: 11
};
var WEEKDAYS = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
  \u0930\u0935\u093F\u0935\u093E\u0930: 0,
  \u0938\u094B\u092E\u0935\u093E\u0930: 1,
  \u092E\u0902\u0917\u0932\u0935\u093E\u0930: 2,
  \u092C\u0941\u0927\u0935\u093E\u0930: 3,
  \u0917\u0941\u0930\u0941\u0935\u093E\u0930: 4,
  \u092C\u0943\u0939\u0938\u094D\u092A\u0924\u093F\u0935\u093E\u0930: 4,
  \u0936\u0941\u0915\u094D\u0930\u0935\u093E\u0930: 5,
  \u0936\u0928\u093F\u0935\u093E\u0930: 6
};
var DAY_PARTS = {
  morning: [5, 12],
  afternoon: [12, 17],
  evening: [17, 21],
  night: [21, 29],
  tonight: [21, 29],
  \u0938\u0941\u092C\u0939: [5, 12],
  \u0926\u094B\u092A\u0939\u0930: [12, 17],
  \u0936\u093E\u092E: [17, 21],
  \u0930\u093E\u0924: [21, 29],
  subah: [5, 12],
  dopahar: [12, 17],
  shaam: [17, 21],
  raat: [21, 29]
};
var FULL_WEEKDAYS = "sunday|monday|tuesday|wednesday|thursday|friday|saturday|\u0930\u0935\u093F\u0935\u093E\u0930|\u0938\u094B\u092E\u0935\u093E\u0930|\u092E\u0902\u0917\u0932\u0935\u093E\u0930|\u092C\u0941\u0927\u0935\u093E\u0930|\u0917\u0941\u0930\u0941\u0935\u093E\u0930|\u092C\u0943\u0939\u0938\u094D\u092A\u0924\u093F\u0935\u093E\u0930|\u0936\u0941\u0915\u094D\u0930\u0935\u093E\u0930|\u0936\u0928\u093F\u0935\u093E\u0930";
var NUMBER_WORDS = {
  one: 1,
  a: 1,
  an: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  \u090F\u0915: 1,
  \u0926\u094B: 2,
  \u0924\u0940\u0928: 3,
  \u091A\u093E\u0930: 4,
  \u092A\u093E\u0902\u091A: 5,
  \u092A\u093E\u0901\u091A: 5,
  \u091B\u0939: 6,
  \u0938\u093E\u0924: 7,
  \u0906\u0920: 8,
  \u0928\u094C: 9,
  \u0926\u0938: 10
};
var W = "(?:^|[\\s,.?!(])";
var E = "(?=$|[\\s,.?!)])";
function narrow(window, part) {
  if (!part) return window;
  const hours = DAY_PARTS[part.toLowerCase()];
  if (!hours) return window;
  const day = window[0];
  return [day + hours[0] * 36e5, day + hours[1] * 36e5];
}
function quantity(word) {
  if (/^\d+$/.test(word)) return Number(word);
  return NUMBER_WORDS[word.toLowerCase()] ?? null;
}
var PART = "(morning|afternoon|evening|night|\u0938\u0941\u092C\u0939|\u0926\u094B\u092A\u0939\u0930|\u0936\u093E\u092E|\u0930\u093E\u0924|subah|dopahar|shaam|raat)";
var RULES = [
  // "day before yesterday" / परसों (past preference) / parson
  {
    pattern: new RegExp(`${W}(day before yesterday|\u092A\u0930\u0938\u094B\u0902|parson|parso)(?:\\s+${PART})?${E}`, "iu"),
    window: (m, now) => narrow(dayWindow(addDays(startOfDay(now), -2)), m[2])
  },
  // "yesterday (afternoon)", "kal (shaam)", "कल (रात)" — past preference: कल is yesterday here.
  {
    pattern: new RegExp(`${W}(yesterday|\u0915\u0932|kal|last night)(?:\\s+${PART})?${E}`, "iu"),
    window: (m, now) => narrow(dayWindow(addDays(startOfDay(now), -1)), /last night/i.test(m[1]) ? "night" : m[2])
  },
  // "today", "this afternoon", "tonight", "आज (सुबह)", "aaj"
  {
    pattern: new RegExp(`${W}(today|this ${PART}|tonight|\u0906\u091C|aaj)(?:\\s+${PART})?${E}`, "iu"),
    window: (m, now) => {
      const part = m[2] ?? m[3] ?? (/tonight/i.test(m[1]) ? "night" : void 0);
      return narrow(dayWindow(startOfDay(now)), part);
    }
  },
  // Hindsight's fuzzy spans.
  {
    pattern: new RegExp(`${W}(a )?couple (of )?days ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -3), addDays(startOfDay(now), 0)]
  },
  {
    pattern: new RegExp(`${W}(a )?few days ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -5), addDays(startOfDay(now), -1)]
  },
  {
    pattern: new RegExp(`${W}(a )?couple (of )?weeks ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -21), addDays(startOfDay(now), -6)]
  },
  {
    pattern: new RegExp(`${W}(a )?few weeks ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -35), addDays(startOfDay(now), -13)]
  },
  {
    pattern: new RegExp(`${W}(a )?couple (of )?months ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -90), addDays(startOfDay(now), -29)]
  },
  {
    pattern: new RegExp(`${W}(a )?few months ago${E}`, "iu"),
    window: (_, now) => [addDays(startOfDay(now), -150), addDays(startOfDay(now), -59)]
  },
  // "3 days ago", "two weeks ago", "5 दिन पहले", "2 hafte pehle"
  {
    pattern: new RegExp(
      `${W}(\\d+|one|a|an|two|three|four|five|six|seven|eight|nine|ten|\u090F\u0915|\u0926\u094B|\u0924\u0940\u0928|\u091A\u093E\u0930|\u092A\u093E\u0902\u091A|\u092A\u093E\u0901\u091A|\u091B\u0939|\u0938\u093E\u0924|\u0906\u0920|\u0928\u094C|\u0926\u0938)\\s+(days?|weeks?|months?|years?|\u0926\u093F\u0928|\u0939\u092B\u094D\u0924\u0947|\u0939\u092B\u093C\u094D\u0924\u0947|\u0939\u092B\u094D\u0924\u094B\u0902|\u092E\u0939\u0940\u0928\u0947|\u092E\u0939\u0940\u0928\u094B\u0902|\u0938\u093E\u0932|din|hafte|mahine|saal)\\s+(ago|\u092A\u0939\u0932\u0947|pehle|pahle)${E}`,
      "iu"
    ),
    window: (m, now) => {
      const n = quantity(m[1]);
      if (n === null) return null;
      const unit = m[2].toLowerCase();
      const today = startOfDay(now);
      if (/^(day|दिन|din)/u.test(unit)) return dayWindow(addDays(today, -n));
      if (/^(week|हफ|hafte)/u.test(unit)) {
        const week = startOfWeek(addDays(today, -7 * n));
        return [week, addDays(week, 7)];
      }
      if (/^(month|मही|mahine)/u.test(unit)) {
        const d = new Date(today);
        return monthWindow(d.getFullYear(), d.getMonth() - n);
      }
      const year = new Date(today).getFullYear() - n;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    }
  },
  // "last weekend": the most recent Saturday–Sunday that has ended.
  {
    pattern: new RegExp(`${W}(last weekend|\u092A\u093F\u091B\u0932\u0947 (\u0935\u0940\u0915\u0947\u0902\u0921|\u0938\u092A\u094D\u0924\u093E\u0939\u093E\u0902\u0924))${E}`, "iu"),
    window: (_, now) => {
      const monday = startOfWeek(now);
      const weekend = addDays(monday, -2);
      return [weekend, monday];
    }
  },
  // "last week" / पिछले हफ्ते / pichle hafte: the previous Monday–Sunday.
  {
    pattern: new RegExp(`${W}(last week|previous week|\u092A\u093F\u091B\u0932\u0947 (\u0939\u092B\u094D\u0924\u0947|\u0939\u092B\u093C\u094D\u0924\u0947|\u0938\u092A\u094D\u0924\u093E\u0939)|pichle (hafte|hafta))${E}`, "iu"),
    window: (_, now) => {
      const monday = startOfWeek(now);
      return [addDays(monday, -7), monday];
    }
  },
  {
    pattern: new RegExp(`${W}(this week|\u0907\u0938 (\u0939\u092B\u094D\u0924\u0947|\u0939\u092B\u093C\u094D\u0924\u0947|\u0938\u092A\u094D\u0924\u093E\u0939)|is hafte)${E}`, "iu"),
    window: (_, now) => [startOfWeek(now), addDays(startOfDay(now), 1)]
  },
  {
    pattern: new RegExp(`${W}(last month|previous month|\u092A\u093F\u091B\u0932\u0947 \u092E\u0939\u0940\u0928\u0947|pichle mahine)${E}`, "iu"),
    window: (_, now) => {
      const d = new Date(now);
      return monthWindow(d.getFullYear(), d.getMonth() - 1);
    }
  },
  {
    pattern: new RegExp(`${W}(this month|\u0907\u0938 \u092E\u0939\u0940\u0928\u0947|is mahine)${E}`, "iu"),
    window: (_, now) => {
      const d = new Date(now);
      return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), addDays(startOfDay(now), 1)];
    }
  },
  {
    pattern: new RegExp(`${W}(last year|previous year|\u092A\u093F\u091B\u0932\u0947 \u0938\u093E\u0932|pichle saal)${E}`, "iu"),
    window: (_, now) => {
      const year = new Date(now).getFullYear() - 1;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    }
  },
  // "last Tuesday (afternoon)", "on Monday", "पिछले सोमवार": the most recent such day before today.
  // Short forms ("sat", "wed", "sun") count only after "last"/"on": alone they are ordinary words.
  {
    pattern: new RegExp(
      `${W}(?:(?:last |on |\u092A\u093F\u091B\u0932\u0947 |pichle )(${Object.keys(WEEKDAYS).join("|")})|(${FULL_WEEKDAYS}))(?:\\s+${PART})?${E}`,
      "iu"
    ),
    window: (m, now) => {
      const target = WEEKDAYS[(m[1] ?? m[2]).toLowerCase()];
      if (target === void 0) return null;
      const today = startOfDay(now);
      const back = (new Date(today).getDay() - target + 7) % 7 || 7;
      return narrow(dayWindow(addDays(today, -back)), m[3]);
    }
  },
  // "12 Oct (2026)", "October 12", "12 अक्टूबर"
  {
    pattern: new RegExp(
      `${W}(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${Object.keys(MONTHS).join("|")})|(${Object.keys(MONTHS).join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?)(?:,?\\s+(\\d{4}))?${E}`,
      "iu"
    ),
    window: (m, now) => {
      const month = MONTHS[(m[2] ?? m[3]).toLowerCase()];
      const day = Number(m[1] ?? m[4]);
      if (month === void 0 || day < 1 || day > 31) return null;
      const nowDate = new Date(now);
      let year = m[5] ? Number(m[5]) : nowDate.getFullYear();
      if (!m[5] && new Date(year, month, day).getTime() > now) year -= 1;
      return dayWindow(new Date(year, month, day).getTime());
    }
  },
  // "October 2026", "in March", "अक्टूबर में": the whole month (the most recent one when no year).
  // A month name alone ("May", "Jan") is often a word or a name, so it needs "in"/"during", a year
  // or "में".
  {
    pattern: new RegExp(
      `${W}(in |during )?(${Object.keys(MONTHS).join("|")})(?:\\s+(\\d{4}))?(\\s+\u092E\u0947\u0902)?${E}`,
      "iu"
    ),
    window: (m, now) => {
      if (!m[1] && !m[3] && !m[4]) return null;
      const month = MONTHS[m[2].toLowerCase()];
      if (month === void 0) return null;
      const nowDate = new Date(now);
      let year = m[3] ? Number(m[3]) : nowDate.getFullYear();
      if (!m[3] && month > nowDate.getMonth()) year -= 1;
      return monthWindow(year, month);
    }
  },
  // ISO date.
  {
    pattern: new RegExp(`${W}(\\d{4})-(\\d{2})-(\\d{2})${E}`, "u"),
    window: (m) => dayWindow(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime())
  },
  // "in 2025", "during 2024" (Hindsight: only within a plausible range).
  {
    pattern: new RegExp(`${W}(?:in|during|throughout|year)\\s+(\\d{4})${E}`, "iu"),
    window: (m, now) => {
      const year = Number(m[1]);
      const current = new Date(now).getFullYear();
      if (year < current - 120 || year > current + 20) return null;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    }
  }
];
function parseTimeWindow(question, now = Date.now()) {
  const text = question.normalize("NFC");
  for (const rule of RULES) {
    const match = text.match(rule.pattern);
    if (!match) continue;
    const window = rule.window(match, now);
    if (!window || !(window[1] > window[0])) continue;
    return { start: window[0], end: window[1], phrase: match[0].trim() };
  }
  return null;
}
function withoutTimePhrase(question, window) {
  if (!window) return question;
  return question.normalize("NFC").replace(window.phrase, " ").replace(/\s+/g, " ").trim();
}
function formatDay(ms, locale = "en-GB") {
  return new Date(ms).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function formatItemTime(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, "0");
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${weekday} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function timeAnchor(now = Date.now(), timeZone) {
  const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `Current date: ${formatDay(now)} (${zone}). Dates in earlier messages and retrieved items are when they were written, not today.`;
}
function resolveDatesRule(eventMs) {
  return `This material is from ${formatDay(eventMs)} ${new Date(eventMs).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}. Resolve every relative date ("today", "tomorrow", "next Friday", "kal") against that date, not today, and write the resulting date itself (e.g. "Fri 17 Oct 2026").`;
}

// src/records/service.ts
var RERANK_HEAD = 30;
var MMR_POOL = 60;
var VECTOR_CANDIDATES = 60;
var RecordSearchService = class {
  constructor(deps) {
    this.deps = deps;
  }
  async search(question, options = {}) {
    const now = options.now ?? Date.now();
    const limit = Math.max(1, options.limit ?? 10);
    const window = options.window === void 0 ? parseTimeWindow(question, now) : options.window;
    const filtering = options.timeMode !== "boost";
    const filter = filtering ? window : null;
    const text = filtering ? withoutTimePhrase(question, window) : question;
    const match = options.typeahead ? ftsTypeahead(text) : ftsQuery(text);
    const trigram = needsTrigram(text) ? ftsTrigramQuery(text) : null;
    const searchable = !!match || !!trigram;
    const kinds = options.kinds?.length ? new Set(options.kinds) : null;
    const sources = this.deps.sources.filter((source) => !kinds || kinds.has(source.kind));
    if (!sources.length) return { hits: [], window };
    options.onStatus?.({ kind: "searching", sources: sources.length });
    const candidates = Math.max(limit * 3, 30);
    const perSource = /* @__PURE__ */ new Map();
    const push = (kind, list2) => {
      if (!list2.length) return;
      const lists = perSource.get(kind) ?? [];
      lists.push(list2);
      perSource.set(kind, lists);
    };
    await Promise.all(
      sources.map(async (source) => {
        try {
          if (match) push(source.kind, await source.keyword(match, filter, candidates));
          if (trigram && source.trigram) push(source.kind, await source.trigram(trigram, filter, candidates));
          if (!searchable && filter && source.recent) push(source.kind, await source.recent(filter, candidates));
        } catch (error) {
          this.deps.onWarning?.(`Keyword search failed for ${source.kind}`, error);
        }
      })
    );
    if (searchable && !options.typeahead && options.semantic !== false && this.deps.vectors && this.deps.embed) {
      try {
        const vector = await this.deps.embed.embedQuery(text);
        const near = await this.deps.vectors.search(vector, VECTOR_CANDIDATES, {
          ...kinds ? { kinds } : {},
          window: filter
        });
        const hydrated = new Map((await this.deps.vectors.hydrate(near.map((hit) => hit.key))).map((hit) => [hit.key, hit]));
        const byKind = /* @__PURE__ */ new Map();
        for (const { key: key2 } of near) {
          const hit = hydrated.get(key2);
          if (!hit || kinds && !kinds.has(hit.kind)) continue;
          const list2 = byKind.get(hit.kind) ?? [];
          list2.push(hit);
          byKind.set(hit.kind, list2);
        }
        for (const [kind, list2] of byKind) push(kind, list2);
      } catch (error) {
        this.deps.onWarning?.("Meaning search failed", error);
      }
    }
    const key = (hit) => hit.key;
    const sourceLists = [...perSource.values()].map(
      (lists) => fuseLists(lists.map((items) => ({ items })), key).slice(0, candidates).map((entry) => entry.item)
    );
    if (searchable && this.deps.entities) {
      try {
        const named = await this.deps.entities.recall(text, filter, candidates);
        if (named.length) sourceLists.push(named.filter((hit) => !kinds || kinds.has(hit.kind)));
      } catch (error) {
        this.deps.onWarning?.("People lookup failed", error);
      }
    }
    let fused = fuseLists(sourceLists.map((items) => ({ items })), key).map((entry) => entry.item);
    if (options.exclude) fused = fused.filter((hit) => !options.exclude(hit));
    if (!fused.length) return { hits: [], window };
    const relevance = new Map(fused.map((hit, rank) => [hit.key, rankSeed(rank, fused.length)]));
    if (options.rerank && this.deps.rerank && searchable && fused.length > 1) {
      const head2 = fused.slice(0, RERANK_HEAD);
      options.onStatus?.({ kind: "ranking", results: head2.length });
      try {
        const scores = await this.deps.rerank.rerank(
          text,
          head2.map((hit) => `[Date: ${hit.ts ? formatItemTime(hit.ts) : "unknown"}] ${hit.title}: ${hit.text}`)
        );
        const floor = Math.min(...scores);
        head2.forEach((hit, i) => relevance.set(hit.key, scores[i] ?? 0));
        fused.slice(RERANK_HEAD).forEach(
          (hit, i, tail) => relevance.set(hit.key, Math.max(0, floor) * 0.5 * rankSeed(i, tail.length))
        );
      } catch (error) {
        this.deps.onWarning?.("Reranking failed", error);
      }
    }
    const decays = new Set(this.deps.sources.filter((source) => source.decays).map((source) => source.kind));
    const scored = fused.map((hit) => ({
      ...hit,
      score: combinedScore({
        relevance: relevance.get(hit.key) ?? 0,
        recency: decays.has(hit.kind) ? recencyOf(hit.ts, now) : 0.5,
        temporal: window ? temporalProximity(hit.ts, window) : 0.5,
        evidence: hit.evidence ?? 0.5
      }) * (1 - Math.min(1, Math.max(0, hit.penalty ?? 0)))
    })).sort((a, b) => b.score - a.score);
    const seen = /* @__PURE__ */ new Set();
    const collapsed = scored.filter((hit) => {
      const id = options.collapseKey?.(hit) ?? hit.key;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    const top = collapsed[0]?.score || 1;
    const pool = collapsed.slice(0, Math.min(MMR_POOL, Math.max(limit, 1) * 2));
    const words = new Map(pool.map((hit) => [hit.key, wordSet(`${hit.title} ${hit.text}`)]));
    const head = mmr(
      pool,
      (hit) => hit.score / top,
      (a, b) => setJaccard(words.get(a.key), words.get(b.key)),
      Math.min(limit, pool.length)
    );
    const picked = new Set(head.map((hit) => hit.key));
    const hits = [...head, ...collapsed.filter((hit) => !picked.has(hit.key))].slice(0, limit);
    return { hits, window };
  }
};

// src/documents/split.ts
var CJK = /[\p{Script=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script=Hangul}]/u;
function estimateTokens(text) {
  let units = 0;
  for (const ch of text) units += CJK.test(ch) ? 8 : 3;
  return Math.ceil(units / 12);
}

// src/sanitize.ts
function sanitizePromptExcerpt(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll(/^([ \t]*(?:user|assistant|system|tool|human|ai)[ \t]*:)/gim, "> $1").replaceAll(/^([ \t]*\[(?:source|S?\d+|C\d+)\b)/gim, "> $1");
}

// src/records/blocks.ts
var DEFAULT_LABELS = {
  screen: "Screen moments",
  action: "Actions and to-dos",
  meeting: "Meetings",
  entity: "People and organisations",
  chat: "Chats",
  message: "Messages",
  summary: "Chat summaries",
  memory: "Memories",
  fact: "Facts"
};
function attribute(value) {
  return sanitizePromptExcerpt(value).replace(/"/g, "'").replace(/\s+/g, " ").trim();
}
function recordBlock(query, hits, cite, options = {}) {
  if (!hits.length) return { text: `Nothing in your memory matches "${attribute(query)}".`, cited: [] };
  const maxChars = options.maxChars ?? 600;
  const body = (hit) => {
    const text = hit.text.length > maxChars ? `${hit.text.slice(0, maxChars).trimEnd()}\u2026` : hit.text;
    return hit.title && !text.startsWith(hit.title) ? `${hit.title} \u2014 ${text}` : text;
  };
  const kept = fillByBudget(hits, (hit) => estimateTokens(body(hit)) + 24, options.budgetTokens ?? 1500);
  const ids = new Map(kept.map((hit) => [hit.key, cite(hit)]));
  const labels = { ...DEFAULT_LABELS, ...options.labels };
  const groups = /* @__PURE__ */ new Map();
  for (const hit of kept) {
    const group = groups.get(hit.kind) ?? [];
    group.push(hit);
    groups.set(hit.kind, group);
  }
  const sections = [...groups].map(([kind, group]) => {
    const lines = [...group].sort((a, b) => (a.ts || 0) - (b.ts || 0)).map((hit) => {
      const where = [hit.surface, labels[kind] ?? kind].filter(Boolean).join(" \xB7 ");
      const when = hit.ts ? formatItemTime(hit.ts) : "date unknown";
      return `<source id="S${ids.get(hit.key)}" document="${attribute(where)}" at="${attribute(when)}">
${sanitizePromptExcerpt(body(hit))}
</source>`;
    });
    return `${labels[kind] ?? kind}:
${lines.join("\n")}`;
  });
  return {
    text: `From your memory for "${attribute(query)}" (each with the date it happened). Cite what you use by its tag, like [S${ids.values().next().value}]. When items disagree, the latest is current.
` + sections.join("\n\n"),
    cited: kept
  };
}

// src/retrieval/due.ts
var NUMBER_WORDS2 = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  ten: 10
};
function dayStart(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays2(d, days) {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}
function endOfDay(d) {
  return addDays2(dayStart(d.getTime()), 1).getTime() - 1;
}
function timeOfDay(phrase) {
  const match = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(phrase);
  if (!match) return null;
  if (match[3]) {
    let hours2 = Number(match[1]) % 12;
    if (match[3] === "pm") hours2 += 12;
    return [hours2, Number(match[2] ?? 0)];
  }
  const hours = Number(match[4]);
  return hours < 24 ? [hours, Number(match[5])] : null;
}
var LATIN_MONTHS = Object.keys(MONTHS).filter((name) => /^[a-z]+$/.test(name));
var LATIN_WEEKDAYS = Object.keys(WEEKDAYS).filter((name) => /^[a-z]+$/.test(name));
function dueDay(phrase, fromMs) {
  const today = dayStart(fromMs);
  if (/\b(day after tomorrow|parso|parson)\b|परसों/.test(phrase)) return addDays2(today, 2);
  if (/\b(tomorrow|tmrw|tmr|next day|kal)\b|कल/.test(phrase)) return addDays2(today, 1);
  const inDays = /\b(?:in|within)\s+(\d+|a|an|one|two|three|four|five|six|seven|ten)\s+(day|week|month)s?\b/.exec(phrase);
  if (inDays) {
    const n = /^\d+$/.test(inDays[1]) ? Number(inDays[1]) : NUMBER_WORDS2[inDays[1]] ?? 1;
    if (inDays[2] === "day") return addDays2(today, n);
    if (inDays[2] === "week") return addDays2(today, 7 * n);
    const month = new Date(today);
    month.setMonth(month.getMonth() + n);
    return month;
  }
  const monday = addDays2(today, -((today.getDay() + 6) % 7));
  if (/\b(next week)\b/.test(phrase)) return addDays2(monday, 13);
  if (/\b(this week|end of (the )?week|eow|by (the )?weekend|this weekend)\b/.test(phrase)) return addDays2(monday, 6);
  if (/\b(next month)\b/.test(phrase)) return new Date(today.getFullYear(), today.getMonth() + 2, 0);
  if (/\b(this month|end of (the )?month|eom|month end)\b/.test(phrase))
    return new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(phrase);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const monthNames = LATIN_MONTHS.join("|");
  const withYear = new RegExp(
    `\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})|(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?),?\\s+(\\d{4})\\b`
  ).exec(phrase);
  if (withYear) {
    const month = MONTHS[withYear[2] ?? withYear[3]];
    const day = Number(withYear[1] ?? withYear[4]);
    if (day >= 1 && day <= 31) return new Date(Number(withYear[5]), month, day);
  }
  const dayMonth = new RegExp(
    `\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})|(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?)\\b(?!,?\\s*\\d{4})`
  ).exec(phrase);
  if (dayMonth) {
    const month = MONTHS[dayMonth[2] ?? dayMonth[3]];
    const day = Number(dayMonth[1] ?? dayMonth[4]);
    if (day >= 1 && day <= 31) {
      let date = new Date(today.getFullYear(), month, day);
      if (date.getTime() < today.getTime()) date = new Date(today.getFullYear() + 1, month, day);
      return date;
    }
  }
  const weekday = new RegExp(`\\b(next\\s+)?(${LATIN_WEEKDAYS.join("|")})\\b`).exec(phrase);
  if (weekday) {
    const target = WEEKDAYS[weekday[2]];
    if (weekday[1]) return addDays2(monday, 7 + (target + 6) % 7);
    return addDays2(today, (target - today.getDay() + 7) % 7);
  }
  const sameDay2 = /\b(today|tonight|eod|end of (the )?day|asap|now|immediately|right away|cob|eob)\b|आज/;
  return sameDay2.test(phrase) ? today : null;
}
function resolveDueAt(phrase, fromMs) {
  const text = (phrase ?? "").normalize("NFC").toLowerCase().trim();
  if (!text || !Number.isFinite(fromMs)) return null;
  let day = dueDay(text, fromMs);
  if (!day) {
    const window = parseTimeWindow(text, fromMs);
    if (window && window.end > fromMs) day = new Date(window.end - 1);
  }
  if (!day) return null;
  const time = timeOfDay(text);
  if (!time) return endOfDay(day);
  const at = dayStart(day.getTime());
  at.setHours(time[0], time[1], 0, 0);
  return at.getTime();
}

// src/retrieval/int8.ts
function calibrate(sample, dimensions) {
  const min = new Float32Array(dimensions).fill(Infinity);
  const max = new Float32Array(dimensions).fill(-Infinity);
  for (const vector of sample) {
    for (let i = 0; i < dimensions; i++) {
      const value = vector[i] ?? 0;
      if (value < min[i]) min[i] = value;
      if (value > max[i]) max[i] = value;
    }
  }
  const step = new Float32Array(dimensions);
  for (let i = 0; i < dimensions; i++) {
    if (!Number.isFinite(min[i])) {
      min[i] = -1;
      max[i] = 1;
    }
    step[i] = (max[i] - min[i]) / 255 || 1;
  }
  return { min, step };
}
function quantize(vector, calibration) {
  const { min, step } = calibration;
  const out = new Int8Array(min.length);
  for (let i = 0; i < min.length; i++) {
    const level = Math.floor(((vector[i] ?? 0) - min[i]) / step[i]);
    out[i] = Math.max(0, Math.min(255, level)) - 128;
  }
  return out;
}
var Int8Index = class {
  constructor(dimensions, calibration, capacity = 1024) {
    this.dimensions = dimensions;
    this.calibration = calibration;
    this.rows = new Int8Array(capacity * dimensions);
  }
  keys = [];
  slots = /* @__PURE__ */ new Map();
  rows;
  free = [];
  get size() {
    return this.slots.size;
  }
  has(key) {
    return this.slots.has(key);
  }
  add(key, vector) {
    if (vector.length !== this.dimensions) return;
    let slot = this.slots.get(key);
    if (slot === void 0) {
      slot = this.free.pop() ?? this.keys.length;
      if ((slot + 1) * this.dimensions > this.rows.length) {
        const grown = new Int8Array(Math.max(this.rows.length * 2, (slot + 1) * this.dimensions));
        grown.set(this.rows);
        this.rows = grown;
      }
      this.keys[slot] = key;
      this.slots.set(key, slot);
    }
    this.rows.set(quantize(vector, this.calibration), slot * this.dimensions);
  }
  remove(key) {
    const slot = this.slots.get(key);
    if (slot === void 0) return;
    this.slots.delete(key);
    this.keys[slot] = "";
    this.free.push(slot);
  }
  /**
   * The `limit` closest keys by dot product (vectors are normalised, so this is cosine). `accept`
   * filters keys (kind, time); `rescore` returns exact float vectors for a shortlist of keys, and the
   * shortlist (limit × oversample) is re-ranked with them.
   */
  search(query, limit, options = {}) {
    const d = this.dimensions;
    const { min, step } = this.calibration;
    const scaled = new Float32Array(d);
    let offset = 0;
    for (let i = 0; i < d; i++) {
      const q = query[i] ?? 0;
      scaled[i] = q * step[i];
      offset += q * (128 * step[i] + min[i]);
    }
    const shortlist = Math.max(limit, limit * (options.oversample ?? 4));
    const slots = [];
    const scores = new Float32Array(this.keys.length);
    for (let slot = 0; slot < this.keys.length; slot++) {
      const key = this.keys[slot];
      if (!key || options.accept && !options.accept(key)) continue;
      let dot = offset;
      const base = slot * d;
      for (let i = 0; i < d; i++) dot += scaled[i] * this.rows[base + i];
      scores[slot] = dot;
      slots.push(slot);
    }
    slots.sort((a, b) => scores[b] - scores[a]);
    const best = slots.slice(0, shortlist).map((slot) => ({ key: this.keys[slot], score: scores[slot] }));
    if (!options.rescore || !best.length) return best.slice(0, limit);
    const exact = options.rescore(best.map((hit) => hit.key));
    const rescored = best.map((hit) => {
      const vector = exact.get(hit.key);
      if (!vector) return hit;
      let dot = 0;
      for (let i = 0; i < d; i++) dot += (query[i] ?? 0) * (vector[i] ?? 0);
      return { key: hit.key, score: dot };
    });
    return rescored.sort((a, b) => b.score - a.score).slice(0, limit);
  }
};

// src/retrieval/cite.ts
var CitationRegistry = class {
  order = [];
  index = /* @__PURE__ */ new Map();
  constructor(initial = []) {
    for (const source of initial) this.cite(source);
  }
  /** The 1-based number of `source`, adding it when new. */
  cite(source) {
    const known = this.index.get(source.key);
    if (known !== void 0) return known;
    this.order.push(source);
    this.index.set(source.key, this.order.length);
    return this.order.length;
  }
  get sources() {
    return [...this.order];
  }
  get size() {
    return this.order.length;
  }
};
var CITED_SENTENCES_SCHEMA = {
  type: "object",
  properties: {
    sentences: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          cites: { type: "array", items: { type: "string" } }
        },
        required: ["text", "cites"],
        additionalProperties: false
      }
    }
  },
  required: ["sentences"],
  additionalProperties: false
};
var CITED_SENTENCES_FORMAT = {
  type: "json_schema",
  json_schema: { name: "cited_sentences", schema: CITED_SENTENCES_SCHEMA, strict: true }
};
function keepCitedSentences(reply, ids) {
  let parsed;
  try {
    parsed = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
  } catch {
    return [];
  }
  const sentences = parsed.sentences;
  if (!Array.isArray(sentences)) return [];
  return sentences.flatMap((sentence) => {
    const text = typeof sentence?.text === "string" ? sentence.text.trim() : "";
    const cites = Array.isArray(sentence?.cites) ? sentence.cites.filter((cite) => typeof cite === "string") : [];
    if (!text || cites.length === 0 || !cites.every((cite) => ids.has(cite))) return [];
    const clean = stripInlineCites(text);
    return clean ? [{ text: clean, cites }] : [];
  });
}
var INLINE_CITES = /\s*\[\s*"?[A-Z]\d+"?(?:\s*,\s*"?[A-Z]\d+"?)*\s*\]/g;
var DANGLING_CITE = /\s*\[\s*"?\s*$/;
function stripInlineCites(text) {
  const stripped = text.replace(INLINE_CITES, "");
  if (!DANGLING_CITE.test(stripped)) return stripped.trim();
  const cut = stripped.replace(DANGLING_CITE, "").trim();
  return cut && /[\p{L}\p{N}]$/u.test(cut) ? `${cut}.` : cut;
}
function quoteAppears(quote2, text) {
  const squash = (value) => value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
  const needle = squash(quote2);
  return needle.length > 0 && squash(text).includes(needle);
}

// src/records/meeting.ts
function formatTurnTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const pad = (n) => String(n).padStart(2, "0");
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
function transcriptLine(startSeconds, speaker, text) {
  return `[${formatTurnTime(startSeconds)}] ${speaker}: ${text.trim()}`;
}
var TIME_PREFIX = /^\[(\d{1,2}:\d{2}(?::\d{2})?)\]/;
var SPEAKER_PREFIX = /^(you|them|speaker \d+)\s*:/i;
function parseTranscriptLine(line) {
  let rest = line.trimStart();
  let time = null;
  const timeMatch = TIME_PREFIX.exec(rest);
  if (timeMatch) {
    time = timeMatch[1] ?? null;
    rest = rest.slice(timeMatch[0].length).trimStart();
  }
  let speaker = null;
  const speakerMatch = SPEAKER_PREFIX.exec(rest);
  if (speakerMatch) {
    const rawSpeaker = speakerMatch[1];
    speaker = rawSpeaker.charAt(0).toUpperCase() + rawSpeaker.slice(1).toLowerCase();
    rest = rest.slice(speakerMatch[0].length);
  }
  return { time, speaker, text: rest.trim() };
}
function meetingDocumentText(transcript) {
  return transcript.split("\n").map((line) => line.trim()).filter(Boolean).join("\n\n");
}
function splitText(text, maxTokens, countTokens) {
  if (countTokens(text) <= maxTokens) return [text];
  const charsPerToken = Math.max(1, text.length / Math.max(1, countTokens(text)));
  const maxChars = Math.max(80, Math.floor(maxTokens * charsPerToken));
  const sentences = text.match(/[^.!?।]+(?:[.!?।]+["')\]]*\s*)?/gu) ?? [text];
  const pieces = [];
  let current = "";
  for (const sentence of sentences) {
    if (current && (current + sentence).length > maxChars) {
      pieces.push(current.trim());
      current = "";
    }
    if (sentence.length > maxChars) {
      for (let i = 0; i < sentence.length; i += maxChars) pieces.push(sentence.slice(i, i + maxChars).trim());
      continue;
    }
    current += sentence;
  }
  if (current.trim()) pieces.push(current.trim());
  return pieces.filter(Boolean);
}
function meetingTurns(transcript, maxTurnTokens, countTokens) {
  const turns = [];
  for (const line of transcript.split("\n")) {
    const parsed = parseTranscriptLine(line);
    if (!parsed.text) continue;
    for (const piece of splitText(parsed.text, maxTurnTokens, countTokens)) {
      turns.push({ id: `T${turns.length + 1}`, time: parsed.time, speaker: parsed.speaker, text: piece });
    }
  }
  return turns;
}
function renderTurn(turn) {
  return `${turn.id}${turn.time ? ` [${turn.time}]` : ""}${turn.speaker ? ` ${turn.speaker}:` : ""} ${turn.text}`;
}
function packTurns(turns, budgetTokens, countTokens, overlap = 0.05) {
  if (!turns.length) return [];
  const cost = turns.map((turn) => countTokens(renderTurn(turn)) + 1);
  const chunks = [];
  let start = 0;
  while (start < turns.length) {
    let end = start;
    let used = 0;
    while (end < turns.length && (end === start || used + cost[end] <= budgetTokens)) {
      used += cost[end];
      end++;
    }
    chunks.push(turns.slice(start, end));
    if (end >= turns.length) break;
    let next = end;
    let carried = 0;
    while (next - 1 > start && carried + cost[next - 1] <= overlap * budgetTokens) {
      carried += cost[next - 1];
      next--;
    }
    start = next;
  }
  assertCovered(turns, chunks);
  return chunks;
}
function assertCovered(turns, chunks) {
  const seen = new Set(chunks.flatMap((chunk) => chunk.map((turn) => turn.id)));
  const missing = turns.filter((turn) => !seen.has(turn.id)).map((turn) => turn.id);
  if (missing.length) throw new Error(`Meeting chunks left out turns ${missing.slice(0, 10).join(", ")}`);
}
var NULLABLE_STRING = { type: ["string", "null"] };
var MEETING_MAP_SCHEMA = {
  type: "object",
  properties: {
    notes: {
      type: "array",
      items: {
        type: "object",
        properties: { text: { type: "string" }, turns: { type: "array", items: { type: "string" } } },
        required: ["text", "turns"],
        additionalProperties: false
      }
    },
    decisions: {
      type: "array",
      items: {
        type: "object",
        properties: { text: { type: "string" }, turn_id: NULLABLE_STRING },
        required: ["text", "turn_id"],
        additionalProperties: false
      }
    },
    action_items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          task: { type: "string" },
          owner: NULLABLE_STRING,
          due: NULLABLE_STRING,
          due_date: NULLABLE_STRING,
          turn_id: { type: "string" },
          quote: { type: "string" }
        },
        required: ["task", "owner", "due", "due_date", "turn_id", "quote"],
        additionalProperties: false
      }
    },
    updates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ref: { type: "string" },
          kind: { type: "string", enum: ["changed", "reassigned", "done", "cancelled"] },
          new_owner: NULLABLE_STRING,
          new_due: NULLABLE_STRING,
          new_due_date: NULLABLE_STRING,
          turn_id: { type: "string" },
          quote: { type: "string" }
        },
        required: ["ref", "kind", "new_owner", "new_due", "new_due_date", "turn_id", "quote"],
        additionalProperties: false
      }
    }
  },
  required: ["notes", "decisions", "action_items", "updates"],
  additionalProperties: false
};
var MEETING_MAP_FORMAT = {
  type: "json_schema",
  json_schema: { name: "meeting_part", schema: MEETING_MAP_SCHEMA, strict: true }
};
function meetingMapPrompt(input) {
  const scope = input.parts > 1 ? `part ${input.part} of ${input.parts} of a meeting transcript` : "a meeting transcript";
  return `${input.notice ? `${input.notice}

` : ""}You read ${scope} and record what was said, for a record the user relies on.
${resolveDatesRule(input.startedMs)}
Lines look like "T12 [04:31] You: \u2026". "You" is the user (me); "Them" is the other side of the call. Lines with no speaker are unlabelled.

Return JSON with four lists (use an empty list when there is nothing):
- "notes": every distinct fact, number, name, date, question, problem and opinion stated, each as one short sentence, with the ids of the turns it comes from in "turns". Keep numbers, names and dates exactly. Add nothing that was not said.
- "decisions": what the participants explicitly agreed or decided, with the turn id.
- "action_items": only EXPLICIT commitments ("I'll send\u2026", "we will\u2026") and direct requests that were accepted or plainly assigned to someone. Do not turn proposals, ideas, suggestions, advice or "we could\u2026" into commitments. "task" = a short imperative (at most ~12 words). "owner" = "You" when the user must do it, otherwise the person's name as said, or null when nobody is named. "due" = the deadline words as said, or null. "due_date" = that deadline as YYYY-MM-DD resolved against the meeting date, or null. "turn_id" = the turn that states it. "quote" = words copied exactly from that turn.
- "updates": what this part changes about the OPEN ITEMS below, by their id in "ref": "changed" (new terms or deadline), "reassigned" (new owner), "done" (said to be finished), "cancelled" (withdrawn or no longer needed). "new_owner", "new_due" and "new_due_date" are null when unchanged; "turn_id" and "quote" come from the turn that says it. A task first raised in this part belongs in "action_items", not here.

OPEN ITEMS (from earlier in the meeting):
${input.openItems || "(none)"}

Transcript${input.parts > 1 ? ` part ${input.part} of ${input.parts}` : ""}:
"""
${input.turns.map(renderTurn).join("\n")}
"""

JSON only.`;
}
var UPDATE_KINDS = /* @__PURE__ */ new Set(["changed", "reassigned", "done", "cancelled"]);
function str(value) {
  return typeof value === "string" ? value.trim() : "";
}
function nullableStr(value) {
  const text = str(value);
  return text && !/^(null|none|n\/a|unknown)$/i.test(text) ? text : null;
}
function list(value) {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === "object" && entry !== null) : [];
}
function parseMeetingMap(reply) {
  let parsed;
  try {
    const value = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    parsed = value;
  } catch {
    return null;
  }
  return {
    notes: list(parsed.notes).flatMap((note) => {
      const text = str(note.text);
      const turns = Array.isArray(note.turns) ? note.turns.map(str).filter(Boolean) : [];
      return text ? [{ text, turns }] : [];
    }),
    decisions: list(parsed.decisions).flatMap((decision) => {
      const text = str(decision.text);
      return text ? [{ text, turnId: nullableStr(decision.turn_id) }] : [];
    }),
    items: list(parsed.action_items).flatMap((item) => {
      const task = str(item.task);
      const turnId = str(item.turn_id);
      const quote2 = str(item.quote);
      if (!task || !turnId || !quote2) return [];
      return [
        {
          task,
          owner: nullableStr(item.owner),
          due: nullableStr(item.due),
          dueDate: nullableStr(item.due_date),
          turnId,
          quote: quote2
        }
      ];
    }),
    updates: list(parsed.updates).flatMap((update) => {
      const kind = str(update.kind);
      const ref = str(update.ref);
      const turnId = str(update.turn_id);
      const quote2 = str(update.quote);
      if (!UPDATE_KINDS.has(kind) || !ref || !turnId || !quote2) return [];
      return [
        {
          ref,
          kind,
          newOwner: nullableStr(update.new_owner),
          newDue: nullableStr(update.new_due),
          newDueDate: nullableStr(update.new_due_date),
          turnId,
          quote: quote2
        }
      ];
    })
  };
}
function numbersOf(text) {
  return [...new Set(text.match(/\d+(?:[.,:]\d+)*/g) ?? [])].sort().join(" ");
}
function sameOwner(a, b) {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}
function sameDay(a, b) {
  return !a || !b || a.trim().toLowerCase() === b.trim().toLowerCase();
}
function sameStatement(a, b, threshold) {
  return numbersOf(a) === numbersOf(b) && jaccard(a, b) >= threshold;
}
var MeetingDigest = class {
  notes = [];
  decisions = [];
  items = [];
  turns;
  /** Items and updates dropped because their quote is not in the turn they name. */
  dropped = 0;
  constructor(turns) {
    this.turns = new Map(turns.map((turn) => [turn.id, turn]));
  }
  /** The turn `turnId` names, when `quote` is really in it. */
  grounded(turnId, quote2) {
    const turn = this.turns.get(turnId.trim().toUpperCase());
    return turn && quoteAppears(quote2, turn.text) ? turn : null;
  }
  add(map) {
    for (const note of map.notes) {
      const turns = note.turns.map((id) => id.trim().toUpperCase()).filter((id) => this.turns.has(id));
      const known = this.notes.find((existing) => sameStatement(existing.text, note.text, 0.8));
      if (known) {
        for (const id of turns) if (!known.turns.includes(id)) known.turns.push(id);
        continue;
      }
      this.notes.push({ text: note.text, turns });
    }
    for (const decision of map.decisions) {
      if (this.decisions.some((existing) => sameStatement(existing.text, decision.text, 0.8))) continue;
      const turnId = decision.turnId?.trim().toUpperCase() ?? null;
      this.decisions.push({ text: decision.text, turnId: turnId && this.turns.has(turnId) ? turnId : null });
    }
    for (const candidate of map.items) {
      const turn = this.grounded(candidate.turnId, candidate.quote);
      if (!turn) {
        this.dropped++;
        continue;
      }
      const duplicate = this.items.find(
        (item) => item.turnId === turn.id && (quoteAppears(item.quote, candidate.quote) || quoteAppears(candidate.quote, item.quote)) || sameOwner(item.owner, candidate.owner) && sameDay(item.dueDate ?? item.due, candidate.dueDate ?? candidate.due) && sameStatement(item.task, candidate.task, 0.6)
      );
      if (duplicate) {
        duplicate.due = duplicate.due ?? candidate.due;
        duplicate.dueDate = duplicate.dueDate ?? candidate.dueDate;
        continue;
      }
      this.items.push({
        id: `A${this.items.length + 1}`,
        task: candidate.task,
        owner: candidate.owner,
        due: candidate.due,
        dueDate: candidate.dueDate,
        turnId: turn.id,
        quote: candidate.quote,
        status: "open",
        history: []
      });
    }
    for (const update of map.updates) {
      const item = this.items.find((existing) => existing.id === update.ref.trim().toUpperCase());
      const turn = this.grounded(update.turnId, update.quote);
      if (!item || !turn) {
        this.dropped++;
        continue;
      }
      if (update.newOwner && (update.kind === "reassigned" || update.kind === "changed")) item.owner = update.newOwner;
      if (update.newDue || update.newDueDate) {
        item.due = update.newDue ?? item.due;
        item.dueDate = update.newDueDate ?? null;
      }
      if (update.kind === "done") item.status = "done";
      if (update.kind === "cancelled") item.status = "withdrawn";
      item.history.push({ kind: update.kind, turnId: turn.id, quote: update.quote });
    }
  }
  /** The items still open, one compact line each, for the next chunk's prompt. */
  openItemsList(limit = 40) {
    return this.items.filter((item) => item.status === "open").slice(-limit).map(
      (item) => `${item.id} | ${item.task} | owner: ${item.owner ?? "unnamed"} | due: ${item.dueDate ?? item.due ?? "none"}`
    ).join("\n");
  }
  /** What the reduce step reads: notes in order, then decisions, then items with their final state. */
  reduceLines() {
    const turnTime = (id) => {
      const time = id ? this.turns.get(id)?.time : null;
      return time ? `[${time}] ` : "";
    };
    return [
      ...this.notes.map((note) => `- ${turnTime(note.turns[0] ?? null)}${note.text}`),
      ...this.decisions.map((decision) => `- Decision: ${decision.text}`),
      ...this.items.map((item) => {
        const state = item.status === "open" ? "" : item.status === "done" ? " (done during the meeting)" : " (withdrawn)";
        const due = item.dueDate ?? item.due;
        return `- Action item: ${item.task}${item.owner ? ` (owner: ${item.owner})` : ""}${due ? ` (due: ${due})` : ""}${state}`;
      })
    ];
  }
};
var MEETING_SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    people: { type: "array", items: { type: "string" } }
  },
  required: ["title", "summary", "people"],
  additionalProperties: false
};
var MEETING_SUMMARY_FORMAT = {
  type: "json_schema",
  json_schema: { name: "meeting_summary", schema: MEETING_SUMMARY_SCHEMA, strict: true }
};
function summaryWordTarget(transcriptWords) {
  return Math.min(700, Math.max(80, Math.round(transcriptWords / 15)));
}
function meetingReducePrompt(input) {
  const task = input.final ? "Write the summary of this meeting." : "Condense these notes from part of a longer meeting into fewer notes; another pass writes the summary.";
  return `${input.notice ? `${input.notice}

` : ""}Below are notes taken, in order, from a meeting held on ${formatDay(input.startedMs)}. ${task}

Rules:
- Fold duplicates into one statement.
- Keep every distinct fact, number, name, date and decision.
- Add nothing that is not in the notes. Do not turn proposals into commitments.
- Write about the meeting itself, never about "notes", "parts" or "the transcript".
- Name the real people and companies; never write "the other person" or "the client" when a name is present.
- Next steps are only the action items listed; say when one was done during the meeting or withdrawn.
- About ${input.targetWords} words.

Return JSON: {"title": "<3-7 word title naming the actual topic>", "summary": "<the ${input.final ? "summary" : "condensed notes"}>", "people": ["<full names of people named in the notes>"]}

Notes:
${input.lines.join("\n")}`;
}
function parseMeetingSummary(reply) {
  try {
    const value = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const summary = str(value.summary);
    if (!summary) return null;
    return {
      title: str(value.title),
      summary,
      people: Array.isArray(value.people) ? value.people.map(str).filter((name) => name.length > 1) : []
    };
  } catch {
    return null;
  }
}
function groupLines(lines, budgetTokens, countTokens) {
  const groups = [];
  let current = [];
  let used = 0;
  for (const line of lines) {
    const cost = countTokens(line) + 1;
    if (current.length && used + cost > budgetTokens) {
      groups.push(current);
      current = [];
      used = 0;
    }
    current.push(line);
    used += cost;
  }
  if (current.length) groups.push(current);
  return groups;
}
var MAX_REDUCE_ROUNDS = 4;
async function reduceMeetingNotes(input) {
  let lines = input.lines;
  if (!lines.length) return null;
  const targetWords = summaryWordTarget(input.transcriptWords);
  const reduceOnce = async (group, words, final) => parseMeetingSummary(
    await input.complete(
      meetingReducePrompt({ lines: group, startedMs: input.startedMs, targetWords: words, final, notice: input.notice }),
      Math.min(2048, words * 2 + 300)
    )
  );
  const size = (group) => input.countTokens(group.join("\n"));
  for (let round = 0; size(lines) > input.budgetTokens && round < MAX_REDUCE_ROUNDS; round++) {
    const groups = groupLines(lines, input.budgetTokens, input.countTokens);
    if (groups.length < 2) break;
    const share = Math.max(80, Math.round(targetWords * 2 / groups.length));
    const condensed = [];
    for (const group of groups) {
      const result = await reduceOnce(group, share, false);
      condensed.push(...result?.summary ? [result.summary] : group);
    }
    lines = condensed;
  }
  return reduceOnce(lines, targetWords, true);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CITED_SENTENCES_FORMAT,
  CITED_SENTENCES_SCHEMA,
  CitationRegistry,
  DAY_MS,
  FTS_SCHEMA_VERSION,
  FTS_TOKENIZE,
  FTS_TRIGRAM_TOKENIZE,
  Int8Index,
  MEETING_MAP_FORMAT,
  MEETING_MAP_SCHEMA,
  MEETING_SUMMARY_FORMAT,
  MEETING_SUMMARY_SCHEMA,
  MeetingDigest,
  RRF_K60,
  RecordSearchService,
  calibrate,
  combinedScore,
  describeRecordStatus,
  fillByBudget,
  formatDay,
  formatItemTime,
  formatTurnTime,
  ftsQuery,
  ftsTrigramQuery,
  ftsTypeahead,
  fuseLists,
  groupLines,
  jaccard,
  keepCitedSentences,
  meetingDocumentText,
  meetingMapPrompt,
  meetingReducePrompt,
  meetingTurns,
  mmr,
  needsTrigram,
  normaliseForIndex,
  packTurns,
  parseMeetingMap,
  parseMeetingSummary,
  parseTimeWindow,
  parseTranscriptLine,
  quantize,
  quoteAppears,
  rankSeed,
  recencyOf,
  recordBlock,
  reduceMeetingNotes,
  renderTurn,
  resolveDatesRule,
  resolveDueAt,
  setJaccard,
  summaryWordTarget,
  temporalProximity,
  timeAnchor,
  transcriptLine,
  withoutTimePhrase,
  wordSet
});
