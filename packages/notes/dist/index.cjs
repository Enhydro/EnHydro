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

// src/index.ts
var index_exports = {};
__export(index_exports, {
  DEFAULT_PAGE_VIEW_SUPPORT: () => DEFAULT_PAGE_VIEW_SUPPORT,
  HISTORY_RULES: () => HISTORY_RULES,
  LinkIndex: () => LinkIndex,
  NOTE_EXT: () => NOTE_EXT,
  TOC_MARKER: () => TOC_MARKER,
  WIKI_INNER: () => WIKI_INNER,
  WRITTEN_REASONS: () => WRITTEN_REASONS,
  applyBlockEdits: () => applyBlockEdits,
  applyTextChanges: () => applyTextChanges,
  basename: () => basename,
  blockText: () => blockText,
  buildGraph: () => buildGraph,
  charCount: () => charCount,
  codeRanges: () => codeRanges,
  conflictCopyPath: () => conflictCopyPath,
  dirname: () => dirname,
  encodeLinkPath: () => encodeLinkPath,
  excerptOf: () => excerptOf,
  expandMoves: () => expandMoves,
  frontmatterAliases: () => frontmatterAliases,
  frontmatterTags: () => frontmatterTags,
  headingKey: () => headingKey,
  isNote: () => isNote,
  isTocLine: () => isTocLine,
  join: () => join,
  joinFrontmatter: () => joinFrontmatter,
  lastWritten: () => lastWritten,
  linkName: () => linkName,
  localDay: () => localDay,
  mergeHistories: () => mergeHistories,
  movedHistoryPath: () => movedHistoryPath,
  normalize: () => normalize,
  pageViewBlockers: () => pageViewBlockers,
  parseFrontmatter: () => parseFrontmatter,
  parseNote: () => parseNote,
  planExternalChange: () => planExternalChange,
  planRecord: () => planRecord,
  planRename: () => planRename,
  planSave: () => planSave,
  pruneVersions: () => pruneVersions,
  relative: () => relative,
  saveChangedBlocks: () => saveChangedBlocks,
  splitBlocks: () => splitBlocks,
  splitFrontmatter: () => splitFrontmatter,
  tableOfContents: () => tableOfContents,
  titleOf: () => titleOf,
  wordCount: () => wordCount
});
module.exports = __toCommonJS(index_exports);

