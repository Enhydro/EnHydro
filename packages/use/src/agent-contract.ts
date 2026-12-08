/**
 * Request text for the planner, actor and evaluator models, exactly as OGAD
 * docs/MODEL_CONTRACT.md defines it. A port of OGAD scripts/action-data/contract.mjs, which
 * builds the training rows: the trained models depend on byte-identical requests, so a change
 * here must be made there too (the tests compare both on fixed inputs).
 */

/** One plan step: what to achieve, and a condition the evaluator can see on screen. */
export interface AgentPlanStep {
  readonly title: string
  readonly check: string
}

/** Where the screenshot goes in an actor or evaluator request. */
export const AGENT_IMAGE_MARKER = '<image>'

const PAST_ACTIONS = 10
// Same 18k limit as OGAD's boundedSnapshot (src/main/browser/browser-playwright-policy.ts), with a
// compaction step and a cut that keeps controls: see boundedSnapshot below.
const MAX_SNAPSHOT_CHARS = 18_000
const COMMON = new Set([
  'open',
  'find',
  'tell',
  'what',
  'which',
  'with',
  'from',
  'that',
  'this',
  'page',
  'shown',
  'about',
  'there',
  'their',
  'have',
  'into',
  'then',
  'article',
  'website',
  'https',
  'http',
  'www'
])

function goalTerms(goal: string): string[] {
  return [...new Set(goal.toLowerCase().match(/[a-z0-9][a-z0-9-]{3,}/g) ?? [])].filter(
    (word) => !COMMON.has(word)
  )
}

// Lines that carry no meaning for the models: unnamed generic wrappers and link targets.
const WRAPPER = /^\s*- generic(?: \[active\])? \[ref=[^\]]+\]:?\s*$/
const LINK_URL = /^\s*- \/url:/
// A leading ' is YAML quoting: Playwright quotes a line whose name contains a colon.
const ACTIONABLE =
  /^\s*- '?(textbox|searchbox|combobox|checkbox|radio|button|link|option|tab|menuitem|switch|slider|spinbutton|row|cell|listitem|img)\b.*\[ref=/

/** Drop wrapper and URL lines. Refs and indentation of everything else stay as they are. */
export function compactSnapshot(snapshot: string): string {
  return labelRepeats(
    snapshot.split('\n').filter((line) => !WRAPPER.test(line) && !LINK_URL.test(line))
  ).join('\n')
}

const REPEAT_ROLE = /^(\s*)- (link|button) "([^"]+)"/
const HOLDER = /^(\s*)- (row|listitem|article|group|region) "([^"]+)"/

/**
 * A link or button whose name repeats on the page reads with its row: `link "Select · AA180 07:15
 * 09:55 Nonstop"`. Six flights each with a bare "Select" left the 2B actor picking by position; it
 * booked AA184 (lands 22:45) while the plan named AA180 (25 Nov, r18 on v4). The models' view only:
 * the harness reads the page as it is.
 */
export function labelRepeats(lines: string[]): string[] {
  const count = new Map<string, number>()
  for (const line of lines) {
    const m = REPEAT_ROLE.exec(line)
    if (m && line.includes('[ref='))
      count.set(`${m[2]}|${m[3]}`, (count.get(`${m[2]}|${m[3]}`) ?? 0) + 1)
  }
  return lines.map((line, i) => {
    const m = REPEAT_ROLE.exec(line)
    if (!m || (count.get(`${m[2]}|${m[3]}`) ?? 0) < 2) return line
    const indent = (m[1] ?? '').length
    for (let j = i - 1; j >= 0; j -= 1) {
      const up = lines[j] ?? ''
      const lead = up.length - up.trimStart().length
      if (lead >= indent) continue
      const h = HOLDER.exec(up)
      if (!h) continue
      // Only where the repeated control is the row's one way in: a mail row also has its subject
      // link, and labelling its flag buttons with the subject drew the click away from the subject
      // (25 Nov, runs 3-4: the email never opened).
      const holderIndent = lead
      let other = false
      for (let k = j + 1; k < lines.length; k += 1) {
        const row = lines[k] ?? ''
        if (row.length - row.trimStart().length <= holderIndent) break
        const c = REPEAT_ROLE.exec(row)
        if (c && row.includes('[ref=') && (count.get(`${c[2]}|${c[3]}`) ?? 0) < 2) other = true
      }
      if (other) return line
      const own = (m[3] ?? '').toLowerCase()
      const context = (h[3] ?? '')
        .replace(
          new RegExp(`\\s*\\b${own.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b\\s*`, 'i'),
          ' '
        )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 70)
      return context ? line.replace(`"${m[3]}"`, `"${m[3]} · ${context}"`) : line
    }
    return line
  })
}

/**
 * The snapshot the models see: compacted, then cut to the limit if still too long. The cut keeps
 * the page header, lines about the current plan step, lines about the goal (with neighbours),
 * then controls the actor can act on, then other text, in page order.
 */
export function boundedSnapshot(snapshot: string, goal = '', focus = ''): string {
  const compact = compactSnapshot(snapshot)
  if (compact.length <= MAX_SNAPSHOT_CHARS) return compact
  const lines = compact.split('\n')
  const terms = goalTerms(goal)
  const picked = new Set<number>()
  let used = 0
  const take = (index: number): void => {
    if (index < 0 || index >= lines.length || picked.has(index)) return
    const cost = (lines[index] ?? '').length + 1
    if (used + cost > MAX_SNAPSHOT_CHARS - 200) return
    picked.add(index)
    used += cost
  }
  const around = (index: number, reach: number): void => {
    for (let offset = -reach; offset <= reach; offset += 1) take(index + offset)
  }
  for (let index = 0; index < 6; index += 1) take(index)
  // The current plan step names what the actor needs now, so its lines come first.
  const focusTerms = goalTerms(focus)
  lines.forEach((line, index) => {
    const lower = line.toLowerCase()
    if (focusTerms.some((term) => lower.includes(term))) around(index, 1)
  })
  lines.forEach((line, index) => {
    const lower = line.toLowerCase()
    if (terms.some((term) => lower.includes(term))) around(index, 1)
  })
  lines.forEach((line, index) => {
    if (ACTIONABLE.test(line)) take(index)
  })
  lines.forEach((_, index) => take(index))
  const kept = [...picked].sort((left, right) => left - right).map((index) => lines[index] ?? '')
  return `[Snapshot shortened. Lines about the goal, controls and their labels retained.]\n${kept.join('\n')}`
}

// ---------- harness checks and obvious steps ----------
// Exact work the harness does itself, so the models only make choices. Pure functions of the
// snapshot text: the training generator (contract.mjs) and this harness must give identical results.

export type AgentCheck =
  | {
      readonly kind: 'field'
      readonly role: string
      readonly name: string
      readonly section: string | null
      readonly value: string
    }
  | {
      readonly kind: 'checked'
      readonly name: string
      readonly section: string | null
      readonly checked: boolean
    }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'url'; readonly part: string }
  | { readonly kind: 'heading'; readonly name: string }

const unq = (value: string): string => value.replace(/^"(.*)"$/, '$1')

/** A plan step's check, in the forms the planner writes. Null when code cannot test it. */
export function parseCheck(check: string | null | undefined): AgentCheck | null {
  if (!check) return null
  let m = check.match(/^(textbox|combobox|searchbox|spinbutton) "([^"]+)"(?: in ([^=]+?))? = (.+)$/)
  if (m) {
    return {
      kind: 'field',
      role: m[1] ?? '',
      name: m[2] ?? '',
      section: m[3] ?? null,
      value: m[4] ?? ''
    }
  }
  m = check.match(/^checkbox "([^"]+)"(?: in (.+?))? (checked|not checked)$/)
  if (m)
    return { kind: 'checked', name: m[1] ?? '', section: m[2] ?? null, checked: m[3] === 'checked' }
  m = check.match(/^(?:textbox "([^"]+)"(?: in (.+?))? is empty)$/)
  if (m)
    return { kind: 'field', role: 'textbox', name: m[1] ?? '', section: m[2] ?? null, value: '' }
  m = check.match(/^text "(.+)"$/)
  if (m) return { kind: 'text', text: m[1] ?? '' }
  m = check.match(/^url contains (.+)$/)
  if (m) return { kind: 'url', part: m[1] ?? '' }
  m = check.match(/^heading "(.+)"$/)
  if (m) return { kind: 'heading', name: m[1] ?? '' }
  return null
}

const LINE = /^(\s*)- '?(\w+)\b(?: "((?:[^"\\]|\\.)*)")?([^\n]*?)\[ref=((?:f\d+)?e\d+)\]([^\n]*)$/

export interface SnapshotLine {
  readonly index: number
  readonly indent: number
  readonly role?: string
  readonly name?: string
  readonly flags?: string
  readonly ref?: string
  readonly text: string
}

