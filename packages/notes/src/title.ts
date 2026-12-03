// A note's name and its one-line preview, from its text. Shared so every app names a new note and
// lists notes the same way.

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/

/** Markdown's backslash escapes read as the characters they keep: `\[draft\]` is `[draft]`. */
const unescape = (s: string): string => s.replace(/\\([!-/:-@[-`{-~])/g, '$1')

/** Emphasis, strike, code and highlight marks, not escaped ones (a typed `*` is saved as `\*`). */
const MARKS = /(?<!\\)(\*\*|__|~~|`|==|\*)/g

/** A new note's file name: its first heading, else its first line; 'Untitled' when it has none. */
export function titleOf(text: string): string {
  const line = text.match(/^#\s+(.+)$/m)?.[1] ?? text.split(/\r?\n/).find((l) => l.trim()) ?? ''
  return (
    unescape(line.replace(/^[#>*\-\s]+/, '').replace(MARKS, ''))
      .replace(/[/:*?"<>|\\]/g, '-')
      .trim()
      .slice(0, 60) || 'Untitled'
  )
}

/**
 * What a note says, for a list row: its text after the title line, as plain words (no Markdown
 * marks, links shown by their names), on one line. '' when there is nothing more.
 */
export function excerptOf(text: string, title: string, max = 140): string {
  const lines = text.replace(FRONTMATTER, '').split(/\r?\n/)
  const plain: string[] = []
  /** The line before ended a sentence or ran on (a soft break), so a space is enough. */
  let joined = true
  let out = ''
  let skippedTitle = false
  let fence = false
  for (const raw of lines) {
    if (/^\s*(```|~~~)/.test(raw)) {
      fence = !fence
      continue
    }
    const line = unescape(
      raw
        .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, '')
        // A line break inside a paragraph is a backslash at the end of the line.
        .replace(/\\$/, '')
        .replace(
          // A name may hold a [bracketed] part: [[[draft] Launch]].
          /!?\[\[((?:[^[\]|#\n]|\[[^[\]|#\n]*\])*)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g,
          (_m, name: string, alias?: string) => alias || name
        )
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(MARKS, '')
        .replace(/^\[TOC\]$/i, '')
        .replace(/^(-{3,}|\*{3,}|_{3,})$/, '')
    ).trim()
    if (!line || fence) continue
    if (!skippedTitle) {
      skippedTitle = true
      if (line.replace(/[/:*?"<>|\\]/g, '-').slice(0, 60) === title) continue
    }
    // Separate lines read apart ("Beds · Three raised beds"), not run together.
    out += plain.length === 0 ? line : `${joined ? ' ' : ' · '}${line}`
    plain.push(line)
    joined = /[.!?:;,…]$/.test(line) || /(\\| {2})$/.test(raw)
    if (out.length >= max) break
  }
  return out.length > max ? `${out.slice(0, max - 1).trimEnd()}…` : out
}
