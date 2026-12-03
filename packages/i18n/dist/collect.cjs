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

// src/collect.ts
var collect_exports = {};
__export(collect_exports, {
  collectStrings: () => collectStrings,
  jsxTextValue: () => jsxTextValue
});
module.exports = __toCommonJS(collect_exports);

// src/key.ts
var NUM = /\$?\d[\d,]*(?:\.\d+)?\+?%?/g;
function keyOf(text) {
  const nums = [];
  const key = text.trim().replace(/\s+/g, " ").replace(NUM, (m) => `{${nums.push(m) - 1}}`);
  return { key, nums };
}
function hasWords(text) {
  return /\p{L}{2}/u.test(text);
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

// src/collect.ts
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function jsxTextValue(raw) {
  const decoded = raw.replace(
    /&(#\d+|[a-z]+);/gi,
    (m, e) => e.startsWith("#") ? String.fromCharCode(Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m
  );
  const lines = decoded.split(/\r\n|\n|\r/);
  if (lines.length === 1) return decoded;
  return lines.map((l, i) => i === 0 ? l.trimEnd() : i === lines.length - 1 ? l.trimStart() : l.trim()).filter((l) => l !== "").join(" ");
}
var READABLE = new Set(TEXT_PROPS);
function collectStrings(ts, files) {
  const keys = /* @__PURE__ */ new Set();
  const problems = [];
  const add = (text) => {
    if (hasWords(text)) keys.add(keyOf(text).key);
  };
  const literal = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : null;
  for (const file of files) {
    const kind = /\.[jt]sx$/.test(file.path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sf = ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest, true, kind);
    const where = (n) => `${file.path}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;
    const fromExpression = (e) => {
      if (!e) return;
      const s = literal(e);
      if (s != null) add(s);
      else if (ts.isConditionalExpression(e)) {
        fromExpression(e.whenTrue);
        fromExpression(e.whenFalse);
      } else if (ts.isBinaryExpression(e)) fromExpression(e.right);
      else if (ts.isParenthesizedExpression(e)) fromExpression(e.expression);
    };
    const fromChildren = (children) => {
      const parts = children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
      const mixed = parts.length > 1 && parts.every((c) => ts.isJsxText(c) || ts.isJsxExpression(c) && c.expression && !ts.isJsxElement(c.expression)) && parts.some((c) => ts.isJsxExpression(c) && c.expression && literal(c.expression) == null);
      if (mixed) {
        const joined = parts.map((c) => ts.isJsxText(c) ? jsxTextValue(c.text) : `{n}`).join("");
        if (hasWords(joined)) keys.add(keyOf(joined.replace(/\{n\}/g, "7")).key);
        return;
      }
      for (const c of parts) {
        if (ts.isJsxText(c)) add(jsxTextValue(c.text));
        else if (ts.isJsxExpression(c)) fromExpression(c.expression);
      }
    };
    const keeps = (n) => ts.isJsxElement(n) && n.openingElement.attributes.properties.some(
      (a) => ts.isJsxAttribute(a) && a.name.getText(sf) === "translate" && a.initializer != null && literal(a.initializer) === "no"
    );
    const fromAttribute = (n) => {
      const init = n.initializer;
      if (!init || !READABLE.has(n.name.getText(sf))) return;
      if (ts.isStringLiteral(init)) add(init.text);
      else if (ts.isJsxExpression(init)) fromExpression(init.expression);
    };
    const fromCall = (n, name) => {
      const first = n.arguments[0];
      const s = first ? literal(first) : null;
      if (s == null) problems.push(`${where(n)}: ${name}() needs a plain string as its first argument`);
      else if (name === "msg" && n.arguments.length > 1) problems.push(`${where(n)}: msg() takes one string; text with values uses t()`);
      else if (n.arguments.length > 1) keys.add(s.trim().replace(/\s+/g, " "));
      else add(s);
    };
    const visit = (n) => {
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
        if (!keeps(n)) fromChildren(n.children);
      } else if (ts.isJsxAttribute(n)) fromAttribute(n);
      else if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && (n.expression.text === "t" || n.expression.text === "msg"))
        fromCall(n, n.expression.text);
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { keys: [...keys].sort(), problems };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  collectStrings,
  jsxTextValue
});
