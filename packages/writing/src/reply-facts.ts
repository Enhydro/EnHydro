// What a directed reply may use from the writer's own records: their name, the people and
// companies the message names, and free times when the message asks for a time. Every host
// reads its own records (the port) and hands them here; this file owns which ones count and how
// they are written for the model.

export interface BusyTime {
  /** Seconds since the epoch. */
  readonly start: number
  readonly end: number
}

export interface KnownEntity {
  readonly name: string
  /** 'person', 'organization', ... */
  readonly type?: string
  readonly summary?: string | null
}

export interface ReplyFactsInput {
  /** The writer's own name, as they sign. */
  readonly writerName?: string | null
  /** Entities the message or the draft names, as the host found them. */
  readonly entities?: readonly KnownEntity[]
  /** Free times to offer, already chosen (see freeSlots). */
  readonly slots?: readonly string[]
  /** The zone the slots are in, e.g. "GMT+5:30". */
  readonly zone?: string
}

/** The facts block, or undefined when there is nothing to tell. */
export function replyFacts(input: ReplyFactsInput): string | undefined {
  const lines: string[] = []
  const name = input.writerName?.trim()
  if (name) lines.push(`The writer's name: ${name}`)
  for (const e of input.entities ?? []) {
    const summary = e.summary?.replace(/\s+/g, ' ').trim()
    if (!summary) continue
    lines.push(`${e.name}${e.type ? ` (${e.type})` : ''}: ${summary.slice(0, 280)}`)
  }
  if (input.slots?.length) {
    const zone = input.zone ? ` (${input.zone})` : ''
    lines.push(`Times the writer is free${zone}; offer these as written: ${input.slots.join('; ')}`)
  }
  return lines.length ? lines.join('\n') : undefined
}

const TIME_ASK =
  /\b(call|meet(ing)?|chat|catch[- ]up|available|availability|schedule|slot|time to talk|next week|tomorrow|this week|demo)\b/i

/** The reply is about finding a time: the direction or the message asks for one. */
export function wantsTimes(...texts: ReadonlyArray<string | undefined>): boolean {
  return texts.some((t) => !!t && TIME_ASK.test(t))
}

const STOP = new Set(
  'Hi Hello Hey Dear Thanks Thank Best Regards Cheers Please Could Would I The We You This That Looking Let Once Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December iOS'.split(
    ' '
  )
)

/** Names worth looking up: capitalised words and pairs ("Adarsh Rajoria", "Montora"). */
export function candidateNames(text: string, max = 8): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const add = (n: string): void => {
    const k = n.toLowerCase()
    if (seen.has(k) || out.length >= max) return
    seen.add(k)
    out.push(n)
  }
  const re = /\b([A-Z][a-z]+(?:[ -][A-Z][a-z]+)?)\b/g
  for (const m of text.matchAll(re)) {
    const words = m[1]!.split(/[ -]/).filter((w) => !STOP.has(w))
    if (!words.length) continue
    if (words.length === 2) add(words.join(' '))
    for (const w of words) if (w.length > 2) add(w)
  }
  return out
}

/** The short name of a zone for a reader elsewhere: "GMT+5:30", "PST". */
export function zoneLabel(timeZone?: string, at = Date.now()): string | undefined {
  const part = new Intl.DateTimeFormat('en-US', {
    timeZoneName: 'short',
    ...(timeZone ? { timeZone } : {})
  })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')
  return part?.value
}

export interface FreeSlotOptions {
  /** Now, in milliseconds. */
  readonly now: number
  /** How many slots to offer, each on its own day. */
  readonly count?: number
  /** Working hours, local time. */
  readonly dayStartHour?: number
  readonly dayEndHour?: number
  readonly minutes?: number
  /** Business days to look across, starting tomorrow. */
  readonly days?: number
  /** For the label; the host's own zone when not given. */
  readonly timeZone?: string
  readonly locale?: string
}

/**
 * Free times on the next business days, one per day, that clash with nothing busy: the first
 * free half hour from late morning, then the afternoon. Labelled like "Tue 18 Nov, 11:00".
 */
export function freeSlots(busy: readonly BusyTime[], opts: FreeSlotOptions): string[] {
  const count = opts.count ?? 3
  const minutes = opts.minutes ?? 30
  const startHour = opts.dayStartHour ?? 10
  const endHour = opts.dayEndHour ?? 18
  const fmt = new Intl.DateTimeFormat(opts.locale ?? 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(opts.timeZone ? { timeZone: opts.timeZone } : {})
  })
  const clashes = (s: number, e: number): boolean =>
    busy.some((b) => b.start * 1000 < e && b.end * 1000 > s)
  const slots: string[] = []
  const day = new Date(opts.now)
  day.setHours(0, 0, 0, 0)
  // Late morning and mid-afternoon first: the times most people say yes to.
  const preferred = [11, 15, 10, 14, 16, 12].filter(
    (h) => h >= startHour && h + minutes / 60 <= endHour
  )
  for (let i = 1; i <= (opts.days ?? 10) && slots.length < count; i++) {
    const d = new Date(day)
    d.setDate(day.getDate() + i)
    const weekday = d.getDay()
    if (weekday === 0 || weekday === 6) continue
    // Alternate late morning and mid-afternoon across days, so the reader gets a real choice.
    const order =
      slots.length % 2
        ? [...preferred.filter((h) => h >= 14), ...preferred.filter((h) => h < 14)]
        : preferred
    for (const h of order) {
      const s = new Date(d)
      s.setHours(h, 0, 0, 0)
      const e = s.getTime() + minutes * 60_000
      if (!clashes(s.getTime(), e)) {
        slots.push(fmt.format(s).replace(/,? (\d{2}:\d{2})$/, ', $1'))
        break
      }
    }
  }
  return slots
}
