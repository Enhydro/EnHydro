// A closed ```latex fence holding one formula is shown as display math, the way ```math is. A whole
// LaTeX document, a fence still streaming in, or TeX that KaTeX cannot read stays visible as code.

import katex from 'katex'
import type { Code, Nodes, Root } from 'mdast'

const DOCUMENT_COMMAND = /\\(?:documentclass|usepackage|begin\{document\})/
const CLOSING_FENCE_LINE = /\n[ \t>]*(?:`{3,}|~{3,})[ \t]*$/

const OUTER_DELIMITERS: ReadonlyArray<readonly [open: string, close: string]> = [
  ['$$', '$$'],
  ['\\[', '\\]'],
  ['$', '$']
]

function withoutOuterDelimiters(value: string): string {
  const trimmed = value.trim()
  for (const [open, close] of OUTER_DELIMITERS) {
    if (
      trimmed.length >= open.length + close.length &&
      trimmed.startsWith(open) &&
      trimmed.endsWith(close)
    ) {
      return trimmed.slice(open.length, trimmed.length - close.length).trim()
    }
  }
  return trimmed
}

function isClosedFence(node: Code, source: string): boolean {
  const start = node.position?.start.offset
  const end = node.position?.end.offset
  if (start === undefined || end === undefined) return false
  return CLOSING_FENCE_LINE.test(source.slice(start, end).trimEnd())
}

function rendersAsMath(body: string): boolean {
  if (!body || DOCUMENT_COMMAND.test(body)) return false
  try {
    katex.renderToString(body, { throwOnError: true, displayMode: true })
    return true
  } catch {
    return false
  }
}

function convertLatexFences(node: Nodes, source: string): void {
  if (node.type === 'code') {
    if (node.lang?.toLowerCase() !== 'latex' || !isClosedFence(node, source)) return
    const body = withoutOuterDelimiters(node.value)
    if (!rendersAsMath(body)) return
    node.lang = 'math'
    node.meta = null
    node.value = body
    return
  }
  if ('children' in node) for (const child of node.children) convertLatexFences(child, source)
}

export function remarkLatexFence(): (tree: Root, file: { value: unknown }) => void {
  return (tree, file) => convertLatexFences(tree, typeof file.value === 'string' ? file.value : '')
}
