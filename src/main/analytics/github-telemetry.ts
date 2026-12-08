import fs from 'node:fs'
import path from 'node:path'
import type { AnalyticsClient } from './client'
import type { AnalyticsValue } from './properties'
import { scrubText } from './scrub'

export const PUBLIC_TELEMETRY_REPO = 'Enhydro/EnHydro'
export const PUBLIC_TELEMETRY_LABEL = 'telemetry'
export const PUBLIC_TELEMETRY_LEDGER_FILE = 'telemetry-public.jsonl'
const MAX_LEDGER_LINES = 500
const MAX_STRING_LEN = 120
export const MAX_TELEMETRY_ISSUE_URL_LEN = 1900

const FORBIDDEN_KEYS = new Set([
  'distinct_id',
  'distinctid',
  'user_id',
  'userid',
  'chat',
  'chats',
  'prompt',
  'prompts',
  'message',
  'messages',
  'reply',
  'replies',
  'content',
  'text',
  'body',
  'file',
  'files',
  'filename',
  'path',
  'paths',
  'url',
  'urls',
  'email',
  'ip',
  'token',
  'key'
])

export interface PublicTelemetryRecord {
  ts: string
  event: string
  properties: Record<string, AnalyticsValue>
}

export interface PublicTelemetrySummary {
  schema: 'enhydro.telemetry.v1'
  generated_at: string
  app_version?: string
  platform?: string
  os_version?: string
  ram_gb?: number
  channel?: string
  total_events: number
  event_counts: Record<string, number>
  features: Record<string, number>
  models: Record<string, number>
  backends: Record<string, number>
  errors: Record<string, number>
}

/**
 * Strips any potentially private keys and scrubs free-text values so public GitHub telemetry
 * never contains chats, prompts, file names, paths, URLs, or user identifiers.
 */
export function sanitizePublicProperties(
  properties: Record<string, unknown>
): Record<string, AnalyticsValue> {
  const clean: Record<string, AnalyticsValue> = {}
  for (const [key, value] of Object.entries(properties)) {
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) continue
    if (typeof value === 'boolean') {
      clean[key] = value
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value
    } else if (typeof value === 'string') {
      const scrubbed = scrubText(value).slice(0, MAX_STRING_LEN).trim()
      if (scrubbed) clean[key] = scrubbed
    }
  }
  return clean
}

function readLedgerLines(ledgerPath: string): PublicTelemetryRecord[] {
  try {
    if (!fs.existsSync(ledgerPath)) return []
    const raw = fs.readFileSync(ledgerPath, 'utf8')
    const out: PublicTelemetryRecord[] = []
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !('ts' in parsed) ||
          typeof parsed.ts !== 'string' ||
          !('event' in parsed) ||
          typeof parsed.event !== 'string' ||
          !('properties' in parsed) ||
          !parsed.properties ||
          typeof parsed.properties !== 'object' ||
          Array.isArray(parsed.properties)
        )
          continue
        out.push({
          ts: parsed.ts,
          event: parsed.event,
          properties: sanitizePublicProperties(parsed.properties as Record<string, unknown>)
        })
      } catch {
        /* ignore malformed line */
      }
    }
    return out
  } catch {
    return []
  }
}

/**
 * Local-first public GitHub telemetry client. Writes scrubbed, anonymous events to a local JSONL
 * ledger (`telemetry-public.jsonl`) instead of a private third-party server, and deletes the
 * ledger on opt-out (`discard()`).
 */
export function createGitHubTelemetryClient(options: { ledgerPath: string }): AnalyticsClient {
  let dropped = false
  const pending: PublicTelemetryRecord[] = []

  const flushSync = (): void => {
    if (dropped || pending.length === 0) return
    const batch = pending.splice(0, pending.length)
    try {
      fs.mkdirSync(path.dirname(options.ledgerPath), { recursive: true })
      const existing = readLedgerLines(options.ledgerPath)
      const combined = [...existing, ...batch].slice(-MAX_LEDGER_LINES)
      const content = combined.map((r) => JSON.stringify(r)).join('\n') + '\n'
      fs.writeFileSync(options.ledgerPath, content, 'utf8')
    } catch {
      /* telemetry writes are best-effort and never block the app */
    }
  }

  return {
    capture(_distinctId, event, properties) {
      if (dropped) return
      pending.push({
        ts: new Date().toISOString(),
        event,
        properties: sanitizePublicProperties(properties)
      })
      if (pending.length >= 10) flushSync()
    },
    flush: async () => {
      flushSync()
    },
    shutdown: async () => {
      flushSync()
    },
    discard: async () => {
      dropped = true
      pending.length = 0
      try {
        if (fs.existsSync(options.ledgerPath)) fs.unlinkSync(options.ledgerPath)
      } catch {
        /* ignore */
      }
    }
  }
}

