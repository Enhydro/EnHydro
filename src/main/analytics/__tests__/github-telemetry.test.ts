import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildGitHubTelemetryIssueUrl,
  buildPublicTelemetrySummary,
  createGitHubTelemetryClient,
  MAX_TELEMETRY_ISSUE_URL_LEN,
  sanitizePublicProperties
} from '../github-telemetry'

describe('public GitHub telemetry', () => {
  it('strips private keys and scrubs paths/emails/quotes from properties', () => {
    const clean = sanitizePublicProperties({
      platform: 'windows',
      app_version: '0.0.62',
      feature: 'chat',
      prompt: 'my secret chat message',
      messages: 'should never appear',
      file: 'C:\\Users\\Makin\\secret.pdf',
      email: 'me@example.com',
      error_message: 'Failed opening C:\\Users\\Makin\\notes\\private.md for "hello world"'
    })

    expect(clean.platform).toBe('windows')
    expect(clean.feature).toBe('chat')
    expect(clean.prompt).toBeUndefined()
    expect(clean.messages).toBeUndefined()
    expect(clean.file).toBeUndefined()
    expect(clean.email).toBeUndefined()
    expect(String(clean.error_message)).not.toContain('Makin')
    expect(String(clean.error_message)).not.toContain('private.md')
    expect(String(clean.error_message)).not.toContain('hello world')
  })

  it('writes scrubbed events to JSONL without distinctId, aggregates them, and deletes on discard', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'enhydro-gh-telemetry-'))
    const ledgerPath = path.join(dir, 'telemetry-public.jsonl')

    try {
      const client = createGitHubTelemetryClient({ ledgerPath })
      client.capture('secret-install-id', 'feature_used', {
        platform: 'windows',
        app_version: '0.0.62',
        ram_gb: 32,
        feature: 'vault',
        backend: 'cuda',
        model_ref: 'qwen3.5:9b',
        chat: 'must be stripped'
      })
      await client.flush()

      const raw = fs.readFileSync(ledgerPath, 'utf8')
      expect(raw).not.toContain('secret-install-id')
      expect(raw).not.toContain('must be stripped')

      const summary = buildPublicTelemetrySummary(ledgerPath)
      expect(summary.schema).toBe('enhydro.telemetry.v1')
      expect(summary.total_events).toBe(1)
      expect(summary.features.vault).toBe(1)
      expect(summary.backends.cuda).toBe(1)
      expect(summary.models['qwen3.5:9b']).toBe(1)

      const url = buildGitHubTelemetryIssueUrl(summary)
      expect(url).toContain('https://github.com/Enhydro/EnHydro/issues/new')
      expect(url).toContain('labels=telemetry')

      const hugeSummary = {
        ...summary,
        features: Object.fromEntries(
          Array.from({ length: 80 }, (_, i) => [`very_long_feature_name_${i}`, i + 1])
        ),
        models: Object.fromEntries(
          Array.from({ length: 40 }, (_, i) => [`org/very-long-model-name-${i}`, i + 1])
        )
      }
      const boundedUrl = buildGitHubTelemetryIssueUrl(hugeSummary)
      expect(boundedUrl.length).toBeLessThanOrEqual(MAX_TELEMETRY_ISSUE_URL_LEN)
      expect(boundedUrl).toContain('https://github.com/Enhydro/EnHydro/issues/new')

      await client.discard()
      expect(fs.existsSync(ledgerPath)).toBe(false)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
