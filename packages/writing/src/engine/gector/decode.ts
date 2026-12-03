// Pure GECToR tag decoder. GECToR is a sequence-tagging grammar corrector: the model assigns each
// token an EDIT label (e.g. $KEEP, $REPLACE_x, $TRANSFORM_CASE_CAPITAL, $TRANSFORM_VERB_VB_VBZ,
// $TRANSFORM_AGREEMENT_PLURAL, $APPEND_x, $DELETE, $MERGE_*). This module turns per-word labels into
// our Issue[] — one squiggle per non-KEEP word, with the corrected text as its replacement.
//
// It is PURE (no model, no IO): the model inference lives in the desktop checker; this is the
// offset math + transformation logic, ported from the canonical grammarly/gector helpers.py so it's
// unit-testable without the 125MB model. For LIVE squiggles we apply each word's own top label
// (single pass) rather than iterating to a fully-corrected sentence — that's what a squiggle needs.
import type { Issue, IssueCategory } from '../types'
import { defaultSeverityFor } from '../types'

/** A source word with its character offsets in the ORIGINAL text. */
export interface WordTok {
  text: string
  start: number
  end: number
}

const KEEP = '$KEEP'
const DELETE = '$DELETE'
const PUNCT = /^[,.;:!?]$/

/** Build the verb-form decode map from verb-form-vocab.txt. Lines look like
 *  `abandon_abandoned:VB_VBD`; we key by `<word>_<fromTag>_<toTag>` -> `<targetWord>` (first wins,
 *  matching the reference). */
export function parseVerbVocab(text: string): Map<string, string> {
  const decode = new Map<string, string>()
  for (const line of text.split('\n')) {
    const s = line.trim()
    if (!s) continue
    const colon = s.lastIndexOf(':')
    if (colon < 0) continue
    const words = s.slice(0, colon)
    const tags = s.slice(colon + 1)
    const us = words.indexOf('_')
    const ut = tags.indexOf('_')
    if (us < 0 || ut < 0) continue
    const w1 = words.slice(0, us)
    const w2 = words.slice(us + 1)
    const t1 = tags.slice(0, ut)
    const t2 = tags.slice(ut + 1)
    const key = `${w1}_${t1}_${t2}`
    if (!decode.has(key)) decode.set(key, w2)
  }
  return decode
}

// --- transformations (ported from grammarly/gector utils/helpers.py) ---

function capitalize(w: string): string {
  return w.length === 0 ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()
}

function convertCase(token: string, action: string): string {
  if (action.endsWith('LOWER')) return token.toLowerCase()
  if (action.endsWith('UPPER')) return token.toUpperCase()
  if (action.endsWith('CAPITAL_1')) return token.length ? token[0] + capitalize(token.slice(1)) : token
  if (action.endsWith('UPPER_-1')) return token.length ? token.slice(0, -1).toUpperCase() + token.slice(-1) : token
  if (action.endsWith('CAPITAL')) return capitalize(token)
  return token
}

function convertPlural(token: string, action: string): string {
  if (action.endsWith('PLURAL')) return token + 's'
  if (action.endsWith('SINGULAR')) return token.slice(0, -1)
  return token
}

/**
 * Apply a single GECToR label to a source word, returning the corrected token — or null when the
 * label is a no-op/unknown for this word (KEEP, or a verb form the vocab doesn't cover). MERGE is
 * handled by the caller (it needs the next word), so it returns null here.
 */
export function applyLabel(word: string, label: string, verbDecode: Map<string, string>): string | null {
  if (!label || label === KEEP) return null
  if (label.startsWith('$TRANSFORM_CASE')) {
    const out = convertCase(word, label)
    return out === word ? null : out
  }
  if (label.startsWith('$TRANSFORM_VERB_')) {
    const enc = `${word}_${label.slice('$TRANSFORM_VERB_'.length)}`
    return verbDecode.get(enc) ?? null
  }
  if (label.startsWith('$TRANSFORM_SPLIT')) {
    return word.includes('-') ? word.split('-').join(' ') : null
  }
  if (label.startsWith('$TRANSFORM_AGREEMENT')) {
    const out = convertPlural(word, label)
    return out === word ? null : out
  }
  if (label.startsWith('$REPLACE_')) return label.slice('$REPLACE_'.length)
  return null // APPEND / DELETE / MERGE handled in decodeEdits (they change word count)
}

/** Category for a label. Correctness edits (case/verb/agreement/replace/append/delete) are grammar;
 *  a punctuation append/replace is punctuation. Kept deliberately simple — two brand buckets. */
function categoryForLabel(label: string, payload: string): IssueCategory {
  if ((label.startsWith('$APPEND_') || label.startsWith('$REPLACE_')) && PUNCT.test(payload)) {
    return 'punctuation'
  }
  return 'grammar'
}

function issue(
  span: [number, number],
  category: IssueCategory,
  message: string,
  replacement: string
): Issue {
  return {
    span,
    category,
    severity: defaultSeverityFor(category),
    message,
    replacements: replacement === '' ? [''] : [replacement],
    source: 'model'
  }
}

/**
 * Decode per-word GECToR labels into Issues (one squiggle per non-KEEP word). `labels` is aligned to
 * `[$START, ...words]` — labels[0] is the sentinel's label (a leading $APPEND), labels[i+1] is
 * word[i]'s. Confidence thresholding happens upstream (the checker passes KEEP for low-confidence
 * words), so here we just apply whatever label each word carries.
 */
export function decodeEdits(
  words: WordTok[],
  labels: string[],
  verbDecode: Map<string, string>
): Issue[] {
  const out: Issue[] = []
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const label = labels[i + 1] ?? KEEP // +1 to skip the $START sentinel
    if (!label || label === KEEP) continue

    if (label === DELETE) {
      out.push(issue([w.start, w.end], 'grammar', `Remove "${w.text}".`, ''))
      continue
    }
    if (label.startsWith('$APPEND_')) {
      const add = label.slice('$APPEND_'.length)
      const cat = categoryForLabel(label, add)
      const joined = PUNCT.test(add) ? `${w.text}${add}` : `${w.text} ${add}`
      out.push(issue([w.start, w.end], cat, `Insert "${add}".`, joined))
      continue
    }
    if (label.startsWith('$MERGE_')) {
      const next = words[i + 1]
      if (!next) continue
      const joiner = label.endsWith('HYPHEN') ? '-' : ''
      out.push(issue([w.start, next.end], 'grammar', 'Join these.', `${w.text}${joiner}${next.text}`))
      continue
    }
    const fixed = applyLabel(w.text, label, verbDecode)
    if (fixed === null || fixed === w.text) continue
    const cat = categoryForLabel(label, fixed)
    out.push(issue([w.start, w.end], cat, `"${w.text}" may be incorrect.`, fixed))
  }
  return out
}
