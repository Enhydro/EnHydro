// The table of contents block: the note keeps one `[TOC]` line (@offgrid/notes TOC_MARKER) and the
// Page view draws the live list of headings in its place. The page owns the list (it knows the
// text and where each heading is); this block only paints it and asks the page to go to one.

import { Node, mergeAttributes, type MarkdownToken } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'

export interface TocItem {
  level: number
  text: string
}

export interface TocHost {
  items: () => TocItem[]
  /** Go to the i-th heading of the list. */
  go: (i: number) => void
  /** Each drawn block's repaint; the page calls them when the headings may have changed. */
  views: Set<() => void>
}

const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  )

const rawOf = (node: { attrs?: Record<string, unknown> }): string => String(node.attrs?.raw ?? '')

const LINE = /^ {0,3}\[toc\][ \t]*(?:\n|$)/i

export function TocBlock(host: TocHost): Node {
  return Node.create({
    name: 'toc',
    group: 'block',
    atom: true,
    selectable: true,
    draggable: true,
    addAttributes: () => ({
      raw: {
        default: '[TOC]',
        parseHTML: (el: HTMLElement) => el.getAttribute('data-raw') ?? '[TOC]',
        renderHTML: (attrs: Record<string, unknown>) => ({ 'data-raw': String(attrs.raw ?? '') })
      }
    }),
    parseHTML: () => [{ tag: 'nav[data-toc]' }],
    renderHTML: ({ HTMLAttributes }) => [
      'nav',
      mergeAttributes(HTMLAttributes, { 'data-toc': '' })
    ],
    renderText: ({ node }) => rawOf(node),
    renderMarkdown: (node) => rawOf(node),
    markdownTokenName: 'toc',
    markdownTokenizer: {
      name: 'toc',
      level: 'block',
      // Required: without `start` every paragraph is probed with a new Lexer (see Callout).
      start: (src: string) => {
        const m = /^ {0,3}\[toc\][ \t]*$/im.exec(src)
        return m ? m.index : -1
      },
      tokenize: (src: string): MarkdownToken | undefined => {
        const m = LINE.exec(src)
        return m ? { type: 'toc', raw: m[0] } : undefined
      }
    },
    parseMarkdown: (token: MarkdownToken) => ({
      type: 'toc',
      attrs: { raw: (token.raw ?? '[TOC]').replace(/\r?\n$/, '') }
    }),
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement('nav')
        dom.className = 'npg-toc'
        dom.dataset.toc = ''
        dom.contentEditable = 'false'
        dom.setAttribute('aria-label', 'Table of contents')
        const paint = (): void => {
          const items = host.items()
          const top = Math.min(...items.map((h) => h.level))
          dom.innerHTML =
            '<div class="npg-toc-h">Contents</div>' +
            (items.length
              ? items
                  .map(
                    (h, i) =>
                      `<button data-toc-i="${i}" data-depth="${Math.min(5, h.level - top)}">${esc(h.text)}</button>`
                  )
                  .join('')
              : '<p>Headings you add show here</p>')
        }
        dom.addEventListener('mousedown', (e) => {
          const b = (e.target as HTMLElement).closest<HTMLElement>('[data-toc-i]')
          if (!b) return
          e.preventDefault()
          host.go(Number(b.dataset.tocI))
        })
        host.views.add(paint)
        paint()
        return {
          dom,
          update: (n: PMNode) => {
            if (n.type !== node.type) return false
            node = n
            paint()
            return true
          },
          stopEvent: (e: Event) =>
            e.type !== 'dragstart' &&
            e.target instanceof Element &&
            !!e.target.closest('[data-toc-i]'),
          ignoreMutation: () => true,
          destroy: () => {
            host.views.delete(paint)
          }
        }
      }
    }
  })
}