export function parsedLines(snapshot: string): SnapshotLine[] {
  return snapshot
    .split('\n')
    .map((text, index): SnapshotLine => {
      const m = text.match(LINE)
      return m
        ? {
            index,
            indent: (m[1] ?? '').length,
            role: m[2] ?? '',
            name: (m[3] ?? '').replace(/\\"/g, '"'),
            flags: `${m[4] ?? ''}${m[6] ?? ''}`,
            ref: m[5] ?? '',
            text
          }
        : { index, indent: (text.match(/^\s*/) ?? [''])[0].length, text }
    })
    .filter((line) => line.text.trim())
}

/** Lines inside the region or group named `section`, or all lines. */
export function scope(
  lines: readonly SnapshotLine[],
  section: string | null
): readonly SnapshotLine[] {
  if (!section) return lines
  const head = lines.find(
    (l) => (l.role === 'region' || l.role === 'group' || l.role === 'heading') && l.name === section
  )
  if (!head) return []
  if (head.role === 'heading') {
    const start = lines.indexOf(head)
    const end = lines.findIndex((l, i) => i > start && l.role === 'heading')
    return lines.slice(start, end < 0 ? undefined : end)
  }
  const start = lines.indexOf(head)
  const out: SnapshotLine[] = []
  for (let i = start + 1; i < lines.length && (lines[i]?.indent ?? 0) > head.indent; i++) {
    out.push(lines[i] as SnapshotLine)
  }
  return out
}

function afterBracketColon(text: string): string | null {
  const direct = text.indexOf(']: ')
  if (direct >= 0) return text.slice(direct + 3)
  let pos = 0
  while (true) {
    const bracket = text.indexOf(']', pos)
    if (bracket < 0) return null
    let i = bracket + 1
    while (i < text.length && /\s/.test(text[i]!)) i += 1
    if (text[i] === ':') return text.slice(i + 1)
    pos = i + 1
  }
}

export function fieldValue(line: SnapshotLine): string {
  const raw = afterBracketColon(line.text)
  return raw === null ? '' : unq(raw.trim().replace(/'$/, ''))
}

/** true / false, or null when the check cannot be tested from the snapshot. */
/**
 * A free-text check read as a typed one where the page makes it exact: a dropdown it names, with one
 * of that dropdown's options ("To field shows Amsterdam" -> combobox "To" = Amsterdam (AMS)), or a
 * radio or checkbox it names as chosen ("Seat 10C is selected" -> checkbox-like radio "10C" checked).
 * The plan model writes checks in words; the page can still decide them (25 Nov: every seat, bag and
 * search step "?" and judged by the evaluator alone). Null when nothing on the page fits exactly once.
 */
export function groundCheck(check: string | null | undefined, snapshot: string): string | null {
  if (!check || parseCheck(check)) return null
  const text = check.toLowerCase()
  const NUMBER_WORDS = [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine'
  ]
  const has = (word: string): boolean =>
    (/^\d$/.test(word) && new RegExp(`\\b${NUMBER_WORDS[Number(word)]}\\b`).test(text)) ||
    ((word.length >= 2 || /^\d$/.test(word)) &&
      new RegExp(
        `(^|[^a-z0-9])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`
      ).test(text))
  const lines = parsedLines(snapshot)
  const facts: string[] = []
  // First: a "Label: value" fact the page states ("Seat: 11C · Checked bags: 1"), named with its value by
  // the check ("Checked bag count shows 1"): met. Only ever met this way, never unmet: a check may say
  // in words what the value means ("aisle seat") (25 Nov: steps done on the page planned again). It
  // wins over a control: after a confirm the page redirects and shows the seat radios all unchecked,
  // the booked seat only in its status line.
  {
    const stem = (w: string): string => w.toLowerCase().slice(0, 3)
    const words = new Set((text.match(/[a-z]{3,}/g) ?? []).map(stem))
    for (const line of lines) {
      for (const part of line.text
        .replace(/^[^:]*?\[ref=[^\]]+\][^:]*:\s*/, '')
        .replace(/^"|"$/g, '')
        .split(/\s+·\s+/)) {
        const m = /^([A-Z][A-Za-z ]{1,30}):\s*([^"]{1,40}?)\s*$/.exec(part.trim())
        if (!m?.[1] || !m[2]) continue
        const labelWords = (m[1].match(/[A-Za-z]{3,}/g) ?? []).map(stem)
        if (labelWords.length && labelWords.every((w) => words.has(w)) && has(m[2]))
          facts.push(`text "${m[1]}: ${m[2]}"`)
      }
    }
  }
  if (facts.length === 1) return facts[0] ?? null
  const found: string[] = []
  lines.forEach((line, i) => {
    if (!line.ref || !line.name) return
    if (line.role === 'combobox' && has(line.name)) {
      const options: string[] = []
      for (let j = i + 1; j < lines.length && (lines[j]?.indent ?? 0) > line.indent; j += 1) {
        // Options carry no ref, so they are read from the line's text.
        const option = /^\s*- '?option "([^"]+)"/.exec(lines[j]?.text ?? '')?.[1]
        if (option) options.push(option)
      }
      // The option the check names: its full text, or its text before a bracket ("Amsterdam").
      const named = options.filter((o) => has(o) || has(o.replace(/\s*\(.*\)\s*$/, '')))
      if (named.length === 1) found.push(`combobox "${line.name}" = ${named[0]}`)
    } else if (
      (line.role === 'radio' || line.role === 'checkbox') &&
      has(line.name) &&
      /\b(selected|chosen|picked|checked|ticked)\b/.test(text)
    ) {
      found.push(`checkbox "${line.name}" checked`)
    }
  })
  return found.length === 1 ? (found[0] ?? null) : null
}

/** The check as the page can test it: typed as written, or grounded on the page (groundCheck). */
export function typedCheck(
  check: string | null | undefined,
  snapshot: string
): string | null | undefined {
  return groundCheck(check, snapshot) ?? check
}

export function evaluateCheck(check: string | null | undefined, snapshot: string): boolean | null {
  const c = parseCheck(typedCheck(check, snapshot))
  if (!c) return null
  const lines = parsedLines(snapshot)
  switch (c.kind) {
    case 'field': {
      const hits = scope(lines, c.section).filter(
        (l) =>
          l.ref &&
          l.name === c.name &&
          (l.role === c.role || (c.role === 'textbox' && l.role === 'searchbox'))
      )
      const hit = hits[0]
      if (hits.length !== 1 || !hit) return null
      if (c.role === 'combobox') {
        const start = lines.indexOf(hit)
        const selected = lines
          .slice(start + 1)
          .find((l) => (l.indent <= hit.indent ? true : /\[selected\]/.test(l.text)))
        return Boolean(
          selected && /\[selected\]/.test(selected.text) && selected.text.includes(`"${c.value}"`)
        )
      }
      return fieldValue(hit) === c.value
    }
    case 'checked': {
      const hits = scope(lines, c.section).filter(
        (l) => l.ref && (l.role === 'checkbox' || l.role === 'radio') && l.name === c.name
      )
      if (hits.length !== 1) return null
      return /\[checked\]/.test(hits[0]?.flags ?? '') === c.checked
    }
    case 'text':
      return snapshot.toLowerCase().includes(c.text.toLowerCase())
    case 'url':
      return ((snapshot.match(/Page URL: (.*)/) ?? [])[1] ?? '').includes(c.part)
    case 'heading':
      return lines.some((l) => l.role === 'heading' && l.name === c.name)
  }
}

/**
 * The CHECKS block: one mark per plan step. ✓ met, ✗ not met, ? cannot be tested.
 * done: steps the harness's ledger recorded as done. A done step stays ✓ on later pages, where its
 * text, address or heading is gone; only a field or checkbox seen with the wrong value shows ✗.
 */
export function checkLines(
  plan: readonly AgentPlanStep[],
  snapshot: string,
  done?: ReadonlySet<number>
): string {
  return plan
    .map((step, i) => {
      const r = evaluateCheck(step.check, snapshot)
      const kind = parseCheck(typedCheck(step.check, snapshot))?.kind
      const undone = r === false && (kind === 'field' || kind === 'checked')
      const met = r === true || (done?.has(i + 1) === true && !undone)
      return `${i + 1} ${met ? '✓' : r === false ? '✗' : '?'}`
    })
    .join(' ')
}

/**
 * The action for a step whose target is exactly one control, so the harness can act without the
 * actor. Null when the target is missing, ambiguous, disabled, or the step is already done.
 */
export function obviousAction(step: AgentPlanStep | undefined, snapshot: string): string | null {
  if (!step) return null
  const c = parseCheck(step.check)
  const lines = parsedLines(snapshot)
  const q = JSON.stringify
  const usable = (l: SnapshotLine): boolean => Boolean(l.ref) && !/\[disabled\]/.test(l.flags ?? '')
  if (c?.kind === 'field' && evaluateCheck(step.check, snapshot) === false) {
    const hits = scope(lines, c.section).filter(
      (l) =>
        usable(l) &&
        l.name === c.name &&
        (l.role === c.role || (c.role === 'textbox' && l.role === 'searchbox'))
    )
    const hit = hits[0]
    if (hits.length !== 1 || !hit) return null
    if (c.role === 'combobox') return `select(${hit.ref},${q(c.value)})`
    return c.value === '' ? `clear(${hit.ref})` : `type(${hit.ref},${q(c.value)})`
  }
  if (c?.kind === 'checked' && evaluateCheck(step.check, snapshot) === false) {
    const hits = scope(lines, c.section).filter(
      (l) => usable(l) && l.role === 'checkbox' && l.name === c.name
    )
    if (hits.length !== 1) return null
    return `${c.checked ? 'check' : 'uncheck'}(${hits[0]?.ref})`
  }
  const m = step.title.match(/^(?:Click|Open) (.+)$/)
  // A click step is obvious when its check is about the result (text, URL, heading) and not met yet.
  if (
    m &&
    (!c || ['text', 'url', 'heading'].includes(c.kind)) &&
    evaluateCheck(step.check, snapshot) !== true
  ) {
    const hits = lines.filter(
      (l) =>
        usable(l) &&
        (l.role === 'button' || l.role === 'link' || l.role === 'tab') &&
        l.name === m[1]
    )
    if (hits.length === 1) return `click(${hits[0]?.ref})`
  }
  return null
}

/**
 * A step that sends to an email address, on a page that is not the mail site: the one known mail
 * site's link in the "Your sites" bar. The 2B actor on the airline's trip page pressed "Add one
 * checked bag" five times for "Send the booking reference to travel@" (25 Nov, run 7).
 */
export function mailSiteLink(
  step: AgentPlanStep | undefined,
  snapshot: string,
  url = ''
): string | null {
  // "Email Marco the totals" is mail without an address in it; "send the form" is not (26 Nov,
  // ads_weekly_report: the actor stayed on the ads page for "Email Marco …" and paused two more campaigns).
  // "Tell Priya the new flight" is mail to a person too: the run stayed on the calendar for it, paging
  // weeks (26 Nov, flight_cancelled run g).
  // "Reply to Northwind with the payment reference" too: the run stayed on the bank (27 Nov,
  // pay_supplier_invoice run e).
  if (
    !step ||
    !(
      (/@/.test(step.title) &&
        /^(send|email|e-mail|mail|tell|notify|forward|reply|respond)\b/i.test(step.title)) ||
      /^(email|e-mail|mail)\s+[A-Z]/i.test(step.title) ||
      /^(tell|notify|let)\s+[A-Z]/.test(step.title.replace(/^./, (c) => c.toLowerCase())) ||
      /^(?:reply|respond|write back)\s+to\s+[A-Z]/i.test(step.title)
    )
  )
    return null
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (bar < 0) return null
  const hits: { ref: string; host: string }[] = []
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? '')
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? '')) break
      continue
    }
    const target = /- \/url: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? ''
    if (/\bmail\b/i.test(m[1] ?? '') || /\bmail\b/i.test(target)) {
      let host = ''
      try {
        host = new URL(target).host
      } catch {
        host = ''
      }
      hits.push({ ref: m[2] ?? '', host })
    }
  }
  if (hits.length !== 1) return null
  let here = ''
  try {
    here = new URL(url).host
  } catch {
    here = ''
  }
  if (!hits[0]!.host || hits[0]!.host !== here) return `click(${hits[0]!.ref})`
  return composeControl(snapshot) ?? composeFill(step.title, snapshot)
}

