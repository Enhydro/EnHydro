// Composing "how this user writes" from three layers, most authoritative first:
//   1. declared  — style guides the user uploaded (e.g. brand_voice.md). The baseline.
//   2. learned   — rules distilled from their accept/reject + section feedback.
//   3. observed  — samples of their past writing (RAG).
// Pure: takes the material, returns the prompt block. Persistence + distillation live
// in the main-process store; this is the reusable composition + budgeting logic.

export interface StyleGuide {
  id: string
  name: string
  content: string
  /** 'always' = every rewrite; otherwise a domain key (e.g. 'email') to scope it. */
  scope: 'always' | string
  enabled: boolean
}

export interface ComposeStyleInput {
  guides?: StyleGuide[]
  learned?: string
  observed?: string
  /** Current writing domain, used to activate scoped guides. */
  domain?: string
  /** Max characters of the composed block (keeps the injected context small). */
  budget?: number
}

const DEFAULT_BUDGET = 2400

/** Guides that apply right now: enabled, and scoped to 'always' or the active domain. */
export function activeGuides(guides: StyleGuide[], domain?: string): StyleGuide[] {
  return guides.filter((g) => g.enabled && (g.scope === 'always' || g.scope === domain))
}

/**
 * Build the style block for a rewrite/companion prompt. Declared guides come first and
 * are labeled authoritative; learned rules and observed samples follow. The whole block
 * is trimmed to `budget`, dropping the least-authoritative layers first.
 */
export function composeStyleContext(input: ComposeStyleInput): string {
  const budget = input.budget ?? DEFAULT_BUDGET
  const sections: string[] = []

  const guides = activeGuides(input.guides ?? [], input.domain)
  if (guides.length) {
    const body = guides.map((g) => `# ${g.name}\n${g.content.trim()}`).join('\n\n')
    sections.push(`STYLE GUIDE (authoritative — follow this above all else):\n${body}`)
  }
  if (input.learned?.trim()) {
    sections.push(`WHAT I'VE LEARNED ABOUT YOUR WRITING:\n${input.learned.trim()}`)
  }
  if (input.observed?.trim()) {
    sections.push(
      `HOW YOU USUALLY WRITE (samples, match the voice — do not quote):\n${input.observed.trim()}`
    )
  }

  // Assemble most-authoritative-first, stopping before we exceed the budget so the
  // style guide is never the layer that gets dropped.
  let out = ''
  for (const s of sections) {
    if (out.length + s.length + 2 > budget) {
      // If nothing fits yet, hard-trim the first (most authoritative) section in.
      if (!out) out = s.slice(0, budget)
      break
    }
    out = out ? `${out}\n\n${s}` : s
  }
  return out
}
