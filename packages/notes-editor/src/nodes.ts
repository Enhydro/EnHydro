// The Obsidian syntax the Page view holds as nodes, so nothing is lost even inside a block you edit:
// frontmatter, [[wikilinks]], ![[embeds]], callouts, ^block ids, #tags, [^footnotes], $math$ and
// any block the editor can't model (kept as raw Markdown). Every node keeps its source text and
// its Markdown serializer writes that text back unchanged.

import { InputRule, Node, mergeAttributes, type MarkdownToken } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import type { EditorView } from '@tiptap/pm/view'
import { parseFrontmatter, WIKI_INNER } from '@offgrid/notes'
import { embedCandidates, IMAGE, mediaUrl, VIDEO } from './media'

export interface PageContext {
  /** The note's folder. */
  dir: () => string
  open: (pathOrLink: string) => void
  message: (text: string, bad?: boolean) => void
}

const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  )

const rawAttr = {
  raw: {
    default: '',
    parseHTML: (el: HTMLElement) => el.getAttribute('data-raw') ?? '',
    renderHTML: (attrs: Record<string, unknown>) => ({ 'data-raw': String(attrs.raw ?? '') })
  }
}

const rawOf = (node: { attrs?: Record<string, unknown> }): string => String(node.attrs?.raw ?? '')

/** `[[target#heading|alias]]` (or `![[...]]`), split for display. */
export function wikiParts(raw: string): { target: string; sub: string; alias: string } {
  const inner = raw.replace(/^!?\[\[/, '').replace(/\]\]$/, '')
  const pipe = inner.indexOf('|')
  let left = pipe >= 0 ? inner.slice(0, pipe) : inner
  if (left.endsWith('\\')) left = left.slice(0, -1)
  const alias = pipe >= 0 ? inner.slice(pipe + 1) : ''
  const hash = left.indexOf('#')
  return {
    target: (hash >= 0 ? left.slice(0, hash) : left).trim(),
    sub: hash >= 0 ? left.slice(hash + 1).trim() : '',
    alias
  }
}

function wikiLabel(raw: string): string {
  const { target, sub, alias } = wikiParts(raw)
  if (alias) return alias
  const name = target.split('/').pop() ?? target
  return sub ? (name ? `${name} › ${sub.replace(/^\^/, '^')}` : sub) : name
}

interface InlineSpec {
  name: string
  cls: string
  /** Anchored at the start of the source. */
  find: RegExp
  start: (src: string) => number
  label: (raw: string) => string
  /** Typing this (ending at the cursor) turns the text into the node. */
  input?: RegExp
}

/** An inline atom that holds its source text verbatim. */
function rawInline(spec: InlineSpec): Node {
  return Node.create({
    name: spec.name,
    group: 'inline',
    inline: true,
    atom: true,
    selectable: true,
    addAttributes: () => rawAttr,
    parseHTML: () => [{ tag: `span[data-${spec.name.toLowerCase()}]` }],
    renderHTML: ({ node, HTMLAttributes }) => [
      'span',
      mergeAttributes(HTMLAttributes, {
        [`data-${spec.name.toLowerCase()}`]: '',
        class: spec.cls,
        title: rawOf(node)
      }),
      spec.label(rawOf(node))
    ],
    renderText: ({ node }) => rawOf(node),
    markdownTokenName: spec.name,
    markdownTokenizer: {
      name: spec.name,
      level: 'inline',
      start: spec.start,
      tokenize: (src: string): MarkdownToken | undefined => {
        const m = spec.find.exec(src)
        return m ? { type: spec.name, raw: m[0] } : undefined
      }
    },
    parseMarkdown: (token: MarkdownToken) => ({ type: spec.name, attrs: { raw: token.raw ?? '' } }),
    renderMarkdown: (node) => rawOf(node),
    addInputRules() {
      const input = spec.input
      if (!input) return []
      const type = this.type
      return [
        new InputRule({
          find: input,
          handler: ({ state, range, match }) => {
            state.tr.replaceWith(range.from, range.to, type.create({ raw: match[0] }))
          }
        })
      ]
    }
  })
}

const indexOf =
  (re: RegExp) =>
  (src: string): number => {
    const m = re.exec(src)
    return m ? m.index + (m[1]?.length ?? 0) : -1
  }

