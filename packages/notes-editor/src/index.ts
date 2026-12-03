// The Page view: a Markdown note edited as a page, the way Notion does it (ported from Olympus
// notes-page.js). Blocks you type / for (headings, lists, to-dos, quotes, code, tables, dividers,
// images, videos, files), a toolbar over selected text, ⌘K to link a note or a web address, a
// handle beside each block to drag it or add one below, a bar over a table for its rows and
// columns, [[ completion (headings too, or a new note), and a live [TOC] block.
// Images, videos and files you paste, drop or pick go into an `attachments` folder beside the note.
//
// The file stays the person's: the note is held one node per Markdown block (./doc.ts) and a save
// rewrites only the blocks that changed. Obsidian syntax lives in nodes that keep their source
// (./nodes.ts). A note with syntax the page can't hold opens in the Markdown view instead.

import { Editor, type ChainedCommands, type JSONContent } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { Marked } from 'marked'
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { NodeSelection, TextSelection } from '@tiptap/pm/state'
import { Fragment, type Node as PMNode, type Slice } from '@tiptap/pm/model'
import { headingKey, tableOfContents, TOC_MARKER } from '@offgrid/notes'
import {
  buildNodes,
  cannotHold,
  compose,
  loadedFrom,
  nodeSerializer,
  type Codec,
  type Loaded
} from './doc'
import { obsidianNodes, wikiParts, type PageContext } from './nodes'
import { MediaImage } from './image'
import {
  attachments,
  setMediaUrl,
  baseName,
  IMAGE,
  pastedName,
  readBase64,
  relPath,
  resolveSrc,
  VIDEO,
  type AttachPort,
  type MediaUrl
} from './media'
import { clearIssue, issueAt, scribeExtension, type CheckText, type ScribeIssue } from './scribe'
import { ICON, injectStyle } from './style'
import { TocBlock, type TocHost, type TocItem } from './toc'

/** What `[[` asks for while it is typed: a name, a `[bracketed]` part of one possibly still open. */
const LINK_QUERY = /\[\[((?:[^[\]\n]|\[[^[\]\n]*\])*(?:\[[^[\]\n]*)?)$/

export type { ScribeIssue, CheckText }
export type { AttachPort, MediaUrl } from './media'

export interface PageViewHandle {
  readonly el: HTMLElement
  hidden: boolean
  editable: boolean
  /** The text changed elsewhere (the Markdown view, a reload). */
  set(markdown: string): void
  /** Push pending edits through onChange now. */
  flush(): void
  focus(): void
  destroy(): void
  /** The text block around the caret, or the blocks a selection touches, for one-tap improve;
   *  null without focus or text. */
  paragraph(): PageParagraph | null
  /** Put the caret on the heading `[[note#heading]]` names and scroll to it; false when none. */
  reveal(heading: string): boolean
  /** A formatting command from outside the page (the phone's bar above the keyboard). */
  run(command: PageCommand): void
  /** Put Markdown in at the caret as blocks (dictation's formatted text), as one undoable edit. */
  insert(markdown: string): void
}

/** What a formatting bar can do: a mark, a block (the / menu's own), a link, list depth, history. */
export type PageCommand =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'link'
  | 'text'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'ul'
  | 'ol'
  | 'todo'
  | 'quote'
  | 'codeblock'
  | 'hr'
  | 'table'
  | 'indent'
  | 'outdent'
  | 'undo'
  | 'redo'

/** What is on at the caret, for a formatting bar to show: its marks and its block. */
export interface PageFormat {
  marks: ('bold' | 'italic' | 'strike' | 'code' | 'link')[]
  block: 'text' | 'h1' | 'h2' | 'h3' | 'ul' | 'ol' | 'todo' | 'quote' | 'codeblock' | 'other'
  canUndo: boolean
  canRedo: boolean
}

export interface PageParagraph {
  text: string
  rect: DOMRect
  /** Replace the block's text as one undoable edit; only that block is saved changed. */
  replace(next: string): void
  /** It is a selection: the chip shows at once. */
  selected?: boolean
  /** The editor's box, so the selection chip sits beside the text, never over it. */
  field?: DOMRect
}

export interface NoteCompletion {
  label: string
  /** The link's inside (`Note`, `Note#Heading`) or the whole `[[...]]`. */
  insert: string
}

export interface PageViewOptions {
  host: HTMLElement
  text: string
  path: string
  /** The folder for attachments. */
  dir: () => string
  open: (pathOrLink: string) => void
  /** The full new text; only changed blocks differ. */
  onChange: (markdown: string) => void
  /** The Page view can't hold this file: the tab switches to the Markdown view and shows why. */
  onCannotHold: (reason: string) => void
  message: (text: string, bad?: boolean) => void
  /** Notes for `[[` completion and the link box. */
  complete?: (query: string) => Promise<NoteCompletion[]>
  /** Make a note named `name`; resolves to what a `[[link]]` to it holds, or null. */
  create?: (name: string) => Promise<string | null>
  /** Scribe: issues in a block's plain text. Off when not given. */
  checkText?: CheckText
  /** A Scribe fix was picked (true) or the issue ignored (false): for counts only, no text. */
  onScribeFix?: (applied: boolean) => void
  /** Put text on the clipboard; resolves true when it did. Default: the page's own clipboard. */
  copy?: (text: string) => Promise<boolean>
  /** A dropped or pasted file's path on disk, or '' when it has none (a desktop host has it). */
  filePath?: (file: File) => string
  /** A URL to show a local file (an image beside the note); none means it shows as a link. */
  mediaUrl?: MediaUrl
  /** Copying files into the note's attachments; without it, adding files says it isn't available. */
  attachments?: AttachPort
  /** For a host whose CSP admits a <style> only with the page nonce. */
  styleNonce?: string
  /** What is on at the caret, whenever it changes (for a formatting bar). */
  onFormat?: (format: PageFormat) => void
  /** Which device the editor runs on, for words like "From this phone". Default: computer. */
  device?: 'computer' | 'phone'
}

/** The page's own clipboard, for a host that gives none. */
async function pageCopy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const FALLBACK = 'Opened as Markdown to keep it intact'
const CHANGE_MS = 120

const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  )

type Chain = ChainedCommands

interface BlockItem {
  k: string
  t: string
  d?: string
  w?: string
  ic: string
  /** A drawn icon, used over `ic` where a text glyph would read as a placeholder. */
  svg?: string
  turn?: boolean
  run?: (c: Chain) => Chain
  pick?: 'media' | 'file'
  ask?: 'image' | 'link' | 'page'
}

// The blocks you can add: the / menu, the + beside a block, and "Turn into".
const BLOCKS: BlockItem[] = [
  {
    k: 'text',
    t: 'Text',
    d: 'Plain writing',
    w: 'paragraph p',
    ic: 'T',
    turn: true,
    run: (c) => c.setParagraph()
  },
  {
    k: 'h1',
    t: 'Heading 1',
    d: 'Big section title',
    w: 'title h1 #',
    ic: 'H1',
    turn: true,
    run: (c) => c.setHeading({ level: 1 })
  },
  {
    k: 'h2',
    t: 'Heading 2',
    d: 'Medium section title',
    w: 'subtitle h2 ##',
    ic: 'H2',
    turn: true,
    run: (c) => c.setHeading({ level: 2 })
  },
  {
    k: 'h3',
    t: 'Heading 3',
    d: 'Small section title',
    w: 'h3 ###',
    ic: 'H3',
    turn: true,
    run: (c) => c.setHeading({ level: 3 })
  },
  {
    k: 'ul',
    t: 'Bulleted list',
    d: 'A simple list',
    w: 'bullet unordered ul -',
    ic: '•',
    turn: true,
    run: (c) => c.setParagraph().toggleBulletList()
  },
  {
    k: 'ol',
    t: 'Numbered list',
    d: 'A list with numbers',
    w: 'ordered number ol 1.',
    ic: '1.',
    turn: true,
    run: (c) => c.setParagraph().toggleOrderedList()
  },
  {
    k: 'todo',
    t: 'To-do list',
    d: 'Things to tick off',
    w: 'task checkbox check todo []',
    ic: '☐',
    turn: true,
    run: (c) => c.setParagraph().toggleTaskList()
  },
  {
    k: 'quote',
    t: 'Quote',
    d: 'A quotation, set apart',
    w: 'blockquote >',
    ic: '❝',
    turn: true,
    run: (c) => c.setParagraph().toggleBlockquote()
  },
  {
    k: 'callout',
    t: 'Callout',
    d: 'A note set apart, Obsidian style',
    w: 'callout admonition note tip warning',
    ic: '!',
    run: (c) =>
      c.insertContent({
        type: 'callout',
        attrs: { head: '> [!note]' },
        content: [{ type: 'paragraph' }]
      })
  },
  {
    k: 'code',
    t: 'Code',
    d: 'A block of code',
    w: 'codeblock pre ```',
    ic: '</>',
    turn: true,
    run: (c) => c.setParagraph().toggleCodeBlock()
  },
  {
    k: 'hr',
    t: 'Divider',
    d: 'A line between sections',
    w: 'hr rule separator line ---',
    ic: '—',
    run: (c) => c.setHorizontalRule()
  },
  {
    k: 'page',
    t: 'Link to page',
    d: 'Link another note',
    w: 'page note link wiki mention [[',
    ic: '[[',
    ask: 'page'
  },
  {
    k: 'toc',
    t: 'Table of contents',
    d: 'The headings, kept current',
    w: 'toc contents outline',
    ic: '≡',
    run: (c) => c.insertContent({ type: 'toc', attrs: { raw: TOC_MARKER } })
  },
  {
    k: 'table',
    t: 'Table',
    d: 'Rows and columns',
    w: 'grid columns rows',
    ic: '▦',
    run: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true })
  },
  {
    k: 'media',
    t: 'Image or video',
    d: 'From this computer',
    w: 'image picture photo video movie upload',
    ic: '▣',
    svg: ICON.image,
    pick: 'media'
  },
  {
    k: 'weblink',
    t: 'Image from a link',
    d: 'Saved into this note',
    w: 'image url web download embed',
    ic: '⇣',
    svg: ICON.image,
    ask: 'image'
  },
  {
    k: 'file',
    t: 'File',
    d: 'Any file, copied in',
    w: 'attach attachment pdf upload',
    ic: '⎘',
    svg: ICON.file,
    pick: 'file'
  },
  { k: 'link', t: 'Web link', d: 'A web address', w: 'url href web', ic: '↗', svg: ICON.link, ask: 'link' }
]

