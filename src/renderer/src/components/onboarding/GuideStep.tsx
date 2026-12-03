/**
 * Onboarding's third step: how the picks work. It is the guide itself, filtered to the picks, so
 * the pictures, steps and Ask box are the ones the app shows later. Under a Pro feature: the
 * price, Get Pro and Enter license key. Under Integrations: the connections, inline.
 */
import { t } from '@offgrid/i18n'
import { useState, type JSX } from 'react'
import { guideTopicsFor } from '@offgrid/features'
import { CpuIcon, GlobeIcon } from '@phosphor-icons/react'
import { PageHeader } from '@offgrid/operator-ui/operator/experience'
import { Checkbox } from '@offgrid/operator-ui/operator/coss/checkbox'
import { deviceNoun } from '@renderer/lib/device'
import { OFF_GRID_WEBSITE_URL, openExternal } from '@renderer/constants/links'
import { withUtm } from '@offgrid/core/shared/utm'
import type { ViewMode } from '@renderer/lib/view-modes'
import { FeatureGuide } from '../FeatureGuide'
import { QuickConnections } from '../QuickConnections'
import { LicenseActivation } from '../pro/UpgradeScreen'
import { WhatWeShareDialog } from '../analytics/WhatWeShareDialog'
import { Button } from '../ui/button'
import type { GuideTopic } from '../guide/guideKnowledge'
import type { Picks } from './picks'
import { useProActive } from './useProActive'

/** The guide topic that holds the connections. */
const CONNECTIONS_TOPIC = 'connectors'

function ProOffer(): JSX.Element {
  const [keyOpen, setKeyOpen] = useState(false)
  return (
    <div
      className="grid gap-3 rounded-xl border border-border bg-card/60 p-4"
      data-testid="onboarding-pro-offer"
    >
      <p className="text-sm text-foreground">
        Pro: $119 once or $7.99 a month. One license covers up to 5 devices.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => openExternal(withUtm(OFF_GRID_WEBSITE_URL, 'onboarding-guide'))}
        >
          Get Pro
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-expanded={keyOpen}
          onClick={() => setKeyOpen((v) => !v)}
        >
          Enter license key
        </Button>
      </div>
      {keyOpen ? <LicenseActivation /> : null}
    </div>
  )
}

export function GuideStep({
  picks,
  shareAnalytics,
  onShareAnalytics,
  onConnectionBusy,
  onOpen
}: Readonly<{
  picks: Picks
  shareAnalytics: boolean
  onShareAnalytics: (on: boolean) => void
  onConnectionBusy: (busy: boolean) => void
  /** A way into a feature ("Open Scribe"): finish setup, then land there. */
  onOpen: (view: ViewMode) => void
}>): JSX.Element {
  const [sharingOpen, setSharingOpen] = useState(false)
  const hasPro = useProActive()
  const ids = guideTopicsFor(picks.parts.length ? picks.parts : ['chat'], 'desktop')
  const footer = (topic: GuideTopic): JSX.Element | null => {
    if (topic.id === CONNECTIONS_TOPIC) {
      return (
        <div className="grid gap-2">
          <QuickConnections onBusyChange={onConnectionBusy} />
          <p className="text-xs text-muted-foreground">
            Optional. You can add or change connections in Connectors later.
          </p>
        </div>
      )
    }
    // A Pro feature shows how to get Pro until a license is active.
    const offer = topic.pro && !hasPro ? <ProOffer /> : null
    if (!topic.notHere) return offer
    return (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground" data-testid="onboarding-not-here">
          {t(
            'Coming to this {0} soon. EnHydro also runs across your other desktop computers.',
            deviceNoun()
          )}
        </p>
        {offer}
      </div>
    )
  }
  const navFooter = (
    <>
      <div className="grid gap-1.5 text-xs text-muted-foreground" data-testid="onboarding-where">
        <p className="flex items-start gap-2 text-foreground">
          <CpuIcon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t("Models run in your {0}'s memory.", deviceNoun())}
        </p>
        <p className="flex items-start gap-2">
          <GlobeIcon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />A model server you
          add gets prompts only while you select it. Sync never copies its API keys to your phone.
        </p>
      </div>
      <div className="flex items-start gap-2.5 border-t border-border pt-4">
        <Checkbox
          id="onboarding-share-analytics"
          checked={shareAnalytics}
          onCheckedChange={(checked) => onShareAnalytics(checked === true)}
          className="mt-0.5 inline-grid size-4 shrink-0 place-items-center rounded border border-muted-foreground/70 bg-background text-[10px] text-primary data-[checked]:border-primary"
        />
        <div className="min-w-0">
          <label
            htmlFor="onboarding-share-analytics"
            className="cursor-pointer text-xs text-foreground"
          >
            Share anonymous stats and crash reports
          </label>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('Helps us fix what breaks. Your chats never leave this {0}.', deviceNoun())}{' '}
            <button
              type="button"
              onClick={() => setSharingOpen(true)}
              className="text-foreground underline underline-offset-2"
            >
              What we share
            </button>
          </p>
        </div>
      </div>
    </>
  )
  return (
    <div className="flex h-full w-full flex-col gap-5">
      <PageHeader title="How it works" className="onboarding-step-heading shrink-0" />
      <FeatureGuide isPro={hasPro} onOpen={onOpen} picks={{ ids, footer, navFooter }} />
      <WhatWeShareDialog open={sharingOpen} onOpenChange={setSharingOpen} />
    </div>
  )
}
