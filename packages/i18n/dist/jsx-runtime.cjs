"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/jsx-runtime.ts
var jsx_runtime_exports = {};
__export(jsx_runtime_exports, {
  Fragment: () => Fragment,
  jsx: () => jsx,
  jsxs: () => jsxs
});
module.exports = __toCommonJS(jsx_runtime_exports);
var runtime = __toESM(require("react/jsx-runtime"), 1);

// src/key.ts
var NUM = /\$?\d[\d,]*(?:\.\d+)?\+?%?/g;
var PLACEHOLDER = /\{(\d+)\}/g;
function keyOf(text) {
  const nums = [];
  const key = text.trim().replace(/\s+/g, " ").replace(NUM, (m) => `{${nums.push(m) - 1}}`);
  return { key, nums };
}
function hasWords(text) {
  return /\p{L}{2}/u.test(text);
}
function fill(template, values) {
  return template.replace(PLACEHOLDER, (_, i) => {
    const v = values[Number(i)];
    return v == null ? "" : String(v);
  });
}

// src/locales.ts
var SOURCE_LOCALE = { code: "en", tag: "en", name: "English", english: "English" };
var LOCALES = [
  SOURCE_LOCALE,
  { code: "de", tag: "de", name: "Deutsch", english: "German" },
  { code: "es", tag: "es-419", name: "Espa\xF1ol", english: "Spanish" },
  { code: "fr", tag: "fr", name: "Fran\xE7ais", english: "French" },
  { code: "it", tag: "it", name: "Italiano", english: "Italian" },
  { code: "nl", tag: "nl", name: "Nederlands", english: "Dutch" },
  { code: "pl", tag: "pl", name: "Polski", english: "Polish" },
  { code: "pt", tag: "pt-BR", name: "Portugu\xEAs", english: "Portuguese (Brazil)" },
  { code: "tr", tag: "tr", name: "T\xFCrk\xE7e", english: "Turkish" },
  { code: "id", tag: "id", name: "Bahasa Indonesia", english: "Indonesian" },
  { code: "ru", tag: "ru", name: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439", english: "Russian" },
  { code: "ja", tag: "ja", name: "\u65E5\u672C\u8A9E", english: "Japanese" },
  { code: "zh", tag: "zh-CN", name: "\u7B80\u4F53\u4E2D\u6587", english: "Chinese (Simplified)" },
  { code: "hi", tag: "hi", name: "\u0939\u093F\u0928\u094D\u0926\u0940", english: "Hindi" },
  { code: "mr", tag: "mr", name: "\u092E\u0930\u093E\u0920\u0940", english: "Marathi" },
  { code: "gu", tag: "gu", name: "\u0A97\u0AC1\u0A9C\u0AB0\u0ABE\u0AA4\u0AC0", english: "Gujarati" },
  { code: "te", tag: "te", name: "\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41", english: "Telugu" },
  { code: "ta", tag: "ta", name: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD", english: "Tamil" },
  { code: "kn", tag: "kn", name: "\u0C95\u0CA8\u0CCD\u0CA8\u0CA1", english: "Kannada" },
  { code: "ml", tag: "ml", name: "\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02", english: "Malayalam" },
  { code: "bn", tag: "bn", name: "\u09AC\u09BE\u0982\u09B2\u09BE", english: "Bengali" },
  { code: "pa", tag: "pa", name: "\u0A2A\u0A70\u0A1C\u0A3E\u0A2C\u0A40", english: "Punjabi" },
  { code: "or", tag: "or", name: "\u0B13\u0B21\u0B3C\u0B3F\u0B06", english: "Odia" },
  { code: "as", tag: "as", name: "\u0985\u09B8\u09AE\u09C0\u09AF\u09BC\u09BE", english: "Assamese" }
];
var TRANSLATED_LOCALES = LOCALES.filter((l) => l.code !== SOURCE_LOCALE.code);

// src/catalog.ts
var STATE = /* @__PURE__ */ Symbol.for("offgrid.i18n.state");
var realm = globalThis;
var state = realm[STATE] ??= { locale: SOURCE_LOCALE, strings: null, collect: null };
function isActive() {
  return state.strings !== null || state.collect !== null;
}
function lookup(key) {
  state.collect?.add(key);
  return state.strings?.[key];
}
function translate(text) {
  if (!isActive() || !hasWords(text)) return text;
  const { key, nums } = keyOf(text);
  const out = lookup(key);
  if (out == null) return text;
  const lead = text.slice(0, text.length - text.trimStart().length);
  const tail = text.slice(text.trimEnd().length);
  return lead + fill(out, nums) + tail;
}

// src/swap.ts
var TEXT_PROPS = [
  "alt",
  "title",
  "aria-label",
  "placeholder",
  "label",
  "accessibilityLabel",
  "accessibilityHint"
];
var isPrimitive = (x) => typeof x === "string" || typeof x === "number";
function swapChildren(children) {
  if (children.every(isPrimitive) && children.some((c) => typeof c === "string" && hasWords(c))) {
    const joined = children.join("");
    const { key, nums } = keyOf(joined);
    const out = lookup(key);
    if (out != null) {
      const lead = joined.slice(0, joined.length - joined.trimStart().length);
      const tail = joined.slice(joined.trimEnd().length);
      return lead + fill(out, nums) + tail;
    }
  }
  let changed = false;
  const next = children.map((c) => {
    if (typeof c !== "string") return c;
    const out = translate(c);
    if (out !== c) changed = true;
    return out;
  });
  return changed ? next : children;
}
function swapProps(props) {
  if (!isActive() || props == null || typeof props !== "object") return props;
  const p = props;
  if (p.translate === "no") return props;
  let next = p;
  const set = (k, v) => {
    if (v === p[k]) return;
    if (next === p) next = { ...p };
    next[k] = v;
  };
  const c = p.children;
  const named = p["data-i18n"];
  if (typeof named === "string" && typeof c === "string") {
    const out = lookup(named);
    if (out != null) set("children", out);
  } else if (typeof c === "string") set("children", translate(c));
  else if (Array.isArray(c) && c.some((x) => typeof x === "string")) set("children", swapChildren(c));
  for (const k of TEXT_PROPS) if (typeof p[k] === "string") set(k, translate(p[k]));
  return next;
}

// src/jsx-runtime.ts
var base = runtime;
var Fragment = base.Fragment;
var jsx = (type, props, key) => base.jsx(type, swapProps(props), key);
var jsxs = (type, props, key) => base.jsxs(type, swapProps(props), key);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Fragment,
  jsx,
  jsxs
});
