// How the Page view holds a note without rewriting it. The note is split into blocks
// (@offgrid/notes splitBlocks); each block becomes exactly one top-level node. Right after load we
// keep the Markdown our serializer writes for each node (`loaded`). On save each top-level node is
// serialized again (`current`) and saveChangedBlocks writes every block that still serializes the
// same from the original bytes. So a note opened and saved with no edits is the input, exactly,
// and an edit rewrites only the blocks it touched.
//
// A block that doesn't parse to exactly one node, or holds syntax the nodes can't model, becomes a
// raw block: its Markdown, shown and kept verbatim.

import type { JSONContent } from '@tiptap/core'
import type { Node as PMNode, Schema } from '@tiptap/pm/model'
import {
  blockText,
  pageViewBlockers,
  saveChangedBlocks,
  splitBlocks,
  splitFrontmatter,
  type Block,
  type BlockMap
} from '@offgrid/notes'

/** The syntax kinds (pageViewBlockers names) the Page view holds without loss. Math, HTML and
 *  comment blocks are raw blocks; inline math and footnote refs are atoms; footnote definitions
 *  are raw blocks; dataview queries are code blocks. */
export const SUPPORTED: ReadonlySet<string> = new Set([
  'html',
  'footnotes',
  'math',
  'comments',
  'dataview'
])

const NAMES: Record<string, string> = {
  'setext-headings': 'underlined headings',
  'reference-links': 'reference links',
  'indented-code': 'indented code',
  html: 'HTML',
  math: 'math',
  footnotes: 'footnotes',
  comments: 'comments',
  dataview: 'Dataview queries'
}

/** Why the Page view won't hold this text, or null when it can. */
export function cannotHold(text: string): string | null {
  // The frontmatter is held verbatim by its own node, so its YAML is not Markdown: a last
  // property followed by the closing `---` is not an underlined heading. Footnote definitions
  // (`[^1]: …`) are raw blocks, not reference links.
  const body = splitFrontmatter(text).body.replace(/^ {0,3}\[\^[^\]\n]+\]:.*$/gm, '')
  const found = pageViewBlockers(body, SUPPORTED)
  if (!found.length) return null
  return `Opened as Markdown to keep it intact (it has ${found.map((k) => NAMES[k] ?? k).join(', ')})`
}

export interface Codec {
  parse(markdown: string): JSONContent
  serialize(doc: JSONContent): string
}

/** Blocks kept as raw Markdown whatever they parse to. */
function keepRaw(b: Block, text: string): boolean {
  if (b.kind === 'math' || b.kind === 'html') return true
  // A code block holds its text as written.
  if (b.kind === 'code') return false
  if (text.includes('%%') || text.includes('$$')) return true
  // Inline HTML or an HTML comment: the serializer can't write it back.
  if (/<!--|<\/?[a-zA-Z][\w-]*(?:\s[^<>]*)?\/?>/.test(text)) return true
  // A footnote or link definition.
  if (/^ {0,3}\[[^\]]+\]:/m.test(text)) return true
  // A table cell with `[[note\|alias]]`: the cell split would drop the backslash.
  if (b.kind === 'table' && /\[\[[^\]\n]*\\\|/.test(text)) return true
  return false
}

const isEmptyParagraph = (n: JSONContent): boolean =>
  n.type === 'paragraph' && !(n.content ?? []).length

export const rawNode = (text: string): JSONContent => ({ type: 'rawBlock', attrs: { raw: text } })

/** One node for one original block. */
function blockNode(codec: Codec, schema: Schema, map: BlockMap, b: Block): JSONContent {
  const text = blockText(map, b)
  if (b.kind === 'frontmatter') return { type: 'frontmatter', attrs: { raw: text } }
  if (keepRaw(b, text)) return rawNode(text)
  try {
    const nodes = (codec.parse(text).content ?? []).filter((n) => !isEmptyParagraph(n))
    const only = nodes[0]
    if (nodes.length !== 1 || !only) return rawNode(text)
    // Valid for the schema, and something the serializer writes.
    schema.nodeFromJSON(only).check()
    if (!codec.serialize({ type: 'doc', content: [only] }).trim()) return rawNode(text)
    return only
  } catch {
    return rawNode(text)
  }
}

export interface Loaded {
  map: BlockMap
  /** The serializer's Markdown for each original block, as loaded. */
  loaded: string[]
  /** The text the map was made from. */
  text: string
}

/** The nodes for a note, one per block. */
export function buildNodes(
  codec: Codec,
  schema: Schema,
  text: string
): { map: BlockMap; nodes: PMNode[] } {
  const map = splitBlocks(text)
  const nodes = map.blocks.map((b) => {
    const json = blockNode(codec, schema, map, b)
    try {
      return schema.nodeFromJSON(json)
    } catch {
      return schema.nodeFromJSON(rawNode(blockText(map, b)))
    }
  })
  return { map, nodes }
}