/** The "Your sites" bar's one mail link, when the page is not on that mail site; null otherwise. */
export function mailBarLink(snapshot: string, url = ''): string | null {
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (bar < 0) return null
  const hits: { ref: string; host: string }[] = []
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? '')
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? '')) break
      continue
    }
    const target = /- \/url: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? ''
    if (/\bmail\b/i.test(m[1] ?? '') || /\bmail\b/i.test(target)) {
      let host = ''
      try {
        host = new URL(target).host
      } catch {
        host = ''
      }
      hits.push({ ref: m[2] ?? '', host })
    }
  }
  if (hits.length !== 1) return null
  let here = ''
  try {
    here = new URL(url).host
  } catch {
    here = ''
  }
  return hits[0]!.host && hits[0]!.host === here ? null : `click(${hits[0]!.ref})`
}

/**
 * The mail list's message about a thing: the row whose text shares the most of its words (two at
 * least, more than any other row). "Renew vehicle registration" -> "Your vehicle registration expires soon".
 */
export function subjectMessageLink(words: readonly string[], snapshot: string): string | null {
  const lines = unquoteLines(snapshot).split('\n')
  const indent = (l: string): number => l.match(/^\s*/)?.[0].length ?? 0
  const want = words.map((w) => w.toLowerCase())
  let best: string | null = null
  let top = 0
  let tie = false
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row\b/.exec(lines[i]!)
    if (!row) continue
    const block = [lines[i]!]
    for (let j = i + 1; j < lines.length && indent(lines[j]!) > row[1]!.length; j += 1)
      block.push(lines[j]!)
    const text = block.join(' ').toLowerCase()
    const ref = block.map((l) => /- link "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)?.[1]).find(Boolean)
    if (!ref) continue
    const score = want.filter((w) => new RegExp(`\\b${w}`).test(text)).length
    if (score > top) {
      top = score
      best = ref
      tie = false
    } else if (score === top && score > 0) tie = true
  }
  return top >= 2 && !tie && best ? `click(${best})` : null
}

/** A control's name without icon-font glyphs: Roundcube's button is "\uE...Compose" (25 Nov, run 15). */
function plainName(name: string | undefined): string {
  return (name ?? '').replace(/[\uE000-\uF8FF]/g, '').trim()
}

/** A textbox line's typed value, or '' when it is empty. */
function boxValue(line: SnapshotLine): string {
  return /\[ref=[^\]]+\][^:]*:\s*(.*)$/.exec(line.text)?.[1]?.trim() ?? ''
}

/**
 * On the mail site with a message open for a send step: fill what is empty, then press Send.
 * To gets the step's address, Subject the first thing the run found, the body all of it. The 2B
 * actor typed "To: travel@offgrid-mail.test" into the body four times and sent a mail with no
 * booking reference and no subject (25 Nov, run 14).
 */
function composeFill(title: string, snapshot: string): string | null {
  const lines = parsedLines(snapshot).filter((l) => l.ref && !/\[disabled\]/.test(l.flags ?? ''))
  const box = (name: RegExp): SnapshotLine[] =>
    lines.filter((l) => /^(textbox|combobox)$/.test(l.role ?? '') && name.test(l.name ?? ''))
  const subject = box(/^subject$/i)
  if (subject.length !== 1) return null
  const q = JSON.stringify
  const address = /(?:^|[^\w.+-])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/.exec(title)?.[1] ?? ''
  const [ask, foundRaw = ''] = title.split(' — found: ')
  const found = foundRaw.split(/; done: |\. Part of: /)[0]?.trim() ?? ''
  const core = (ask ?? '').trim()
  const to = box(/^to\b/i)
  if (address && !snapshot.includes(address) && to.length === 1) {
    // Roundcube's "To" holds the recipient chips; the input that takes typing is the unnamed box
    // inside it. Typing into "To" itself sent nothing and Send hung on a browser alert (25 Nov, run 16).
    const all = parsedLines(snapshot)
    const at = all.findIndex((l) => l.ref === to[0]!.ref)
    const inner = all
      .slice(at + 1)
      .filter((_, i, rest) => rest.slice(0, i + 1).every((l) => l.indent > to[0]!.indent))
      .filter((l) => l.ref && /^(textbox|combobox)$/.test(l.role ?? '') && !l.name)
    return `type(${(inner.at(-1) ?? to[0]!).ref},${q(address)})`
  }
  if (!boxValue(subject[0]!))
    return `type(${subject[0]!.ref},${q((found.split(';')[0] || core).slice(0, 80))})`
  // Textboxes only: Roundcube's "Save sent message in" is a combobox (25 Nov, run 16).
  const body = box(/\b(body|message)\b/i).filter((l) => l !== subject[0] && l.role === 'textbox')
  if (body.length === 1 && !boxValue(body[0]!))
    return `type(${body[0]!.ref},${q(found ? `${found}\n\n${core}` : core)})`
  const send = lines.filter((l) => l.role === 'button' && /^send$/i.test(plainName(l.name)))
  return send.length === 1 ? `click(${send[0]!.ref})` : null
}

/**
 * On the mail site with no message being written: its one compose control, "Compose mail to"
 * (the address menu, To filled in) before a plain "Compose". The 2B actor picked "Add to address
 * book" four times from the address menu for a send step (25 Nov, run 9).
 */
function composeControl(snapshot: string): string | null {
  const lines = parsedLines(snapshot)
  const writing = lines.some(
    (l) => /^(textbox|combobox)$/.test(l.role ?? '') && /^(to|subject)\b/i.test(l.name ?? '')
  )
  if (writing) return null
  for (const name of [/^compose mail to\b/i, /^compose$/i]) {
    const hits = lines.filter(
      (l) => l.ref && /^(link|button|menuitem)$/.test(l.role ?? '') && name.test(plainName(l.name))
    )
    if (hits.length === 1) return `click(${hits[0]!.ref})`
  }
  return null
}

/** The current plan step's title: what the snapshot cut keeps first. */
function focusOf(plan: readonly AgentPlanStep[], current: number): string {
  return plan[current - 1]?.title ?? ''
}

/** `[x] 1 Title` lines. `current` is the 1-based number of the current step. */
export function planLines(
  plan: readonly AgentPlanStep[],
  current: number,
  withChecks = false
): string {
  return plan
    .map((step, index) => {
      const n = index + 1
      const mark = n < current ? '[x]' : n === current ? '[>]' : '[ ]'
      return `${mark} ${n} ${step.title}${withChecks ? ` | check: ${step.check}` : ''}`
    })
    .join('\n')
}

export function pastLines(past: readonly string[], count = PAST_ACTIONS): string {
  const shown = past.slice(-count)
  const offset = past.length - shown.length
  return shown.map((entry, index) => `${offset + index + 1} ${entry}`).join('\n')
}

/** PAST lines for chosen entries (0-based indices into past), in run order with their own numbers. */
export function pickedPastLines(past: readonly string[], picked: readonly number[]): string {
  return [...new Set(picked)]
    .filter((index) => index >= 0 && index < past.length)
    .sort((a, b) => a - b)
    .map((index) => `${index + 1} ${past[index]}`)
    .join('\n')
}

export interface PlannerRequestInput {
  readonly goal: string
  readonly snapshot: string
  /** Steps already done, on a re-plan. */
  readonly done?: readonly AgentPlanStep[]
  /** The evaluator's reason for the re-plan. */
  readonly reason?: string
}

export function plannerRequest({ goal, snapshot, done, reason }: PlannerRequestInput): string {
  const lines = [`GOAL: ${goal}`, 'AX:', boundedSnapshot(snapshot, goal)]
  if (done?.length) {
    lines.splice(
      1,
      0,
      'DONE:',
      done.map((step, i) => `[x] ${i + 1} ${step.title}`).join('\n'),
      `REASON: ${reason}`
    )
  }
  return lines.join('\n')
}

export function plannerResponse(plan: readonly AgentPlanStep[], firstNumber = 1): string {
  return plan
    .map((step, index) => `${firstNumber + index} ${step.title} | check: ${step.check}`)
    .join('\n')
}

export interface ActorRequestInput {
  readonly goal: string
  readonly plan: readonly AgentPlanStep[]
  readonly current: number
  /** Every action so far as `<action> -> <result>`, oldest first. */
  readonly past: readonly string[]
  readonly snapshot: string
  /** The AX block as given (for example the full page for the ranked view), instead of the 18k cut. */
  readonly ax?: string
  /** The PAST block as given (the ranked history), instead of the newest entries. */
  readonly history?: string
}

// Stable parts first (goal, plan), then the parts that change every step (past, image, AX), so the
// runtime can reuse the processed prefix between steps.
export function actorRequest({
  goal,
  plan,
  current,
  past,
  snapshot,
  ax,
  history
}: ActorRequestInput): string {
  return [
    `GOAL: ${goal}`,
    'PLAN:',
    planLines(plan, current),
    'PAST:',
    history || (past.length ? pastLines(past) : '(none)'),
    AGENT_IMAGE_MARKER,
    'AX:',
    ax ?? boundedSnapshot(snapshot, goal, focusOf(plan, current))
  ].join('\n')
}

export interface EvaluatorRequestInput extends ActorRequestInput {
  /** The newest `<action> -> <result>`, `task started`, or `user took over -> <what>`. */
  readonly last: string
  /** Steps the harness's ledger recorded as done (1-based), for CHECKS. */
  readonly done?: ReadonlySet<number>
}

export function evaluatorRequest({
  goal,
  plan,
  current,
  past,
  last,
  snapshot,
  ax,
  history,
  done
}: EvaluatorRequestInput): string {
  // LAST is usually the newest PAST entry; show the 3 actions before it.
  const prior = last === past.at(-1) ? past.slice(0, -1) : past
  return [
    `GOAL: ${goal}`,
    'PLAN:',
    planLines(plan, current, true),
    `CHECKS: ${checkLines(plan, snapshot, done)}`,
    'PAST:',
    history || (prior.length ? pastLines(prior, 3) : '(none)'),
    `LAST: ${last}`,
    AGENT_IMAGE_MARKER,
    'AX:',
    ax ?? boundedSnapshot(snapshot, goal, focusOf(plan, current))
  ].join('\n')
}

/**
 * System instructions for a general model (for example a large open model) that was not trained
 * on this contract. The fine-tuned models get the bare request, as in training; a general model
 * gets these first, so its reply has the same shape. They restate docs/MODEL_CONTRACT.md.
 */
