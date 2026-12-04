// Text hygiene before splitting. PDF text layers repeat the running header, footer and page number
// on every page, break words across lines with hyphens, and carry typographic ligatures. Left in,
// they pollute keyword ranking and the document map. Pure.

import type { DocumentPage } from './ports';

const LIGATURES: Record<string, string> = {
  'ﬀ': 'ff',
  'ﬁ': 'fi',
  'ﬂ': 'fl',
  'ﬃ': 'ffi',
  'ﬄ': 'ffl',
  'ﬅ': 'st',
  'ﬆ': 'st',
};

/** Ligatures, soft hyphens, non-breaking spaces, words hyphenated across a line break. */
export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ﬀ-ﬆ]/g, (ch) => LIGATURES[ch] ?? ch)
    .replace(/­/g, '')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2')
    .replace(/[ \t]+\n/g, '\n');
}

/** How many lines at each edge of a page can be a running header or footer. */
const EDGE_LINES = 2;
/** A line on at least this share of pages (and at least this many pages) is running matter. */
const RUNNING_SHARE = 0.4;
const RUNNING_MIN_PAGES = 5;

function edgeKey(line: string): string {
  return line.trim().toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ');
}

function edgeLines(lines: string[]): number[] {
  const indices: number[] = [];
  const nonEmpty = lines.map((line, index) => (line.trim() ? index : -1)).filter((i) => i >= 0);
  for (const index of nonEmpty.slice(0, EDGE_LINES)) indices.push(index);
  for (const index of nonEmpty.slice(-EDGE_LINES)) if (!indices.includes(index)) indices.push(index);
  return indices;
}

/** Remove headers, footers and page numbers that repeat across pages. */
export function stripRunningHeaders(pages: DocumentPage[]): DocumentPage[] {
  if (pages.length < RUNNING_MIN_PAGES) return pages;
  const counts = new Map<string, number>();
  const split = pages.map((page) => page.text.split('\n'));
  for (const lines of split) {
    const seen = new Set<string>();
    for (const index of edgeLines(lines)) {
      const key = edgeKey(lines[index]!);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const threshold = Math.max(RUNNING_MIN_PAGES, Math.ceil(pages.length * RUNNING_SHARE));
  const running = new Set([...counts].filter(([, n]) => n >= threshold).map(([key]) => key));
  // A bare page number ("12", "Page 12", "- 12 -") is running matter on any page.
  const pageNumber = /^[\s\-–—]*(page\s*)?#([\s\-–—]*|\s*(of|\/)\s*#)$/;
  return pages.map((page, i) => {
    const lines = split[i]!;
    const drop = new Set(
      edgeLines(lines).filter((index) => {
        const key = edgeKey(lines[index]!);
        return running.has(key) || pageNumber.test(key);
      })
    );
    if (!drop.size) return page;
    return { ...page, text: lines.filter((_, index) => !drop.has(index)).join('\n') };
  });
}

/** Every page normalised, with running matter removed. */
export function cleanPages(pages: DocumentPage[]): DocumentPage[] {
  return stripRunningHeaders(pages.map((page) => ({ ...page, text: normalizeText(page.text) })));
}
