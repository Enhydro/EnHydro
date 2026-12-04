import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import {
  Brain,
  Camera,
  ClipboardText,
  Command,
  Cpu,
  EyeSlash,
  Microphone,
  Sliders,
  Sparkle,
  X
} from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import type { StudioTab } from './ProStudioPanel'

type ProfileId = 'precise' | 'balanced' | 'creative' | 'deep'
type ScopeMode = 'global' | 'chat-only' | 'off'

interface GpuInfo {
  gpus?: Array<{ name?: string; memoryMB?: number }>
  totalMemoryMB?: number
}

export function ProPowerToolbar({
  conversationId,
  onOpenStudioTab
}: {
  conversationId?: string
  onOpenStudioTab?: (tab: StudioTab) => void
}): React.JSX.Element {
  const [profile, setProfile] = useState<ProfileId>('balanced')
  const [reasoningDepth, setReasoningDepth] = useState<'off' | 'quick' | 'deep'>('quick')
  const [incognito, setIncognito] = useState(false)
  const [personalityScope, setPersonalityScope] = useState<ScopeMode>('global')
  const [gpuSummary, setGpuSummary] = useState<string>('Local GPU')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const apply = useCallback(([intel, inc, pers, gpu]: unknown[]): void => {
    if (intel && typeof intel === 'object') {
      const i = intel as { profile?: ProfileId; reasoningDepth?: 'off' | 'quick' | 'deep' }
      if (i.profile) setProfile(i.profile)
      if (i.reasoningDepth) setReasoningDepth(i.reasoningDepth)
    }
    if (inc && typeof inc === 'object' && 'enabled' in inc) {
      setIncognito(Boolean((inc as { enabled: boolean }).enabled))
    }
    if (pers && typeof pers === 'object' && 'scope' in pers) {
      setPersonalityScope((pers as { scope: ScopeMode }).scope)
    }
    if (gpu && typeof gpu === 'object') {
      const g = gpu as GpuInfo
      const cards = g.gpus ?? []
      if (cards.length > 0) {
        const gb = (
          (g.totalMemoryMB ?? cards.reduce((s, c) => s + (c.memoryMB ?? 0), 0)) / 1024
        ).toFixed(1)
        setGpuSummary(`${cards.length} GPU${cards.length > 1 ? 's' : ''} · ${gb} GB VRAM`)
      }
    }
  }, [])

  useEffect(() => {
    let current = true
    void Promise.all([
      window.api.proInvoke?.('pro:intelligence:get').catch(() => null),
      window.api.proInvoke?.('pro:chat:incognito:get').catch(() => null),
      window.api.proInvoke?.('pro:personality:get', conversationId).catch(() => null),
      availableDesktopApi()
        .gpuInfo?.()
        .catch(() => null)
    ]).then((results) => {
      if (current) apply(results)
    })
    return () => {
      current = false
    }
  }, [conversationId, apply])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-xs">
        {/* Dual-GPU & Runtime Telemetry Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-label="GPU telemetry"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300"
          >
            <Cpu className="h-3.5 w-3.5" />
            {gpuSummary}
          </span>

          {/* Intelligence / Creativity Dial */}
          <div
            role="radiogroup"
            aria-label="Intelligence profile"
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-950 p-0.5"
          >
            {(['precise', 'balanced', 'creative', 'deep'] as const).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={profile === p}
                onClick={async () => {
                  setProfile(p)
                  await window.api.proInvoke?.('pro:intelligence:set', { profile: p })
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] capitalize transition-colors ${
                  profile === p
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Reasoning Depth */}
          <select
            aria-label="Reasoning depth"
            value={reasoningDepth}
            onChange={async (e) => {
              const depth = e.target.value as 'off' | 'quick' | 'deep'
              setReasoningDepth(depth)
              await window.api.proInvoke?.('pro:intelligence:set', { reasoningDepth: depth })
            }}
            className="rounded-lg border border-neutral-800 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-300"
          >
            <option value="off">Reasoning: Off</option>
            <option value="quick">Reasoning: Quick</option>
            <option value="deep">Reasoning: Deep</option>
          </select>

          {/* Adaptive Personality Scope */}
          <select
            aria-label="Adaptive personality scope"
            value={personalityScope}
            onChange={async (e) => {
              const mode = e.target.value as ScopeMode
              setPersonalityScope(mode)
              await window.api.proInvoke?.('pro:personality:set-scope', {
                conversationId,
                mode
              })
            }}
            className="rounded-lg border border-neutral-800 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-300"
          >
            <option value="global">Learned preferences: Global</option>
            <option value="chat-only" disabled={!conversationId}>
              Learned preferences: This chat
            </option>
            <option value="off">Learned preferences: Off</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={incognito ? 'default' : 'ghost'}
            aria-pressed={incognito}
            onClick={async () => {
              const next = !incognito
              setIncognito(next)
              await window.api.proInvoke?.('pro:chat:incognito:set', next)
            }}
          >
            <EyeSlash className="h-3.5 w-3.5" />
            {incognito ? 'Incognito On' : 'Incognito'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPaletteOpen((v) => !v)}>
            <Command className="h-3.5 w-3.5" />
            Quick actions
          </Button>
        </div>
      </div>

      {statusMsg ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300"
        >
          {statusMsg}
        </div>
      ) : null}

      {paletteOpen ? (
        <div
          role="dialog"
          aria-label="Pro quick actions"
          className="rounded-xl border border-neutral-700 bg-neutral-900 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-100">Pro Command Palette</span>
            <Button size="sm" variant="ghost" onClick={() => setPaletteOpen(false)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await window.api.proInvoke?.('capture:resume')
                setStatusMsg('Capture resumed locally.')
                setPaletteOpen(false)
              }}
            >
              <Camera className="h-3.5 w-3.5" />
              Resume capture
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void window.api.proInvoke?.('clipboard:popup:open')
                setPaletteOpen(false)
              }}
            >
              <ClipboardText className="h-3.5 w-3.5" />
              Quick clipboard
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                const res = (await window.api.proInvoke?.('pro:briefing:generate', true)) as {
                  summary?: string
                } | null
                setStatusMsg(res?.summary ?? 'Morning briefing generated.')
                setPaletteOpen(false)
              }}
            >
              <Sparkle className="h-3.5 w-3.5" />
              Morning briefing
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onOpenStudioTab?.('coding')
                setPaletteOpen(false)
              }}
            >
              <Sliders className="h-3.5 w-3.5" />
              Coding mode
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onOpenStudioTab?.('research')
                setPaletteOpen(false)
              }}
            >
              <Brain className="h-3.5 w-3.5" />
              Deep research
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('og:navigate', { detail: 'voice' }))
                setPaletteOpen(false)
              }}
            >
              <Microphone className="h-3.5 w-3.5" />
              Dictation
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('og:navigate', { detail: 'vault' }))
                setPaletteOpen(false)
              }}
            >
              Vault
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('og:navigate', { detail: 'notes' }))
                setPaletteOpen(false)
              }}
            >
              Notes
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
