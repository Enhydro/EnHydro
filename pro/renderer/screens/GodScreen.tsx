import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRightIcon,
  BriefcaseIcon,
  CompassIcon,
  GearIcon,
  HeartIcon,
  HeartbeatIcon,
  PaletteIcon,
  SlidersIcon,
  WalletIcon,
  WrenchIcon,
  XIcon
} from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@renderer/components/ui/dialog'
import { MemoryChat } from '@renderer/components/MemoryChat'
import type { GodChatRequest, MemoryChatProps } from '@renderer/components/MemoryChat/interfaces'
import { GOD_PERSONALITIES, isGodPersonalityId } from '../../shared/god-personalities'
import { resolveGodSettings, type GodSettings } from '../../shared/god-settings'
import { godByName } from '../../shared/gods'
import { GodPicker } from './GodPicker'
import { GodModeSelect } from './GodModeSelect'
import { ProPowerToolbar } from '../components/ProPowerToolbar'
import { ProStudioPanel, type StudioTab } from '../components/ProStudioPanel'
import { GodSettingsDialog } from './GodSettingsDialog'
import { invokeGod } from './god-api'
import './god-screen.css'

const PERSONALITY_IDS = Object.keys(GOD_PERSONALITIES).filter(isGodPersonalityId)
const ICONS = {
  general: CompassIcon,
  work: BriefcaseIcon,
  relationships: HeartIcon,
  wellbeing: HeartbeatIcon,
  money: WalletIcon,
  creativity: PaletteIcon
}
const PERSONALITY_OPTIONS = PERSONALITY_IDS.map((id) => ({
  value: id,
  label: GOD_PERSONALITIES[id].label,
  description: GOD_PERSONALITIES[id].description,
  icon: ICONS[id]
}))

