// `==text==` becomes <mark>. Markers are matched across a paragraph's children, so formatting inside
// the highlight works. Code and math are not text nodes, so `==` inside them is never read.

import type { Nodes, Parent, PhrasingContent, Root, Text } from 'mdast'

export interface Highlight extends Parent {
  type: 'highlight'
  children: PhrasingContent[]
}

declare module 'mdast' {
  interface PhrasingContentMap {
    highlight: Highlight
  }
  interface RootContentMap {
    highlight: Highlight
  }
}

interface Marker {
  child: number
  offset: number
}

const MARKER = '=='
const WORD_OR_EQUALS = /[\p{L}\p{N}_=]/u
const WHITESPACE = /\s/

function isText(node: Nodes | undefined): node is Text {
  return node?.type === 'text'
}

/** The character beside a marker; a neighbouring non-text node reads as `null`. */
function charBefore(children: readonly Nodes[], marker: Marker): string | null {
  const text = children[marker.child] as Text
  if (marker.offset > 0) return text.value[marker.offset - 1]!
  const previous = children[marker.child - 1]
  if (!previous) return ''
  return isText(previous) ? (previous.value.at(-1) ?? '') : null
}

function charAfter(children: readonly Nodes[], marker: Marker): string | null {
  const text = children[marker.child] as Text
  const index = marker.offset + MARKER.length
  if (index < text.value.length) return text.value[index]!
  const next = children[marker.child + 1]
  if (!next) return ''
  return isText(next) ? (next.value[0] ?? '') : null
}

function opens(children: readonly Nodes[], marker: Marker): boolean {
  const before = charBefore(children, marker)
  const after = charAfter(children, marker)
  if (before !== null && WORD_OR_EQUALS.test(before)) return false
  return after === null || (after !== '' && !WHITESPACE.test(after) && after !== '=')
}

function closes(children: readonly Nodes[], marker: Marker): boolean {
  const before = charBefore(children, marker)
  const after = charAfter(children, marker)
  if (after !== null && WORD_OR_EQUALS.test(after)) return false
  return before === null || (before !== '' && !WHITESPACE.test(before) && before !== '=')
}

function findMarker(
  children: readonly Nodes[],
  from: Marker,
  accepts: (children: readonly Nodes[], marker: Marker) => boolean
): Marker | null {
  for (let child = from.child; child < children.length; child++) {
    const node = children[child]
    if (!isText(node)) continue
    let offset = node.value.indexOf(MARKER, child === from.child ? from.offset : 0)
    while (offset !== -1) {
      const marker = { child, offset }
      if (accepts(children, marker)) return marker
      offset = node.value.indexOf(MARKER, offset + 1)
    }
  }
  return null
}

function textNode(value: string): Text[] {
  return value ? [{ type: 'text', value }] : []
}

/** Replaces the opener..closer span with a highlight; returns where scanning resumes. */
function wrap(children: Nodes[], opener: Marker, closer: Marker): Marker {
  const openerText = (children[opener.child] as Text).value
  const closerText = (children[closer.child] as Text).value
  const before = openerText.slice(0, opener.offset)
  const after = closerText.slice(closer.offset + MARKER.length)
  const inner: Nodes[] =
    opener.child === closer.child
      ? textNode(openerText.slice(opener.offset + MARKER.length, closer.offset))
      : [
          ...textNode(openerText.slice(opener.offset + MARKER.length)),
          ...children.slice(opener.child + 1, closer.child),
          ...textNode(closerText.slice(0, closer.offset))
        ]
  const highlight: Highlight = {
    type: 'highlight',
    children: inner as PhrasingContent[],
    data: { hName: 'mark' }
  }
  const replacement: Nodes[] = [...textNode(before), highlight, ...textNode(after)]
  children.splice(opener.child, closer.child - opener.child + 1, ...replacement)
  return { child: opener.child + replacement.length - (after ? 1 : 0), offset: 0 }
}

function highlightIn(node: Nodes): void {
  if (!('children' in node)) return
  const children = node.children as Nodes[]
  for (const child of children) highlightIn(child)
  let from: Marker = { child: 0, offset: 0 }
  for (;;) {
    const opener = findMarker(children, from, opens)
    if (!opener) return
    const closer = findMarker(
      children,
      { child: opener.child, offset: opener.offset + MARKER.length },
      closes
    )
    if (!closer) return
    from = wrap(children, opener, closer)
  }
}

export function remarkHighlight(): (tree: Root) => void {
  return highlightIn
}