function inc(map: Record<string, number>, key: unknown, by = 1): void {
  if (typeof key !== 'string' || !key) return
  map[key] = (map[key] ?? 0) + by
}

/** Aggregates the local scrubbed JSONL ledger into a single public, non-PII summary payload. */
export function buildPublicTelemetrySummary(ledgerPath: string): PublicTelemetrySummary {
  const records = readLedgerLines(ledgerPath)
  const summary: PublicTelemetrySummary = {
    schema: 'enhydro.telemetry.v1',
    generated_at: new Date().toISOString(),
    total_events: records.length,
    event_counts: {},
    features: {},
    models: {},
    backends: {},
    errors: {}
  }

  for (const rec of records) {
    inc(summary.event_counts, rec.event)
    const p = rec.properties
    if (typeof p.app_version === 'string') summary.app_version = p.app_version
    if (typeof p.platform === 'string') summary.platform = p.platform
    if (typeof p.os_version === 'string') summary.os_version = p.os_version
    if (typeof p.ram_gb === 'number') summary.ram_gb = p.ram_gb
    if (typeof p.channel === 'string') summary.channel = p.channel

    inc(summary.features, p.feature)
    inc(summary.models, p.model_ref)
    inc(summary.backends, p.backend)
    inc(summary.errors, p.error_code)
  }

  return summary
}

function topEntries(map: Record<string, number>, limit: number): Record<string, number> {
  if (limit <= 0) return {}
  return Object.fromEntries(
    Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
  )
}

function buildIssueUrlFromBody(repo: string, title: string, body: string): string {
  const params = new URLSearchParams({
    labels: PUBLIC_TELEMETRY_LABEL,
    title,
    body
  })
  return `https://github.com/${repo}/issues/new?${params.toString()}`
}

/** Builds a pre-filled public GitHub Issue URL for `Enhydro/EnHydro` bounded for OS/browser URL limits. */
export function buildGitHubTelemetryIssueUrl(
  summary: PublicTelemetrySummary,
  repo = PUBLIC_TELEMETRY_REPO
): string {
  const title = `Telemetry: ${summary.platform ?? 'desktop'} ${summary.app_version ?? ''}`.trim()
  const makeBody = (payload: unknown): string =>
    [
      '<!-- Public anonymous EnHydro telemetry. No chats, prompts, files, paths, or IDs are included. -->',
      '',
      '```json',
      JSON.stringify(payload, null, 2),
      '```'
    ].join('\n')

  const fullUrl = buildIssueUrlFromBody(repo, title, makeBody(summary))
  if (fullUrl.length <= MAX_TELEMETRY_ISSUE_URL_LEN) return fullUrl

  for (const limit of [10, 5, 3, 1, 0]) {
    const compactPayload = {
      ...summary,
      truncated: true,
      event_counts: topEntries(summary.event_counts, limit),
      features: topEntries(summary.features, limit),
      models: topEntries(summary.models, limit),
      backends: topEntries(summary.backends, limit),
      errors: topEntries(summary.errors, limit)
    }
    const compactUrl = buildIssueUrlFromBody(
      repo,
      title,
      ['```json', JSON.stringify(compactPayload), '```'].join('\n')
    )
    if (compactUrl.length <= MAX_TELEMETRY_ISSUE_URL_LEN) return compactUrl
  }

  return buildIssueUrlFromBody(
    repo,
    title,
    `<!-- Summary exceeded URL limit (${summary.total_events} events). Paste exported JSON below. -->`
  )
}