export const AGENT_ROLE_INSTRUCTIONS = {
  planner: [
    'You plan a web task for a browser agent. You get the goal and the page as an accessibility tree (AX).',
    'Reply with the plan only: one step per line, "<n> <step title> | check: <visible condition>".',
    'A step title says what to achieve (for example "Type headphones in Search"), not which ref to use.',
    'check names something visible on the page: a text, a field value, a page, a state.',
    'With DONE and REASON (a re-plan), return only the remaining steps; numbering continues after the last done step.',
    'If the goal is already met on this page, reply with one step: "1 Report <what> | check: <the text that shows it>".',
    'Do not answer the goal in the plan. No other text.'
  ].join('\n'),
  actor: [
    'You are the hands of a browser agent. You get the goal, the plan ([>] marks the current step), past actions, a screenshot and the page (AX).',
    'Reply with exactly one action on one line, no other text. Use a ref from the AX, for example e42 or f3e17.',
    'Actions: click(ref)  type(ref,"text")  press("enter")  select(ref,"option")  check(ref)  uncheck(ref)  clear(ref)',
    '  scroll_down()  scroll_up()  scroll_to(ref)  back()  goto("https://...")  wait(2000)  wait_idle()',
    'Only use refs that are in the AX. Do not repeat an action that just failed; choose another way.'
  ].join('\n'),
  evaluator: [
    'You check the progress of a browser agent after its last action. You get the goal, the plan with a check per step, CHECKS (which checks are met), past actions, LAST, a screenshot and the page (AX).',
    'Reply with exactly one verdict on one line, no other text:',
    '  continue(n)  on track; plan step n is the current step',
    '  success("answer")  the goal is met; the answer gives the fact itself from the page, or what was done',
    '  fail("why")  the goal cannot be met (the item does not exist, access is denied)',
    '  replan("why")  off track, stuck, or the page is not what the plan expected',
    '  takeover("why")  the user must act: login, password, CAPTCHA, payment, a choice only the user can make',
    'Judge from the screenshot and AX, not from the action result. success needs the evidence visible on the page.'
  ].join('\n'),
  answerer: [
    'You get a goal and the final page of a finished browser task.',
    'Reply with the complete answer to the goal, copied from the page (exact names, prices, numbers). The answer text only.'
  ].join('\n')
} as const

/** The answer request's task line (OGAD scripts/action-data/contract.mjs ANSWER_TASK). */
export const AGENT_ANSWER_TASK = 'TASK: write the complete answer to the goal from this page.'

/**
 * The answer request: once the evaluator says the task is done, the planner (text-only, the
 * stronger writer) reads the final page and writes the complete answer. The reply is the answer
 * text alone.
 */
export function answerRequest({ goal, snapshot }: { goal: string; snapshot: string }): string {
  return [`GOAL: ${goal}`, AGENT_ANSWER_TASK, 'AX:', boundedSnapshot(snapshot, goal)].join('\n')
}

// ---------- page state: did the page react, and is the agent going round in circles ----------

/**
 * The page as a set of lines without refs and cursor marks (refs renumber between snapshots) and
 * with digits masked, so timers, counters and rotating numbers do not count as change.
 */
function stripStateMarks(line: string): string {
  let out = ''
  let pos = 0
  while (pos < line.length) {
    const open = line.indexOf('[', pos)
    if (open < 0) {
      out += line.slice(pos)
      break
    }
    const close = line.indexOf(']', open + 1)
    if (close < 0) {
      out += line.slice(pos)
      break
    }
    const tag = line.slice(open + 1, close)
    if (tag.startsWith('ref') || tag.startsWith('cursor') || tag.startsWith('active')) {
      out = (out + line.slice(pos, open).trimEnd()).trimEnd()
      pos = close + 1
    } else {
      out += line.slice(pos, open + 1)
      pos = open + 1
    }
  }
  return out
}

function stateLines(snapshot: string): Set<string> {
  return new Set(
    snapshot
      .split('\n')
      .map((line) => stripStateMarks(line).replace(/\d/g, '#').trim())
      .filter(Boolean)
  )
}

const OVERLAY_LINE = /^-? ?'?(dialog|alertdialog|alert|status|menu|menubar|listbox|tooltip)\b/
const STATE_MARK = /\[(expanded|checked|selected|pressed)[^\]]*\]/

/**
 * Whether the page changed in a way that matters: a dialog, alert, menu, listbox, tooltip or
 * status line appeared or went, an element's expanded / checked / selected / pressed state
 * changed, or three or more other lines changed.
 */
export function pageChanged(before: string, after: string): boolean {
  const a = stateLines(before)
  const b = stateLines(after)
  const diff = [...a].filter((line) => !b.has(line)).concat([...b].filter((line) => !a.has(line)))
  return diff.length >= 3 || diff.some((line) => OVERLAY_LINE.test(line) || STATE_MARK.test(line))
}

/** A short key for the page state: the same key twice means the agent is back on the same page. */
export function pageStateKey(snapshot: string, url = '', scrollY = 0): string {
  let hash = 0
  for (const char of [...stateLines(snapshot)].sort().join('\n'))
    hash = (hash * 31 + char.charCodeAt(0)) | 0
  return `${url}#${Math.round(scrollY / 200)}#${hash}`
}

/** A goal that asks for information: its answer must come from the page. */
const ASKS = /\b(tell me|what|which|who|how (many|much)|find|name|list|price|when|where|report)\b/i
/** A description of the agent's own action, not an answer. */
const SELF_REPORT =
  /^(i\s+)?(opened|clicked|searched|navigated|went|scrolled|typed|showing|displayed|viewed|search results|results for|the page (shows|is|has))\b/i
const answerWords = (text: string): string =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9₹$€.%]+/g, ' ')
    .trim()

/**
 * Why an answer to a question is not backed by the page, or null when it is. Only questions are
 * checked: the result of a write ("Created the task …") need not be on the final page.
 */
export function answerNotBacked(goal: string, answer: string, snapshot: string): string | null {
  // "Do what Sam asked" is a task, not a question (25 Nov: every success on it was rejected).
  if (!ASKS.test(goal.replace(/\b(do|did|does|doing) what\b/gi, ''))) return null
  const text = String(answer ?? '').trim()
  if (text.length < 2) return 'empty answer'
  if (SELF_REPORT.test(text)) return 'describes an action, not an answer'
  const raw = String(snapshot).replace(/(\d),(?=\d)/g, '$1')
  const missing = (text.replace(/(\d),(?=\d)/g, '$1').match(/\d+(\.\d+)?/g) ?? []).filter(
    (n) => !raw.includes(n)
  )
  if (missing.length) return `numbers not on the page: ${missing.slice(0, 3).join(', ')}`
  const page = answerWords(snapshot)
  const words = answerWords(text)
    .split(' ')
    .filter((word) => word.length > 2)
  if (words.length && words.filter((word) => page.includes(word)).length / words.length < 0.6) {
    return 'most words are not on the page'
  }
  return null
}

/**
 * A request split at the image marker: the text before, the image, the text after. The first
 * marker only: page text in the snapshot (after the image) may contain the same characters.
 */
export function splitAtImage(request: string): { before: string; after: string } {
  const at = request.indexOf(AGENT_IMAGE_MARKER)
  if (at < 0) return { before: request, after: '' }
  return { before: request.slice(0, at), after: request.slice(at + AGENT_IMAGE_MARKER.length) }
}

/** The person a mail step writes to by name, without an address: "Email Marco the totals" -> "Marco". */
export function mailPerson(title: string): string | null {
  if (/@/.test(title)) return null
  const trimmed = title.trim()
  const prefix = /^(?:email|e-mail|mail|send|tell|notify|forward|write to|reply to)\s+/i.exec(trimmed)
  const rest = prefix ? trimmed.slice(prefix[0].length) : ''
  return /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/.exec(rest)?.[1] ?? null
}

/**
 * The person whose message a step reads: "Open Dana Fox's email …", "Read the mail from Dana". The step
 * opens their own message on the mail list; a menu link opened another one (26 Nov, crm_from_email Flash).
 */
export function messageFrom(title: string): string | null {
  const t = title.trim()
  if (!/^(?:open|read|find|check|view|look at)\b/i.test(t)) return null
  const name = '([A-Z][a-z]+(?:\\s[A-Z][a-z]+)?)'
  const own = new RegExp(
    `\\b${name}'s\\s+(?:latest\\s+|last\\s+|new\\s+)?(?:e-?mail|message|mail|reply|quote)\\b`
  ).exec(t)?.[1]
  const from = new RegExp(`\\b(?:e-?mail|message|mail|reply)\\s+from\\s+${name}`).exec(t)?.[1]
  return own ?? from ?? null
}

/**
 * A person's address from what a page or the run shows: a link with their name to mailto:, "Name <address>",
 * or an address that starts with their first name. Never a guess (26 Nov, ads_weekly_report: "Email Marco …";
 * his address was on his own mail only, as the From link's mailto:).
 */
export function addressFor(name: string, text: string): string | null {
  const first = name.split(/\s+/)[0]!
  const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const link = new RegExp(
    `- link "${esc(first)}[^"]*"[^\\n]*\\n\\s*- /url: mailto:([\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)`
  ).exec(text)?.[1]
  if (link) return link
  const angle = new RegExp(
    `\\b${esc(first)}[^<\\n]{0,30}<([\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)>`
  ).exec(text)?.[1]
  if (angle) return angle
  return (
    new RegExp(`\\b(${esc(first.toLowerCase())}(?:[._-][a-z]+)?@[\\w-]+(?:\\.[\\w-]+)+)`).exec(
      text
    )?.[1] ?? null
  )
}

/** On a mail list: the link of the newest message from that person (its row starts with their name). */
/**
 * A snapshot with YAML quoting taken off its lines: a name with a colon ("Dana Fox Today 13:21") comes as
 * `- 'row "Dana Fox Today 13:21 …"':`, and line patterns that expect `- row "` missed it (26 Nov,
 * crm_from_email run e: 28 rows, Dana's not found).
 */
export function unquoteLines(snapshot: string): string {
  return snapshot.replace(
    /^(\s*- )'(.*)'(:?)\s*$/gm,
    (_m, lead: string, body: string, colon: string) => `${lead}${body.replace(/''/g, "'")}${colon}`
  )
}

export function personMessageLink(name: string, snapshot: string): string | null {
  const lines = unquoteLines(snapshot).split('\n')
  const first = name.split(/\s+/)[0]!.toLowerCase()
  const indent = (l: string): number => l.match(/^\s*/)?.[0].length ?? 0
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row\b(?: "([^"]*)")?/.exec(lines[i]!)
    if (!row) continue
    const block: string[] = []
    for (let j = i + 1; j < lines.length && indent(lines[j]!) > row[1]!.length; j += 1)
      block.push(lines[j]!)
    // The sender starts the row's name, or its first cell or text (a named row in one mail app, an
    // unnamed row with the sender in a cell in another: 26 Nov, ads_weekly_report run p).
    const first_ =
      row[2] ??
      /- (?:cell|text|generic)\b(?: "([^"]*)"|[^:]*:\s*(.+))/
        .exec(block.join('\n'))
        ?.slice(1)
        .find(Boolean) ??
      ''
    if (!first_.toLowerCase().startsWith(first)) continue
    const ref = block.map((l) => /- link "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)?.[1]).find(Boolean)
    if (ref) return `click(${ref})`
  }
  return null
}

