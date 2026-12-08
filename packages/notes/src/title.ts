// A note's name and its one-line preview, from its text. Shared so every app names a new note and
// lists notes the same way.

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/

/** Markdown's backslash escapes read as the characters they keep: `\[draft\]` is `[draft]`. */
const unescape = (s: string): string => s.replace(/\\([!-/:-@[-`{-~])/g, '$1')

/** Emphasis, strike, code and highlight marks, not escaped ones (a typed `*` is saved as `\*`). */
const MARKS = /(?<!\\)(\*\*|__|~~|`|==|\*)/g

/** A new note's file name: its first heading, else its first line; 'Untitled' when it has none. */
export function titleOf(text: string): string {
  const lines = text.split(/\r?\n/)
  let heading: string | undefined
  for (const l of lines) {
    if (l.startsWith('#') && l.length > 1 && /\s/.test(l[1]!)) {
      const rest = l.slice(2).trimStart()
      if (rest.length > 0) {
        heading = rest
        break
      }
    }
  }
  const line = heading ?? lines.find((l) => l.trim()) ?? ''
  return (
    unescape(line.replace(/^[#>*\-\s]+/, '').replace(MARKS, ''))
      .replace(/[/:*?"<>|\\]/g, '-')
      .trim()
      .slice(0, 60) || 'Untitled'
  )
}

/** Replace `[[name#section|alias]]` / `![[name|alias]]` wikilinks (including `[bracketed]` parts) in linear time. */
function stripWikilinks(s: string): string {
  let out = ''
  let pos = 0
  while (pos < s.length) {
    const open = s.indexOf('[[', pos)
    if (open === -1) {
      out += s.slice(pos)
      break
    }
    const close = s.indexOf(']]', open + 2)
    if (close === -1) {
      out += s.slice(pos)
      break
    }
    const inner = s.slice(open + 2, close)
    let i = 0
    let valid = true
    while (i < inner.length) {
      const ch = inner[i]!
      if (ch === '#' || ch === '|') break
      if (ch === '[') {
        i++
        while (i < inner.length && inner[i] !== ']' && inner[i] !== '[' && inner[i] !== '|' && inner[i] !== '#') i++
        if (i >= inner.length || inner[i] !== ']') {
          valid = false
          break
        }
        i++
      } else if (ch === ']') {
        valid = false
        break
      } else {
        i++
      }
    }
    const name = valid ? inner.slice(0, i) : ''
    if (valid && i < inner.length && inner[i] === '#') {
      i++
      while (i < inner.length && inner[i] !== '|') {
        if (inner[i] === ']') {
          valid = false
          break
        }
        i++
      }
    }
    let alias: string | undefined
    if (valid && i < inner.length && inner[i] === '|') {
      alias = inner.slice(i + 1)
      if (alias.includes(']')) valid = false
    }
    if (!valid) {
      const nextOpen = s.indexOf('[[', open + 2)
      const advanceTo = nextOpen !== -1 && nextOpen < close ? nextOpen : close + 2
      out += s.slice(pos, advanceTo)
      pos = advanceTo
      continue
    }
    const matchStart = open > pos && s[open - 1] === '!' ? open - 1 : open
    out += s.slice(pos, matchStart) + (alias || name)
    pos = close + 2
  }
  return out
}

/**
 * What a note says, for a list row: its text after the title line, as plain words (no Markdown
 * marks, links shown by their names), on one line. '' when there is nothing more.
 */
function stripMarkdownLinks(s: string): string {
  let out = ''
  let i = 0
  while (i < s.length) {
    const isImg = s[i] === '!' && s[i + 1] === '['
    const open = isImg ? i + 1 : s[i] === '[' ? i : -1
    if (open === -1) {
      out += s[i]
      i++
      continue
    }
    const closeBracket = s.indexOf(']', open + 1)
    if (closeBracket === -1 || s[closeBracket + 1] !== '(') {
      out += s[i]
      i++
      continue
    }
    const closeParen = s.indexOf(')', closeBracket + 2)
    if (closeParen === -1) {
      out += s[i]
      i++
      continue
    }
    out += s.slice(open + 1, closeBracket)
    i = closeParen + 1
  }
  return out
}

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
      stripMarkdownLinks(
        stripWikilinks(
          raw
            .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)/, '')
            // A line break inside a paragraph is a backslash at the end of the line.
            .replace(/\\$/, '')
        )
      )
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
