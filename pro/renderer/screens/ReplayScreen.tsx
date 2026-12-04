import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Gear, Pause, Play, ShieldWarning, X } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface ReplayFrame {
  id: number
  ts: number
  path: string
  app: string
  surface: string
  windowTitle: string
  caption: string
}

interface CaptureStatus {
  state:
    | 'capturing'
    | 'paused'
    | 'temporarily-paused'
    | 'permission-required'
    | 'checking-permission'
    | 'stopped'
  pauseReason: string | null
  pipeline?: { stats?: { lastCapturedAt?: string | null } | null }
  excludedApps?: string[]
}

export function ReplayScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [status, setStatus] = useState<CaptureStatus>({
    state: 'paused',
    pauseReason: 'user',
    excludedApps: []
  })
  const [frames, setFrames] = useState<ReplayFrame[]>([])
  const [index, setIndex] = useState(0)
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [excludeInput, setExcludeInput] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      const [st, defaultDay] = await Promise.all([
        window.api.proInvoke?.('capture:status').catch(() => null),
        availableDesktopApi().crmReplayDefaultDay?.().catch(() => null)
      ])
      if (st && typeof st === 'object') setStatus(st as CaptureStatus)
      const dayStart =
        typeof defaultDay === 'number'
          ? defaultDay
          : Math.floor(new Date().setHours(0, 0, 0, 0) / 1000)
      const list = await availableDesktopApi().crmReplayFrames?.(dayStart, dayStart + 86399).catch(() => [])
      const loaded = Array.isArray(list) ? (list as ReplayFrame[]) : []
      setFrames(loaded)
      if (ctx.replayTarget && loaded.length > 0) {
        let bestIdx = 0
        let bestDiff = Infinity
        loaded.forEach((f, i) => {
          const diff = Math.abs(f.ts - ctx.replayTarget!)
          if (diff < bestDiff) {
            bestDiff = diff
            bestIdx = i
          }
        })
        setIndex(bestIdx)
      } else if (loaded.length > 0) {
        setIndex(loaded.length - 1)
      } else {
        setIndex(0)
      }
    } finally {
      setLoading(false)
    }
  }, [ctx.replayTarget])

  useEffect(() => {
    void load()
    const offStatus = window.api.proOn?.('capture:status-changed', (next: unknown) => {
      if (next && typeof next === 'object') setStatus(next as CaptureStatus)
    })
    return () => offStatus?.()
  }, [load])

  const currentFrame = frames[index]

  useEffect(() => {
    let active = true
    if (!currentFrame?.path) {
      setMediaUrl(null)
      return
    }
    void availableDesktopApi()
      .getMediaUrl?.(currentFrame.path)
      .then((url: unknown) => {
        if (active) setMediaUrl(typeof url === 'string' ? url : null)
      })
      .catch(() => {
        if (active) setMediaUrl(null)
      })
    return () => {
      active = false
    }
  }, [currentFrame?.path])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (frames.length === 0) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex((i) => Math.max(0, i - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setIndex((i) => Math.min(frames.length - 1, i + 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [frames.length])

  const captureStatusLabel =
    status.state === 'capturing'
      ? 'Capturing'
      : status.state === 'temporarily-paused'
        ? 'Paused by the system'
        : status.state === 'permission-required'
          ? 'Permission required'
          : 'Paused'

  const excludedApps = status.excludedApps ?? []

  return (
    <PageShell
      title="Replay"
      description="Scrub back through your screen history, stored locally on this device."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Capture"
            className="flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900/50 px-3 py-1.5"
          >
            <span className="text-xs font-medium text-neutral-200">{captureStatusLabel}</span>
            {status.state === 'permission-required' ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => ctx.setView('settings')}
              >
                <ShieldWarning className="h-3.5 w-3.5" />
                Review permissions
              </Button>
            ) : status.state === 'capturing' ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const next = await window.api.proInvoke?.('capture:pause')
                  if (next && typeof next === 'object') setStatus(next as CaptureStatus)
                }}
              >
                <Pause className="h-3.5 w-3.5" />
                Pause capture
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={async () => {
                  const next = await window.api.proInvoke?.('capture:resume')
                  if (next && typeof next === 'object') setStatus(next as CaptureStatus)
                }}
              >
                <Play className="h-3.5 w-3.5" />
                Resume capture
              </Button>
            )}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSettingsOpen((open) => !open)}
          >
            <Gear className="h-4 w-4" />
            Capture settings
          </Button>
        </div>
      }
    >
      {settingsOpen ? (
        <section className="mb-5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-neutral-100">Excluded apps</h2>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close capture settings"
              onClick={() => setSettingsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!excludeInput.trim()) return
              const updated = await window.api.proInvoke?.(
                'capture:excluded-apps:add',
                excludeInput.trim()
              )
              if (Array.isArray(updated)) {
                setStatus((prev) => ({ ...prev, excludedApps: updated as string[] }))
              }
              setExcludeInput('')
            }}
          >
            <input
              type="text"
              aria-label="App name to exclude"
              placeholder="App name to exclude"
              value={excludeInput}
              onChange={(e) => setExcludeInput(e.target.value)}
              className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-sm text-neutral-100"
            />
            <Button type="submit" size="sm">
              Add
            </Button>
          </form>
          {excludedApps.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {excludedApps.map((appName) => (
                <li
                  key={appName}
                  className="flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs text-neutral-200"
                >
                  <span>{appName}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${appName} from excluded apps`}
                    onClick={async () => {
                      const updated = await window.api.proInvoke?.(
                        'capture:excluded-apps:remove',
                        appName
                      )
                      if (Array.isArray(updated)) {
                        setStatus((prev) => ({ ...prev, excludedApps: updated as string[] }))
                      }
                    }}
                    className="text-neutral-400 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-neutral-500">No excluded apps configured.</p>
          )}
        </section>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Loading frames…</p>
      ) : frames.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
          0 frames captured for this day. Click Resume capture to start recording locally.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-neutral-800 bg-black">
              {mediaUrl ? (
                <img
                  src={mediaUrl}
                  alt={`Captured ${currentFrame?.app ?? 'screen'}`}
                  className="max-h-[540px] w-full object-contain"
                />
              ) : (
                <div className="flex h-64 items-center justify-center text-xs text-neutral-500">
                  Loading screenshot…
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={index <= 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center gap-3 text-xs text-neutral-400">
                <span>
                  {index + 1}/{frames.length}
                </span>
                <span>{frames.length} frames</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={index >= frames.length - 1}
                onClick={() => setIndex((i) => Math.min(frames.length - 1, i + 1))}
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={index}
              onChange={(e) => setIndex(Number(e.target.value))}
              aria-label="Replay timeline"
              className="w-full accent-emerald-500"
            />
          </div>

          <aside className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
            <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Frame details
            </h2>
            {currentFrame ? (
              <div className="space-y-2 text-xs">
                <div>
                  <div className="text-neutral-500">Application</div>
                  <div className="font-medium text-neutral-100">{currentFrame.app}</div>
                </div>
                {currentFrame.windowTitle ? (
                  <div>
                    <div className="text-neutral-500">Window</div>
                    <div className="text-neutral-200">{currentFrame.windowTitle}</div>
                  </div>
                ) : null}
                <div>
                  <div className="text-neutral-500">Captured at</div>
                  <div className="text-neutral-200">
                    {new Date(currentFrame.ts * 1000).toLocaleString()}
                  </div>
                </div>
                {currentFrame.caption ? (
                  <div>
                    <div className="text-neutral-500">Caption</div>
                    <div className="text-neutral-300">{currentFrame.caption}</div>
                  </div>
                ) : null}
                <div className="pt-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await window.api.proInvoke?.('pro:img2img:prepare', {
                        imagePath: currentFrame.path,
                        prompt: `Remix screenshot from ${currentFrame.app}`,
                        strength: 0.65
                      })
                      window.dispatchEvent(
                        new CustomEvent('og:navigate', {
                          detail: {
                            view: 'memory-chat',
                            draftPrompt: `Remix this captured screenshot (${currentFrame.app}) with img2img`
                          }
                        })
                      )
                    }}
                  >
                    Remix (img2img)
                  </Button>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      )}
    </PageShell>
  )
}
