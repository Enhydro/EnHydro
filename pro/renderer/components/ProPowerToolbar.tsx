import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { Cpu, EyeSlash } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'

type ProfileId = 'precise' | 'balanced' | 'creative' | 'deep'

interface GpuInfo {
  gpus?: Array<{ name?: string; memoryMB?: number }>
  totalMemoryMB?: number
}

export function ProPowerToolbar({
  conversationId: _conversationId
}: {
  conversationId?: string
}): React.JSX.Element {
  const [profile, setProfile] = useState<ProfileId>('balanced')
  const [reasoningDepth, setReasoningDepth] = useState<'off' | 'quick' | 'deep'>('quick')
  const [incognito, setIncognito] = useState(false)
  const [gpuSummary, setGpuSummary] = useState<string>('Local GPU')

  const apply = useCallback(([intel, inc, gpu]: unknown[]): void => {
    if (intel && typeof intel === 'object') {
      const i = intel as { profile?: ProfileId; reasoningDepth?: 'off' | 'quick' | 'deep' }
      if (i.profile) setProfile(i.profile)
      if (i.reasoningDepth) setReasoningDepth(i.reasoningDepth)
    }
    if (inc && typeof inc === 'object' && 'enabled' in inc) {
      setIncognito(Boolean((inc as { enabled: boolean }).enabled))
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
      availableDesktopApi()
        .gpuInfo?.()
        .catch(() => null)
    ]).then((results) => {
      if (current) apply(results)
    })
    return () => {
      current = false
    }
  }, [apply])

  return (
    <div className="space-y-2">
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
        </div>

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
      </div>
    </div>
  )
}