const BLOCK_ACTIONS: BlockItem[] = [
  { k: 'dup', t: 'Duplicate', ic: '⧉' },
  { k: 'copy', t: 'Copy as Markdown', ic: '⎘' },
  { k: 'del', t: 'Delete', ic: '✕' },
  { k: 'turn', t: 'Turn into…', ic: '↻' }
]

const MARKS: [string, string, string][] = [
  ['bold', '<b>B</b>', 'Bold (⌘B)'],
  ['italic', '<i>I</i>', 'Italic (⌘I)'],
  ['strike', '<s>S</s>', 'Strikethrough (⇧⌘S)'],
  ['code', '<code>&lt;/&gt;</code>', 'Code (⌘E)']
]

const TABLE: [string, string, (c: Chain) => Chain][] = [
  ['+ Row', '', (c) => c.addRowAfter()],
  ['+ Column', '', (c) => c.addColumnAfter()],
  ['− Row', '', (c) => c.deleteRow()],
  ['− Column', '', (c) => c.deleteColumn()],
  ['Header row', '', (c) => c.toggleHeaderRow()],
  ['Delete table', 'bad', (c) => c.deleteTable()]
]

const LISTS = ['bulletList', 'orderedList', 'taskList']

interface At {
  left: number
  top: number
  bottom: number
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** The command key alone: Cmd on the Mac, Ctrl elsewhere (where Super is the window manager's). */
function linkModifier(e: KeyboardEvent): boolean {
  return IS_MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey
}

export function createPageView(options: PageViewOptions): PageViewHandle | null {
  // The block list is shared by every host; only the device a file comes from differs.
  const blockHint = (b: BlockItem): string | undefined =>
    b.k === 'media' ? `From this ${options.device ?? 'computer'}` : b.d
  const blocked = cannotHold(options.text)
  if (blocked) {
    options.onCannotHold(blocked)
    return null
  }
  injectStyle(options.styleNonce)
  setMediaUrl(options.mediaUrl ?? null)
  const copy = options.copy ?? pageCopy

  const el = document.createElement('div')
  el.className = 'npage'
  el.innerHTML =
    '<div class="npg-in"></div>' +
    `<div class="npg-h" hidden><button class="npg-add" title="Add a block below (⌥-click: above)" aria-label="Add a block">${ICON.plus}</button>` +
    `<button class="npg-grip" draggable="true" title="Drag to move · click for options" aria-label="Move or change this block">${ICON.grip}</button></div>` +
    '<div class="npg-pop npg-bub" hidden></div><div class="npg-pop npg-menu" hidden></div><div class="npg-pop npg-tbl" hidden></div>' +
    '<div class="npg-pop npg-lnk" hidden></div><div class="npg-pop npg-cmp" role="listbox" aria-label="Notes" hidden></div><div class="npg-pop npg-fix" hidden></div>'
  options.host.appendChild(el)
  const q = <T extends HTMLElement>(s: string): T => el.querySelector(s) as T
  const $in = q<HTMLDivElement>('.npg-in')
  const $h = q<HTMLDivElement>('.npg-h')
  const $bub = q<HTMLDivElement>('.npg-bub')
  const $menu = q<HTMLDivElement>('.npg-menu')
  const $tbl = q<HTMLDivElement>('.npg-tbl')
  const $lnk = q<HTMLDivElement>('.npg-lnk')
  const $cmp = q<HTMLDivElement>('.npg-cmp')
  const $fix = q<HTMLDivElement>('.npg-fix')

  const ctx: PageContext = { dir: options.dir, open: options.open, message: options.message }
  const toc: TocHost = { items: () => tocItems(), go: (i) => goToc(i), views: new Set() }
  const attach = attachments(options.dir, options.message, options.attachments)

  /** Until the note is loaded, and while it is reloaded, editor events are ignored. */
  let quiet = true
  let edited = false
  let changeT: ReturnType<typeof setTimeout> | undefined
  let state: Loaded | null = null
  /** The text as the screen last had it from us (or gave us). */
  let lastText = options.text

  const editor = new Editor({
    element: $in,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: 'https' },
        underline: false
      }),
      // Its own marked per editor: the shared one would gain this view's parsers on every open.
      Markdown.configure({
        marked: new Marked() as unknown as NonNullable<
          Parameters<typeof Markdown.configure>[0]
        >['marked']
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      MediaImage(ctx, attach),
      ...obsidianNodes(ctx),
      TocBlock(toc),
      Placeholder.configure({
        placeholder: ({ node, editor: e }) =>
          node.type.name === 'heading'
            ? `Heading ${String(node.attrs.level)}`
            : e.isEmpty
              ? 'Write something, or type / for blocks'
              : 'Type / for blocks'
      }),
      ...(options.checkText ? [scribeExtension(options.checkText)] : [])
    ],
    content: '',
    editorProps: {
      // A document draws no focus frame: the caret marks focus (core main.css, data-focus-surface).
      attributes: {
        spellcheck: options.checkText ? 'false' : 'true',
        class: 'npg-doc',
        'aria-label': 'Page',
        'data-focus-surface': ''
      },
      handleKeyDown: (_view, e) => keyDown(e),
      handlePaste: (_view, e) => paste(e),
      handleDrop: (_view, e) => drop(e as DragEvent),
      handleClick: (_view, pos, e) => click(pos, e),
      clipboardTextSerializer: (slice) => copyText(slice)
    },
    onUpdate: ({ transaction }) => {
      if (quiet || !transaction.docChanged) return
      edited = true
      clearTimeout(changeT)
      changeT = setTimeout(flush, CHANGE_MS)
    },
    onSelectionUpdate: () => {
      if (quiet) return
      bubble()
      slashCheck()
      completeCheck()
      tableBar()
    },
    onBlur: () => {
      flush()
      setTimeout(() => {
        if (!el.contains(document.activeElement)) {
          $bub.hidden = true
          closeMenu()
          closeComplete()
        }
      }, 150)
    }
  })
  // Ticking a task focuses the editor at its last selection, which may be far away (a code
  // block). The caret goes to the task that was ticked instead. A capture listener: the task's
  // node view keeps the checkbox's own events from ProseMirror's handlers.
  editor.view.dom.addEventListener(
    'mousedown',
    (e) => {
      const box = (e.target as HTMLElement).closest?.('ul[data-type="taskList"] > li > label > input')
      const item = box?.closest('li')?.querySelector(':scope > div')
      if (!item) return
      const { view } = editor
      const at = view.posAtDOM(item, 0)
      view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(at))))
    },
    true
  )
  editor.on('update', () => {
    if (quiet) return
    slashCheck()
    completeCheck()
    tableBar()
  })
  const view = editor.view
  const codec: Codec | undefined = editor.markdown
  const serialize = codec ? nodeSerializer(codec) : null

  /** Puts a note's text in the editor, one node per block, without counting as an edit. */
  function load(text: string): boolean {
    if (!codec || !serialize) return false
    state = null
    const { map, nodes } = buildNodes(codec, editor.schema, text)
    const tr = editor.state.tr.replaceWith(
      0,
      editor.state.doc.content.size,
      Fragment.fromArray(nodes)
    )
    // Not undoable, not an edit, and no links added to bare addresses the note didn't link.
    tr.setMeta('addToHistory', false)
      .setMeta('preventUpdate', true)
      .setMeta('preventAutolink', true)
    const was = quiet
    quiet = true
    try {
      view.dispatch(tr)
    } finally {
      quiet = was
    }
    state = loadedFrom(editor.state.doc, map, text, serialize)
    return state !== null
  }

  /** Writes the page into the text, only after an edit here: unchanged blocks keep their bytes. */
  function flush(): void {
    clearTimeout(changeT)
    if (!edited || editor.isDestroyed || !state || !serialize) return
    edited = false
    const text = compose(state, editor.state.doc, serialize)
    if (text === lastText) return
    lastText = text
    for (const paint of toc.views) paint()
    options.onChange(text)
  }

  /** Text from elsewhere (the Markdown view, the disk): shown here without counting as an edit. */
  function set(markdown: string): void {
    if (markdown === lastText && state) return
    const reason = cannotHold(markdown)
    if (reason) {
      options.onCannotHold(reason)
      return
    }
    edited = false
    clearTimeout(changeT)
    const { from } = editor.state.selection
    lastText = markdown
    if (!load(markdown)) {
      options.onCannotHold(FALLBACK)
      return
    }
    try {
      editor.commands.setTextSelection(
        Math.min(from, Math.max(0, editor.state.doc.content.size - 1))
      )
    } catch {
      /* the old place is gone */
    }
  }

  // ---------- copy: whole blocks copy as their Markdown, text within a block as text ----------
  function leafText(node: PMNode): string {
    if (node.type.name === 'hardBreak') return '\n'
    return typeof node.attrs.raw === 'string' ? node.attrs.raw : ''
  }
  function copyText(slice: Slice): string {
    const c = slice.content
    const plain = (): string => c.textBetween(0, c.size, '\n\n', leafText)
    const first = c.firstChild
    if (!codec || (c.childCount === 1 && first && (first.isTextblock || first.isInline)))
      return plain()
    try {
      return codec.serialize({ type: 'doc', content: (c.toJSON() as JSONContent[] | null) ?? [] })
    } catch {
      return plain()
    }
  }

  // ---------- files in: pasted, dropped, picked, or from a link ----------
  /** The files copied in, as blocks at `pos`: images and videos show, anything else is a link. */
  function place(paths: string[], pos?: number): void {
    if (!paths.length || editor.isDestroyed) return
    const dir = options.dir()
    const nodes: JSONContent[] = paths.map((p) => {
      const name = baseName(p)
      return IMAGE.test(p) || VIDEO.test(p)
        ? {
            type: 'paragraph',
            content: [
              { type: 'image', attrs: { src: relPath(dir, p), alt: name.replace(/\.\w+$/, '') } }
            ]
          }
        : {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: name,
                marks: [{ type: 'link', attrs: { href: relPath(dir, p) } }]
              }
            ]
          }
    })
    const at = Math.min(pos ?? editor.state.selection.to, editor.state.doc.content.size)
    editor.chain().focus().insertContentAt(at, nodes).run()
  }
  /** After the block a position is in, so files land between blocks, not inside text. */
  function afterBlock(pos: number): number {
    const $p = editor.state.doc.resolve(Math.min(pos, editor.state.doc.content.size))
    return $p.depth > 0 ? $p.after(1) : pos
  }
  async function attachFiles(files: File[], pos: number): Promise<void> {
    const onDisk: string[] = []
    const out: string[] = []
    for (const f of files) {
      let p = ''
      try {
        p = options.filePath?.(f) ?? ''
      } catch {
        p = ''
      }
      if (p) onDisk.push(p)
      else out.push(...(await attach.data(pastedName(f), await readBase64(f))))
    }
    if (onDisk.length) out.push(...(await attach.files(onDisk)))
    place(out, pos)
  }
  function paste(e: ClipboardEvent): boolean {
    const files = [...(e.clipboardData?.files ?? [])]
    if (files.length) {
      e.preventDefault()
      void attachFiles(files, editor.state.selection.from)
      return true
    }
    // Markdown pasted as text (from a chat, a README) becomes blocks, not a wall of # and |.
    const text = e.clipboardData?.getData('text/plain') ?? ''
    const html = e.clipboardData?.getData('text/html')
    if (
      !html &&
      /\n/.test(text) &&
      /(^|\n)(#{1,6} |[-*+] |\d+[.)] |> |```|\|.*\||!?\[\[)/.test(text) &&
      !editor.isActive('codeBlock')
    ) {
      e.preventDefault()
      editor.chain().focus().insertContent(text, { contentType: 'markdown' }).run()
      return true
    }
    return false
  }
  function drop(e: DragEvent): boolean {
    const files = [...(e.dataTransfer?.files ?? [])]
    if (!files.length) return false
    e.preventDefault()
    const at = view.posAtCoords({ left: e.clientX, top: e.clientY })
    void attachFiles(files, afterBlock(at ? at.pos : editor.state.doc.content.size))
    return true
  }

  // ---------- links ----------
  /** A click on a link opens it, as in Notion: web pages in the browser, notes in a tab, files in their app. */
  function click(pos: number, e: MouseEvent): boolean {
    const t = e.target as HTMLElement
    const issue = t.closest('.npg-issue')
    if (issue && options.checkText) return showFix(pos, issue as HTMLElement)
    const wl = t.closest<HTMLElement>('[data-wikilink], .npg-embed .npg-chip')
    if (wl) {
      const atom = wl.closest<HTMLElement>('[data-wikilink], [data-embed]') ?? wl
      const near = view.posAtDOM(atom, 0)
      const at =
        [near, near - 1, pos, pos - 1].find(
          (p) => p >= 0 && /^(wikilink|embed)$/.test(editor.state.doc.nodeAt(p)?.type.name ?? '')
        ) ?? -1
      const node = at >= 0 ? editor.state.doc.nodeAt(at) : null
      const raw = typeof node?.attrs.raw === 'string' ? node.attrs.raw : ''
      if (!raw || !node) return false
      if (e.altKey && editor.isEditable) {
        // ⌥-click: back to text, to edit the link itself; typing the closing ]] makes it a link again.
        view.dispatch(editor.state.tr.replaceWith(at, at + node.nodeSize, editor.schema.text(raw)))
        return true
      }
      const { target, sub } = wikiParts(raw)
      options.open(`[[${target}${sub ? `#${sub}` : ''}]]`)
      return true
    }
    const a = t.closest('a[href]')
    if (!a || e.shiftKey || e.altKey) return false
    e.preventDefault()
    follow(a.getAttribute('href') ?? '')
    return true
  }
  function follow(href: string): void {
    const r = resolveSrc(options.dir(), href)
    // Web pages and mail go to the browser; notes open in a tab and other files in their app (the screen decides).
    if ('web' in r) {
      if (/^(https?|mailto):/i.test(r.web)) options.open(r.web)
    } else options.open(r.file)
  }
  /** `[[target]]`, or `[[target|label]]` with the words it links, in place of `range`. */
  function insertWiki(insert: string, range: { from: number; to: number }, label = ''): void {
    const inner = insert.replace(/^\[\[|\]\]$/g, '')
    const target = label ? (inner.split('|')[0] ?? inner) : inner
    const raw = `[[${target}${label && label !== target ? `|${label}` : ''}]]`
    editor.chain().focus().insertContentAt(range, { type: 'wikilink', attrs: { raw } }).run()
  }
  /** Makes the note, then links it in place of `range`. */
  async function createAndLink(
    name: string,
    range: { from: number; to: number },
    label = ''
  ): Promise<void> {
    const target = await options.create?.(name).catch(() => null)
    if (!target || editor.isDestroyed) return
    insertWiki(target, range, label)
  }

  interface LinkOption {
    kind: 'web' | 'note' | 'create'
    label: string
    /** The note's link (note), the address (web), or the new note's name (create). */
    value: string
  }
  const looksWeb = (v: string): boolean =>
    /^(https?:|mailto:|www\.|\/|\.{1,2}\/|~\/)/i.test(v) ||
    (/^[\w.+-]+\.[a-z]{2,}(\/\S*)?$/i.test(v) && !/\.md$/i.test(v))

  /** ⌘K, Link in the toolbar, or / Link to page: one box under the selection, as in Notion.
   *  Typing searches the notes (best match first) and offers to make one that isn't there; an
   *  address links the web. `web` keeps it to an address (editing a web link). */
  function linkBox(mode: 'any' | 'page' | 'web' = 'any'): void {
    const cur = String(editor.getAttributes('link').href ?? '')
    if (editor.isActive('link')) editor.chain().extendMarkRange('link').run()
    const sel = editor.state.selection
    const wiki =
      sel instanceof NodeSelection && sel.node.type.name === 'wikilink'
        ? wikiParts(String(sel.node.attrs.raw ?? ''))
        : null
    const { from, to } = sel
    // Linked words become the link's label; a selection across blocks links at its end instead.
    const oneBlock = sel.$from.sameParent(sel.$to)
    const label = wiki ? wiki.alias : oneBlock ? editor.state.doc.textBetween(from, to) : ''
    const range = oneBlock || wiki ? { from, to } : { from: to, to }
    const first = wiki ? `${wiki.target}${wiki.sub ? `#${wiki.sub}` : ''}` : cur
    const at = view.coordsAtPos(from)
    $bub.hidden = true
    pop($lnk, at, true)
    $lnk.classList.add('npg-pick')
    $lnk.innerHTML =
      `<input role="combobox" aria-expanded="true" aria-controls="npg-lnk-list" aria-label="Link to" placeholder="${
        mode === 'web' ? 'Paste a link, or a path to a file' : 'Search notes, or paste a link'
      }" spellcheck="false" value="${esc(first)}">` +
      '<div id="npg-lnk-list" role="listbox" aria-label="Links"></div>' +
      (cur ? '<button class="npg-rm" data-l="rm">Remove link</button>' : '')
    const inp = $lnk.querySelector('input')
    const $list = $lnk.querySelector<HTMLDivElement>('[role=listbox]')
    if (!inp || !$list) return
    inp.focus()
    inp.select()
    let list: LinkOption[] = []
    let i = 0
    let seq = 0
    const paint = (): void => {
      $list.innerHTML = list
        .map(
          (o, n) =>
            `<button role="option" aria-selected="${n === i}" data-o="${n}" class="${n === i ? 'on' : ''}"><span class="npg-oi">${
              o.kind === 'web' ? ICON.web : o.kind === 'create' ? ICON.plus : ICON.file
            }</span><span class="npg-ot">${esc(o.label)}</span></button>`
        )
        .join('')
      showOn($list)
    }
    const search = async (): Promise<void> => {
      const v = inp.value.trim()
      const mine = ++seq
      const web: LinkOption[] =
        v && (mode === 'web' || (mode === 'any' && looksWeb(v)))
          ? [{ kind: 'web', label: `Link to ${v}`, value: v }]
          : []
      let notes: LinkOption[] = []
      if (mode !== 'web' && options.complete && !(web.length && /^[a-z]+:/i.test(v)))
        notes = (await options.complete(v).catch(() => [] as NoteCompletion[]))
          .slice(0, 12)
          .map((c) => ({ kind: 'note' as const, label: c.label, value: c.insert }))
      if (mine !== seq || $lnk.hidden) return
      const exact = notes.some((n) => n.label.toLowerCase() === v.toLowerCase())
      const make: LinkOption[] =
        v && mode !== 'web' && options.create && !exact && !v.includes('#') && !web.length
          ? [{ kind: 'create', label: `Create note ‘${v}’`, value: v }]
          : []
      list = [...web, ...notes, ...make]
      i = 0
      paint()
      // Placed again at its full height: above the words when below would run off the page.
      pop($lnk, at, true)
    }
    const done = (o: LinkOption | null): void => {
      seq++
      $lnk.hidden = true
      $lnk.classList.remove('npg-pick')
      const c = editor.chain().focus().setTextSelection({ from, to })
      if (!o) {
        c.run()
        return
      }
      if (o.kind === 'note') return insertWiki(o.value, range, label)
      if (o.kind === 'create') {
        c.run()
        void createAndLink(o.value, range, label)
        return
      }
      const v = o.value
      const href = /^[\w.+-]+\.[a-z]{2,}(\/|$)/i.test(v) && !v.includes(' ') ? `https://${v}` : v
      if (from === to || wiki)
        c.insertContentAt(range, {
          type: 'text',
          text: label || v,
          marks: [{ type: 'link', attrs: { href } }]
        }).run()
      else c.extendMarkRange('link').setLink({ href }).run()
    }
    inp.oninput = () => void search()
    inp.onkeydown = (e) => {
      e.stopPropagation()
      const n = list.length
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
        e.preventDefault()
        i = (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
        paint()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        // An emptied box on a web link removes it, as before.
        if (!inp.value.trim() && cur) {
          done(null)
          editor.chain().focus().extendMarkRange('link').unsetLink().run()
          return
        }
        const o = list[i]
        if (o) done(o)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        done(null)
      }
    }
    $lnk.onmousedown = (e) => {
      const t = e.target as HTMLElement
      if (t.closest('[data-l=rm]')) {
        e.preventDefault()
        done(null)
        editor.chain().focus().extendMarkRange('link').unsetLink().run()
        return
      }
      const b = t.closest<HTMLElement>('[data-o]')
      if (!b) return
      e.preventDefault()
      done(list[Number(b.dataset.o)] ?? null)
    }
    void search()
  }

  // ---------- the table of contents: the [TOC] block lists the headings live ----------
  /** The page's top-level headings, in order, with where each one is. */
  function headings(): { pos: number; node: PMNode }[] {
    const out: { pos: number; node: PMNode }[] = []
    editor.state.doc.forEach((node, pos) => {
      if (node.type.name === 'heading') out.push({ pos, node })
    })
    return out
  }
  /** The contents (@offgrid/notes tableOfContents of the text), each entry matched to its heading
   *  on the page: by its key, else by its place. */
  function tocPlaces(): { item: TocItem; key: string; pos: number }[] {
    const entries = tableOfContents(lastText)
    const heads = headings()
    const used = new Set<number>()
    const skip = heads.length === entries.length + 1 ? 1 : 0
    // By place only when the page has exactly the headings the text has.
    const aligned = heads.length - skip === entries.length
    return entries.map((e, n) => {
      const byKey = heads.find((h) => !used.has(h.pos) && headingKey(h.node.textContent) === e.key)
      const h = byKey ?? (aligned ? heads[n + skip] : undefined)
      if (h) used.add(h.pos)
      return {
        item: { level: e.level, text: h?.node.textContent || e.text },
        key: e.key,
        pos: h ? h.pos : -1
      }
    })
  }
  function tocItems(): TocItem[] {
    return tocPlaces().map((p) => p.item)
  }
  /** The caret to the end of the heading at `pos`, scrolled to the top of the page. */
  function goTo(pos: number): boolean {
    const node = pos >= 0 ? editor.state.doc.nodeAt(pos) : null
    if (node?.type.name !== 'heading') return false
    editor
      .chain()
      .focus()
      .setTextSelection(pos + node.nodeSize - 1)
      .run()
    const dom = view.nodeDOM(pos)
    if (dom instanceof HTMLElement) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      dom.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    }
    return true
  }
  function goToc(i: number): void {
    flush()
    goTo(tocPlaces()[i]?.pos ?? -1)
  }
  function reveal(heading: string): boolean {
    flush()
    const key = headingKey(heading)
    const h =
      headings().find((x) => headingKey(x.node.textContent) === key) ??
      headings().find((x) => x.pos === tocPlaces().find((p) => p.key === key)?.pos)
    return h ? goTo(h.pos) : false
  }

  // Pointing at a link shows where it goes, with Open, Edit and Copy.
  let hoverT: ReturnType<typeof setTimeout> | undefined
  let hoverA: Element | null = null
  $in.addEventListener('mouseover', (e) => {
    const a = (e.target as HTMLElement).closest('a[href]')
    if (a === hoverA) return
    clearTimeout(hoverT)
    hoverA = a
    if (!a) {
      hoverT = setTimeout(() => {
        if (!$lnk.matches(':hover') && !$lnk.querySelector('input')) $lnk.hidden = true
      }, 300)
      return
    }
    hoverT = setTimeout(() => {
      if ($lnk.querySelector('input') && !$lnk.hidden) return
      const r = a.getBoundingClientRect()
      const href = a.getAttribute('href') ?? ''
      $lnk.innerHTML =
        `<span class="npg-url" title="${esc(href)}">${esc(href)}</span><button data-l="open">Open</button>` +
        `${editor.isEditable ? '<button data-l="edit">Edit</button>' : ''}<button data-l="copy">Copy</button>`
      $lnk.classList.remove('npg-pick')
      pop($lnk, { left: r.left, bottom: r.bottom, top: r.top }, true)
      $lnk.onmousedown = (ev) => {
        const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-l]')
        if (!b) return
        ev.preventDefault()
        if (b.dataset.l === 'open') follow(href)
        else if (b.dataset.l === 'copy') {
          void copy(href).then((ok) =>
            options.message(ok ? 'Copied the link' : 'Couldn’t copy the link', !ok)
          )
          $lnk.hidden = true
        } else {
          editor.chain().focus().setTextSelection(view.posAtDOM(a, 0)).run()
          linkBox('web')
        }
      }
    }, 350)
  })

  // ---------- the toolbar over selected text ----------
  function bubble(): void {
    const s = editor.state.selection
    if (
      s.empty ||
      s instanceof NodeSelection ||
      editor.isActive('codeBlock') ||
      s.$from.parent.type.spec.code ||
      !editor.isFocused ||
      !editor.isEditable
    ) {
      $bub.hidden = true
      return
    }
    const kind = [1, 2, 3].find((level) => editor.isActive('heading', { level }))
    $bub.innerHTML =
      ['text', 'h1', 'h2', 'h3']
        .map(
          (k) =>
            `<button data-b="${k}" class="${(kind ? `h${kind}` : 'text') === k ? 'on' : ''}">${k === 'text' ? 'Text' : k.toUpperCase()}</button>`
        )
        .join('') +
      '<i></i>' +
      MARKS.map(
        ([m, l, t]) =>
          `<button data-b="${m}" title="${t}" class="${editor.isActive(m) ? 'on' : ''}">${l}</button>`
      ).join('') +
      `<i></i><button data-b="link" title="Link (⌘K)" class="${editor.isActive('link') ? 'on' : ''}">Link</button>`
    const a = view.coordsAtPos(s.from)
    const b = view.coordsAtPos(s.to)
    pop(
      $bub,
      { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), bottom: a.bottom },
      false
    )
  }
  $bub.addEventListener('mousedown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]')
    if (!b) return
    e.preventDefault()
    const k = b.dataset.b ?? ''
    const c = editor.chain().focus()
    if (k === 'link') return linkBox()
    if (k === 'text') c.setParagraph().run()
    else if (/^h[1-3]$/.test(k)) c.toggleHeading({ level: Number(k[1]) as 1 | 2 | 3 }).run()
    else c.toggleMark(k).run()
    bubble()
  })

  // ---------- the / menu (also the + beside a block, the block menu and Turn into) ----------
  const M: {
    open: boolean
    from: number
    list: BlockItem[]
    i: number
    mode: 'slash' | 'turn' | 'block' | 'add'
    pos: number
  } = {
    open: false,
    from: 0,
    list: [],
    i: 0,
    mode: 'slash',
    pos: 0
  }
  function slashCheck(): void {
    if (M.mode !== 'slash' && M.open) return
    const s = editor.state.selection
    if (!s.empty || editor.isActive('codeBlock') || !editor.isEditable) return closeMenu()
    const $p = s.$from
    const before = $p.parent.textBetween(0, $p.parentOffset, '\n', '￼')
    const m = before.match(/(^|\s)\/([\p{L}\p{N} ]{0,24})$/u)
    const query = m?.[2]
    if (!m || query === undefined || / {2}/.test(query)) return closeMenu()
    M.from = s.from - query.length - 1
    showMenu('slash', query)
  }
  function showMenu(mode: typeof M.mode, query: string, at?: At): void {
    M.mode = mode
    M.open = true
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    M.list =
      mode === 'block'
        ? BLOCK_ACTIONS
        : BLOCKS.filter(
            (b) =>
              (mode !== 'turn' || b.turn) &&
              words.every((w) => `${b.t} ${b.w ?? ''}`.toLowerCase().includes(w))
          )
    if (!M.list.length) return closeMenu()
    M.i = Math.min(M.i, M.list.length - 1)
    $menu.innerHTML =
      (mode === 'turn'
        ? '<div class="npg-mh">Turn into</div>'
        : mode === 'slash'
          ? '<div class="npg-mh">Blocks</div>'
          : '') +
      M.list
        .map(
          (b, i) =>
            `<button data-m="${i}" class="${i === M.i ? 'on' : ''}"><span class="ic">${b.svg ?? esc(b.ic)}</span><span><b>${esc(b.t)}</b>${blockHint(b) ? `<em>${esc(blockHint(b) ?? '')}</em>` : ''}</span></button>`
        )
        .join('')
    pop($menu, at ?? view.coordsAtPos(editor.state.selection.from), true)
    showOn($menu)
  }
  function closeMenu(): void {
    if (!M.open) return
    M.open = false
    M.i = 0
    $menu.hidden = true
  }
  function pick(i: number): void {
    const b = M.list[i]
    if (!b) return
    const mode = M.mode
    closeMenu()
    if (mode === 'block') {
      const pos = M.pos
      const node = editor.state.doc.nodeAt(pos)
      if (!node) return
      if (b.k === 'del')
        editor
          .chain()
          .focus()
          .deleteRange({ from: pos, to: pos + node.nodeSize })
          .run()
      else if (b.k === 'dup')
        editor
          .chain()
          .focus()
          .insertContentAt(pos + node.nodeSize, node.toJSON() as JSONContent)
          .run()
      else if (b.k === 'copy') {
        const md = serialize ? serialize(node) : node.textContent
        void copy(md).then((ok) =>
          options.message(ok ? 'Copied the block' : 'Couldn’t copy the block', !ok)
        )
      } else {
        if (!node.isTextblock && !LISTS.includes(node.type.name) && node.type.name !== 'blockquote')
          return
        editor
          .chain()
          .focus()
          .setTextSelection(pos + 1)
          .run()
        showMenu('turn', '', view.coordsAtPos(pos + 1))
      }
      return
    }
    const c = editor.chain().focus()
    if (mode === 'slash') c.deleteRange({ from: M.from, to: editor.state.selection.from })
    if (b.pick) {
      c.run()
      const pos = editor.state.selection.from
      void attach.pick(b.pick === 'media').then((paths) => place(paths, pos))
      return
    }
    if (b.ask === 'link' || b.ask === 'page') {
      c.run()
      return linkBox(b.ask === 'link' ? 'web' : 'page')
    }
    if (b.ask === 'image') {
      c.run()
      return urlBox()
    }
    b.run?.(c).run()
  }
  /** Image from a link: main downloads it into the note's attachments. */
  function urlBox(): void {
    $lnk.classList.remove('npg-pick')
    pop($lnk, view.coordsAtPos(editor.state.selection.from), true)
    $lnk.innerHTML = '<input placeholder="Paste the image or video’s address" spellcheck="false">'
    const inp = $lnk.querySelector('input')
    const pos = editor.state.selection.from
    if (!inp) return
    inp.focus()
    inp.onkeydown = (e) => {
      e.stopPropagation()
      if (e.key === 'Escape') {
        $lnk.hidden = true
        editor.commands.focus()
      }
      if (e.key !== 'Enter') return
      e.preventDefault()
      $lnk.hidden = true
      const v = inp.value.trim()
      if (!v) return
      options.message('Saving the image…')
      void attach.url(/^https?:/i.test(v) ? v : `https://${v}`).then((paths) => place(paths, pos))
    }
  }
  $menu.addEventListener('mousedown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')
    if (!b) return
    e.preventDefault()
    pick(Number(b.dataset.m))
  })
  $menu.addEventListener('mousemove', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')
    if (!b || Number(b.dataset.m) === M.i) return
    M.i = Number(b.dataset.m)
    for (const x of $menu.querySelectorAll('[data-m]')) x.classList.toggle('on', x === b)
  })

  // ---------- [[ completion ----------
  const C: {
    open: boolean
    from: number
    to: number
    /** A row with `create` makes that note. */
    list: (NoteCompletion & { create?: string })[]
    i: number
    seq: number
    query: string | null
  } = {
    open: false,
    from: 0,
    to: 0,
    list: [],
    i: 0,
    seq: 0,
    query: null
  }
  function completeCheck(): void {
    const complete = options.complete
    if (!complete || !editor.isEditable) return
    const s = editor.state.selection
    const $p = s.$from
    const before =
      s.empty && !$p.parent.type.spec.code
        ? $p.parent.textBetween(0, $p.parentOffset, '\n', '￼')
        : ''
    const m = LINK_QUERY.exec(before)
    const query = m?.[1] !== undefined && m[1].length <= 80 ? m[1] : undefined
    if (query === undefined) return closeComplete()
    C.from = s.from - query.length - 2
    C.to = s.from
    if (query === C.query && C.open) return
    C.query = query
    const seq = ++C.seq
    void complete(query)
      .catch(() => [] as NoteCompletion[])
      .then((list) => {
        if (seq !== C.seq || editor.isDestroyed) return
        const name = query.trim()
        const make =
          name && options.create && !name.includes('#') && !name.includes('|')
            ? !list.some((c) => c.label.toLowerCase() === name.toLowerCase())
            : false
        C.list = [
          ...list.slice(0, 50),
          ...(make ? [{ label: `Create note ‘${name}’`, insert: '', create: name }] : [])
        ]
        C.i = 0
        if (!C.list.length) {
          $cmp.hidden = true
          C.open = false
          return
        }
        C.open = true
        paintComplete()
        pop($cmp, view.coordsAtPos(C.from), true)
      })
  }
  function paintComplete(): void {
    $cmp.innerHTML = C.list
      .map(
        (c, i) =>
          `<button role="option" aria-selected="${i === C.i}" data-c="${i}" class="${i === C.i ? 'on' : ''}"><span class="npg-oi">${c.create ? ICON.plus : ICON.file}</span><span class="npg-ot">${esc(c.label)}</span></button>`
      )
      .join('')
    showOn($cmp)
  }
  function closeComplete(): void {
    C.seq++
    C.query = null
    if (!C.open) return
    C.open = false
    $cmp.hidden = true
  }
  function pickComplete(i: number): void {
    const c = C.list[i]
    if (!c) return
    closeComplete()
    const raw = c.insert.startsWith('[[') ? c.insert : `[[${c.insert}]]`
    const after = editor.state.doc.textBetween(
      C.to,
      Math.min(C.to + 2, editor.state.selection.$from.end()),
      '',
      ''
    )
    const to = after === ']]' ? C.to + 2 : C.to
    if (c.create !== undefined) {
      void createAndLink(c.create, { from: C.from, to })
      return
    }
    editor
      .chain()
      .focus()
      .insertContentAt({ from: C.from, to }, { type: 'wikilink', attrs: { raw } })
      .run()
  }
  $cmp.addEventListener('mousedown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')
    if (!b) return
    e.preventDefault()
    pickComplete(Number(b.dataset.c))
  })

  // ---------- Scribe: a click on an underline shows its fixes ----------
  function showFix(pos: number, mark: HTMLElement): boolean {
    const found = issueAt(editor.state, pos)
    if (!found) return false
    const { issue } = found
    $fix.innerHTML =
      `<p>${esc(issue.message)}</p>` +
      (editor.isEditable && issue.replacements.length
        ? `<div>${issue.replacements
            .slice(0, 6)
            .map((r, i) => `<button data-x="${i}">${esc(r || '(remove)')}</button>`)
            .join('')}</div>`
        : '') +
      (editor.isEditable ? '<div class="npg-fix-more"><button data-ignore>Ignore</button></div>' : '')
    const r = mark.getBoundingClientRect()
    pop($fix, { left: r.left, top: r.top, bottom: r.bottom }, true)
    $fix.onmousedown = (e) => {
      const ignore = (e.target as HTMLElement).closest<HTMLElement>('[data-ignore]')
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-x]')
      if (!b && !ignore) return
      e.preventDefault()
      $fix.hidden = true
      const now = issueAt(editor.state, pos)
      if (!now) return
      if (ignore) {
        const cleared = clearIssue(editor.state, pos, true)
        if (cleared) view.dispatch(cleared)
        view.focus()
        options.onScribeFix?.(false)
        return
      }
      const rep = b ? issue.replacements[Number(b.dataset.x)] : undefined
      if (rep === undefined) return
      // The underline goes with the fix, not at the next check.
      const cleared = clearIssue(editor.state, pos)
      if (cleared) view.dispatch(cleared)
      // An ordinary transaction: ⌘Z undoes it.
      view.dispatch(editor.state.tr.insertText(rep, now.from, now.to))
      view.focus()
      options.onScribeFix?.(true)
    }
    return true
  }

  function keyDown(e: KeyboardEvent): boolean {
    if (C.open) {
      const n = C.list.length
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        C.i = (C.i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
        paintComplete()
        return true
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        pickComplete(C.i)
        return true
      }
      if (e.key === 'Escape') {
        closeComplete()
        return true
      }
    }
    if (M.open) {
      const n = M.list.length
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        M.i = (M.i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
        for (const [i, x] of [...$menu.querySelectorAll('[data-m]')].entries())
          x.classList.toggle('on', i === M.i)
        showOn($menu)
        return true
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        pick(M.i)
        return true
      }
      if (e.key === 'Escape') {
        closeMenu()
        return true
      }
    }
    if (!$fix.hidden && e.key === 'Escape') {
      $fix.hidden = true
      return true
    }
    if (linkModifier(e) && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      // ⌘K (Ctrl+K off the Mac) here links; the app's search palette (same keys) must not open over it.
      e.stopPropagation()
      linkBox()
      return true
    }
    if (e.metaKey && e.shiftKey && e.code === 'KeyS') {
      editor.chain().focus().toggleStrike().run()
      return true
    }
    return false
  }

  // ---------- the handle beside each block: + adds one below, ⋮⋮ drags it or opens its menu ----------
  let hb: { pos: number; dom: HTMLElement } | null = null
  function blockAt(y: number): { pos: number; dom: HTMLElement } | null {
    const box = view.dom.getBoundingClientRect()
    const at = view.posAtCoords({ left: box.left + 30, top: y })
    if (!at) return null
    const doc = editor.state.doc
    const $p = doc.resolve(at.inside >= 0 ? at.inside : at.pos)
    // In a list, the item: each one drags on its own, as in Notion.
    const pos =
      $p.depth >= 2 && LISTS.includes($p.node(1).type.name)
        ? $p.before(2)
        : $p.depth
          ? $p.before(1)
          : at.inside >= 0
            ? at.inside
            : null
    if (pos == null) return null
    if (doc.nodeAt(pos)?.type.name === 'frontmatter') return null
    const dom = view.nodeDOM(pos)
    return dom instanceof HTMLElement ? { pos, dom } : null
  }
  el.addEventListener('mousemove', (e) => {
    const t = e.target as HTMLElement
    if (e.buttons || t.closest('.npg-pop') || t.closest('.npg-h') || !editor.isEditable) return
    const b = blockAt(e.clientY)
    if (!b) return
    hb = b
    const r = b.dom.getBoundingClientRect()
    const host = el.getBoundingClientRect()
    const lh = parseFloat(getComputedStyle(b.dom).lineHeight) || 24
    $h.hidden = false
    $h.style.top = `${r.top - host.top + el.scrollTop + Math.max(0, (Math.min(lh, r.height) - 24) / 2)}px`
    $h.style.left = `${r.left - host.left - 52}px`
  })
  el.addEventListener('mouseleave', () => {
    $h.hidden = true
  })
  const add = q<HTMLButtonElement>('.npg-add')
  add.addEventListener('mousedown', (e) => e.preventDefault())
  add.addEventListener('click', (e) => {
    if (!hb) return
    const node = editor.state.doc.nodeAt(hb.pos)
    if (!node) return
    const above = e.altKey
    const at = above ? hb.pos : hb.pos + node.nodeSize
    // An empty line below stays empty for the new block; otherwise a new one is added.
    if (!above && node.type.name === 'paragraph' && !node.content.size)
      editor
        .chain()
        .focus()
        .setTextSelection(hb.pos + 1)
        .insertContent('/')
        .run()
    else
      editor
        .chain()
        .focus()
        .insertContentAt(at, { type: 'paragraph' })
        .setTextSelection(at + 1)
        .insertContent('/')
        .run()
  })
  const grip = q<HTMLButtonElement>('.npg-grip')
  grip.addEventListener('mousedown', (e) => e.stopPropagation())
  grip.addEventListener('click', () => {
    if (!hb) return
    M.pos = hb.pos
    editor.chain().focus().setNodeSelection(hb.pos).run()
    const r = grip.getBoundingClientRect()
    showMenu('block', '', { left: r.left, top: r.top, bottom: r.bottom })
  })
  grip.addEventListener('dragstart', (e) => {
    if (!hb || !e.dataTransfer) return
    const sel = NodeSelection.create(editor.state.doc, hb.pos)
    view.dispatch(editor.state.tr.setSelection(sel))
    const slice = sel.content()
    const ser = (
      view as unknown as {
        serializeForClipboard?: (s: Slice) => { dom: HTMLElement; text: string }
      }
    ).serializeForClipboard?.(slice)
    e.dataTransfer.clearData()
    if (ser) {
      e.dataTransfer.setData('text/html', ser.dom.innerHTML)
      e.dataTransfer.setData('text/plain', ser.text)
    }
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setDragImage(hb.dom, 0, 0)
    ;(view as unknown as { dragging: { slice: Slice; move: boolean } | null }).dragging = {
      slice,
      move: true
    }
  })
  grip.addEventListener('dragend', () => {
    ;(view as unknown as { dragging: unknown }).dragging = null
  })

  // ---------- the bar over a table: rows, columns, header ----------
  function tableBar(): void {
    const $p = editor.state.selection.$from
    let d = $p.depth
    while (d > 0 && $p.node(d).type.name !== 'table') d--
    if (!d || !editor.isFocused || !editor.isEditable) {
      $tbl.hidden = true
      return
    }
    const dom = view.nodeDOM($p.before(d))
    const t =
      dom instanceof HTMLElement ? (dom.matches('table') ? dom : dom.querySelector('table')) : null
    if (!t) {
      $tbl.hidden = true
      return
    }
    if ($tbl.hidden || !$tbl.children.length)
      $tbl.innerHTML = TABLE.map(
        ([l, cls], i) => `<button data-t="${i}" class="${cls}">${esc(l)}</button>`
      ).join('')
    const r = t.getBoundingClientRect()
    const host = el.getBoundingClientRect()
    $tbl.hidden = false
    $tbl.style.left = `${r.left - host.left}px`
    $tbl.style.top = `${r.top - host.top + el.scrollTop - $tbl.offsetHeight - 6}px`
  }
  $tbl.addEventListener('mousedown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')
    if (!b) return
    e.preventDefault()
    const run = TABLE[Number(b.dataset.t)]?.[2]
    if (run) run(editor.chain().focus()).run()
    tableBar()
  })

  /** A floating box at a point on screen, below it (`below`) or above it, kept inside the page. */
  function pop(box: HTMLElement, at: At, below: boolean): void {
    box.hidden = false
    const host = el.getBoundingClientRect()
    const w = box.offsetWidth
    const h = box.offsetHeight
    let top = (below ? at.bottom + 6 : at.top - h - 8) - host.top + el.scrollTop
    // Below the caret unless it would run off what can be seen: the page's end, or on a phone the
    // keyboard (the window ends at the keyboard); then above, when there is room above.
    // The visual viewport is what is really on screen: an iOS web view keeps its full height while
    // the keyboard and the app's format bar sit over its foot.
    const vv = window.visualViewport
    const bottom = Math.min(host.bottom, window.innerHeight, vv ? vv.offsetTop + vv.height : Infinity)
    if (below && at.bottom + 6 + h > bottom && at.top - h - 8 > Math.max(host.top, 0))
      top = at.top - h - 8 - host.top + el.scrollTop
    if (!below && top < el.scrollTop) top = at.bottom + 6 - host.top + el.scrollTop
    box.style.top = `${top}px`
    box.style.left = `${Math.max(8, Math.min(at.left - host.left, host.width - w - 12))}px`
  }
  el.addEventListener('scroll', () => {
    $bub.hidden = true
    closeMenu()
    closeComplete()
    $lnk.hidden = true
    $fix.hidden = true
    tableBar()
  })
  el.addEventListener('mousedown', (e) => {
    const t = e.target as HTMLElement
    // A / menu item can open the link box: that same click must not close it.
    if (!t.closest('.npg-lnk, .npg-menu')) $lnk.hidden = true
    if (!t.closest('.npg-fix')) $fix.hidden = true
    if (!t.closest('.npg-menu') && M.mode !== 'slash') closeMenu()
    // A click under the last block puts the cursor at the end, on an empty line, as in Notion.
    if ((t === el || t === $in) && editor.isEditable) {
      e.preventDefault()
      const last = editor.state.doc.lastChild
      if (last && (last.type.name !== 'paragraph' || last.content.size))
        editor.chain().insertContentAt(editor.state.doc.content.size, { type: 'paragraph' }).run()
      editor.commands.focus('end')
    }
  })

  if (!load(options.text)) {
    editor.destroy()
    el.remove()
    options.onCannotHold(FALLBACK)
    return null
  }
  quiet = false

  function hidePopups(): void {
    $bub.hidden = true
    closeMenu()
    closeComplete()
    $lnk.hidden = true
    $tbl.hidden = true
    $fix.hidden = true
    $h.hidden = true
  }

  /** Top-level blocks a rewrite may take as Markdown: prose, lists, quotes, headings. */
  const REWRITABLE = new Set([
    'paragraph',
    'heading',
    'bulletList',
    'orderedList',
    'taskList',
    'blockquote'
  ])

  /** The top-level block around the caret (a whole list with its items), as Markdown. Replacing
   *  parses the rewrite back through the editor's Markdown, so a list stays a list, labels and
   *  emphasis stay marks, and only this block saves changed. */
  const paragraph = (): PageParagraph | null => {
    // The caret is in this page: the editor has focus (ProseMirror's own check reads the DOM
    // selection; the active element covers a focus the selection has not caught up with).
    const focused = editor.isFocused || editor.view.dom.contains(document.activeElement)
    if (!focused || !codec || !serialize) return null
    const { $from, $to, empty } = editor.state.selection
    if ($from.depth < 1 || $to.depth < 1) return null
    const from = $from.before(1)
    const to = $to.after(1)
    // A selection takes every block it touches, whole; the caret takes its own block.
    const nodes: PMNode[] = []
    editor.state.doc.nodesBetween(from, to, (node, pos) => {
      if (pos >= from && pos < to) nodes.push(node)
      return false
    })
    if (!nodes.length || !nodes.every((n) => REWRITABLE.has(n.type.name))) return null
    if (!nodes.some((n) => n.textContent.trim())) return null
    const selected = !empty && !!editor.state.doc.textBetween($from.pos, $to.pos).trim()
    // By the selection's end, else the block's end; a scrolled-away end falls back to the page's
    // last visible line, so the gesture never does nothing.
    const end = editor.view.coordsAtPos(selected ? $to.pos : to - 1)
    const box = el.getBoundingClientRect()
    const bottom = Math.min(box.bottom, window.innerHeight)
    const inView = end.top >= Math.max(box.top, 0) && end.bottom <= bottom
    return {
      text: nodes
        .map((n) => serialize(n).trim())
        .filter(Boolean)
        .join('\n\n'),
      rect: inView
        ? new DOMRect(end.left, end.top, 1, end.bottom - end.top)
        : new DOMRect(box.right - 72, bottom - 32, 1, 20),
      selected,
      field: editor.view.dom.getBoundingClientRect(),
      replace: (next) => {
        const content = (codec.parse(next).content ?? []).filter(
          (n: JSONContent) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0
        )
        if (!content.length) return
        editor.chain().focus().insertContentAt({ from, to }, content).run()
      }
    }
  }

  let lastFormat = ''
  // Any change of text, caret or focus may change what is on at the caret.
  editor.on('transaction', () => {
    if (!quiet) reportFormat()
  })
  editor.on('focus', () => {
    if (!quiet) reportFormat()
  })
  function reportFormat(): void {
    if (!options.onFormat || editor.isDestroyed) return
    const marks = (['bold', 'italic', 'strike', 'code', 'link'] as const).filter((m) =>
      editor.isActive(m)
    )
    const block: PageFormat['block'] = editor.isActive('taskList')
      ? 'todo'
      : editor.isActive('bulletList')
        ? 'ul'
        : editor.isActive('orderedList')
          ? 'ol'
          : editor.isActive('blockquote')
            ? 'quote'
            : editor.isActive('codeBlock')
              ? 'codeblock'
              : editor.isActive('heading', { level: 1 })
                ? 'h1'
                : editor.isActive('heading', { level: 2 })
                  ? 'h2'
                  : editor.isActive('heading', { level: 3 })
                    ? 'h3'
                    : editor.isActive('paragraph')
                      ? 'text'
                      : 'other'
    const format: PageFormat = {
      marks: [...marks],
      block,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo()
    }
    const key = JSON.stringify(format)
    if (key === lastFormat) return
    lastFormat = key
    options.onFormat(format)
  }

  /** The / menu's item for a block command; tapping the block it already is turns it back to text. */
  const BLOCK_KEY: Partial<Record<PageCommand, string>> = { codeblock: 'code' }
  function run(command: PageCommand): void {
    const c = editor.chain().focus()
    switch (command) {
      case 'bold':
        return void c.toggleBold().run()
      case 'italic':
        return void c.toggleItalic().run()
      case 'strike':
        return void c.toggleStrike().run()
      case 'code':
        return void c.toggleCode().run()
      case 'link':
        c.run()
        return linkBox()
      case 'indent':
        return void (
          editor.can().sinkListItem('taskItem')
            ? c.sinkListItem('taskItem')
            : c.sinkListItem('listItem')
        ).run()
      case 'outdent':
        return void (
          editor.can().liftListItem('taskItem')
            ? c.liftListItem('taskItem')
            : c.liftListItem('listItem')
        ).run()
      case 'undo':
        return void c.undo().run()
      case 'redo':
        return void c.redo().run()
    }
    const key = BLOCK_KEY[command] ?? command
    const item = BLOCKS.find((b) => b.k === key)
    if (!item?.run) return void c.run()
    const already = lastFormat && (JSON.parse(lastFormat) as PageFormat).block === command
    if (already && command !== 'text') return void BLOCKS.find((b) => b.k === 'text')!.run!(c).run()
    item.run(c).run()
  }

  function insert(markdown: string): void {
    if (!codec || !markdown.trim()) return
    const content = (codec.parse(markdown).content ?? []).filter(
      (n: JSONContent) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0
    )
    if (content.length) editor.chain().focus().insertContent(content).run()
  }

  return {
    el,
    set,
    flush,
    paragraph,
    reveal,
    run,
    insert,
    focus: () => {
      editor.commands.focus()
    },
    get hidden() {
      return el.hidden
    },
    set hidden(h: boolean) {
      el.hidden = h
      if (h) hidePopups()
    },
    get editable() {
      return editor.isEditable
    },
    set editable(v: boolean) {
      editor.setEditable(v, false)
      if (!v) hidePopups()
    },
    destroy: () => {
      flush()
      clearTimeout(changeT)
      clearTimeout(hoverT)
      editor.destroy()
      el.remove()
    }
  }
}

/**
 * Bring a list's chosen row into view by scrolling the list alone. scrollIntoView also scrolls the
 * page when the list sticks out of it, as it does above a phone's keyboard, and the page closes its
 * menus on scroll: the / menu opened and closed in the same moment.
 */
function showOn(box: HTMLElement): void {
  const on = box.querySelector<HTMLElement>('.on')
  if (!on) return
  const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  if (top < box.scrollTop) box.scrollTop = top
  else if (top + on.offsetHeight > box.scrollTop + box.clientHeight)
    box.scrollTop = top + on.offsetHeight - box.clientHeight
}