export function GodScreenSlot({ chat }: { readonly chat?: MemoryChatProps }): React.JSX.Element {
  const [settings, setSettings] = useState<GodSettings | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [studioTab, setStudioTab] = useState<StudioTab>('canvas')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [voiceMode, setVoiceMode] = useState(false)
  const [request, setRequest] = useState<GodChatRequest>({ count: 0 })
  const writeInProgress = useRef(false)

  const load = useCallback(async (): Promise<void> => {
    setLoadError(false)
    try {
      const result = await invokeGod<Partial<GodSettings> | null | undefined>('god:settings:get')
      if (!result || typeof result !== 'object') throw new Error()
      setSettings(resolveGodSettings(result))
    } catch {
      setLoadError(true)
      setSettings((current) => current ?? resolveGodSettings({ useMemory: false }))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function updateSettings(channel: string, args: unknown[]): Promise<boolean> {
    if (writeInProgress.current) return false
    writeInProgress.current = true
    setSaving(true)
    setSaveError('')
    try {
      const result = await invokeGod<Partial<GodSettings> | null | undefined>(channel, ...args)
      if (!result || typeof result !== 'object') throw new Error()
      setSettings(resolveGodSettings(result))
      setLoadError(false)
      return true
    } catch {
      setSaveError('Could not save your Assistant Mode settings. Try again.')
      return false
    } finally {
      writeInProgress.current = false
      setSaving(false)
    }
  }

  const personalityId = settings?.personality ?? 'general'
  const personality = GOD_PERSONALITIES[personalityId]
  const PersonalityIcon = ICONS[personalityId]
  const companion = settings?.name || 'Ares'
  const godVoice = godByName(companion)?.voice ?? ''
  const updateChoice = (
    patch: Partial<Pick<GodSettings, 'name' | 'personality' | 'useMemory'>>
  ): void => {
    void updateSettings('god:settings:set', [patch])
  }

  return (
    <PageShell
      fill
      title="Assistant Mode"
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setStudioOpen(true)}>
            <WrenchIcon size={16} /> Studio
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!settings}
            onClick={() => setSettingsOpen(true)}
          >
            <GearIcon size={16} /> Assistant Mode settings
          </Button>
        </>
      }
    >
      {!settings ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading God Mode…
        </p>
      ) : (
        <>
          <div className="god-control-row" role="group" aria-label="Assistant Mode options">
            <GodPicker
              companion={companion}
              disabled={saving}
              onPick={(name) => updateChoice({ name })}
            />
            <GodModeSelect
              label="Personality"
              current={personality.label}
              currentIcon={PersonalityIcon}
              options={PERSONALITY_OPTIONS}
              value={personalityId}
              disabled={saving}
              onPick={(id) => updateChoice({ personality: id })}
            />
            <Button
              size="sm"
              variant="ghost"
              className="god-memory-control"
              aria-pressed={settings.useMemory}
              disabled={saving}
              aria-label="Use saved memory in God Mode"
              onClick={() => updateChoice({ useMemory: !settings.useMemory })}
            >
              <SlidersIcon size={15} aria-hidden="true" />{' '}
              {settings.useMemory ? 'Memory on' : 'Memory off'}
            </Button>
          </div>
          {loadError && (
            <div role="alert" className="mb-3 flex shrink-0 flex-wrap items-center gap-2 text-sm">
              Saved settings could not load. God Mode is available with temporary settings.
              <Button size="sm" variant="outline" onClick={() => void load()}>
                Retry settings
              </Button>
            </div>
          )}
          {!settingsOpen && saveError && (
            <p role="alert" className="mb-3 shrink-0 text-sm text-foreground">
              {saveError}
            </p>
          )}

          {chat && (
            <div className="god-chat-frame flex min-h-0 flex-1 flex-col overflow-hidden">
              <MemoryChat
                {...chat}
                onActiveConversationChange={setConversationId}
                god={{
                  name: `${companion} · ${personality.label}`,
                  description: personality.description,
                  context: () => '',
                  rules: () => [
                    `You are ${companion}, the God Mode companion, using the ${personality.label} personality. ${personality.guidance}`,
                    godVoice,
                    settings.personalityNotes[personalityId] ?? '',
                    ...settings.rules
                  ],
                  useAllTools: false,
                  useMemory: settings.useMemory,
                  voiceMode,
                  onVoiceModeChange: setVoiceMode,
                  request,
                  welcome: (ask) => (
                    <div className="mx-auto grid w-full max-w-xl gap-4 p-5 sm:p-7">
                      <div>
                        <h3 className="flex items-center justify-center gap-2 text-xl font-semibold tracking-tight text-foreground">
                          <PersonalityIcon
                            size={23}
                            weight="duotone"
                            className="god-choice-symbol"
                            aria-hidden="true"
                          />
                          {personality.label}
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                          {personality.description}
                        </p>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {personality.starters.map((prompt) => (
                          <Button
                            key={prompt}
                            variant="ghost"
                            disabled={saving}
                            className="h-auto min-h-11 justify-between gap-2 whitespace-normal px-3 py-2 text-left"
                            onClick={() => ask(prompt)}
                          >
                            <span>{prompt}</span>
                            <ArrowUpRightIcon size={15} className="shrink-0" />
                          </Button>
                        ))}
                      </div>
                    </div>
                  )
                }}
              />
            </div>
          )}

          <GodSettingsDialog
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            settings={settings}
            saving={saving}
            saveError={saveError}
            onSave={(name, notes) =>
              updateSettings('god:settings:customize', [personalityId, { name, notes }])
            }
            onSaveSettings={(patch) => updateSettings('god:settings:set', [patch])}
            onRun={(ask) => {
              setSettingsOpen(false)
              setRequest((previous) => ({ count: previous.count + 1, ask }))
            }}
          />
        </>
      )}
      <Dialog open={studioOpen} onOpenChange={setStudioOpen}>
        <DialogContent
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 'min(94vw, 70rem)',
            maxWidth: '70rem',
            height: 'min(88dvh, 52rem)',
            maxHeight: '88dvh',
            padding: 0
          }}
          className="god-dialog god-studio-dialog overflow-hidden rounded-2xl border border-neutral-800/90 bg-neutral-950/95 shadow-2xl backdrop-blur-xl"
          aria-label="God Mode Studio"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 bg-neutral-900/60 px-5 py-3.5 pr-12">
            <DialogHeader className="space-y-0.5 text-left">
              <div className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                <DialogTitle className="text-base font-semibold tracking-tight text-neutral-100">
                  God Mode Studio
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-neutral-400">
                Coding workspace, split canvas, and local deep research.
              </DialogDescription>
            </DialogHeader>
            <ProPowerToolbar conversationId={conversationId ?? undefined} />
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute right-3.5 top-3.5"
                aria-label="Close Studio"
              >
                <XIcon size={16} />
              </Button>
            </DialogClose>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <ProStudioPanel activeTab={studioTab} onTabChange={setStudioTab} />
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  )
}

export function GodRootSlot(): null {
  return null
}

export function GodBadgeSlot(): null {
  return null
}