/** A word as records are matched: "charged", "charges" and "charge" meet. */
const recordWord = (w: string): string => w.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, '')

/** Words that say what to do to a record, not which one it is. */
const RECORD_VERBS = new Set(
  'answer reply respond make close open mark set assign move update change edit fix tag flag solve resolve archive delete remove send take handle triage urgent mine high low normal one'
    .split(' ')
    .map(recordWord)
)

/**
 * The thing a part names by description, as words: "make the breach scare urgent and mine" -> breach,
 * scare. Null when the part names no "the …" thing, or asks for a new one.
 */
export function partThing(part: string): string[] | null {
  const own = part.split(/ \(done when:|\. Part of: /)[0] ?? part
  // "Triage the helpdesk: answer the double charge" is about the charge, not the helpdesk.
  const clause = own.includes(': ') ? own.slice(own.lastIndexOf(': ') + 2) : own
  if (/^\s*(?:add|create|new|write|compose|post|draft)\b/i.test(clause)) return null
  const m = /\bthe\s+([a-z][a-z' -]*)/i.exec(clause)
  if (!m) return null
  const words =
    (m[1]!.split(/\s(?:and|to|as|with|for|from|on|in|by|so|then)\b/i)[0] ?? '').match(
      /[a-z]{3,}/gi
    ) ?? []
  const stems = [...new Set(words.map(recordWord))].filter(
    (w) => w.length >= 3 && w !== 'the' && !RECORD_VERBS.has(w)
  )
  return stems.length ? stems : null
}

/** How many of the thing's words a text shows. */
export function thingScore(stems: readonly string[], text: string): number {
  const words = new Set((text.match(/[a-z]{3,}/gi) ?? []).map(recordWord))
  return stems.filter((s) => words.has(s)).length
}

/**
 * The page's list of records: table rows that each link to their own page one level below this page
 * ("/helpdesk" -> "/helpdesk/T-881"). Three or more, else none.
 */
export function recordRows(snapshot: string, url = ''): { text: string; href: string }[] {
  let base: URL
  try {
    base = new URL(url)
  } catch {
    return []
  }
  const here = base.pathname.replace(/\/+$/, '')
  const lines = unquoteLines(snapshot).split('\n')
  const rows: { text: string; href: string }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    // A row is named by its text, or not at all: then its cells say it ("- row [ref=f20e17]:").
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? '')
    if (!row) continue
    const at = row[1]!.length
    let end = i + 1
    while (end < lines.length && (lines[end]!.match(/^\s*/)?.[0].length ?? 0) > at) end += 1
    const text =
      row[2] ??
      lines
        .slice(i + 1, end)
        .map((l) => /- (?:cell|link|text|gridcell)(?: "([^"]*)"|: (.+))/.exec(l))
        .map((m) => m?.[1] ?? m?.[2] ?? '')
        .filter(Boolean)
        .join(' ')
    for (let j = i + 1; j < end; j += 1) {
      const target = /- \/url: (\S+)/.exec(lines[j] ?? '')?.[1]
      if (!target) continue
      let href: URL
      try {
        href = new URL(target, base)
      } catch {
        continue
      }
      const path = href.pathname.replace(/\/+$/, '')
      if (
        href.host === base.host &&
        path.startsWith(`${here}/`) &&
        !path.slice(here.length + 1).includes('/')
      ) {
        rows.push({ text, href: href.toString() })
        break
      }
    }
  }
  return new Set(rows.map((r) => r.href)).size >= 3 ? rows : []
}

/**
 * The values a part asks for that a dropdown on the page offers but does not show chosen: "close the
 * sorted one" with Status still "Open" -> ["Closed"]. A site's "updated" notice is not proof the asked
 * value was set (26 Nov, helpdesk_triage run d: "T-884 updated." after a priority change, never closed).
 */
export function askedValuesUnset(part: string, snapshot: string): string[] {
  return askedUnset(part, snapshot).map((x) => x.name)
}

/** The harness's moves for the asked values not chosen: select(<dropdown>, "<option>"). */
export function askedValueMoves(part: string, snapshot: string): string[] {
  return askedUnset(part, snapshot)
    .filter((x) => x.ref)
    .map((x) => `select(${x.ref}, ${JSON.stringify(x.name)})`)
}

/** The form's own save button after a field ("Update ticket"), skipping the fields between; never one that loses data. */
export function saveAfter(ref: string, snapshot: string): string | null {
  const lines = unquoteLines(snapshot).split('\n')
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`))
  if (at < 0) return null
  for (let i = at + 1; i < Math.min(lines.length, at + 60); i += 1) {
    const b = /^\s*- button "([^"]*)"[^\n]*\[ref=([\w]+)\]/.exec(lines[i] ?? '')
    if (!b) continue
    return /\b(save|update|submit|apply|confirm|done|ok|send)\b/i.test(b[1]!) &&
      !/\b(merge|delete|remove|search|find|filter|sort|cancel)\b/i.test(b[1]!)
      ? `click(${b[2]})`
      : null
  }
  return null
}

function askedUnset(part: string, snapshot: string): { name: string; ref: string }[] {
  const own = (part.split(/ \(done when:|\. Part of: /)[0] ?? part).replace(
    /\bthe\s+[a-z][a-z' -]*?(?=\s+(?:urgent|and|to|as|with|for|from|on|in|by|so|then)\b|$)/i,
    ' '
  )
  const asked = new Set((own.match(/[a-z]{3,}/gi) ?? []).map(recordWord))
  const lines = snapshot.split('\n')
  // "Mine", "me": the signed-in user, named just before the page's sign-out link ("alex ·").
  if (/\b(?:mine|me|myself)\b/i.test(own)) {
    const out = lines.findIndex((l) => /- link "(?:sign|log) ?out"/i.test(l))
    const name = lines
      .slice(Math.max(0, out - 3), out)
      .map((l) => /- text: ([A-Za-z][A-Za-z.' -]{1,30}?)\s*[·|•-]?\s*$/.exec(l)?.[1])
      .filter(Boolean)
      .pop()
    if (out >= 0 && name) asked.add(recordWord(name.split(/\s+/)[0]!))
  }
  const out: { name: string; ref: string }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const box = /^(\s*)- combobox\b/.exec(lines[i] ?? '')
    if (!box) continue
    const at = box[1]!.length
    const options: { name: string; selected: boolean }[] = []
    for (
      let j = i + 1;
      j < lines.length && (lines[j]!.match(/^\s*/)?.[0].length ?? 0) > at;
      j += 1
    ) {
      const line = lines[j] ?? ''
      const o = /- option "([^"]*)"/.exec(line)
      if (o) options.push({ name: o[1]!, selected: line.includes('[selected]', o.index + o[0].length) })
    }
    let wanted = options.filter(
      (o) =>
        (o.name.split(/\s+/).length === 1 || /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(o.name)) &&
        asked.has(recordWord(o.name.split(/\s+/)[0]!))
    )
    // An answered item is no longer open: a status still "Open" or "New", offering a waiting state, moves
    // to it (26 Nov, helpdesk_triage run p: the canned answer went out, the ticket stayed "Open").
    if (
      !wanted.length &&
      /\b(?:answer|reply|respond)\b/i.test(own) &&
      options.some((o) => o.selected && /^(?:open|new|unanswered|unread|to do)$/i.test(o.name))
    ) {
      const waiting = options.filter((o) =>
        /^(?:pending|waiting(?: on [a-z]+)?|awaiting(?: [a-z]+)?|replied|answered)$/i.test(o.name)
      )
      if (waiting.length) wanted = [waiting[0]!]
    }
    if (wanted.length === 1 && !wanted[0]!.selected)
      out.push({ name: wanted[0]!.name, ref: /\[ref=(\w+)\]/.exec(lines[i] ?? '')?.[1] ?? '' })
  }
  return out
}

/** Each table row's text: its name, or its cells' text when it has none. */
export function listRows(snapshot: string): string[] {
  const lines = unquoteLines(snapshot).split('\n')
  const out: string[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? '')
    if (!row) continue
    if (row[2]) {
      out.push(row[2])
      continue
    }
    const at = row[1]!.length
    const cells: string[] = []
    for (
      let j = i + 1;
      j < lines.length && (lines[j]!.match(/^\s*/)?.[0].length ?? 0) > at;
      j += 1
    ) {
      const m = /- (?:cell|gridcell|link|text)(?: "([^"]*)"|: (.+))/.exec(lines[j] ?? '')
      if (m) cells.push(m[1] ?? m[2] ?? '')
    }
    if (cells.length) out.push(cells.join(' '))
  }
  return out.filter((t) => t.trim().length > 0)
}

/**
 * A select-all over a list that mixes the task's things with others: "Select all" in an inbox of 28
 * picked every mail for "archive the newsletters" (26 Nov, inbox_newsletters run a). Null when every
 * row shown is the thing (the list was narrowed first) or the task names no thing.
 */
export function mixedSelectAll(
  control: string,
  thing: readonly string[] | null,
  snapshot: string
): string | null {
  if (
    !thing?.length ||
    !/^(?:select all|all|check all|select all (?:rows|items|messages|conversations))$/i.test(
      control.trim()
    )
  )
    return null
  const rows = listRows(snapshot)
  if (rows.length < 2) return null
  const fits = rows.filter((r) => thingScore(thing, r) > 0).length
  return fits > 0 && fits < rows.length
    ? `${rows.length - fits} of the ${rows.length} rows shown are not ${thing.join(' ')}: narrow the list to them first (search or filter), then select`
    : null
}

/**
 * Before a bulk action on "all the X", a list that mixes X with other rows is narrowed with the page's
 * own search: type the thing, then press Enter. SAM looped on the selection menu and twice sent the
 * whole inbox to Junk for "archive all the newsletters" (26 Nov, inbox_newsletters runs b, c).
 * Null when the list holds only the thing, or the page has no search field.
 */
export function narrowList(texts: readonly string[], snapshot: string): string | null {
  const word = texts
    .map((t) => /\b(?:all|every|each)\s+(?:of\s+)?(?:the\s+|my\s+)?([a-z]{3,})/i.exec(t)?.[1])
    .find(Boolean)
  const thing = word ? partThing(`the ${word}`) : null
  if (!thing?.length) return null
  const rows = listRows(snapshot)
  // Only a list that holds some of the things: "Remind every client" typed "client" into the mail
  // search, where no row is about clients (27 Nov, invoice_chasing Flash run).
  const fits = rows.filter((r) => thingScore(thing, r) > 0).length
  if (rows.length < 2 || fits === 0 || fits === rows.length) return null
  const box = parsedLines(snapshot).find(
    (l) =>
      l.ref &&
      !/\[disabled\]/.test(l.flags ?? '') &&
      (l.role === 'searchbox' || (l.role === 'textbox' && /search|filter|find/i.test(l.name ?? '')))
  )
  if (!box) return null
  const value = /: (.+)$/.exec(box.text)?.[1] ?? ''
  return thingScore(thing, value) > 0
    ? 'press("enter")'
    : `type(${box.ref},${JSON.stringify(thing[0])})`
}

/**
 * A "select all …" step is not done while no row of the list shows as selected: the evaluator passed
 * "Select all newsletter emails" once the search ran, with nothing selected, and the archive step
 * then opened mails one by one (26 Nov, inbox_newsletters run d).
 */
export function selectionMissing(title: string, snapshot: string): boolean {
  if (!/^select\s+(?:all|every|each)\b/i.test(title.trim())) return false
  const lines = unquoteLines(snapshot).split('\n')
  const rows = lines.filter((l) => /^\s*- row\b/.test(l))
  if (!rows.length) return false
  return (
    !rows.some((l) => /\[(?:selected|checked)\]/.test(l)) &&
    !lines.some((l) => /^\s*- checkbox\b.*\[checked\]/.test(l))
  )
}

const bare = (name: string | undefined): string =>
  (name ?? '')
    .replace(/[^\p{L}\p{N}.\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Each row of the list on the page, with its text and whether it shows as selected. */
export function rowStates(snapshot: string): { text: string; selected: boolean }[] {
  const lines = unquoteLines(snapshot).split('\n')
  const out: { text: string; selected: boolean }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- row(?: "([^"]*)")?(?=[\s:[]|$)/.exec(lines[i] ?? '')
    if (!row) continue
    const at = row[1]!.length
    let selected = /\[(?:selected|checked)\]/.test(lines[i]!)
    const cells: string[] = []
    for (
      let j = i + 1;
      j < lines.length && (lines[j]!.match(/^\s*/)?.[0].length ?? 0) > at;
      j += 1
    ) {
      if (/^\s*- checkbox\b.*\[checked\]/.test(lines[j]!)) selected = true
      const m = /- (?:cell|gridcell|link|text)(?: "([^"]*)"|: (.+))/.exec(lines[j] ?? '')
      if (m) cells.push(m[1] ?? m[2] ?? '')
    }
    const text = row[2] || cells.join(' ')
    if (text.trim()) out.push({ text, selected })
  }
  return out
}

/**
 * "Archive all the X" / "Move all the X to F" once the list shows only X: select every row with the
 * list's own select-all (opening its Select menu first), then move them with an Archive button, or
 * the "Move to" menu's folder (opening More first). SAM clicked rows one by one and never found the
 * move, which sits under More (26 Nov, inbox_newsletters runs d, e).
 */
export function bulkMove(
  texts: readonly string[],
  snapshot: string
): { action: string; last: boolean; thing: readonly string[] } | null {
  const said = texts.find(
    (t) =>
      /\b(?:archive|move)\b[^.]*\b(?:all|every|each)\b/i.test(t) ||
      /\b(?:all|every|each)\b[^.]*\b(?:archive|move)\b/i.test(t)
  )
  if (!said) return null
  const word = /\b(?:all|every|each)\s+(?:of\s+)?(?:the\s+|my\s+)?([a-z]{3,})/i.exec(said)?.[1]
  const thing = word ? partThing(`the ${word}`) : null
  const folder = /\barchive\b/i.test(said)
    ? 'archive'
    : /\bmove\b[^.]*?\bto\s+(?:the\s+|my\s+)?([a-z]+)/i.exec(said)?.[1]?.toLowerCase()
  if (!thing?.length || !folder) return null
  const rows = rowStates(snapshot)
  if (!rows.length || !rows.every((r) => thingScore(thing, r.text) > 0)) return null
  // Already in the folder they go to: the run went on into the Archive folder and started selecting
  // the moved mails again (26 Nov, inbox_newsletters run f).
  if (
    unquoteLines(snapshot)
      .split('\n')
      .some(
        (l) =>
          /^\s*- (?:treeitem|tab|link|option)\b.*\[(?:selected|current[^\]]*)\]/.test(l) &&
          bare(/"([^"]*)"/.exec(l)?.[1])
            .toLowerCase()
            .split(' ')[0] === folder
      )
  )
    return null
  const lines = parsedLines(snapshot)
  const usable = (l: SnapshotLine): boolean => Boolean(l.ref) && !/\[disabled\]/.test(l.flags ?? '')
  // Ancestors by indent; lines without a ref carry no parsed role, so it is read from the text.
  const above = (i: number, test: (role: string, name: string) => boolean): boolean => {
    let indent = lines[i]!.indent
    for (let k = i - 1; k >= 0; k -= 1) {
      if (lines[k]!.indent >= indent) continue
      indent = lines[k]!.indent
      const m = /^\s*- ([a-z]+)(?: "([^"]*)")?/.exec(lines[k]!.text)
      if (m && test(m[1]!, bare(m[2]))) return true
    }
    return false
  }
  const find = (
    re: RegExp,
    roles: readonly string[],
    where?: (i: number) => boolean
  ): SnapshotLine | undefined =>
    lines.find(
      (l, i) =>
        usable(l) && roles.includes(l.role ?? '') && re.test(bare(l.name)) && (!where || where(i))
    )
  const click = (
    l: SnapshotLine | undefined,
    last = false
  ): { action: string; last: boolean; thing: readonly string[] } | null =>
    l ? { action: `click(${l.ref})`, last, thing } : null
  if (!rows.every((r) => r.selected)) {
    return (
      click(find(/^select all$/i, ['checkbox', 'button', 'menuitem', 'link'])) ??
      click(
        find(/^all$/i, ['button', 'menuitem', 'link'], (i) => above(i, (role) => role === 'menu'))
      ) ??
      click(find(/^select$/i, ['link', 'button', 'menuitem']))
    )
  }
  const named = new RegExp(`^${folder}$`, 'i')
  return (
    click(find(named, ['button']), true) ??
    click(
      find(named, ['link', 'menuitem', 'option', 'button'], (i) =>
        above(i, (_, name) => /^move to\b/i.test(name))
      ),
      true
    ) ??
    click(find(/^move to\b/i, ['button', 'menuitem'])) ??
    click(find(/^more$/i, ['button']))
  )
}

/**
 * An answer part on its record with nothing written yet: pick the canned answer (a dropdown labelled
 * canned, template, saved or quick reply) whose words fit the part, else the customer's request (the
 * sentence with "please" or a question). SAM typed into the dropdown and echoed the customer's own
 * message, and the answer part was set aside (26 Nov, helpdesk_triage ratchet r8, r8b).
 */
export function cannedPick(part: string, snapshot: string): string | null {
  if (!/\b(?:answer|reply|respond|write back)\b/i.test(part)) return null
  const lines = unquoteLines(snapshot).split('\n')
  const indentOf = (l: string): number => l.match(/^\s*/)?.[0].length ?? 0
  const CANNED = /\b(?:canned|template|saved repl|quick repl|macro)/i
  const at = lines.findIndex(
    (l, i) =>
      /^\s*- combobox\b/.test(l) &&
      /\[ref=/.test(l) &&
      (CANNED.test(l) || CANNED.test(lines[i - 1] ?? ''))
  )
  if (at < 0) return null
  const ref = /\[ref=([^\]]+)\]/.exec(lines[at]!)![1]
  const options: string[] = []
  for (let j = at + 1; j < lines.length && indentOf(lines[j]!) > indentOf(lines[at]!); j += 1) {
    const o = /^\s*- option "([^"]+)"/.exec(lines[j]!)
    if (o && /[a-z]{3}/i.test(o[1]!) && !/^choose|^select|^none/i.test(o[1]!)) options.push(o[1]!)
  }
  if (!options.length) return null
  // A reply box that already holds text is written.
  if (lines.some((l) => /^\s*- textbox "[^"]*(?:repl|answer|response)[^"]*"[^:]*: \S/i.test(l)))
    return null
  const stems = (t: string): string[] =>
    (t.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.slice(0, 5))
  const best = (text: string): string | null => {
    const want = new Set(stems(text))
    const scored = options.map((o) => ({ o, n: stems(o).filter((w) => want.has(w)).length }))
    const top = Math.max(...scored.map((s) => s.n))
    const hits = scored.filter((s) => s.n === top)
    return top > 0 && hits.length === 1 ? hits[0]!.o : null
  }
  const asks = lines
    .map(
      (l) =>
        /^\s*- (?:paragraph|text|generic|listitem)(?: "[^"]*")?(?: \[[^\]]*\])*: (.+)$/.exec(
          l
        )?.[1] ?? ''
    )
    .flatMap((t) => t.split(/(?<=[.?!])\s+/))
    .filter((s) => /\bplease\b|\?\s*$/i.test(s))
    .join(' ')
  const pick =
    best(part.replace(/\b(?:answer|reply|respond|write back|to|the|that)\b/gi, ' ')) ??
    (asks ? best(asks) : null)
  return pick ? `select(${ref}, ${JSON.stringify(pick)})` : null
}

/**
 * The thing the task's opening fact is about, with its state: "My Paris flight was cancelled" ->
 * paris, flight, cancelled. When a part's own words fit several records, this picks the one the task
 * is about: SAM opened the confirmed Lisbon-Paris trip, not the cancelled one (27 Nov, flight_cancelled
 * ratchet r9).
 */
export function subjectThing(task: string): string[] | null {
  const m =
    /\b(?:my|the|our)\s+((?:[a-z]+\s+){0,3}?[a-z]+)\s+(?:was|were|is|are|has been|have been|got)\s+([a-z]+ed)\b/i.exec(
      task
    )
  if (!m) return null
  const words = `${m[1]} ${m[2]}`.match(/[a-z]{3,}/gi) ?? []
  const stems = [...new Set(words.map(recordWord))].filter(
    (w) => w.length >= 3 && !RECORD_VERBS.has(w)
  )
  return stems.length >= 2 ? stems : null
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  ten: 10,
  fourteen: 14,
  thirty: 30
}

/**
 * "Remind every client whose invoice is more than a week overdue": the list rows past the part's
 * threshold, read from each row's own "Overdue 35 days" / "12 days late". Null when the part is not
 * "every/each/all … more than N days|weeks"; [] when no row on this page is past it. SAM could not plan
 * a step per row and sent no reminder (27 Nov, invoice_chasing runs a-c).
 */
export function dueRows(
  part: string,
  snapshot: string,
  url: string
): { text: string; href: string; days: number }[] | null {
  if (!/\b(?:every|each|all|any)\b/i.test(part)) return null
  const m =
    /\b(more than|over|older than|at least|beyond|past)\s+(\d+|a|an|one|two|three|four|five|six|seven|ten|fourteen|thirty)\s+(day|week|month)s?\b/i.exec(
      part
    )
  if (!m) return null
  const n = /^\d+$/.test(m[2]!) ? Number(m[2]) : (NUMBER_WORDS[m[2]!.toLowerCase()] ?? 0)
  const unit = /^week/i.test(m[3]!) ? 7 : /^month/i.test(m[3]!) ? 30 : 1
  const limit = n * unit
  const inclusive = /^at least$/i.test(m[1]!)
  return recordRows(snapshot, url)
    .map((r) => {
      const hit =
        /\b(?:overdue|late|past due)\s+(?:by\s+)?(\d+)\s+(day|week)s?\b|\b(\d+)\s+(day|week)s?\s+(?:overdue|late|past due|old|ago)\b/i.exec(
          r.text
        )
      const v = hit
        ? Number(hit[1] ?? hit[3]) * (/^week/i.test(hit[2] ?? hit[4] ?? '') ? 7 : 1)
        : -1
      return { ...r, days: v }
    })
    .filter((r) => r.days >= 0 && (inclusive ? r.days >= limit : r.days > limit))
}

/** The record page's button for the part's action: a button sharing a word stem with the part ("Remind" -> "Email reminder"). */
export function partButton(part: string, snapshot: string): string | null {
  const stems = (part.toLowerCase().match(/[a-z]{5,}/g) ?? [])
    .map((w) => w.slice(0, 6))
    .filter((w) => !/^(?:every|which|whose|their|invoi|client|custom|overd|month|weeks?)$/.test(w))
  const hits = parsedLines(snapshot).filter(
    (l) =>
      l.ref &&
      l.role === 'button' &&
      !/\[disabled\]/.test(l.flags ?? '') &&
      (
        bare(l.name)
          .toLowerCase()
          .match(/[a-z]{5,}/g) ?? []
      ).some((w) => stems.includes(w.slice(0, 6)))
  )
  return hits.length === 1 ? `click(${hits[0]!.ref})` : null
}

/** The sum of the one money amount each text shows ("$2,400.00"), or null when any shows none or several. */
export function moneyTotal(texts: readonly string[]): string | null {
  let sum = 0
  let sign = ''
  for (const t of texts) {
    const all = [...t.matchAll(/([$€£])\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g)]
    if (all.length !== 1) return null
    sign = all[0]![1]!
    sum += Number(all[0]![2]!.replace(/,/g, ''))
  }
  return texts.length
    ? `${sign}${sum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : null
}

/**
 * An order or purchase part with something in the cart walks the site's own checkout: place the order
 * where the page offers it, else go to checkout, else open the cart. SAM added the right monitor to the
 * cart and stopped there (27 Nov, monitor_for_lena run a).
 */
export function checkoutMove(snapshot: string): string | null {
  const lines = parsedLines(snapshot).filter((l) => l.ref && !/\[disabled\]/.test(l.flags ?? ''))
  const find = (re: RegExp, roles: readonly string[]): SnapshotLine | undefined =>
    lines.find((l) => roles.includes(l.role ?? '') && re.test(bare(l.name)))
  const hit =
    find(
      /^(?:place (?:my )?order|complete (?:my )?(?:order|purchase)|confirm (?:order|purchase)|buy now|pay now|submit order)$/i,
      ['button']
    ) ??
    find(/^(?:proceed to checkout|go to checkout|checkout|check out)$/i, ['link', 'button']) ??
    find(/^(?:cart|basket|bag|view cart|your cart|view basket)(?:\s*\(\d+\))?$/i, [
      'link',
      'button'
    ])
  return hit ? `click(${hit.ref})` : null
}

/** The requirements a request states: size, least rating, price ceiling, and how to choose among fits. */
export function requirements(
  text: string
): {
  inch?: number
  minRating?: number
  maxPrice?: number
  below?: boolean
  choose?: 'price' | 'rating'
} | null {
  const r: {
    inch?: number
    minRating?: number
    maxPrice?: number
    below?: boolean
    choose?: 'price' | 'rating'
  } = {}
  const inch = /\b(\d{2})(?:\s?-?\s?inch(?:es)?\b|\s?")/i.exec(text)
  if (inch) r.inch = Number(inch[1])
  const stars =
    /\b(?:at least|minimum(?: of)?|min\.?)\s*(\d(?:\.\d)?)\s*(?:stars?|★)|\b(\d(?:\.\d)?)\s*\+\s*(?:stars?|★)|\b(\d(?:\.\d)?)\s*(?:stars?|★)\s*(?:or (?:more|better|higher|above)|and up)/i.exec(
      text
    )
  if (stars) r.minRating = Number(stars[1] ?? stars[2] ?? stars[3])
  const price =
    /\b(under|below|less than|cheaper than|up to|no more than|max(?:imum)?|at most)\s*[$€£]\s?(\d[\d,]*(?:\.\d{2})?)/i.exec(
      text
    )
  if (price) {
    r.maxPrice = Number(price[2]!.replace(/,/g, ''))
    r.below = /^(?:under|below|less than|cheaper than)$/i.test(price[1]!)
  }
  if (/\b(?:best value|cheapest|lowest price|least expensive|best price)\b/i.test(text))
    r.choose = 'price'
  else if (/\b(?:best rated|highest rated|top rated|best reviews?)\b/i.test(text))
    r.choose = 'rating'
  const n = [r.inch, r.minRating, r.maxPrice].filter((v) => v !== undefined).length
  return n >= 2 ? r : null
}

/**
 * The one item card on the page that meets the request ("27-inch, at least 4.5 stars, under $200, best
 * value"): each item link with its price and rating read from the lines under it. SAM typed 500 as the
 * price cap and never chose a monitor (27 Nov, monitor_for_lena run b).
 */
export function requirementPick(
  text: string,
  snapshot: string
): { action: string; name: string } | null {
  const req = requirements(text)
  if (!req) return null
  const lines = unquoteLines(snapshot).split('\n')
  const items: { ref: string; name: string; price: number; rating: number }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const link = /^(\s*)- link "([^"]+)" \[ref=([^\]]+)\]/.exec(lines[i]!)
    if (!link) continue
    const near = lines
      .slice(i + 1, i + 7)
      .filter((l) => !/- link "/.test(l))
      .join(' ')
    const price = /[$€£]\s?(\d[\d,]*(?:\.\d{2})?)/.exec(near)
    const rating = /★\s*(\d(?:\.\d)?)|\b(\d\.\d)\s*(?:stars?|★|\/\s*5)/.exec(near)
    if (!price) continue
    items.push({
      ref: link[3]!,
      name: link[2]!,
      price: Number(price[1]!.replace(/,/g, '')),
      rating: rating ? Number(rating[1] ?? rating[2]) : NaN
    })
  }
  if (items.length < 2) return null
  const fits = items.filter(
    (x) =>
      (req.inch === undefined ||
        new RegExp(`\\b${req.inch}(?:\\s?-?\\s?inch|\\s?")`, 'i').test(x.name)) &&
      (req.minRating === undefined || x.rating >= req.minRating) &&
      (req.maxPrice === undefined || (req.below ? x.price < req.maxPrice : x.price <= req.maxPrice))
  )
  if (!fits.length) return null
  const ranked =
    req.choose === 'price'
      ? [...fits].sort((a, b) => a.price - b.price)
      : req.choose === 'rating'
        ? [...fits].sort((a, b) => b.rating - a.rating)
        : fits
  if (!req.choose && fits.length > 1) return null
  const pick = ranked[0]!
  return { action: `click(${pick.ref})`, name: pick.name }
}

/** The "Your sites" bar's link to the site with this title, or null. */
export function siteBarLink(title: string, snapshot: string): string | null {
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (bar < 0) return null
  for (let i = bar + 1; i < lines.length; i += 1) {
    const m = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? '')
    if (!m) {
      if (!/^\s+- \/url:/.test(lines[i] ?? '')) break
      continue
    }
    if (m[1]!.trim().toLowerCase() === title.trim().toLowerCase()) return `click(${m[2]})`
  }
  return null
}

