// The asks in a draft (a list of things the writer wants, as bullets or in shorthand like
// "- budget- what you're looking to build") and which of them a rewritten version left out. Pure.
// Lenient on purpose: an ask counts as kept when any of its key words is in the version, so a
// redo happens only when an ask is plainly gone.

const STOP = new Set(
  (
    'about above after again also below could does done each from have here into just know like ' +
    'make more most much need only other over please provide same send share should some such than ' +
    'that their them then there these they this those very want what when where which while will ' +
    'with would your youre youd additional details detail etc'
  ).split(' ')
)

/** Key words of one ask, as 5-letter stems: "looking to build" → ["looki", "build"]. */
function stems(text: string): string[] {
  return (text.toLowerCase().replace(/['’]/g, '').match(/[a-z]{4,}/g) ?? [])
    .filter((w) => !STOP.has(w))
    .map((w) => w.slice(0, 5))
}

const BULLET = /^(?:[-*•]|\d+[.)])\s+/
/** A dash between words: " - ", or "budget- what" (shorthand). Not "MVP-built" or "follow-up". */
const INLINE_DASH = /\s-\s*|-\s+/

function stripParentheticals(text: string): string {
  let out = ''
  let pos = 0
  while (pos < text.length) {
    const open = text.indexOf('(', pos)
    if (open === -1) {
      out += text.slice(pos)
      break
    }
    const close = text.indexOf(')', open + 1)
    if (close === -1) {
      out += text.slice(pos)
      break
    }
    out += text.slice(pos, open) + ' '
    pos = close + 1
  }
  return out
}

/** The asks in a draft: its bulleted lines, or an inline dash list. Fewer than two is no list. */
export function draftAsks(draft: string): string[] {
  const asks: string[] = []
  for (const line of stripParentheticals(draft).split('\n')) {
    const trimmed = line.trimStart()
    const bullet = BULLET.exec(trimmed)
    if (bullet) {
      const rest = trimmed.slice(bullet[0].length).trim()
      if (rest) asks.push(rest)
      continue
    }
    const parts = line.split(INLINE_DASH)
    // The words before the first dash lead in ("Could you share"); the rest are the asks.
    if (parts.length >= 3) asks.push(...parts.slice(1).map((p) => p.trim()))
  }
  const real = asks.filter((a) => stems(a).length > 0)
  return real.length >= 2 ? real : []
}

/** The draft's asks that none of whose key words appear in the version. */
export function missingAsks(draft: string, version: string): string[] {
  const have = new Set(stems(version))
  return draftAsks(draft).filter((ask) => !stems(ask).some((s) => have.has(s)))
}
