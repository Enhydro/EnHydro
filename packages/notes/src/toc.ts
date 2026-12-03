// A note's table of contents: its headings, in order, each with the key a `[[note#heading]]` link
// matches. The note keeps one plain-Markdown line, `[TOC]` (the marker Typora, MkDocs and
// markdown-it-toc read), and every app draws the live list in its place, so the file stays portable
// and the contents never go stale when a heading changes.
import { headingKey, parseNote } from './parse'

/** The line a note carries where its table of contents goes. */
export const TOC_MARKER = '[TOC]'

/** True when a line is the table-of-contents marker. */
export const isTocLine = (line: string): boolean => /^\s*\[toc\]\s*$/i.test(line)

export interface TocEntry {
  /** 1 for `#`, 2 for `##`, and so on. */
  level: number
  text: string
  /** What `[[note#heading]]` matches (headingKey). */
  key: string
  /** Where the heading starts in the note. */
  offset: number
}

/** The headings of a note, in order, outside code. The note's title (a lone top `#`) is left out
 *  when the note has one, since a contents list under the title need not repeat it. */
export function tableOfContents(text: string): TocEntry[] {
  const headings = parseNote(text).headings.map((h) => ({
    level: h.level,
    text: h.text,
    key: headingKey(h.text),
    offset: h.span[0]
  }))
  const titles = headings.filter((h) => h.level === 1)
  return titles.length === 1 && headings[0] === titles[0] ? headings.slice(1) : headings
}
