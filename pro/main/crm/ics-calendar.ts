import { getProKv, setProKv } from './schema'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'

type ProDbApi = Pick<ProMainApi, 'getDB'>

export const ICS_CALENDAR_URL_KEY = 'crm:ics_calendar_url'
const ICS_FETCH_TIMEOUT_MS = 15_000
const MAX_ICS_BYTES = 5 * 1024 * 1024

export interface ParsedIcsEvent {
  title: string
  startTs: number
  endTs: number
  location: string | null
  notes: string | null
}

export function validateIcsUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) throw new Error('Calendar link cannot be empty.')
  const normalized = trimmed.startsWith('webcal://')
    ? `https://${trimmed.slice('webcal://'.length)}`
    : trimmed
  let parsed: URL
  try {
    parsed = new URL(normalized)
  } catch {
    throw new Error('Enter a valid https:// or webcal:// calendar link.')
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only https:// or webcal:// calendar links are supported.')
  }
  return parsed.toString()
}

function unfoldIcsLines(raw: string): string[] {
  return raw.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim()
}

function zonedWallTimeToUtcMs(
  year: number,
  monthZeroIndexed: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  tzid: string
): number | null {
  try {
    const cleanTz = tzid.replace(/^["']|["']$/g, '').trim()
    if (!cleanTz) return null
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: cleanTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    })
    const targetUtc = Date.UTC(year, monthZeroIndexed, day, hour, minute, second)
    const zonedAsUtc = (utcMs: number): number => {
      const parts = Object.fromEntries(
        fmt.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value])
      )
      const localHour = Number(parts.hour) === 24 ? 0 : Number(parts.hour)
      return Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        localHour,
        Number(parts.minute),
        Number(parts.second)
      )
    }
    const offsetAt = (utcMs: number): number => zonedAsUtc(utcMs) - utcMs
    const guess = targetUtc - offsetAt(targetUtc)
    // RFC 5545 §3.3.5: pick first occurrence for ambiguous overlaps, pre-gap offset for gaps.
    const t1 = targetUtc - offsetAt(guess - 3 * 3_600_000)
    if (zonedAsUtc(t1) === targetUtc) return Number.isFinite(t1) ? t1 : null
    const t2 = targetUtc - offsetAt(guess + 3 * 3_600_000)
    if (zonedAsUtc(t2) === targetUtc) return Number.isFinite(t2) ? t2 : null
    return Number.isFinite(t1) ? t1 : null
  } catch {
    return null
  }
}

function parseIcsTimestamp(
  raw: string,
  tzid?: string
): { ts: number; allDay: boolean } | null {
  const value = raw.trim()
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(value)
  if (dateOnly) {
    const year = Number(dateOnly[1])
    const month = Number(dateOnly[2]) - 1
    const day = Number(dateOnly[3])
    return { ts: new Date(year, month, day, 0, 0, 0, 0).getTime(), allDay: true }
  }
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/i.exec(value)
  if (!dateTime) return null
  const year = Number(dateTime[1])
  const month = Number(dateTime[2]) - 1
  const day = Number(dateTime[3])
  const hour = Number(dateTime[4])
  const minute = Number(dateTime[5])
  const second = Number(dateTime[6])
  const isUtc = dateTime[7]!.toUpperCase() === 'Z'
  const ts = isUtc
    ? Date.UTC(year, month, day, hour, minute, second)
    : ((tzid ? zonedWallTimeToUtcMs(year, month, day, hour, minute, second, tzid) : null) ??
      new Date(year, month, day, hour, minute, second, 0).getTime())
  return { ts, allDay: false }
}

