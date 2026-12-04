import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Briefcase,
  Check,
  Compass,
  Gear,
  Heart,
  Heartbeat,
  Palette,
  Sliders,
  Wallet,
  Wrench,
  X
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
import { ProPowerToolbar } from '../components/ProPowerToolbar'
import { ProStudioPanel, type StudioTab } from '../components/ProStudioPanel'
import { GodSettingsDialog } from './GodSettingsDialog'
import { invokeGod } from './god-api'
import './god-screen.css'

const PERSONALITY_IDS = Object.keys(GOD_PERSONALITIES).filter(isGodPersonalityId)
const ICONS = {
  general: Compass,
  work: Briefcase,
  relationships: Heart,
  wellbeing: Heartbeat,
  money: Wallet,
  creativity: Palette
}

export function GodScreenSlot({ chat }: { chat?: MemoryChatProps }): React.JSX.Element {
  const [settings, setSettings] = useState<GodSettings | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const [studioTab, setStudioTab] = useState<StudioTab>('coding')
  const [conversationId, setConversationId] = useState<string | null>(null)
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
      setSaveError('Could not save your God Mode settings. Try again.')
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
  const showStudio = (tab: StudioTab): void => {
    setStudioTab(tab)
    setStudioOpen(true)
  }

  return (
    <PageShell
      fill
      title="God Mode"
      description={`Choose how ${companion} helps with different parts of your life.`}
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setStudioOpen(true)}>
            <Wrench size={16} /> Studio
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!settings}
            onClick={() => setSettingsOpen(true)}
          >
            <Gear size={16} /> God Mode settings
          </Button>
        </>
      }
    >
      {!settings ? (
        <div className="god-personality-panel p-4 text-sm text-foreground" aria-busy="true">
          <span role="status">Loading God Mode…</span>
        </div>
      ) : (
        <>
          <section
            className="god-personality-panel mb-3 shrink-0"
            aria-labelledby="god-personalities"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3">
              <h2 id="god-personalities" className="text-sm font-semibold text-foreground">
                Personalities
              </h2>
              <Button
                size="sm"
                variant="outline"
                aria-pressed={settings.useMemory}
                disabled={saving}
                aria-label="Use saved memory in God Mode"
                onClick={() =>
                  void updateSettings('god:settings:set', [{ useMemory: !settings.useMemory }])
                }
              >
                <Sliders size={15} /> {settings.useMemory ? 'Memory on' : 'Memory off'}
              </Button>
            </div>
            <div className="god-personality-grid p-3.5" aria-label="Choose a personality">
              {PERSONALITY_IDS.map((id) => {
                const item = GOD_PERSONALITIES[id]
                const Icon = ICONS[id]
                return (
                  <button
                    type="button"
                    key={id}
                    className="god-personality-button"
                    aria-pressed={id === personalityId}
                    disabled={saving}
                    onClick={() => void updateSettings('god:settings:set', [{ personality: id }])}
                  >
                    <Icon size={19} weight={id === personalityId ? 'fill' : 'regular'} />
                    <span>{item.label}</span>
                    {id === personalityId && <Check size={14} aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
            {loadError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3 text-sm"
              >
                Saved settings could not load. God Mode is available with temporary settings.
                <Button size="sm" variant="outline" onClick={() => void load()}>
                  Retry settings
                </Button>
              </div>
            )}
            {!settingsOpen && saveError && (
              <p role="alert" className="px-3.5 pb-3 text-sm text-foreground">
                {saveError}
              </p>
            )}
          </section>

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
                    settings.personalityNotes[personalityId] ?? '',
                    ...settings.rules
                  ],
                  useAllTools: false,
                  useMemory: settings.useMemory,
                  voiceMode: false,
                  request,
                  welcome: (ask) => (
                    <div className="god-welcome mx-auto grid w-full max-w-xl gap-4 p-5 sm:p-7">
                      <span className="god-personality-icon">
                        <PersonalityIcon size={23} weight="duotone" />
                      </span>
                      <div>
                        <h3 className="text-xl font-semibold tracking-tight text-foreground">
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
                            variant="outline"
                            disabled={saving}
                            className="h-auto min-h-11 justify-between gap-2 whitespace-normal px-3 py-2 text-left"
                            onClick={() => ask(prompt)}
                          >
                            <span>{prompt}</span>
                            <ArrowUpRight size={15} className="shrink-0" />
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
            onRun={(ask) => {
              setSettingsOpen(false)
              setRequest((previous) => ({ count: previous.count + 1, ask }))
            }}
          />
        </>
      )}
      <Dialog open={studioOpen} onOpenChange={setStudioOpen}>
        <DialogContent className="god-dialog god-studio-dialog" aria-label="God Mode Studio">
          <DialogHeader>
            <DialogTitle>God Mode Studio</DialogTitle>
            <DialogDescription>Coding, research, and local model tools.</DialogDescription>
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute right-4 top-4"
                aria-label="Close Studio"
              >
                <X size={16} />
              </Button>
            </DialogClose>
          </DialogHeader>
          <ProPowerToolbar
            conversationId={conversationId ?? undefined}
            onOpenStudioTab={showStudio}
          />
          <ProStudioPanel activeTab={studioTab} onTabChange={setStudioTab} />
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

export function AppRootSlot(): null {
  return null
}
