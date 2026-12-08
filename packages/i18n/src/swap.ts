// What the JSX runtime does to each element's props before React sees them: text children and readable
// props become the app language. Pages and screens need no changes. English (no catalog, no collector) is a
// pass-through that returns the same props object.

import { isActive, lookup, translate } from "./catalog";
import { fill, hasWords, keyOf } from "./key";

/** Props a person reads or hears: the web's and React Native's. */
export const TEXT_PROPS = [
  "alt",
  "title",
  "aria-label",
  "placeholder",
  "label",
  "accessibilityLabel",
  "accessibilityHint",
] as const;

type Props = Record<string, unknown>;

const isPrimitive = (x: unknown): x is string | number => typeof x === "string" || typeof x === "number";

/**
 * Children that are only strings and numbers, as React Native's `<Text>{count} models</Text>` makes
 * ([3, " models"]), are looked up as one key ("{0} models") so word order can change. When that key has no
 * translation, each string is looked up alone.
 */
function swapChildren(children: unknown[]): unknown[] | string {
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

export function swapProps<P>(props: P): P {
  if (!isActive() || props == null || typeof props !== "object") return props;
  const p = props as unknown as Props;
  // translate="no" keeps an element as written: what a person or a model wrote, names, code.
  if (p.translate === "no") return props;
  let next: Props = p;
  const set = (k: string, v: unknown): void => {
    if (v === p[k]) return;
    if (next === p) next = { ...p };
    next[k] = v;
  };
  const c = p.children;
  // data-i18n names the key instead of the English, for a word whose translation depends on its neighbours.
  const named = p["data-i18n"];
  if (typeof named === "string" && typeof c === "string") {
    const out = lookup(named);
    if (out != null) set("children", out);
  } else if (typeof c === "string") set("children", translate(c));
  else if (Array.isArray(c) && c.some((x) => typeof x === "string")) set("children", swapChildren(c));
  for (const k of TEXT_PROPS) if (typeof p[k] === "string") set(k, translate(p[k] as string));
  return next as unknown as P;
}
