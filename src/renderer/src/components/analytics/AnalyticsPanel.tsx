import { useState } from 'react'
import { Bug, GithubLogo, ListChecks } from '@phosphor-icons/react'
import { Switch } from '@offgrid/operator-ui/operator/animate/switch'
import { SettingRow } from '@offgrid/operator-ui/operator/presence'
import { Section } from '@offgrid/operator-ui/operator/experience'
import { Button } from '../ui/button'
import { useAnalyticsConsent } from './use-analytics-consent'
import { WhatWeShareDialog } from './WhatWeShareDialog'
import { ReportProblemDialog } from './ReportProblemDialog'

/**
 * Settings > Analytics: the two consent toggles for this computer, what each one shares, and
 * "Report a problem". Both toggles are off until you turn them on, and turning both off resets
 * the anonymous ID.
 */
export function AnalyticsPanel(): React.ReactElement {
  const [consent, setConsent] = useAnalyticsConsent()
  const [busy, setBusy] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [telemetryPreview, setTelemetryPreview] = useState<{
    summaryJson: string
    eventCount: number
  } | null>(null)

  const loadTelemetryPreview = async (): Promise<void> => {
    if (telemetryPreview) {
      setTelemetryPreview(null)
      return
    }
    try {
      const res = await window.api.analytics.exportPublicTelemetry()
      setTelemetryPreview({ summaryJson: res.summaryJson, eventCount: res.eventCount })
    } catch {
      /* ignore */
    }
  }

  const change = async (patch: { usage?: boolean; crashes?: boolean }): Promise<void> => {
    const previous = consent
    setConsent({ ...consent, ...patch })
    setBusy(true)
    try {
      setConsent(await window.api.analytics.setConsent(patch))
    } catch {
      setConsent(previous)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section label="On this computer" className="font-mono">
      <div className="grid gap-x-6 sm:grid-cols-2">
        <SettingRow
          title="Anonymous stats"
          description="How many times each feature is used, and how fast models run. Never your prompts, replies or files."
          className="pt-0"
          toggle={
            <Switch
              aria-label="Anonymous stats"
              checked={consent.usage}
              disabled={busy}
              onCheckedChange={(checked) => void change({ usage: checked === true })}
            />
          }
        />
        <SettingRow
          title="Crash reports"
          description="What broke and where in our code. File paths and typed text are removed."
          className="pt-0"
          toggle={
            <Switch
              aria-label="Crash reports"
              checked={consent.crashes}
              disabled={busy}
              onCheckedChange={(checked) => void change({ crashes: checked === true })}
            />
          }
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setSharing(true)}>
          <ListChecks className="h-3.5 w-3.5" />
          What we share
        </Button>
        <Button size="sm" variant="outline" onClick={() => setReporting(true)}>
          <Bug className="h-3.5 w-3.5" />
          Report a problem
        </Button>
        <Button size="sm" variant="outline" onClick={() => void loadTelemetryPreview()}>
          <GithubLogo className="h-3.5 w-3.5" />
          {telemetryPreview ? 'Hide public telemetry' : 'Public GitHub telemetry'}
        </Button>
        <span className="text-meta text-muted-foreground">
          Your chats and files never leave your computer.
        </span>
      </div>
      {telemetryPreview ? (
        <div className="mt-3 rounded-lg border border-border bg-card p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-meta text-muted-foreground">
              Public telemetry preview ({telemetryPreview.eventCount} scrubbed events — no chats, prompts, or file paths)
            </span>
            <Button
              size="sm"
              variant="default"
              onClick={() => void window.api.analytics.submitGitHubTelemetry()}
            >
              <GithubLogo className="h-3.5 w-3.5" />
              Submit to GitHub
            </Button>
          </div>
          <pre className="max-h-48 overflow-auto rounded border border-border bg-background p-2 text-[11px] leading-relaxed text-foreground">
            {telemetryPreview.summaryJson}
          </pre>
        </div>
      ) : null}
      <WhatWeShareDialog open={sharing} onOpenChange={setSharing} />
      {reporting ? <ReportProblemDialog open onOpenChange={setReporting} /> : null}
    </Section>
  )
}
