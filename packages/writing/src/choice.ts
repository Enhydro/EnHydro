// The choice a rewrite starts from: what the picker opens on for a text, whether the versions are
// shown formatted, and a spoken edit ("make this shorter and more formal") read as the same
// action + tone + layout a tap would choose. One rule for every surface. Pure.
import type { RewriteLayout, RewriteTone, WordingAction } from './engine/types'
import { markdownBlocks } from './markdown'

/** The choices a request is built from (see composeRewriteRequest). */
export interface ChoiceParts {
  action: WordingAction | null
  tone: RewriteTone | string | null
  layout: RewriteLayout
  targetLanguage?: string
}

/** Lists and quotes keep their Markdown shape in a rewrite, so their versions show formatted. */
export const isMarkdownShaped = (text: string): boolean => markdownBlocks(text).some((b) => b.kind === 'list' || b.kind === 'quote')

/** What the picker opens on: Improve, laid out where the result is a wall of text. */
export function firstChoice(_text: string): ChoiceParts {
  return { action: 'improve', tone: null, layout: 'auto' }
}

const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

const IT = '(?:this|it|that)'
type Part = Partial<ChoiceParts>
const SPOKEN: [RegExp, Part][] = [
  [new RegExp(`^(?:make ${IT} )?(?:shorter|more concise)$|^(?:shorten|trim) ${IT}$`), { action: 'shorten' }],
  [new RegExp(`^(?:make ${IT} )?longer$|^(?:expand|lengthen) ${IT}$`), { action: 'expand' }],
  [new RegExp(`^(?:make ${IT} )?(?:simpler|clearer)$|^simplify ${IT}$`), { action: 'simplify' }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?persuasive$`), { action: 'persuasive' }],
  [new RegExp(`^(?:fix|correct) (?:the )?(?:grammar|spelling|${IT})$`), { action: 'fix-grammar' }],
  [new RegExp(`^(?:improve|rewrite|rephrase|polish) ${IT}$`), { action: 'improve' }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?formal$`), { tone: 'formal' }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?(?:casual|relaxed)$`), { tone: 'casual' }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?friendly$|^(?:make ${IT} )?friendlier$`), { tone: 'friendly' }],
  [new RegExp(`^(?:make ${IT} )?(?:more )?confident$`), { tone: 'confident' }],
  [new RegExp(`^(?:lay ${IT} out|lay out ${IT}|make (?:${IT} )?(?:a )?list|bullet ${IT}|(?:make|turn) ${IT} (?:into )?bullets)$`), { layout: 'lay-out' }]
]

/**
 * A spoken edit for the selected text, or null when the words are dictation. Parts joined by
 * "and" compose: "make this shorter and more formal" is Shorter + Formal. Every part must be an
 * edit, or the whole is dictation.
 */
export function voiceEditFor(spoken: string): ChoiceParts | null {
  const said = norm(spoken)
  if (!said) return null
  const translate = new RegExp(`^(?:translate|put) (?:${IT} )?(?:in|into|to) ([\\p{L} ]+)$`, 'u').exec(said)
  if (translate?.[1]) return { action: 'translate', tone: null, layout: 'keep', targetLanguage: translate[1].trim() }
  const out: ChoiceParts = { action: null, tone: null, layout: 'keep' }
  const parts = said.split(/ and (?:also )?(?:make (?:it|this|that) )?/)
  for (const part of parts) {
    const hit = SPOKEN.find(([re]) => re.test(part))
    if (!hit) return null
    const edit = hit[1]
    if (edit.action) out.action = edit.action
    if (edit.tone) out.tone = edit.tone
    if (edit.layout) out.layout = edit.layout
  }
  return out
}