// src/frontmatter.ts
var FM_RE = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;
function splitFrontmatter(text) {
  const m = FM_RE.exec(text);
  if (!m) return { frontmatter: "", yaml: "", body: text, bodyStart: 0 };
  return { frontmatter: m[0], yaml: m[1] ?? "", body: text.slice(m[0].length), bodyStart: m[0].length };
}
function joinFrontmatter(frontmatter, body) {
  return frontmatter + body;
}
function stripInlineComment(v) {
  for (let i = 1; i < v.length; i++) {
    if (v[i] === "#" && /\s/.test(v[i - 1]) && v.indexOf("\n", i) === -1) {
      let start = i - 1;
      while (start > 0 && /\s/.test(v[start - 1])) start--;
      return v.slice(0, start);
    }
  }
  return v;
}
function scalar(raw) {
  const v = raw.trim();
  if (v === "" || v === "~" || v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+(?:\.\d+)?$/.test(v)) return Number(v);
  if (v.startsWith('"') && v.endsWith('"') || v.startsWith("'") && v.endsWith("'")) {
    const inner = v.slice(1, -1);
    return v[0] === '"' ? inner.replace(/\\"/g, '"').replace(/\\n/g, "\n") : inner.replace(/''/g, "'");
  }
  return stripInlineComment(v);
}
function inlineList(raw) {
  const inner = raw.trim().slice(1, -1);
  const out = [];
  let cur = "";
  let quote = "";
  let depth = 0;
  for (const ch of inner) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === "[") {
      depth++;
      cur += ch;
    } else if (ch === "]") {
      depth--;
      cur += ch;
    } else if (ch === "," && depth === 0) {
      if (cur.trim()) out.push(scalar(cur));
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(scalar(cur));
  return out;
}
function parseFrontmatter(yaml) {
  const out = {};
  const lines = yaml.split(/\r?\n/);
  let key = null;
  for (const line of lines) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const trimmed = line.trimStart();
    if (key && trimmed.length > 1 && trimmed[0] === "-" && /\s/.test(trimmed[1])) {
      const cur = out[key];
      const list = Array.isArray(cur) ? cur : [];
      list.push(scalar(trimmed.slice(2)));
      out[key] = list;
      continue;
    }
    if (line.length > 0 && !/\s/.test(line[0]) && line[0] !== ":" && line[0] !== "#") {
      const colonIdx = line.indexOf(":");
      if (colonIdx > 0) {
        const afterColon = line.slice(colonIdx + 1);
        if (afterColon.length === 0 || /\s/.test(afterColon[0])) {
          key = line.slice(0, colonIdx).trim();
          const raw = afterColon.trim();
          if (raw.startsWith("[") && raw.endsWith("]")) out[key] = inlineList(raw);
          else if (raw === "" || raw === "|" || raw === ">") out[key] = raw ? "" : null;
          else out[key] = scalar(raw);
          continue;
        }
      }
    }
    if (key && typeof out[key] === "string") out[key] = `${out[key]}${out[key] ? "\n" : ""}${line.trim()}`;
  }
  return out;
}
function stringsOf(v) {
  if (v === void 0 || v === null) return [];
  if (Array.isArray(v)) return v.flatMap((x) => stringsOf(x));
  return String(v).split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
}
function frontmatterTags(data) {
  return [...stringsOf(data.tags), ...stringsOf(data.tag)].map((t) => t.replace(/^#/, "")).filter(Boolean);
}
function frontmatterAliases(data) {
  const out = [];
  for (const k of ["aliases", "alias"]) {
    const v = data[k];
    if (v === void 0 || v === null) continue;
    if (Array.isArray(v)) out.push(...v.filter((x) => x !== null).map(String));
    else out.push(...String(v).split(",").map((s) => s.trim()));
  }
  return out.filter(Boolean);
}

// src/parse.ts
function codeRanges(text, from = 0) {
  const out = [];
  let open = null;
  let pos = from;
  const lines = text.slice(from).split("\n");
  for (const line of lines) {
    const end = pos + line.length;
    const t = line.replace(/^ {0,3}/, "");
    if (open) {
      if (t.startsWith(open.fence) && /^[`~]*\s*$/.test(t)) {
        out.push([open.start, end]);
        open = null;
      }
    } else {
      const m = /^(`{3,}|~{3,})/.exec(t);
      if (m) open = { start: pos, fence: m[1] };
      else if (/^\$\$\s*$/.test(t)) open = { start: pos, fence: "$$" };
    }
    pos = end + 1;
  }
  if (open) out.push([open.start, text.length]);
  const inFence = (i) => out.some(([s, e]) => i >= s && i < e);
  for (let i = from; i < text.length; ) {
    if (text[i] !== "`") {
      i++;
      continue;
    }
    let ticks = 0;
    while (i + ticks < text.length && text[i + ticks] === "`") ticks++;
    const close = "`".repeat(ticks);
    let j = i + ticks;
    let matched = -1;
    while (j < text.length) {
      const k = text.indexOf(close, j);
      if (k < 0) break;
      if (text[k - 1] !== "`" && text[k + ticks] !== "`") {
        matched = k + ticks;
        break;
      }
      j = k + 1;
    }
    if (matched >= 0) {
      if (!inFence(i) && !text.slice(i, matched).includes("\n\n")) out.push([i, matched]);
      i = matched;
    } else {
      i += ticks;
    }
  }
  for (const m of text.slice(from).matchAll(/<!--[\s\S]*?(?:-->|$)|%%[\s\S]*?(?:%%|$)/g)) {
    const s = from + (m.index ?? 0);
    if (!inFence(s)) out.push([s, s + m[0].length]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
var inside = (ranges, i) => ranges.some(([s, e]) => i >= s && i < e);
var WIKI_INNER = String.raw`(?:[^[\]\n]|\[[^[\]\n]*\])`;
var WIKI_RE = new RegExp(String.raw`(!?)\[\[(${WIKI_INNER}*?)\]\]`, "g");
var TAG_RE = /(?<![\p{L}\p{N}_/&#\])`])#([\p{L}\p{N}_\-/]+)/gu;
var HEADING_RE = /^ {0,3}(#{1,6})[ \t]+([^\r\n \t][^\r\n]*)?$/gm;
var BLOCK_ID_RE = /(?:^|[ \t])\^([a-zA-Z0-9-]+)[ \t]*$/gm;
var EXTERNAL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;
function findMarkdownLinks(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const lineEndRaw = text.indexOf("\n", i);
    const lineEnd = lineEndRaw === -1 ? text.length : lineEndRaw;
    const closeParenCheck = text.indexOf(")", i);
    if (closeParenCheck === -1 || closeParenCheck >= lineEnd) {
      i = lineEnd + 1;
      continue;
    }
    const open = text.indexOf("[", i);
    if (open === -1 || open >= lineEnd) {
      i = lineEnd + 1;
      continue;
    }
    const start = open > 0 && text[open - 1] === "!" ? open - 1 : open;
    const bang = start < open ? "!" : "";
    let j = open + 1;
    let matchedClose = -1;
    while (j < lineEnd) {
      const ch = text[j];
      if (ch === "]") {
        matchedClose = j;
        break;
      }
      if (ch === "[") {
        const innerClose = text.indexOf("]", j + 1);
        const nextOpen = text.indexOf("[", j + 1);
        if (innerClose === -1 || innerClose >= lineEnd || nextOpen !== -1 && nextOpen < innerClose) {
          break;
        }
        j = innerClose + 1;
        continue;
      }
      j += 1;
    }
    if (matchedClose === -1 || text[matchedClose + 1] !== "(") {
      i = open + 1;
      continue;
    }
    const alias = text.slice(open + 1, matchedClose);
    let p = matchedClose + 2;
    while (p < lineEnd && (text[p] === " " || text[p] === "	")) p += 1;
    const rawStartOffset = p - start;
    let rawTarget = "";
    if (text[p] === "<") {
      const gt = text.indexOf(">", p + 1);
      if (gt === -1 || gt >= lineEnd) {
        i = open + 1;
        continue;
      }
      rawTarget = text.slice(p, gt + 1);
      p = gt + 1;
    } else {
      const tStart = p;
      while (p < lineEnd && text[p] !== ")" && !/\s/.test(text[p])) p += 1;
      if (p === tStart) {
        i = open + 1;
        continue;
      }
      rawTarget = text.slice(tStart, p);
    }
    let afterWs = p;
    while (afterWs < lineEnd && (text[afterWs] === " " || text[afterWs] === "	")) afterWs += 1;
    if (afterWs > p && text[afterWs] === '"') {
      const endQuote = text.indexOf('"', afterWs + 1);
      if (endQuote === -1 || endQuote >= lineEnd) {
        i = open + 1;
        continue;
      }
      p = endQuote + 1;
      while (p < lineEnd && (text[p] === " " || text[p] === "	")) p += 1;
    } else {
      p = afterWs;
    }
    if (text[p] !== ")") {
      i = open + 1;
      continue;
    }
    out.push({
      index: start,
      fullLength: p + 1 - start,
      bang,
      alias,
      rawTarget,
      rawStartOffset
    });
    i = p + 1;
  }
  return out;
}
function parseWikiInner(inner, innerStart) {
  let pipe = -1;
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "|") {
      pipe = i;
      break;
    }
  }
  let left = pipe >= 0 ? inner.slice(0, pipe) : inner;
  const alias = pipe >= 0 ? inner.slice(pipe + 1) : void 0;
  if (left.endsWith("\\")) left = left.slice(0, -1);
  const hash = left.indexOf("#");
  const target = hash >= 0 ? left.slice(0, hash) : left;
  const rest = hash >= 0 ? left.slice(hash + 1) : void 0;
  const lead = target.length - target.trimStart().length;
  const t = target.trim();
  const out = {
    target: t,
    targetSpan: [innerStart + lead, innerStart + lead + t.length]
  };
  if (rest !== void 0) {
    if (rest.startsWith("^")) out.block = rest.slice(1).trim();
    else out.heading = rest.trim();
  }
  if (alias !== void 0) out.alias = alias;
  return out;
}
function safeDecode(s) {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
}
function parseNote(text) {
  const fm = splitFrontmatter(text);
  const properties = fm.frontmatter ? parseFrontmatter(fm.yaml) : {};
  const code = codeRanges(text, fm.bodyStart);
  const skipped = fm.frontmatter ? [[0, fm.bodyStart], ...code] : code;
  const inFm = (i) => i < fm.bodyStart;
  const links = [];
  const linkSpans = [];
  for (const m of text.matchAll(WIKI_RE)) {
    const start = m.index ?? 0;
    if (inside(code, start)) continue;
    const embed = m[1] === "!";
    const innerStart = start + (embed ? 3 : 2);
    const parsed = parseWikiInner(m[2] ?? "", innerStart);
    if (!parsed.target && parsed.heading === void 0 && parsed.block === void 0) continue;
    links.push({ kind: "wikilink", embed, ...parsed, span: [start, start + m[0].length], inFrontmatter: inFm(start) });
    linkSpans.push([start, start + m[0].length]);
  }
  for (const m of findMarkdownLinks(text)) {
    const start = m.index;
    if (start < fm.bodyStart || inside(code, start) || inside(linkSpans, start)) continue;
    let raw = m.rawTarget;
    const angle = raw.startsWith("<");
    if (angle) raw = raw.slice(1, -1);
    if (EXTERNAL_RE.test(raw) && !raw.startsWith("#")) continue;
    const embed = m.bang === "!";
    const rawStart = start + m.rawStartOffset + (angle ? 1 : 0);
    const hash = raw.indexOf("#");
    const pathPart = hash >= 0 ? raw.slice(0, hash) : raw;
    const frag = hash >= 0 ? safeDecode(raw.slice(hash + 1)) : void 0;
    const link = {
      kind: "markdown",
      embed,
      target: safeDecode(pathPart),
      targetSpan: [rawStart, rawStart + pathPart.length],
      span: [start, start + m.fullLength],
      alias: m.alias,
      encoding: angle ? "angle" : /%[0-9a-f]{2}/i.test(pathPart) ? "percent" : "plain",
      inFrontmatter: false
    };
    if (frag !== void 0) {
      if (frag.startsWith("^")) link.block = frag.slice(1);
      else link.heading = frag;
    }
    links.push(link);
    linkSpans.push(link.span);
  }
  links.sort((a, b) => a.span[0] - b.span[0]);
  const tags = frontmatterTags(properties).map((tag) => ({ tag, span: null }));
  for (const m of text.matchAll(TAG_RE)) {
    const start = m.index ?? 0;
    let tag = m[1] ?? "";
    while (tag.endsWith("/")) tag = tag.slice(0, -1);
    if (start < fm.bodyStart || inside(code, start) || inside(linkSpans, start)) continue;
    if (!/[^\d/]/u.test(tag)) continue;
    tags.push({ tag, span: [start, start + 1 + tag.length] });
  }
  const headings = [];
  for (const m of text.matchAll(HEADING_RE)) {
    const start = m.index ?? 0;
    if (start < fm.bodyStart || inside(code, start)) continue;
    let hText = (m[2] ?? "").trimEnd();
    let trailEnd = hText.length;
    while (trailEnd > 0 && hText[trailEnd - 1] === "#") trailEnd -= 1;
    if (trailEnd < hText.length && trailEnd > 0 && (hText[trailEnd - 1] === " " || hText[trailEnd - 1] === "	")) {
      hText = hText.slice(0, trailEnd).trimEnd();
    }
    headings.push({ level: (m[1] ?? "").length, text: hText.trimStart(), span: [start, start + m[0].length] });
  }
  const blockIds = [];
  for (const m of text.matchAll(BLOCK_ID_RE)) {
    const at = (m.index ?? 0) + m[0].indexOf("^");
    if (at < fm.bodyStart || inside(code, at)) continue;
    const id = m[1];
    const lineStart = text.lastIndexOf("\n", at - 1) + 1;
    let blockEnd = at;
    let blockStart;
    if (text.slice(lineStart, at).trim() === "") {
      blockEnd = lineStart;
      while (blockEnd > fm.bodyStart && /\s/.test(text[blockEnd - 1])) blockEnd--;
      blockStart = text.lastIndexOf("\n\n", blockEnd - 1);
      blockStart = blockStart < fm.bodyStart ? fm.bodyStart : blockStart + 2;
    } else {
      const para = text.lastIndexOf("\n\n", lineStart);
      blockStart = para < fm.bodyStart ? fm.bodyStart : para + 2;
    }
    blockIds.push({ id, span: [at, at + 1 + id.length], blockSpan: [blockStart, blockEnd] });
  }
  return {
    frontmatter: fm.frontmatter,
    properties,
    aliases: frontmatterAliases(properties),
    links,
    tags,
    headings,
    blockIds,
    skipped
  };
}
function headingKey(h) {
  return h.replace(/[[\]#|^:]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

// src/toc.ts
var TOC_MARKER = "[TOC]";
var isTocLine = (line) => /^\s*\[toc\]\s*$/i.test(line);
function tableOfContents(text) {
  const headings = parseNote(text).headings.map((h) => ({
    level: h.level,
    text: h.text,
    key: headingKey(h.text),
    offset: h.span[0]
  }));
  const titles = headings.filter((h) => h.level === 1);
  return titles.length === 1 && headings[0] === titles[0] ? headings.slice(1) : headings;
}

// src/title.ts
var FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;
var unescape = (s) => s.replace(/\\([!-/:-@[-`{-~])/g, "$1");
var MARKS = /(?<!\\)(\*\*|__|~~|`|==|\*)/g;
function titleOf(text) {
  const lines = text.split(/\r?\n/);
  let heading;
  for (const l of lines) {
    if (l.startsWith("#") && l.length > 1 && /\s/.test(l[1])) {
      const rest = l.slice(2).trimStart();
      if (rest.length > 0) {
        heading = rest;
        break;
      }
    }
  }
  const line = heading ?? lines.find((l) => l.trim()) ?? "";
  return unescape(line.replace(/^[#>*\-\s]+/, "").replace(MARKS, "")).replace(/[/:*?"<>|\\]/g, "-").trim().slice(0, 60) || "Untitled";
}
function stripWikilinks(s) {
  let out = "";
  let pos = 0;
  while (pos < s.length) {
    const open = s.indexOf("[[", pos);
    if (open === -1) {
      out += s.slice(pos);
      break;
    }
    const close = s.indexOf("]]", open + 2);
    if (close === -1) {
      out += s.slice(pos);
      break;
    }
    const inner = s.slice(open + 2, close);
    let i = 0;
    let valid = true;
    while (i < inner.length) {
      const ch = inner[i];
      if (ch === "#" || ch === "|") break;
      if (ch === "[") {
        i++;
        while (i < inner.length && inner[i] !== "]" && inner[i] !== "[" && inner[i] !== "|" && inner[i] !== "#") i++;
        if (i >= inner.length || inner[i] !== "]") {
          valid = false;
          break;
        }
        i++;
      } else if (ch === "]") {
        valid = false;
        break;
      } else {
        i++;
      }
    }
    const name = valid ? inner.slice(0, i) : "";
    if (valid && i < inner.length && inner[i] === "#") {
      i++;
      while (i < inner.length && inner[i] !== "|") {
        if (inner[i] === "]") {
          valid = false;
          break;
        }
        i++;
      }
    }
    let alias;
    if (valid && i < inner.length && inner[i] === "|") {
      alias = inner.slice(i + 1);
      if (alias.includes("]")) valid = false;
    }
    if (!valid) {
      const nextOpen = s.indexOf("[[", open + 2);
      const advanceTo = nextOpen !== -1 && nextOpen < close ? nextOpen : close + 2;
      out += s.slice(pos, advanceTo);
      pos = advanceTo;
      continue;
    }
    const matchStart = open > pos && s[open - 1] === "!" ? open - 1 : open;
    out += s.slice(pos, matchStart) + (alias || name);
    pos = close + 2;
  }
  return out;
}
function stripMarkdownLinks(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const isImg = s[i] === "!" && s[i + 1] === "[";
    const open = isImg ? i + 1 : s[i] === "[" ? i : -1;
    if (open === -1) {
      out += s[i];
      i++;
      continue;
    }
    const closeBracket = s.indexOf("]", open + 1);
    if (closeBracket === -1 || s[closeBracket + 1] !== "(") {
      out += s[i];
      i++;
      continue;
    }
    const closeParen = s.indexOf(")", closeBracket + 2);
    if (closeParen === -1) {
      out += s[i];
      i++;
      continue;
    }
    out += s.slice(open + 1, closeBracket);
    i = closeParen + 1;
  }
  return out;
}
function excerptOf(text, title, max = 140) {
  const lines = text.replace(FRONTMATTER, "").split(/\r?\n/);
  const plain = [];
  let joined = true;
  let out = "";
  let skippedTitle = false;
  let fence = false;
  for (const raw of lines) {
    if (/^\s*(```|~~~)/.test(raw)) {
      fence = !fence;
      continue;
    }
    const line = unescape(
      stripMarkdownLinks(
        stripWikilinks(
          raw.replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, "").replace(/\\$/, "")
        )
      ).replace(MARKS, "").replace(/^\[TOC\]$/i, "").replace(/^(-{3,}|\*{3,}|_{3,})$/, "")
    ).trim();
    if (!line || fence) continue;
    if (!skippedTitle) {
      skippedTitle = true;
      if (line.replace(/[/:*?"<>|\\]/g, "-").slice(0, 60) === title) continue;
    }
    out += plain.length === 0 ? line : `${joined ? " " : " \xB7 "}${line}`;
    plain.push(line);
    joined = /[.!?:;,…]$/.test(line) || /(\\| {2})$/.test(raw);
    if (out.length >= max) break;
  }
  return out.length > max ? `${out.slice(0, max - 1).trimEnd()}\u2026` : out;
}

// src/paths.ts
var NOTE_EXT = ".md";
function isNote(path) {
  return path.toLowerCase().endsWith(NOTE_EXT);
}
function dirname(path) {
  const i = path.lastIndexOf("/");
  return i < 0 ? "" : path.slice(0, i);
}
function basename(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}
function linkName(path) {
  const b = basename(path);
  return isNote(b) ? b.slice(0, -NOTE_EXT.length) : b;
}
function join(dir, rel) {
  return normalize(dir ? `${dir}/${rel}` : rel);
}
function normalize(path) {
  const out = [];
  for (const part of path.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}
function relative(fromDir, to) {
  const a = fromDir ? fromDir.split("/") : [];
  const b = to.split("/");
  let i = 0;
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
  return [...Array(a.length - i).fill(".."), ...b.slice(i)].join("/");
}
function encodeLinkPath(path) {
  return path.replace(/[ %()<>]/g, (c) => encodeURIComponent(c));
}

// src/link-index.ts
var keyOf = (target) => linkName(basename(normalize(target))).toLowerCase();
var LinkIndex = class {
  files = /* @__PURE__ */ new Map();
  /** Lowercased path → path. */
  byPath = /* @__PURE__ */ new Map();
  /** Lowercased link name → paths with that name. */
  byName = /* @__PURE__ */ new Map();
  /** Lowercased link key of a target → notes that link to something by that key. */
  linkers = /* @__PURE__ */ new Map();
  /** Lowercased tag → (path → count). */
  tagIndex = /* @__PURE__ */ new Map();
  tagCase = /* @__PURE__ */ new Map();
  namesCache = null;
  version = 0;
  /** Bumps on every change, so a view can tell whether to redraw. */
  get revision() {
    return this.version;
  }
  /** Add or update a file. Pass the text for notes; other files (attachments) need none. */
  set(path, text) {
    const p = normalize(path);
    this.drop(p);
    const note = text !== void 0 && isNote(p) ? parseNote(text) : null;
    const entry = { path: p, text: note ? text : null, note };
    this.files.set(p, entry);
    this.byPath.set(p.toLowerCase(), p);
    const name = linkName(p).toLowerCase();
    let set = this.byName.get(name);
    if (!set) this.byName.set(name, set = /* @__PURE__ */ new Set());
    set.add(p);
    if (note) {
      for (const l of note.links) {
        if (!l.target) continue;
        const k = keyOf(l.target);
        let s = this.linkers.get(k);
        if (!s) this.linkers.set(k, s = /* @__PURE__ */ new Set());
        s.add(p);
      }
      for (const t of note.tags) {
        const lc = t.tag.toLowerCase();
        if (!this.tagCase.has(lc)) this.tagCase.set(lc, t.tag);
        let m = this.tagIndex.get(lc);
        if (!m) this.tagIndex.set(lc, m = /* @__PURE__ */ new Map());
        m.set(p, (m.get(p) ?? 0) + 1);
      }
    }
    this.namesCache = null;
    this.version++;
  }
  remove(path) {
    if (this.drop(normalize(path))) {
      this.namesCache = null;
      this.version++;
    }
  }
  /** Move a file in the index (the text is unchanged). Links in other notes are not rewritten; see planRename. */
  move(from, to) {
    const e = this.files.get(normalize(from));
    if (!e) return;
    this.remove(from);
    this.set(to, e.text ?? void 0);
  }
  drop(p) {
    const e = this.files.get(p);
    if (!e) return false;
    this.files.delete(p);
    this.byPath.delete(p.toLowerCase());
    const name = linkName(p).toLowerCase();
    const set = this.byName.get(name);
    set?.delete(p);
    if (set && set.size === 0) this.byName.delete(name);
    if (e.note) {
      for (const l of e.note.links) {
        if (!l.target) continue;
        const k = keyOf(l.target);
        const s = this.linkers.get(k);
        s?.delete(p);
        if (s && s.size === 0) this.linkers.delete(k);
      }
      for (const t of e.note.tags) {
        const lc = t.tag.toLowerCase();
        const m = this.tagIndex.get(lc);
        m?.delete(p);
        if (m && m.size === 0) {
          this.tagIndex.delete(lc);
          this.tagCase.delete(lc);
        }
      }
    }
    return true;
  }
  has(path) {
    return this.files.has(normalize(path));
  }
  /** Every indexed path. */
  paths() {
    return [...this.files.keys()];
  }
  notes() {
    return [...this.files.values()].filter((e) => e.note).map((e) => e.path);
  }
  text(path) {
    return this.files.get(normalize(path))?.text ?? null;
  }
  parsed(path) {
    return this.files.get(normalize(path))?.note ?? null;
  }
  /** Paths whose link name is `name` (case-insensitive). */
  pathsNamed(name) {
    return [...this.byName.get(linkName(name).toLowerCase()) ?? []];
  }
  exact(p) {
    const lc = normalize(p).toLowerCase();
    return this.byPath.get(lc) ?? (lc.endsWith(".md") ? null : this.byPath.get(`${lc}.md`) ?? null);
  }
  /**
   * The path a link target points to from `from`, or null. `kind` matters only for Markdown
   * links, which are relative to the source folder first.
   */
  resolve(target, from, kind = "wikilink") {
    const t = target.replace(/\\/g, "/").trim();
    if (!t) return this.files.has(normalize(from)) ? normalize(from) : null;
    const fromDir = dirname(normalize(from));
    if (kind === "markdown" || t.startsWith("./") || t.startsWith("../")) {
      const rel = this.exact(join(fromDir, t));
      if (rel) return rel;
    }
    if (t.includes("/")) {
      const abs = this.exact(t.replace(/^\/+/, ""));
      if (abs) return abs;
      if (kind !== "markdown") {
        const rel = this.exact(join(fromDir, t));
        if (rel) return rel;
      }
      const tail = `/${normalize(t).toLowerCase()}`;
      let best = null;
      for (const p of this.byName.get(keyOf(t)) ?? []) {
        const lc = `/${p.toLowerCase()}`;
        if ((lc.endsWith(tail) || lc.endsWith(`${tail}.md`)) && (!best || p.length < best.length)) best = p;
      }
      return best;
    }
    const candidates = this.byName.get(keyOf(t));
    if (!candidates || candidates.size === 0) return null;
    return pickNearest([...candidates], fromDir);
  }
  /** Resolve a parsed link, checking its #heading or #^block in the target. */
  resolveLink(link, source) {
    const path = this.resolve(link.target, source, link.kind);
    const out = { source, link, path };
    if (path && (link.heading !== void 0 || link.block !== void 0)) {
      const n = this.parsed(path);
      if (n) {
        out.anchorFound = link.block !== void 0 ? n.blockIds.some((b) => b.id === link.block) : headingMatches(n, link.heading);
      }
    }
    return out;
  }
  /** Links out of a note, resolved. */
  outgoing(path) {
    const p = normalize(path);
    const n = this.parsed(p);
    return n ? n.links.map((l) => this.resolveLink(l, p)) : [];
  }
  /** Links into a note from other notes (and from itself, by name). */
  backlinks(path) {
    const p = normalize(path);
    const out = [];
    for (const source of this.linkers.get(linkName(p).toLowerCase()) ?? []) {
      const n = this.parsed(source);
      if (!n) continue;
      for (const l of n.links) {
        if (!l.target || keyOf(l.target) !== linkName(p).toLowerCase()) continue;
        const r = this.resolveLink(l, source);
        if (r.path === p) out.push(r);
      }
    }
    return out.sort((a, b) => a.source.localeCompare(b.source) || a.link.span[0] - b.link.span[0]);
  }
  /** Links whose target doesn't exist. */
  unresolved() {
    const out = [];
    for (const e of this.files.values()) {
      if (!e.note) continue;
      for (const l of e.note.links) {
        if (!l.target) continue;
        const r = this.resolveLink(l, e.path);
        if (r.path === null) out.push(r);
      }
    }
    return out;
  }
  /**
   * Plain-text mentions of a note's name or aliases in other notes, outside links, code and
   * frontmatter. Whole words, case-insensitive. Scans the notes' text: call it for the open note,
   * not for the whole vault.
   */
  unlinkedMentions(path) {
    const p = normalize(path);
    const names = this.namesOf(p).filter((n) => n.length >= 2);
    if (names.length === 0) return [];
    const re = namesRegex(names);
    const out = [];
    for (const e of this.files.values()) {
      if (!e.note || !e.text || e.path === p) continue;
      const blocked = [...e.note.skipped, ...e.note.links.map((l) => l.span)];
      for (const m of e.text.matchAll(re)) {
        const s = m.index ?? 0;
        const end = s + m[0].length;
        if (blocked.some(([a, b]) => s < b && end > a)) continue;
        out.push({ source: e.path, span: [s, end], text: m[0], line: lineAt(e.text, s) });
      }
    }
    return out;
  }
  /**
   * Known note names (and aliases) in `text` that aren't linked: what "typing a known name
   * suggests a link" needs. Longest match wins. Offsets into `text`.
   */
  linkableNames(text, exclude) {
    const parsed = parseNote(text);
    const blocked = [...parsed.skipped, ...parsed.links.map((l) => l.span)];
    const names = this.nameMap();
    const words = [...text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu)];
    const out = [];
    for (let i = 0; i < words.length; i++) {
      for (let n = Math.min(6, words.length - i); n >= 1; n--) {
        const s = words[i].index ?? 0;
        const last = words[i + n - 1];
        const end = (last.index ?? 0) + last[0].length;
        const phrase = text.slice(s, end);
        if (/\n/.test(phrase)) continue;
        const hit = names.get(phrase.toLowerCase().replace(/\s+/g, " "));
        const target = hit?.find((c) => c.path !== exclude);
        if (!target || blocked.some(([a, b]) => s < b && end > a)) continue;
        out.push({ span: [s, end], path: target.path, text: phrase });
        i += n - 1;
        break;
      }
    }
    return out;
  }
  /** Link autocomplete: notes and aliases matching `query`, best first. */
  complete(query, limit = 20) {
    const q = query.trim().toLowerCase();
    const scored = [];
    for (const [key, list] of this.nameMap()) {
      let score;
      if (!q) score = 1;
      else if (key === q) score = 4;
      else if (key.startsWith(q)) score = 3;
      else if (key.split(/[\s_-]+/).some((w) => w.startsWith(q))) score = 2;
      else if (key.includes(q)) score = 1;
      else continue;
      for (const c of list) scored.push({ c, score: score - c.path.length / 1e4 - (c.alias ? 0.1 : 0) });
    }
    return scored.sort((a, b) => b.score - a.score || a.c.label.localeCompare(b.c.label)).slice(0, limit).map((s) => s.c);
  }
  /** Every tag with how many times it is used and where. Nested tags count only as themselves. */
  tags() {
    return [...this.tagIndex.entries()].map(([lc, m]) => ({
      tag: this.tagCase.get(lc) ?? lc,
      count: [...m.values()].reduce((a, b) => a + b, 0),
      paths: [...m.keys()].sort()
    })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }
  /** Notes with `tag`; with `nested`, also its children (`#a` finds `#a/b`). */
  notesWithTag(tag, nested = true) {
    const t = tag.replace(/^#/, "").toLowerCase();
    const out = /* @__PURE__ */ new Set();
    for (const [lc, m] of this.tagIndex) {
      if (lc === t || nested && lc.startsWith(`${t}/`)) for (const p of m.keys()) out.add(p);
    }
    return [...out].sort();
  }
  namesOf(p) {
    return [linkName(p), ...this.parsed(p)?.aliases ?? []];
  }
  nameMap() {
    if (this.namesCache) return this.namesCache;
    const m = /* @__PURE__ */ new Map();
    const add = (k, c) => {
      const key = k.toLowerCase().replace(/\s+/g, " ").trim();
      if (!key) return;
      const l = m.get(key);
      if (l) l.push(c);
      else m.set(key, [c]);
    };
    for (const e of this.files.values()) {
      if (!e.note) continue;
      const name = linkName(e.path);
      add(name, { path: e.path, label: name });
      for (const a of e.note.aliases) add(a, { path: e.path, label: a, alias: a });
    }
    this.namesCache = m;
    return m;
  }
};
function pickNearest(candidates, fromDir) {
  return candidates.sort((a, b) => {
    const sa = dirname(a) === fromDir ? 0 : 1;
    const sb = dirname(b) === fromDir ? 0 : 1;
    if (sa !== sb) return sa - sb;
    const da = a.split("/").length;
    const db = b.split("/").length;
    return da - db || a.localeCompare(b);
  })[0];
}
function headingMatches(n, heading) {
  const parts = heading.split("#").map(headingKey).filter(Boolean);
  const last = parts[parts.length - 1];
  if (!last) return true;
  return n.headings.some((h) => headingKey(h.text) === last);
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function namesRegex(names) {
  const alts = [...new Set(names.map((n) => n.trim()).filter(Boolean))].sort((a, b) => b.length - a.length).map((n) => escapeRe(n).replace(/\s+/g, "\\s+"));
  return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alts.join("|")})(?![\\p{L}\\p{N}_])`, "giu");
}
function lineAt(text, i) {
  const s = text.lastIndexOf("\n", i - 1) + 1;
  const e = text.indexOf("\n", i);
  return text.slice(s, e < 0 ? text.length : e);
}

// src/rename.ts
function applyTextChanges(text, changes) {
  let out = text;
  for (const c of [...changes].sort((a, b) => b.span[0] - a.span[0])) {
    out = out.slice(0, c.span[0]) + c.text + out.slice(c.span[1]);
  }
  return out;
}
function expandMoves(index, moves) {
  const out = [];
  for (const m of moves) {
    const from = normalize(m.from);
    const to = normalize(m.to);
    if (index.has(from)) {
      out.push({ from, to });
      continue;
    }
    for (const p of index.paths()) {
      if (p.startsWith(`${from}/`)) out.push({ from: p, to: to + p.slice(from.length) });
    }
  }
  return out;
}
function planRename(index, movesIn) {
  const moves = expandMoves(index, movesIn);
  const moved = new Map(moves.map((m) => [m.from, m.to]));
  const newPathOf = (p) => moved.get(p) ?? p;
  const nameCount = /* @__PURE__ */ new Map();
  for (const p of index.paths()) {
    const k = linkName(newPathOf(p)).toLowerCase();
    nameCount.set(k, (nameCount.get(k) ?? 0) + 1);
  }
  const edits = /* @__PURE__ */ new Map();
  let linkCount = 0;
  const add = (path, c) => {
    const list = edits.get(path) ?? [];
    if (!list.some((x) => x.span[0] === c.span[0])) {
      list.push(c);
      linkCount++;
    }
    edits.set(path, list);
  };
  for (const m of moves) {
    for (const r of index.backlinks(m.from)) {
      const src = r.source;
      const text = rewriteTarget(r.link, m.to, newPathOf(src), nameCount);
      if (text !== null) add(src, { span: r.link.targetSpan, text });
    }
  }
  for (const m of moves) {
    if (!isNote(m.from) || dirname(m.from) === dirname(m.to)) continue;
    for (const r of index.outgoing(m.from)) {
      if (r.link.kind !== "markdown" || r.path === null || !r.link.target) continue;
      const text = rewriteTarget(r.link, newPathOf(r.path), m.to, nameCount);
      if (text !== null) add(m.from, { span: r.link.targetSpan, text });
    }
  }
  return {
    moves,
    edits: [...edits.entries()].map(([path, changes]) => ({
      path,
      changes: changes.sort((a, b) => a.span[0] - b.span[0])
    })),
    linkCount
  };
}
function rewriteTarget(link, newTarget, newSource, nameCount) {
  const old = link.target;
  if (!old) return null;
  let next;
  if (link.kind === "markdown") {
    const keepExt = isNote(old) || !isNote(newTarget);
    let rel = old.startsWith("/") ? newTarget : relative(dirname(newSource), newTarget);
    if (!keepExt && isNote(rel)) rel = rel.slice(0, -3);
    if (old.startsWith("./") && !rel.startsWith(".")) rel = `./${rel}`;
    next = link.encoding === "angle" ? rel : encodeLinkPath(rel);
    if (normalize(join(dirname(newSource), old)) === newTarget && !old.startsWith("/")) return null;
  } else {
    const hadExt = /\.md$/i.test(old);
    const name = linkName(newTarget);
    const unique = (nameCount.get(name.toLowerCase()) ?? 0) <= 1;
    if (!old.includes("/") && unique) {
      next = isNote(newTarget) ? hadExt ? basename(newTarget) : name : basename(newTarget);
    } else {
      next = isNote(newTarget) && !hadExt ? newTarget.slice(0, -3) : newTarget;
    }
  }
  return next === old ? null : next;
}

// src/graph.ts
function buildGraph(index, opts = {}) {
  const nodes = /* @__PURE__ */ new Map();
  const edges = /* @__PURE__ */ new Map();
  const node = (id, kind, label) => {
    if (!nodes.has(id)) nodes.set(id, { id, kind, label, degree: 0 });
  };
  const edge = (source, target, kind) => {
    if (source === target) return;
    const k = `${source}\0${target}\0${kind}`;
    const e = edges.get(k);
    if (e) e.count++;
    else edges.set(k, { source, target, kind, count: 1 });
  };
  for (const p of index.paths()) {
    if (isNote(p)) node(p, "note", linkName(p));
    else if (opts.includeAttachments) node(p, "attachment", linkName(p));
  }
  for (const p of index.notes()) {
    for (const r of index.outgoing(p)) {
      if (!r.link.target) continue;
      if (r.path === null) {
        if (!opts.includeUnresolved) continue;
        const id = `unresolved:${r.link.target.toLowerCase()}`;
        node(id, "unresolved", r.link.target);
        edge(p, id, "link");
      } else if (nodes.has(r.path)) {
        edge(p, r.path, r.link.embed ? "embed" : "link");
      }
    }
    if (opts.includeTags) {
      for (const t of index.parsed(p)?.tags ?? []) {
        const id = `tag:${t.tag.toLowerCase()}`;
        node(id, "tag", `#${t.tag}`);
        edge(p, id, "tag");
      }
    }
  }
  for (const e of edges.values()) {
    nodes.get(e.source).degree++;
    nodes.get(e.target).degree++;
  }
  let keep = null;
  if (opts.focus && nodes.has(opts.focus)) {
    keep = /* @__PURE__ */ new Set([opts.focus]);
    const adj = /* @__PURE__ */ new Map();
    for (const e of edges.values()) {
      adj.set(e.source, [...adj.get(e.source) ?? [], e.target]);
      adj.set(e.target, [...adj.get(e.target) ?? [], e.source]);
    }
    let frontier = [opts.focus];
    for (let d = 0; d < (opts.depth ?? 1); d++) {
      const next = [];
      for (const n of frontier) for (const m of adj.get(n) ?? []) {
        if (keep.has(m)) continue;
        keep.add(m);
        next.push(m);
      }
      frontier = next;
    }
  }
  const outNodes = [...nodes.values()].filter(
    (n) => (!keep || keep.has(n.id)) && !(opts.hideOrphans && n.degree === 0 && n.id !== opts.focus)
  );
  const ids = new Set(outNodes.map((n) => n.id));
  const outEdges = [...edges.values()].filter((e) => ids.has(e.source) && ids.has(e.target));
  return { nodes: outNodes, edges: outEdges };
}

// src/history.ts
var HISTORY_RULES = {
  /** Saves closer than this fold into one version. */
  foldSeconds: 300,
  /** A deletion bigger than this many characters keeps the version before it. */
  bigDeletionChars: 200,
  /** ... or bigger than this share of a text of `bigDeletionMinChars` or more. */
  bigDeletionShare: 0.2,
  bigDeletionMinChars: 50,
  /** Every version younger than this is kept. */
  keepAllDays: 30,
  /** The newest N are always kept. */
  keepNewest: 20
};
var WRITTEN_REASONS = /* @__PURE__ */ new Set(["edit", "restore", "original", "outside"]);
function charCount(text) {
  let n = 0;
  for (const _ of text) n++;
  return n;
}
function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}
var localDay = (s) => {
  const d = new Date(s * 1e3);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function planRecord(input) {
  const { versions, lastText, text, why, now } = input;
  const dayKey = input.dayKey ?? localDay;
  const chars = charCount(text);
  const words = wordCount(text);
  const last = versions[versions.length - 1];
  if (last && lastText !== null) {
    if (lastText === text) return { action: "skip" };
    const oldChars = charCount(lastText);
    const lost = oldChars - chars;
    const big = lost > HISTORY_RULES.bigDeletionChars || oldChars >= HISTORY_RULES.bigDeletionMinChars && lost > oldChars * HISTORY_RULES.bigDeletionShare;
    if (why === "edit" && last.why === "edit" && now - last.at < HISTORY_RULES.foldSeconds && !big) {
      const next = versions.slice(0, -1).concat({ ...last, end: now, chars, words });
      return { action: "replace", id: last.id, versions: next };
    }
  }
  let ms = Math.floor(now * 1e3);
  const taken = new Set(versions.map((v) => v.id));
  while (taken.has(String(ms))) ms++;
  const id = String(ms);
  const all = versions.concat({ id, at: now, end: now, why, chars, words });
  const { keep, prune } = pruneVersions(all, now, dayKey);
  return { action: "append", id, versions: keep, prune };
}
function pruneVersions(versions, now, dayKey = localDay) {
  const old = now - HISTORY_RULES.keepAllDays * 86400;
  const seen = /* @__PURE__ */ new Set();
  const keep = [];
  const prune = [];
  for (let i = versions.length - 1; i >= 0; i--) {
    const v = versions[i];
    const day = dayKey(v.at);
    const firstOfDay = !seen.has(day);
    seen.add(day);
    if (v.at >= old || i >= versions.length - HISTORY_RULES.keepNewest || firstOfDay) keep.unshift(v);
    else prune.push(v.id);
  }
  return { keep, prune };
}
function lastWritten(versions) {
  for (let i = versions.length - 1; i >= 0; i--) if (WRITTEN_REASONS.has(versions[i].why)) return versions[i];
  return void 0;
}
function planSave(input) {
  if (!input.force && input.seenMtime > 0 && input.diskMtime > input.seenMtime + 0.5) return { action: "conflict" };
  const d = input.diskText;
  const keepDisk = d !== null && d !== "" && d !== input.writtenText ? input.noHistory ? "original" : "outside" : null;
  return { action: "write", keepDisk, why: input.restore ? "restore" : "edit" };
}
function planExternalChange(input) {
  if (input.diskText === input.editorText) return { action: "none" };
  if (!input.dirty) return { action: "reload" };
  return { action: "keep-both", conflictCopy: conflictCopyPath(input.path, input.now, input.exists) };
}
function conflictCopyPath(path, nowSeconds, exists = () => false) {
  const d = new Date(nowSeconds * 1e3);
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`;
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  const hasExt = dot > slash + 1;
  const stem = hasExt ? path.slice(0, dot) : path;
  const ext = hasExt ? path.slice(dot) : "";
  let candidate = `${stem} (conflict ${stamp})${ext}`;
  for (let n = 2; exists(candidate); n++) candidate = `${stem} (conflict ${stamp} ${n})${ext}`;
  return candidate;
}
function movedHistoryPath(historyPath, from, to) {
  if (historyPath === from) return to;
  if (historyPath.startsWith(`${from}/`)) return to + historyPath.slice(from.length);
  return null;
}
function mergeHistories(a, b) {
  const ids = new Set(a.map((v) => v.id));
  const renamed = [];
  const moved = b.map((v) => {
    if (!ids.has(v.id)) {
      ids.add(v.id);
      return v;
    }
    let ms = Number(v.id);
    while (ids.has(String(ms))) ms++;
    ids.add(String(ms));
    renamed.push({ from: v.id, to: String(ms) });
    return { ...v, id: String(ms) };
  });
  return { versions: [...a, ...moved].sort((x, y) => x.at - y.at), renamed };
}

// src/blocks.ts
function kindOf(line) {
  const t = line.replace(/^ {0,3}/, "");
  if (/^#{1,6}(?:[ \t]|$)/.test(t)) return "heading";
  if (/^(?:`{3,}|~{3,})/.test(t)) return "code";
  if (/^\$\$/.test(t)) return "math";
  if (/^>\s*\[![\w-]+\]/.test(t)) return "callout";
  if (/^>/.test(t)) return "quote";
  if (/^(?:[-*+]|\d+[.)])(?:[ \t]|$)/.test(t)) return /^(?:[-*_][ \t]*){3,}$/.test(t) ? "rule" : "list";
  if (/^(?:[-*_][ \t]*){3,}$/.test(t)) return "rule";
  if (/^\|/.test(t)) return "table";
  if (/^<[a-zA-Z!/]/.test(t)) return "html";
  if (new RegExp(String.raw`^!\[\[${WIKI_INNER}*\]\]\s*$`).test(t)) return "embed";
  return "paragraph";
}
function splitBlocks(source) {
  const blocks = [];
  const fm = splitFrontmatter(source);
  const lines = [];
  for (const m of source.slice(fm.bodyStart).matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g)) {
    const start = fm.bodyStart + (m.index ?? 0);
    if (start >= source.length && m[0] === "") break;
    lines.push({ start, text: m[1] ?? "", eol: m[2] ?? "" });
    if (m[0] === "") break;
  }
  if (fm.frontmatter) {
    const content = fm.frontmatter.replace(/(?:\r\n|\n|\r)$/, "");
    blocks.push({ id: 0, kind: "frontmatter", start: 0, end: content.length, gap: "" });
  }
  const blank = (i2) => (lines[i2]?.text ?? "").trim() === "";
  let i = 0;
  let leadEnd = fm.bodyStart;
  while (i < lines.length && blank(i)) i++;
  if (!fm.frontmatter) leadEnd = i < lines.length ? lines[i].start : source.length;
  while (i < lines.length) {
    const first = lines[i];
    const kind = kindOf(first.text);
    let j = i;
    if (kind === "code" || kind === "math") {
      const fence = kind === "code" ? /^ {0,3}(`{3,}|~{3,})/.exec(first.text)[1] : "$$";
      const oneLine = kind === "math" && first.text.trim().length > 2 && first.text.trim().endsWith("$$");
      if (!oneLine) {
        j++;
        while (j < lines.length && !lines[j].text.replace(/^ {0,3}/, "").startsWith(fence)) j++;
        if (j >= lines.length) j = lines.length - 1;
      }
    } else if (kind === "heading" || kind === "rule" || kind === "embed") {
    } else {
      while (j + 1 < lines.length && !blank(j + 1)) {
        const nk = kindOf(lines[j + 1].text);
        if (nk === "heading" || nk === "code" || nk === "math" || nk === "rule") break;
        if (kind === "paragraph" && (nk === "list" || nk === "quote" || nk === "callout" || nk === "table")) break;
        if ((kind === "quote" || kind === "callout") && !/^ {0,3}>/.test(lines[j + 1].text)) break;
        if (kind === "table" && nk !== "table") break;
        j++;
      }
    }
    const start = first.start;
    const end = lines[j].start + lines[j].text.length;
    let k = j + 1;
    while (k < lines.length && blank(k)) k++;
    const gapEnd = k < lines.length ? lines[k].start : source.length;
    blocks.push({ id: blocks.length, kind, start, end, gap: source.slice(end, gapEnd) });
    i = k;
  }
  if (fm.frontmatter) {
    const fmBlock = blocks[0];
    const next = blocks[1];
    fmBlock.gap = source.slice(fmBlock.end, next ? next.start : source.length);
    return { source, lead: "", blocks };
  }
  return { source, lead: source.slice(0, leadEnd), blocks };
}
function blockText(map, b) {
  return map.source.slice(b.start, b.end);
}
var DEFAULT_GAP = "\n\n";
function eolOf(source) {
  return /\r\n/.test(source) ? "\r\n" : "\n";
}
function applyBlockEdits(map, edits) {
  const eol = eolOf(map.source);
  const lastOrig = map.blocks[map.blocks.length - 1];
  const finalGap = lastOrig ? lastOrig.gap : "";
  const parts = [map.lead];
  edits.forEach((e, i) => {
    const isLast = i === edits.length - 1;
    let content;
    let gap;
    let from;
    if ("keep" in e) {
      const b = map.blocks[e.keep];
      if (!b) return;
      content = blockText(map, b);
      gap = b.gap;
      from = e.keep;
    } else {
      let end = e.text.length;
      while (end > 0 && e.text[end - 1] === "\n") {
        end--;
        if (end > 0 && e.text[end - 1] === "\r") end--;
      }
      content = end === e.text.length ? e.text : e.text.slice(0, end);
      if (eol === "\r\n") content = content.replace(/\r?\n/g, "\r\n");
      const r = e.replaces !== void 0 ? map.blocks[e.replaces] : void 0;
      gap = r ? r.gap : DEFAULT_GAP.replace(/\n/g, eol);
      from = e.replaces;
    }
    if (isLast) gap = finalGap;
    else if (!/[\r\n]/.test(gap)) gap = DEFAULT_GAP.replace(/\n/g, eol);
    else if (from === map.blocks.length - 1 && !/\r?\n[ \t]*\r?\n/.test(gap)) {
      gap = DEFAULT_GAP.replace(/\n/g, eol);
    }
    parts.push(content, gap);
  });
  return parts.join("");
}
function saveChangedBlocks(map, loaded, current) {
  const n = loaded.length;
  const m = current.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i2 = n - 1; i2 >= 0; i2--) {
    for (let j2 = m - 1; j2 >= 0; j2--) {
      dp[i2][j2] = loaded[i2] === current[j2] ? dp[i2 + 1][j2 + 1] + 1 : Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
    }
  }
  const edits = [];
  let i = 0;
  let j = 0;
  let pendingOrig = [];
  while (j < m) {
    if (i < n && loaded[i] === current[j]) {
      edits.push({ keep: i });
      pendingOrig = [];
      i++;
      j++;
    } else if (i < n && dp[i + 1][j] >= dp[i][j + 1]) {
      pendingOrig.push(i);
      i++;
    } else {
      const replaces = pendingOrig.shift();
      edits.push(replaces !== void 0 ? { text: current[j], replaces } : { text: current[j] });
      j++;
    }
  }
  return applyBlockEdits(map, edits);
}
function pageViewBlockers(source, supported = DEFAULT_PAGE_VIEW_SUPPORT) {
  const out = /* @__PURE__ */ new Set();
  const body = source.slice(splitFrontmatter(source).bodyStart);
  const checks = [
    ["html", /^ {0,3}<(?!!--)[a-zA-Z/][^>]*>/m],
    ["footnotes", /\[\^[^\]]+\](?!\()/],
    ["math", /\$\$|(?<![\\$])\$[^$\n]+\$(?!\$)/],
    ["comments", /%%[\s\S]*?%%/],
    ["dataview", /^```(?:dataview|dataviewjs|tasks|query)\b/m],
    ["setext-headings", /^[^\n]+\n(?:=+|-+)[ \t]*$/m],
    ["reference-links", /^ {0,3}\[(?!\^)[^\]]+\]:\s*\S+/m],
    ["indented-code", /(?:^|\n\n)(?: {4}|\t)(?![-*+]|\d+[.)])\S/]
  ];
  for (const [name, re] of checks) if (!supported.has(name) && re.test(body)) out.add(name);
  return [...out];
}
var DEFAULT_PAGE_VIEW_SUPPORT = /* @__PURE__ */ new Set(["comments"]);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEFAULT_PAGE_VIEW_SUPPORT,
  HISTORY_RULES,
  LinkIndex,
  NOTE_EXT,
  TOC_MARKER,
  WIKI_INNER,
  WRITTEN_REASONS,
  applyBlockEdits,
  applyTextChanges,
  basename,
  blockText,
  buildGraph,
  charCount,
  codeRanges,
  conflictCopyPath,
  dirname,
  encodeLinkPath,
  excerptOf,
  expandMoves,
  frontmatterAliases,
  frontmatterTags,
  headingKey,
  isNote,
  isTocLine,
  join,
  joinFrontmatter,
  lastWritten,
  linkName,
  localDay,
  mergeHistories,
  movedHistoryPath,
  normalize,
  pageViewBlockers,
  parseFrontmatter,
  parseNote,
  planExternalChange,
  planRecord,
  planRename,
  planSave,
  pruneVersions,
  relative,
  saveChangedBlocks,
  splitBlocks,
  splitFrontmatter,
  tableOfContents,
  titleOf,
  wordCount
});
