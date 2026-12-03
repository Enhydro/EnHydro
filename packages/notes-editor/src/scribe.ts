// Scribe in the Page view: when the screen passes `checkText`, each text block's plain text is
// checked after a pause in typing and the issues are underlined with ProseMirror decorations. A
// block's plain text maps 1:1 onto its positions (an inline atom is one U+FFFC, a line break one
// '\n'), so an issue's [start, end) is `blockPos + 1 + offset`. Fixes are ordinary transactions,
// so ⌘Z undoes them. Off unless `checkText` is given.

import { Extension } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export interface ScribeIssue {
  span: [number, number]
  category: string
  message: string
  replacements: string[]
}

export type CheckText = (text: string) => Promise<ScribeIssue[]>

const key = new PluginKey<DecorationSet>('npgScribe')
const ATOM = '￼'
const PAUSE_MS = 700
const CACHE_MAX = 2000

/** A text block's plain text, one character per position. */
function plainText(block: PMNode): string {
  let s = ''
  block.forEach((child) => {
    if (child.isText) s += child.text ?? ''
    else if (child.type.name === 'hardBreak') s += '\n'
    else s += ATOM.repeat(child.nodeSize)
  })
  return s
}

/** The issue under a position, with its current range. */
export function issueAt(
  state: EditorState,
  pos: number
): { from: number; to: number; issue: ScribeIssue } | null {
  const set = key.getState(state)
  const found = set?.find(pos, pos, (spec) => !!(spec as { issue?: ScribeIssue }).issue)[0]
  if (!found) return null
  return { from: found.from, to: found.to, issue: (found.spec as { issue: ScribeIssue }).issue }
}

/**
 * Takes the underline off the issue at `pos` at once (a taken fix must not stay underlined until
 * the next check). With `ignore`, the flagged words stay unflagged in this editor from then on.
 */
export function clearIssue(state: EditorState, pos: number, ignore = false): Transaction | null {
  const set = key.getState(state)
  const isIssue = (spec: unknown): boolean => !!(spec as { issue?: ScribeIssue }).issue
  const hit = set?.find(pos, pos, isIssue)[0]
  if (!set || !hit) return null
  const words = state.doc.textBetween(hit.from, hit.to)
  let drop = [hit]
  if (ignore) {
    ;(key.get(state)?.spec.ignored as Set<string> | undefined)?.add(words)
    drop = set.find(undefined, undefined, isIssue).filter((d) => state.doc.textBetween(d.from, d.to) === words)
  }
  return state.tr.setMeta(key, set.remove(drop)).setMeta('addToHistory', false)
}

export function scribeExtension(check: CheckText): Extension {
  return Extension.create({
    name: 'npgScribe',
    addProseMirrorPlugins() {
      const cache = new Map<string, ScribeIssue[]>()
      // Words the person chose Ignore on, in this editor.
      const ignored = new Set<string>()
      return [
        new Plugin<DecorationSet>({
          key,
          ignored,
          state: {
            init: () => DecorationSet.empty,
            apply: (tr, set) => {
              const next = tr.getMeta(key) as DecorationSet | undefined
              return next ?? set.map(tr.mapping, tr.doc)
            }
          },
          props: {
            decorations: (state) => key.getState(state)
          },
          view: (view) => {
            let timer: ReturnType<typeof setTimeout> | undefined
            let generation = 0
            let live = true
            const run = async (): Promise<void> => {
              const mine = ++generation
              const doc = view.state.doc
              const blocks: { pos: number; text: string }[] = []
              doc.descendants((node, pos) => {
                if (!node.isTextblock) return true
                if (!node.type.spec.code) blocks.push({ pos, text: plainText(node) })
                return false
              })
              const decorations: Decoration[] = []
              for (const b of blocks) {
                if (!b.text.trim()) continue
                let issues = cache.get(b.text)
                if (!issues) {
                  try {
                    issues = await check(b.text)
                  } catch {
                    issues = []
                  }
                  if (!live || mine !== generation) return
                  if (cache.size > CACHE_MAX) cache.clear()
                  cache.set(b.text, issues)
                }
                for (const issue of issues) {
                  const [s, e] = issue.span
                  if (!(s >= 0 && e > s && e <= b.text.length) || b.text.slice(s, e).includes(ATOM))
                    continue
                  if (ignored.has(b.text.slice(s, e))) continue
                  decorations.push(
                    Decoration.inline(
                      b.pos + 1 + s,
                      b.pos + 1 + e,
                      {
                        class: 'npg-issue',
                        'data-cat': issue.category,
                        // A one- or two-letter mark ('i') is too short to see as a line.
                        ...(e - s <= 2 ? { 'data-short': '' } : {})
                      },
                      { issue }
                    )
                  )
                }
              }
              if (!live || mine !== generation || view.state.doc !== doc) return
              view.dispatch(
                view.state.tr
                  .setMeta(key, DecorationSet.create(doc, decorations))
                  .setMeta('addToHistory', false)
              )
            }
            const schedule = (): void => {
              clearTimeout(timer)
              generation++
              timer = setTimeout(() => void run(), PAUSE_MS)
            }
            schedule()
            return {
              update: (v, prev) => {
                if (!prev.doc.eq(v.state.doc)) schedule()
              },
              destroy: () => {
                live = false
                clearTimeout(timer)
              }
            }
          }
        })
      ]
    }
  })
}