/**
 * A message whose body has no words of its own: empty, or only the quoted message it answers. SAM sent
 * Lena her own request back with nothing added (27 Nov, monitor_for_lena run d).
 */
export function bodyEmpty(snapshot: string): boolean {
  const lines = unquoteLines(snapshot).split('\n')
  const at = lines.findIndex(
    (l) =>
      /^\s*- textbox\b[^:]*(?:body|message|compose|reply|content)/i.test(l) ||
      (/^\s*- textbox\b/.test(l) && /\[multiline\]/.test(l))
  )
  if (at < 0) return false
  const indent = lines[at]!.match(/^\s*/)?.[0].length ?? 0
  const own = [/: (.*)$/.exec(lines[at]!)?.[1] ?? '']
  for (
    let j = at + 1;
    j < lines.length && (lines[j]!.match(/^\s*/)?.[0].length ?? 0) > indent;
    j += 1
  )
    own.push(lines[j]!.replace(/^\s*- (?:text|paragraph|generic)(?: \[[^\]]*\])*:?\s*/, ''))
  const words =
    own
      .join('\n')
      .replace(/\\n/g, '\n')
      .split('\n')
      .map((l) => l.replace(/^\s*["']|["']\s*$/g, ''))
      .filter((l) => !/^\s*>/.test(l) && !/^\s*On .{4,80} wrote:\s*$/.test(l))
      .join(' ')
      .match(/[A-Za-z]{2,}/g) ?? []
  return words.length < 3
}

/**
 * A home page that is only a menu: its main part holds links and headings and nothing else. The paths
 * it links to (same site, not sign-out), in page order. A work app's home listed "Store admin", "CRM",
 * "Helpdesk"… and none of the task's words, so the site finder scored it 0 and the run worked in the
 * shop instead of the store admin one link on (27 Nov, restock_out_of_stock Flash run). Empty for a
 * page with content of its own.
 */
export function hubLinks(snapshot: string): string[] {
  const lines = snapshot.split('\n')
  const at = lines.findIndex((l) => /^\s*- main\b/.test(l))
  if (at < 0) return []
  const depth = lines[at]!.match(/^\s*/)![0].length
  const paths: string[] = []
  let inLink = -1
  for (let i = at + 1; i < lines.length; i += 1) {
    const line = lines[i]!
    const indent = line.match(/^\s*/)![0].length
    if (indent <= depth) break
    if (inLink >= 0 && indent <= inLink) inLink = -1
    const url = /^\s*- \/url: (\S+)\s*$/.exec(line)
    if (url) {
      if (
        /^\/(?!\/)/.test(url[1]!) &&
        !/log ?out|sign ?out/i.test(url[1]!) &&
        !paths.includes(url[1]!) &&
        url[1] !== '/'
      )
        paths.push(url[1]!)
      continue
    }
    if (inLink >= 0) continue
    if (/^\s*- '?link\b/.test(line)) {
      inLink = indent
      continue
    }
    if (/^\s*- '?heading "/.test(line)) continue
    if (
      /^\s*- '?(?:generic|list|listitem|navigation|img|group)\b(?: "[^"]*")?(?: \[[^\]]*\])*:?\s*$/.test(
        line
      )
    )
      continue
    return []
  }
  return paths.length >= 3 ? paths : []
}

/** Parse the site name from a "go to a site" step without regex backtracking. */
function extractSiteName(step: string): string | null {
  const trimmed = step.trim()
  const head =
    /^(?:please\s+)?(?:go|navigate|switch|head|move|open|visit|return|log ?in)(?:\s+back)?(?:\s+(?:to|into|on))?(?:\s+(?:the|my))?\s+/i.exec(
      trimmed
    )
  if (!head) return null
  let named = trimmed.slice(head[0].length).toLowerCase()
  for (const suffix of [' site', ' app', ' website', ' account']) {
    if (named.endsWith(suffix)) {
      const prefix = named.slice(0, -suffix.length).trimEnd()
      if (prefix) named = prefix
      break
    }
  }
  let end = named.length
  while (end > 0 && '.,;:!'.includes(named[end - 1]!)) end -= 1
  named = named.slice(0, end).trim()
  return named || null
}

/**
 * A step that says to go to one of the user's sites ("Navigate to Sandbox bank", "Go to the bank"):
 * that site's link in the "Your sites" bar, when the page is not already on it. SAM's own plan said
 * "Navigate to Sandbox bank" and it clicked inside the invoice mail until the part was set aside
 * (27 Nov, pay_supplier_invoice run a). Null when no one site is named.
 */
export function siteStepLink(step: string, snapshot: string, url = ''): string | null {
  const named = extractSiteName(step)
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (bar < 0 || !named) return null
  let here = ''
  try {
    here = new URL(url).host
  } catch {
    here = ''
  }
  const hits: string[] = []
  for (let i = bar + 1; i < lines.length; i += 1) {
    const link = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? '')
    if (!link) {
      if (!/^\s+- \/url:/.test(lines[i] ?? '')) break
      continue
    }
    const title = link[1]!.toLowerCase().trim()
    const last = title.split(/\s+/).at(-1) ?? ''
    let host = ''
    try {
      host = new URL(/- \/url: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? '').host
    } catch {
      host = ''
    }
    if ((named === title || named === last) && host && host !== here) hits.push(`click(${link[2]})`)
  }
  return hits.length === 1 ? hits[0]! : null
}

/**
 * The one site title (of `titles`) a "go to a site" step names ("Open Sandbox shop", "Go to the shop"),
 * or null. The same reading as siteStepLink, without a page.
 */
export function siteStepTitle(step: string, titles: readonly string[]): string | null {
  const named = extractSiteName(step)
  if (!named) return null
  const hits = titles.filter(
    (t) =>
      named === t.toLowerCase().trim() ||
      named === (t.toLowerCase().trim().split(/\s+/).at(-1) ?? '')
  )
  return hits.length === 1 ? hits[0]! : null
}

/**
 * The user's site a part names by its kind ("Pay the invoice from my bank" -> "Sandbox bank"): that site's
 * link in the "Your sites" bar, when it is not the page's own site. One such site only.
 */
export function partSiteLink(part: string, snapshot: string, url = ''): string | null {
  const words = new Set(part.toLowerCase().match(/[a-z]{3,}/g) ?? [])
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (bar < 0) return null
  let here = ''
  try {
    here = new URL(url).host
  } catch {
    here = ''
  }
  const hits: string[] = []
  for (let i = bar + 1; i < lines.length; i += 1) {
    const link = /^\s+- link "([^"]*)" \[ref=(\w+)\]/.exec(lines[i] ?? '')
    if (!link) {
      if (!/^\s+- \/url:/.test(lines[i] ?? '')) break
      continue
    }
    const last = link[1]!.toLowerCase().trim().split(/\s+/).at(-1) ?? ''
    let host = ''
    try {
      host = new URL(/- \/url: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? '').host
    } catch {
      host = ''
    }
    if (last.length >= 3 && words.has(last) && host && host !== here) hits.push(`click(${link[2]})`)
  }
  return hits.length === 1 ? hits[0]! : null
}

