// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { AnalyticsPanel } from '../AnalyticsPanel'

describe('<AnalyticsPanel/> public GitHub telemetry', () => {
  const exportPublicTelemetry = vi.fn()
  const submitGitHubTelemetry = vi.fn()

  beforeEach(() => {
    exportPublicTelemetry.mockReset().mockResolvedValue({
      summaryJson: JSON.stringify(
        {
          schema: 'enhydro.telemetry.v1',
          total_events: 3,
          features: { chat: 2, vault: 1 }
        },
        null,
        2
      ),
      eventCount: 3,
      ledgerPath: 'telemetry-public.jsonl',
      issueUrl: 'https://github.com/Enhydro/EnHydro/issues/new?labels=telemetry'
    })
    submitGitHubTelemetry.mockReset().mockResolvedValue(true)

    ;(window as unknown as { api: unknown }).api = {
      analytics: {
        consent: { usage: false, crashes: false, asked: false, lastPromptAt: null },
        setConsent: vi.fn(),
        onConsentChanged: () => () => {},
        exportPublicTelemetry,
        submitGitHubTelemetry,
        readLog: vi.fn(),
        emailLog: vi.fn(),
        revealLog: vi.fn()
      }
    }
  })

  it('previews scrubbed public telemetry JSON and opens GitHub submission on click', async () => {
    render(<AnalyticsPanel />)
    fireEvent.click(screen.getByRole('button', { name: /Public GitHub telemetry/i }))

    await waitFor(() => {
      expect(screen.getByText(/Public telemetry preview \(3 scrubbed events/i)).toBeTruthy()
    })
    expect(screen.getByText(/"schema": "enhydro\.telemetry\.v1"/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Submit to GitHub/i }))
    expect(submitGitHubTelemetry).toHaveBeenCalledTimes(1)
  })
})