/** `&amp;` back to the `&` the person typed. The serializer writes every `&` as `&amp;`, but in
 *  Markdown a bare `&` is already literal; it stays encoded only where it would start an entity
 *  (typed "&lt;" stays text). Code spans keep their bytes. */
export function bareAmpersands(md: string): string {
  return md.replace(
    /(`+)[\s\S]*?\1|&amp;(?![a-zA-Z][a-zA-Z0-9]*;|#[0-9]+;|#[xX][0-9a-fA-F]+;)/g,
    (match, ticks: string | undefined) => (ticks ? match : '&')
  )
}

/** `\[words\]` back to the `[words]` the person typed. The serializer escapes every bracket, but
 *  in Markdown a bracket pair is literal unless it would make a link (`[a](b)`, `[a][b]`, `[a]:`),
 *  an image, a wiki link, a footnote (`[^1]`) or a task box (`[ ]`, `[x]`): those stay escaped.
 *  Code spans keep their bytes. */
export function bareBrackets(md: string): string {
  return md.replace(
    /(`+)[\s\S]*?\1|(?<![!\\[\]])\\\[([^[\]\\\n]*)\\\](?!\\?[([:])/g,
    (match, ticks: string | undefined, words: string | undefined) =>
      ticks || words === undefined || /^(?:\s*|[xX]|\^.*)$/.test(words) ? match : `[${words}]`
  )
}

/** A node whose Markdown is (or holds) source kept verbatim: code, raw blocks and raw inlines. */
function holdsVerbatim(node: PMNode): boolean {
  let verbatim = !!node.type.spec.code || node.attrs.raw !== undefined
  node.descendants((child) => {
    if (child.type.spec.code || child.attrs.raw !== undefined) verbatim = true
    return !verbatim
  })
  return verbatim
}

/** Serializes one top-level node; unchanged nodes (same object) are served from the cache. */
/** A line that Markdown would read as the start of another block: a heading, quote, list item,
 *  divider or code fence. */
const BLOCK_START =
  /^( {0,3})(#{1,6}(?=[ \t]|$)|>|[-+*](?=[ \t])|\d{1,9}[.)](?=[ \t]|$)|(?:-[ \t]*){3,}$|(?:\*[ \t]*){3,}$|(?:_[ \t]*){3,}$|`{3,}|~{3,})/

/**
 * A paragraph's text as written: a line that starts like a heading (`## not a heading`), a quote,
 * a list item, a divider or a code fence gets its first mark escaped, so the file reads back as
 * the same paragraph instead of turning into that block.
 */
export function literalLineStarts(md: string): string {
  return md
    .split('\n')
    .map((line) =>
      line.replace(BLOCK_START, (_m, indent: string, mark: string) => {
        const d = /^\d+/.exec(mark)
        return d ? `${indent}${d[0]}\\${mark.slice(d[0].length)}` : `${indent}\\${mark}`
      })
    )
    .join('\n')
}

export function nodeSerializer(codec: Codec): (node: PMNode) => string {
  const cache = new WeakMap<PMNode, string>()
  return (node) => {
    const hit = cache.get(node)
    if (hit !== undefined) return hit
    let md: string
    try {
      md = codec.serialize({ type: 'doc', content: [node.toJSON() as JSONContent] })
      if (!holdsVerbatim(node)) md = bareBrackets(bareAmpersands(md))
      if (node.type.name === 'paragraph') md = literalLineStarts(md)
    } catch {
      md = node.textContent
    }
    cache.set(node, md)
    return md
  }
}

/** The editor's top-level nodes that count as blocks (empty paragraphs are just space). */
function blockNodes(doc: PMNode): PMNode[] {
  const out: PMNode[] = []
  doc.forEach((n) => {
    if (n.type.name === 'paragraph' && n.childCount === 0) return
    out.push(n)
  })
  return out
}

/**
 * After the nodes are in the editor: the loaded Markdown per block. Null when the editor's
 * document doesn't line up one node per block (then the Page view must not hold the note).
 */
export function loadedFrom(
  doc: PMNode,
  map: BlockMap,
  text: string,
  serialize: (n: PMNode) => string
): Loaded | null {
  const nodes = blockNodes(doc)
  if (nodes.length !== map.blocks.length) return null
  const loaded = nodes.map(serialize)
  // The gate: saving right now writes the note back exactly.
  if (saveChangedBlocks(map, loaded, loaded) !== text) return null
  return { map, loaded, text }
}

/** The note's text for the editor's document now: only changed blocks take new Markdown. */
export function compose(state: Loaded, doc: PMNode, serialize: (n: PMNode) => string): string {
  return saveChangedBlocks(state.map, state.loaded, blockNodes(doc).map(serialize))
}