/**
 * "Order the ingredients for X that are not already in my Pantry file": what to buy (X), the list's
 * own noun ("ingredients") and the file or list that rules items out ("Pantry"). Null for any other ask,
 * including "…that are already in my Pantry file": without "not", the file is what to buy, not what to skip.
 */
export function listBuyAsk(task: string): { thing: string; noun: string; exclude: string } | null {
  const text = task.split(/ Known: /)[0] ?? task
  const tail =
    /\bthat\s+(?:are|is)(?:\s+not|n['’]t)(?:\s+already)?\s+(?:in|on)\s+(?:my|the)\s+([A-Za-z][\w-]*)\s+(?:file|list|note|document|doc)\b/i.exec(
      text
    )
  if (!tail) return null
  const beforeThat = text.slice(0, tail.index).trimEnd()
  const head =
    /\b(?:order|buy|get|purchase)(?:\s+all)?(?:\s+of)?(?:\s+the)?\s+([a-z]+)\s+(?:for|of|in)(?:\s+(?:the|my))?(?:\s+[a-z]+'s)?\s+(\S.*)$/i.exec(
      beforeThat
    )
  if (!head) return null
  return { noun: head[1]!.toLowerCase(), thing: head[2]!.trim(), exclude: tail[1]! }
}

function firstQuoted(line: string): string | null {
  const start = line.indexOf('"')
  if (start < 0) return null
  for (let i = start + 1; i < line.length; i += 1) {
    if (line[i] === '\\') {
      i += 1
      continue
    }
    if (line[i] === '"') return line.slice(start + 1, i)
  }
  return null
}

/** The text of a snapshot line: its quoted name, else what follows its colon. */
function lineText(line: string): string {
  const quoted = firstQuoted(line)
  if (quoted !== null) return quoted.trim()
  const colon = line.indexOf(':')
  return (colon >= 0 ? line.slice(colon + 1) : '').replace(/^"|"$/g, '').trim()
}

/**
 * The items of the first list after the first line that mentions word (a heading "Ingredients", a file's
 * title "Pantry (already at home)"): each list item's own text or its paragraph's.
 */
export function listAfter(snapshot: string, word: string): string[] {
  const lines = snapshot.split('\n')
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const w = word.toLowerCase()
  // Each mention in turn: a file's name shows in the list of files and the breadcrumbs before its text.
  let list = -1
  for (let at = 0; at < lines.length && list < 0; at += 1) {
    if (
      !lines[at]!.toLowerCase().includes(w) ||
      /^\s*- (?:link|button|checkbox|textbox|option|\/url)\b/.test(lines[at]!)
    )
      continue
    const next = lines.findIndex((l, i) => i > at && /^\s*- list\b/.test(l))
    if (next > at && next - at <= 6 && /^\s*- listitem\b/.test(lines[next + 1] ?? '')) list = next
  }
  if (list < 0) return []
  const out: string[] = []
  for (let i = list + 1; i < lines.length && indent(lines[i]!) > indent(lines[list]!); i += 1) {
    if (!/^\s*- listitem\b/.test(lines[i]!)) continue
    let text = lineText(lines[i]!)
    if (!text) text = lineText(lines[i + 1] ?? '')
    if (text) out.push(text)
  }
  return out
}

/** Items of want that have no match in have (same words, either way round, letter case aside). */
export function listMinus(want: readonly string[], have: readonly string[]): string[] {
  const norm = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const h = have.map(norm).filter(Boolean)
  return want.filter((x) => {
    const n = norm(x)
    return !h.some((y) => y === n || y.includes(n) || n.includes(y))
  })
}

/** The page's search box: a searchbox, or a textbox named or labelled Search. */
export function searchField(snapshot: string): string | null {
  const lines = snapshot.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const ref = /\[ref=([\w-]+)\]/.exec(lines[i]!)?.[1]
    if (!ref || /\[disabled\]/.test(lines[i]!)) continue
    if (/^\s*- searchbox\b/.test(lines[i]!)) return ref
    if (
      /^\s*- textbox\b/.test(lines[i]!) &&
      (/^\s*- textbox "[^"]*search/i.test(lines[i]!) ||
        /^\s*- (?:generic|text)[^\n]*:\s*search\s*$/i.test(lines[i - 1] ?? ''))
    )
      return ref
  }
  return null
}