export function parseIcsEvents(icsText: string): ParsedIcsEvent[] {
  const lines = unfoldIcsLines(icsText)
  const events: ParsedIcsEvent[] = []
  let current: Record<string, string> | null = null

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {}
      continue
    }
    if (line === 'END:VEVENT') {
      if (current && current.STATUS?.toUpperCase() !== 'CANCELLED') {
        const start = current.DTSTART ? parseIcsTimestamp(current.DTSTART, current.DTSTART_TZID) : null
        if (start) {
          const end = current.DTEND ? parseIcsTimestamp(current.DTEND, current.DTEND_TZID) : null
          const defaultEnd = start.allDay ? start.ts + 86_400_000 : start.ts + 3_600_000
          const endMs = end && end.ts >= start.ts ? end.ts : defaultEnd
          const title = current.SUMMARY ? unescapeIcsText(current.SUMMARY) : 'Untitled event'
          events.push({
            title,
            startTs: Math.floor(start.ts / 1000),
            endTs: Math.floor(endMs / 1000),
            location: current.LOCATION ? unescapeIcsText(current.LOCATION) : null,
            notes: current.DESCRIPTION ? unescapeIcsText(current.DESCRIPTION) : null
          })
        }
      }
      current = null
      continue
    }
    if (!current) continue
    const sep = line.indexOf(':')
    if (sep <= 0) continue
    const headerParts = line.slice(0, sep).split(';')
    const propName = headerParts[0]!.toUpperCase()
    const propVal = line.slice(sep + 1)
    if (propName && !(propName in current)) {
      current[propName] = propVal
      for (const param of headerParts.slice(1)) {
        const eq = param.indexOf('=')
        if (eq > 0 && param.slice(0, eq).trim().toUpperCase() === 'TZID') {
          current[`${propName}_TZID`] = param.slice(eq + 1).trim()
          break
        }
      }
    }
  }
  return events
}

export function getIcsCalendarUrl(api: ProDbApi): string | null {
  const saved = getProKv<string>(api as ProMainApi, ICS_CALENDAR_URL_KEY, '')
  return saved.trim() ? saved.trim() : null
}

export function setIcsCalendarUrl(api: ProDbApi, rawUrl: string | null): string | null {
  if (rawUrl === null || !rawUrl.trim()) {
    setProKv(api as ProMainApi, ICS_CALENDAR_URL_KEY, '')
    api.getDB().prepare(`DELETE FROM calendar_events WHERE source = 'ics'`).run()
    return null
  }
  const valid = validateIcsUrl(rawUrl)
  setProKv(api as ProMainApi, ICS_CALENDAR_URL_KEY, valid)
  return valid
}

async function readResponseWithLimit(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) {
    const text = await res.text()
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('Calendar feed exceeds the 5 MB size limit.')
    }
    return text
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      const value = chunk.value
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => {})
        throw new Error('Calendar feed exceeds the 5 MB size limit.')
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8')
}

export async function syncIcsCalendar(
  api: ProDbApi,
  fetchImpl: typeof fetch = fetch,
  overrideUrl?: string
): Promise<{ syncedCount: number }> {
  const rawUrl = overrideUrl ?? getIcsCalendarUrl(api)
  if (!rawUrl) return { syncedCount: 0 }
  let currentUrl = validateIcsUrl(rawUrl)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ICS_FETCH_TIMEOUT_MS)
  let text: string
  try {
    let res: Response | null = null
    for (let hop = 0; hop < 5; hop += 1) {
      res = await fetchImpl(currentUrl, { signal: controller.signal, redirect: 'manual' })
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location')
        await res.body?.cancel().catch(() => {})
        if (!location) throw new Error(`Calendar redirect missing Location header (HTTP ${res.status}).`)
        const nextUrl = new URL(location, currentUrl).toString()
        currentUrl = validateIcsUrl(nextUrl)
        continue
      }
      break
    }
    if (!res) throw new Error('Calendar fetch failed.')
    if (res.status >= 300 && res.status < 400) {
      throw new Error('Too many redirects while fetching calendar feed.')
    }
    if (!res.ok) throw new Error(`Calendar fetch failed with HTTP ${res.status}.`)
    text = await readResponseWithLimit(res, MAX_ICS_BYTES)
  } finally {
    clearTimeout(timer)
  }
  if (!text.includes('BEGIN:VCALENDAR')) {
    throw new Error('The link did not return a valid ICS calendar.')
  }
  const events = parseIcsEvents(text)
  const db = api.getDB()
  db.transaction(() => {
    db.prepare(`DELETE FROM calendar_events WHERE source = 'ics'`).run()
    const insert = db.prepare(
      `INSERT INTO calendar_events (title, start_ts, end_ts, source, location, notes)
       VALUES (?, ?, ?, 'ics', ?, ?)`
    )
    for (const event of events) {
      insert.run(event.title, event.startTs, event.endTs, event.location, event.notes)
    }
  })()
  return { syncedCount: events.length }
}