export const Wikilink = rawInline({
  name: 'wikilink',
  cls: 'npg-wl',
  find: new RegExp(String.raw`^\[\[${WIKI_INNER}+?\]\]`),
  start: indexOf(new RegExp(String.raw`()(?<!!)\[\[${WIKI_INNER}+?\]\]`)),
  label: wikiLabel,
  input: new RegExp(String.raw`(?<!!)(\[\[${WIKI_INNER}+\]\])$`)
})

export const Tag = rawInline({
  name: 'tag',
  cls: 'npg-tag',
  find: /^#[\p{L}\p{N}_\-/]*[\p{L}_\-/][\p{L}\p{N}_\-/]*/u,
  start: indexOf(/(^|\s)#[\p{L}\p{N}_\-/]*[\p{L}_\-/]/u),
  label: (raw) => raw
})

export const BlockRef = rawInline({
  name: 'blockRef',
  cls: 'npg-bref',
  find: /^[ \t]*\^[A-Za-z0-9-]+[ \t]*(?=\n|$)/,
  start: indexOf(/()(?:^|[ \t])\^[A-Za-z0-9-]+[ \t]*(?=\n|$)/),
  label: (raw) => raw.trim()
})

export const FootnoteRef = rawInline({
  name: 'footnoteRef',
  cls: 'npg-fn',
  find: /^\[\^[^\]\s]+\](?!:)/,
  start: indexOf(/()\[\^[^\]\s]+\](?!:)/),
  label: (raw) => raw.slice(2, -1)
})

export const InlineMath = rawInline({
  name: 'inlineMath',
  cls: 'npg-math',
  find: /^\$(?:[^\s$\\]|[^\s$\\](?:[^$\n\\]|\\.)*?[^\s$\\])\$(?!\d)/,
  start: indexOf(/()(?<!\\)\$[^\s$]/),
  label: (raw) => raw
})

/** `![[file]]`: images show, notes and other files show a chip that opens them. */
export function Embed(ctx: PageContext): Node {
  return Node.create({
    name: 'embed',
    group: 'inline',
    inline: true,
    atom: true,
    selectable: true,
    draggable: true,
    addAttributes: () => rawAttr,
    parseHTML: () => [{ tag: 'span[data-embed]' }],
    renderHTML: ({ node, HTMLAttributes }) => [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-embed': '', class: 'npg-embed' }),
      wikiLabel(rawOf(node))
    ],
    renderText: ({ node }) => rawOf(node),
    markdownTokenName: 'embed',
    markdownTokenizer: {
      name: 'embed',
      level: 'inline',
      start: (src: string) => src.indexOf('![['),
      tokenize: (src: string): MarkdownToken | undefined => {
        const m = new RegExp(String.raw`^!\[\[${WIKI_INNER}+?\]\]`).exec(src)
        return m ? { type: 'embed', raw: m[0] } : undefined
      }
    },
    parseMarkdown: (token: MarkdownToken) => ({ type: 'embed', attrs: { raw: token.raw ?? '' } }),
    renderMarkdown: (node) => rawOf(node),
    addInputRules() {
      const type = this.type
      return [
        new InputRule({
          find: new RegExp(String.raw`(!\[\[${WIKI_INNER}+\]\])$`),
          handler: ({ state, range, match }) => {
            state.tr.replaceWith(range.from, range.to, type.create({ raw: match[0] }))
          }
        })
      ]
    },
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement('span')
        dom.className = 'npg-embed'
        dom.dataset.embed = ''
        let raw = rawOf(node)
        let generation = 0
        const paint = (): void => {
          const mine = ++generation
          const { target } = wikiParts(raw)
          const chip = (): void => {
            dom.className = 'npg-embed'
            dom.innerHTML = `<span class="npg-chip">↳ ${esc(wikiLabel(raw))}</span>`
          }
          if (!IMAGE.test(target) && !VIDEO.test(target)) return chip()
          const tries = embedCandidates(ctx.dir(), target)
          dom.className = 'npg-embed npg-embed-media'
          const next = async (): Promise<void> => {
            const p = tries.shift()
            if (mine !== generation) return
            if (!p) return chip()
            const url = await mediaUrl(p)
            if (mine !== generation) return
            if (!url) return next()
            dom.innerHTML = VIDEO.test(target)
              ? `<video controls preload="metadata" src="${esc(url)}"></video>`
              : `<img src="${esc(url)}" alt="${esc(target)}" draggable="false">`
            const media = dom.querySelector('img,video')
            if (media) media.addEventListener('error', () => void next(), { once: true })
          }
          void next()
        }
        paint()
        return {
          dom,
          update: (n: PMNode) => {
            if (n.type !== node.type) return false
            if (rawOf(n) !== raw) {
              node = n
              raw = rawOf(n)
              paint()
            }
            return true
          },
          ignoreMutation: () => true
        }
      }
    }
  })
}