/** The result link for an item: a link holding every word of it ("Coconut milk" -> "Coconut Milk 400ml"); the shortest. */
export function itemLink(item: string, snapshot: string): string | null {
  const words = item.toLowerCase().match(/[a-z0-9]+/g) ?? []
  if (!words.length) return null
  const hits = [...snapshot.matchAll(/^\s*- link "([^"]+)" \[ref=([\w-]+)\]/gm)]
    .filter((m) => !/^e99\d{3}$/.test(m[2]!))
    .filter((m) => {
      const name = m[1]!.toLowerCase()
      return words.every((w) => new RegExp(`\\b${w}`).test(name))
    })
    .sort((a, b) => a[1]!.length - b[1]!.length)
  return hits[0] ? `click(${hits[0][2]})` : null
}

/** A file's row in a file list, opened: the row's View or Open button, else a link or button named for the file. */
export function fileOpen(name: string, snapshot: string): string | null {
  const lines = snapshot.split('\n')
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const n = name.toLowerCase()
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- row\b/.test(lines[i]!)) continue
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]!))
    const block = lines.slice(i, end < 0 ? lines.length : end)
    if (!block.some((l) => l.toLowerCase().includes(n))) continue
    const open = block
      .map((l) => /^\s*- (?:button|link) "(?:View|Open)" \[ref=([\w-]+)\]/.exec(l))
      .find(Boolean)
    if (open) return `click(${open[1]})`
  }
  const own = [...snapshot.matchAll(/^\s*- (?:link|button) "([^"]+)" \[ref=([\w-]+)\]/gm)].find(
    (m) => m[1]!.toLowerCase().startsWith(n) && !/toggle|select/i.test(m[1]!)
  )
  return own ? `click(${own[2]})` : null
}
