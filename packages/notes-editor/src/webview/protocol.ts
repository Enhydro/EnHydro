// The messages between the phone app and the Notes editor in its WebView. One definition, imported
// by both sides, so neither can send what the other does not read.

import type { NoteCompletion, PageCommand, PageFormat, ScribeIssue } from '../index'

/** From the page to the app. A message with an `id` waits for a `reply` with the same id. */
export type ToApp =
  | { type: 'ready' }
  | { type: 'change'; markdown: string }
  | { type: 'open'; link: string }
  | { type: 'cannotHold'; reason: string }
  | { type: 'message'; text: string; bad?: boolean }
  | { type: 'format'; format: PageFormat }
  /** A Scribe fix was picked (applied) or the issue ignored: counts only, never the words. */
  | { type: 'scribeFix'; applied: boolean }
  | { type: 'complete'; id: number; query: string }
  | { type: 'create'; id: number; name: string }
  | { type: 'check'; id: number; text: string }
  | { type: 'copy'; id: number; text: string }
  /** The page's pending edits are in: any `change` they made came first. */
  | { type: 'flushed'; id: number }
  /** The block at the caret (or the blocks a selection touches) as Markdown; null when none. */
  | { type: 'paragraph'; id: number; text: string | null }

/** What each question's reply holds. */
export interface ReplyValues {
  complete: NoteCompletion[]
  create: string | null
  check: ScribeIssue[]
  copy: boolean
}

/** From the app to the page. */
export type FromApp =
  | { type: 'theme'; scheme: 'light' | 'dark'; tokens: Record<string, string> }
  /** `dir`: the note's folder, absolute; images beside it load as file URLs. */
  | { type: 'load'; text: string; path: string; dir: string; editable: boolean }
  | { type: 'set'; markdown: string }
  | { type: 'run'; command: PageCommand }
  | { type: 'insert'; markdown: string }
  | { type: 'reply'; id: number; value: unknown }
  | { type: 'focus' }
  /** Post pending edits now; with an `id`, say `flushed` after. */
  | { type: 'flush'; id?: number }
  | { type: 'editable'; editable: boolean }
  | { type: 'reveal'; heading: string }
  /** Say `paragraph` with the block at the caret; the page keeps where it is for `replaceParagraph`. */
  | { type: 'paragraph'; id: number }
  /** Put this Markdown where the last `paragraph` came from, as one undoable edit. */
  | { type: 'replaceParagraph'; markdown: string }