/** Commit a new raw text for the node a node view shows. */
function setRaw(
  view: EditorView,
  getPos: () => number | undefined,
  attrs: Record<string, unknown>
): void {
  const pos = getPos()
  if (typeof pos !== 'number') return
  view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, attrs))
}

// The opening fence, the YAML, and the closing fence (with the line break before it).
const FM_PARTS = /^(---[ \t]*\r?\n)([\s\S]*?)(\r?\n)?((?:---|\.\.\.)[ \t]*)$/

/** YAML frontmatter, held verbatim: a properties box you can open and edit as text. */
export const Frontmatter = Node.create({
  name: 'frontmatter',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,
  isolating: true,
  addAttributes: () => rawAttr,
  parseHTML: () => [{ tag: 'div[data-frontmatter]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-frontmatter': '' })
  ],
  renderText: ({ node }) => rawOf(node),
  renderMarkdown: (node) => rawOf(node),
  addNodeView() {
    let open = true
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement('div')
      dom.className = 'npg-fm'
      dom.contentEditable = 'false'
      let raw = rawOf(node)
      let editing = false
      const paint = (): void => {
        const m = FM_PARTS.exec(raw)
        const yaml = m ? (m[2] ?? '') : raw
        if (editing) {
          dom.innerHTML = `<div class="npg-fm-h"><span>Properties</span><span class="npg-sp"></span><button data-fm="done">Done</button></div><textarea spellcheck="false"></textarea>`
          const area = dom.querySelector('textarea')
          if (!area) return
          area.value = yaml
          area.rows = Math.min(16, Math.max(3, yaml.split('\n').length + 1))
          area.focus()
          area.addEventListener('keydown', (e) => {
            e.stopPropagation()
            if (e.key === 'Escape') {
              editing = false
              paint()
              editor.commands.focus()
            } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              commit(area.value)
            }
          })
          area.addEventListener('blur', () => {
            if (editing) commit(area.value)
          })
          return
        }
        const props = Object.entries(parseFrontmatter(yaml))
        const show = (v: unknown): string =>
          Array.isArray(v)
            ? v.map((x) => `<span class="npg-pill">${esc(String(x))}</span>`).join(' ')
            : esc(v == null ? '' : String(v))
        dom.innerHTML =
          `<div class="npg-fm-h"><button data-fm="fold" class="npg-fold${open ? ' on' : ''}">▸</button><span>Properties</span><em>${props.length}</em><span class="npg-sp"></span>` +
          (editor.isEditable ? '<button data-fm="edit">Edit</button>' : '') +
          '</div>' +
          (open
            ? `<dl>${props.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${show(v)}</dd>`).join('')}</dl>` +
              (props.length ? '' : `<pre>${esc(yaml)}</pre>`)
            : '')
      }
      const commit = (yaml: string): void => {
        editing = false
        const m = FM_PARTS.exec(raw)
        const eol = /\r\n/.test(raw) ? '\r\n' : '\n'
        const body = yaml.replace(/\r?\n/g, eol).replace(/(?:\r?\n)+$/, '')
        const next = m ? `${m[1] ?? ''}${body ? body + eol : ''}${m[4] ?? ''}` : yaml
        if (next !== raw) setRaw(view, getPos, { raw: next })
        else paint()
      }
      dom.addEventListener('mousedown', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fm]')
        if (!b) return
        e.preventDefault()
        if (b.dataset.fm === 'fold') open = !open
        else if (b.dataset.fm === 'edit') editing = true
        else if (b.dataset.fm === 'done') {
          const area = dom.querySelector('textarea')
          if (area) return commit(area.value)
        }
        paint()
      })
      paint()
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== node.type) return false
          node = n
          if (rawOf(n) !== raw || !editing) {
            raw = rawOf(n)
            paint()
          }
          return true
        },
        stopEvent: (e: Event) =>
          dom.contains(e.target as globalThis.Node) && e.type !== 'dragstart',
        ignoreMutation: () => true
      }
    }
  }
})

const CALLOUT_HEAD = /^( {0,3}>[ \t]*\[!)([\w-]+)(\][+-]?)(.*)$/

/** `> [!type]- Title` + body. The head line is kept raw; the body is ordinary blocks. */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({
    head: {
      default: '> [!note]',
      parseHTML: (el: HTMLElement) => el.getAttribute('data-head') ?? '> [!note]',
      renderHTML: (attrs: Record<string, unknown>) => ({ 'data-head': String(attrs.head ?? '') })
    }
  }),
  parseHTML: () => [{ tag: 'div[data-callout]', contentElement: '.npg-co-body' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-callout': '', class: 'npg-co' }),
    ['div', { class: 'npg-co-body' }, 0]
  ],
  markdownTokenName: 'callout',
  markdownTokenizer: {
    name: 'callout',
    level: 'block',
    // Required, not an optimisation: without `start`, @tiptap/markdown probes each paragraph with
    // a new marked Lexer, and every Lexer shares marked's one tokenizer, which then points at the
    // probe. The paragraph being read queues its inline text there and loses it, so every
    // paragraph after the first parsed as empty (and the Page view held it as raw Markdown).
    start: (src: string) => {
      const m = /^ {0,3}>[ \t]*\[![\w-]+\]/m.exec(src)
      return m ? m.index : -1
    },
    tokenize: (src: string, _tokens: MarkdownToken[], lexer): MarkdownToken | undefined => {
      const m = /^ {0,3}>[ \t]*\[![\w-]+\][+-]?[^\n]*(?:\n|$)(?: {0,3}>[^\n]*(?:\n|$))*/.exec(src)
      if (!m) return undefined
      const lines = m[0].replace(/\n$/, '').split('\n')
      const body = lines
        .slice(1)
        .map((l) => l.replace(/^ {0,3}> ?/, ''))
        .join('\n')
      return {
        type: 'callout',
        raw: m[0],
        head: lines[0] ?? '',
        tokens: body.trim() ? lexer.blockTokens(body) : []
      }
    }
  },
  parseMarkdown: (token: MarkdownToken, helpers) => {
    const content = helpers.parseChildren(token.tokens ?? [])
    return {
      type: 'callout',
      attrs: { head: String(token.head ?? '> [!note]') },
      content: content.length ? content : [{ type: 'paragraph' }]
    }
  },
  renderMarkdown: (node, h) => {
    const head = String(node.attrs?.head ?? '> [!note]')
    const body = (node.content ?? [])
      .map((child) => h.renderChildren([child]))
      .filter((s) => s.trim() !== '')
      .join('\n\n')
    if (!body) return head
    return `${head}\n${body
      .split('\n')
      .map((l) => (l.trim() === '' ? '>' : `> ${l}`))
      .join('\n')}`
  },
  addNodeView() {
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement('div')
      dom.className = 'npg-co'
      dom.dataset.callout = ''
      const head = document.createElement('div')
      head.className = 'npg-co-h'
      head.contentEditable = 'false'
      const body = document.createElement('div')
      body.className = 'npg-co-body'
      dom.append(head, body)
      let folded = false
      const paint = (n: PMNode): void => {
        const raw = String(n.attrs.head ?? '')
        const m = CALLOUT_HEAD.exec(raw)
        const type = (m?.[2] ?? 'note').toLowerCase()
        const fold = m?.[3]?.slice(1) ?? ''
        const title = (m?.[4] ?? '').trim()
        dom.dataset.type = type
        if (fold === '-' && !head.childElementCount) folded = true
        head.innerHTML =
          `<span class="npg-co-type">${esc(type)}</span>` +
          (m && editor.isEditable
            ? `<input class="npg-co-title" spellcheck="false" placeholder="${esc(type.charAt(0).toUpperCase() + type.slice(1))}" value="${esc(title)}">`
            : `<b class="npg-co-title">${esc(title || type)}</b>`) +
          (fold ? `<button class="npg-fold${folded ? '' : ' on'}" title="Fold">▸</button>` : '')
        body.hidden = folded
        const input = head.querySelector('input')
        if (!input || !m) return
        const commit = (): void => {
          const t = input.value.trim()
          if (t === title) return
          setRaw(view, getPos, {
            head: `${m[1] ?? ''}${m[2] ?? ''}${m[3] ?? ''}${t ? ` ${t}` : ''}`
          })
        }
        input.addEventListener('keydown', (e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
            editor.commands.focus()
          } else if (e.key === 'Escape') {
            input.value = title
            editor.commands.focus()
          }
        })
        input.addEventListener('blur', commit)
      }
      head.addEventListener('mousedown', (e) => {
        if ((e.target as HTMLElement).closest('.npg-fold')) {
          e.preventDefault()
          folded = !folded
          paint(node)
        }
      })
      paint(node)
      return {
        dom,
        contentDOM: body,
        update: (n: PMNode) => {
          if (n.type !== node.type) return false
          if (n.attrs.head !== node.attrs.head) paint(n)
          node = n
          return true
        },
        stopEvent: (e: Event) => head.contains(e.target as globalThis.Node),
        ignoreMutation: (m) => m.type !== 'selection' && head.contains(m.target)
      }
    }
  }
})

/** A block the editor can't model (math, HTML, comments, a block that didn't map to one node):
 *  shown as its Markdown and kept byte for byte. */
export const RawBlock = Node.create({
  name: 'rawBlock',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => rawAttr,
  parseHTML: () => [{ tag: 'div[data-rawblock]' }],
  renderHTML: ({ node, HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-rawblock': '', class: 'npg-raw' }),
    ['pre', rawOf(node)]
  ],
  renderText: ({ node }) => rawOf(node),
  renderMarkdown: (node) => rawOf(node),
  addNodeView() {
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement('div')
      dom.className = 'npg-raw'
      dom.contentEditable = 'false'
      let raw = rawOf(node)
      let editing = false
      const paint = (): void => {
        if (!editing) {
          dom.innerHTML = `<div class="npg-raw-h"><span>Markdown</span><span class="npg-sp"></span>${editor.isEditable ? '<button data-raw="edit">Edit</button>' : ''}</div><pre>${esc(raw)}</pre>`
          return
        }
        dom.innerHTML =
          '<div class="npg-raw-h"><span>Markdown</span><span class="npg-sp"></span><button data-raw="done">Done</button></div><textarea spellcheck="false"></textarea>'
        const area = dom.querySelector('textarea')
        if (!area) return
        area.value = raw
        area.rows = Math.min(20, Math.max(2, raw.split('\n').length + 1))
        area.focus()
        area.addEventListener('keydown', (e) => {
          e.stopPropagation()
          if (e.key === 'Escape') {
            editing = false
            paint()
            editor.commands.focus()
          } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            commit(area.value)
          }
        })
        area.addEventListener('blur', () => {
          if (editing) commit(area.value)
        })
      }
      const commit = (text: string): void => {
        editing = false
        const eol = /\r\n/.test(raw) ? '\r\n' : '\n'
        const next = text.replace(/\r?\n/g, eol).replace(/(?:\r?\n)+$/, '')
        if (next !== raw) setRaw(view, getPos, { raw: next })
        else paint()
      }
      dom.addEventListener('mousedown', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-raw]')
        if (!b) return
        e.preventDefault()
        if (b.dataset.raw === 'edit') editing = true
        else {
          const area = dom.querySelector('textarea')
          if (area) return commit(area.value)
        }
        paint()
      })
      dom.addEventListener('dblclick', () => {
        if (!editor.isEditable || editing) return
        editing = true
        paint()
      })
      paint()
      return {
        dom,
        update: (n: PMNode) => {
          if (n.type !== node.type) return false
          node = n
          if (rawOf(n) !== raw) {
            raw = rawOf(n)
            editing = false
            paint()
          }
          return true
        },
        stopEvent: (e: Event) => editing && dom.contains(e.target as globalThis.Node),
        ignoreMutation: () => true
      }
    }
  }
})

export function obsidianNodes(ctx: PageContext): Node[] {
  return [
    Frontmatter,
    Callout,
    RawBlock,
    Wikilink,
    Embed(ctx),
    Tag,
    BlockRef,
    FootnoteRef,
    InlineMath
  ]
}
