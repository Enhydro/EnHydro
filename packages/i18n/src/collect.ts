// The collect pass: reads an app's source with the TypeScript compiler and lists every English string the
// app will look up, by the same key rule the runtime uses. It writes catalogs/en/<app>.json, which the
// translators work from and the ratchet checks. Node only (the CLI passes in the app's own `typescript`).
//
// It lists what the runtime reaches (JSX text, readable props, plain strings inside JSX) and every t() call.
// It does not guess at other strings in code: those reach a catalog by being wrapped in t().

import type * as TS from "typescript";
import { hasWords, keyOf } from "./key";
import { TEXT_PROPS } from "./swap";

export interface SourceFile {
  path: string;
  text: string;
}

export interface CollectResult {
  /** Every key, sorted. */
  keys: string[];
  /** t() calls whose first argument is not a plain string: the key cannot be known, so they are errors. */
  problems: string[];
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** JSX text as React receives it: entities decoded, lines joined the way Babel joins them. */
export function jsxTextValue(raw: string): string {
  const decoded = raw.replace(/&(#\d+|[a-z]+);/gi, (m, e: string) =>
    e.startsWith("#") ? String.fromCharCode(Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m),
  );
  const lines = decoded.split(/\r\n|\n|\r/);
  if (lines.length === 1) return decoded;
  return lines
    .map((l, i) => (i === 0 ? l.trimEnd() : i === lines.length - 1 ? l.trimStart() : l.trim()))
    .filter((l) => l !== "")
    .join(" ");
}

const READABLE = new Set<string>(TEXT_PROPS);

export function collectStrings(ts: typeof TS, files: readonly SourceFile[]): CollectResult {
  const keys = new Set<string>();
  const problems: string[] = [];
  const add = (text: string): void => {
    if (hasWords(text)) keys.add(keyOf(text).key);
  };
  const literal = (n: TS.Node): string | null =>
    ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : null;

  for (const file of files) {
    const kind = /\.[jt]sx$/.test(file.path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sf = ts.createSourceFile(file.path, file.text, ts.ScriptTarget.Latest, true, kind);
    const where = (n: TS.Node): string => `${file.path}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;

    // Strings a JSX expression can render: a literal, either side of a ternary, the right of && / ||.
    const fromExpression = (e: TS.Expression | undefined): void => {
      if (!e) return;
      const s = literal(e);
      if (s != null) add(s);
      else if (ts.isConditionalExpression(e)) {
        fromExpression(e.whenTrue);
        fromExpression(e.whenFalse);
      } else if (ts.isBinaryExpression(e)) fromExpression(e.right);
      else if (ts.isParenthesizedExpression(e)) fromExpression(e.expression);
    };

    // An element's children: text and expressions only, with a number-like expression in the middle, are
    // one key the way the runtime joins them ("{0} models").
    const fromChildren = (children: TS.NodeArray<TS.JsxChild>): void => {
      const parts = children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
      const mixed =
        parts.length > 1 &&
        parts.every((c) => ts.isJsxText(c) || (ts.isJsxExpression(c) && c.expression && !ts.isJsxElement(c.expression))) &&
        parts.some((c) => ts.isJsxExpression(c) && c.expression && literal(c.expression) == null);
      if (mixed) {
        const joined = parts.map((c) => (ts.isJsxText(c) ? jsxTextValue(c.text) : `{n}`)).join("");
        // A stand-in number for each expression, so keyOf numbers them in order with any figures in the text.
        if (hasWords(joined)) keys.add(keyOf(joined.replace(/\{n\}/g, "7")).key);
        return;
      }
      for (const c of parts) {
        if (ts.isJsxText(c)) add(jsxTextValue(c.text));
        else if (ts.isJsxExpression(c)) fromExpression(c.expression);
      }
    };

    const keeps = (n: TS.JsxElement | TS.JsxFragment): boolean =>
      ts.isJsxElement(n) &&
      n.openingElement.attributes.properties.some(
        (a) => ts.isJsxAttribute(a) && a.name.getText(sf) === "translate" && a.initializer != null && literal(a.initializer) === "no",
      );

    const fromAttribute = (n: TS.JsxAttribute): void => {
      const init = n.initializer;
      if (!init || !READABLE.has(n.name.getText(sf))) return;
      if (ts.isStringLiteral(init)) add(init.text);
      else if (ts.isJsxExpression(init)) fromExpression(init.expression);
    };

    const fromCall = (n: TS.CallExpression, name: string): void => {
      const first = n.arguments[0];
      const s = first ? literal(first) : null;
      if (s == null) problems.push(`${where(n)}: ${name}() needs a plain string as its first argument`);
      else if (name === "msg" && n.arguments.length > 1) problems.push(`${where(n)}: msg() takes one string; text with values uses t()`);
      else if (n.arguments.length > 1) keys.add(s.trim().replace(/\s+/g, " "));
      else add(s);
    };

    const visit = (n: TS.Node): void => {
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
