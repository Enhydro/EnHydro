// The Notes editor inside the phone's WebView: the same createPageView the desktop uses, talking to
// the app by messages. The app owns the file (load, save, sync, history) and the native pieces
// (the formatting bar, the clipboard, Scribe's checker, opening a link); the page owns editing.

import {
  createPageView,
  type NoteCompletion,
  type PageCommand,
  type PageFormat,
  type PageParagraph,
  type PageViewHandle,
  type ScribeIssue
} from '../index'
import type { FromApp, ToApp } from './protocol'

interface NativeBridge {
  postMessage(message: string): void
}

const bridge = (): NativeBridge | undefined =>
  (window as unknown as { ReactNativeWebView?: NativeBridge }).ReactNativeWebView

const post = (message: ToApp): void => bridge()?.postMessage(JSON.stringify(message))

const replies = new Map<number, (value: unknown) => void>()
let nextId = 1

/** A question the app answers (completions, a new note, the clipboard, Scribe). */
function ask<T>(message: DistributiveOmit<Extract<ToApp, { id: number }>, 'id'>): Promise<T> {
  const id = nextId++
  return new Promise<T>((resolve) => {
    replies.set(id, (value) => resolve(value as T))
    post({ ...message, id } as ToApp)
  })
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

let page: PageViewHandle | null = null
/** The block the app asked for last: Improve puts its pick back there. */
let held: PageParagraph | null = null

function load(message: Extract<FromApp, { type: 'load' }>): void {
  page?.destroy()
  held = null
  const root = document.getElementById('root')!
  page = createPageView({
    host: root,
    device: 'phone',
    text: message.text,
    path: message.path,
    dir: () => message.dir,
    open: (link) => post({ type: 'open', link }),
    onChange: (markdown) => post({ type: 'change', markdown }),
    onCannotHold: (reason) => post({ type: 'cannotHold', reason }),
    message: (text, bad) => post({ type: 'message', text, ...(bad ? { bad } : {}) }),
    complete: (query) => ask<NoteCompletion[]>({ type: 'complete', query }),
    create: (name) => ask<string | null>({ type: 'create', name }),
    checkText: (text) => ask<ScribeIssue[]>({ type: 'check', text }),
    onScribeFix: (applied) => post({ type: 'scribeFix', applied }),
    copy: (text) => ask<boolean>({ type: 'copy', text }),
    // The page loads from the note's folder, so an image beside the note shows by its file URL.
    mediaUrl: async (absPath) => `file://${encodeURI(absPath)}`,
    onFormat: (format: PageFormat) => post({ type: 'format', format })
  })
  if (page) page.editable = message.editable
}

function receive(message: FromApp): void {
  switch (message.type) {
    case 'theme':
      for (const [name, value] of Object.entries(message.tokens))
        document.documentElement.style.setProperty(name, value)
      document.documentElement.dataset.scheme = message.scheme
      return
    case 'load':
      return load(message)
    case 'set':
      return page?.set(message.markdown)
    case 'run':
      return page?.run(message.command as PageCommand)
    case 'insert':
      return page?.insert(message.markdown)
    case 'reply': {
      const resolve = replies.get(message.id)
      replies.delete(message.id)
      return resolve?.(message.value)
    }
    case 'focus':
      return page?.focus()
    case 'flush':
      page?.flush()
      if (message.id !== undefined) post({ type: 'flushed', id: message.id })
      return
    case 'editable':
      if (page) page.editable = message.editable
      return
    case 'reveal':
      page?.reveal(message.heading)
      return
    case 'paragraph':
      held = page?.paragraph() ?? null
      post({ type: 'paragraph', id: message.id, text: held?.text ?? null })
      return
    case 'replaceParagraph':
      held?.replace(message.markdown)
      held = null
      return
  }
}

/** The app calls this with injectJavaScript; a JSON string or an object. */
;(window as unknown as { notesEditor: { receive(raw: unknown): void } }).notesEditor = {
  receive: (raw) => receive((typeof raw === 'string' ? JSON.parse(raw) : raw) as FromApp)
}

post({ type: 'ready' })
