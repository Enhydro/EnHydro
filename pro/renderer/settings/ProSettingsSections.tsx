import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { Switch } from '@offgrid/operator-ui/operator/animate/switch'
import { SettingsCard } from '@renderer/components/SettingsCard'
import { Button } from '@renderer/components/ui/button'
import { ProPowerToolbar } from '../components/ProPowerToolbar'

interface CaptureStatus {
  state: string
  pauseReason: string | null
  pipeline?: { stats?: { lastCapturedAt?: string | null } | null }
}

export function FeaturesSettingsSection(): React.JSX.Element {
  return (
    <SettingsCard
      title="Vault and Scribe"
      summary="Encrypted KDBX4 password vault and on-device Scribe writing checker are active."
    >
      <p className="text-sm text-neutral-400">
        Encrypted KDBX4 password vault and on-device Scribe writing checker are active.
      </p>
    </SettingsCard>
  )
}

export function CaptureSettingsSection(): React.JSX.Element {
  const [status, setStatus] = useState<CaptureStatus>({ state: 'paused', pauseReason: 'user' })
  const [clipboardMonitoring, setClipboardMonitoring] = useState(true)
  const [watchedFolders, setWatchedFolders] = useState<
    Array<{ folder: string; indexedFiles: number }>
  >([])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (): Promise<void> => {
    const [s, clip, wf] = await Promise.all([
      window.api.proInvoke?.('capture:status').catch(() => null),
      window.api.proInvoke?.('clipboard:monitoring:get').catch(() => null),
      window.api.proInvoke?.('pro:watcher:folders:list').catch(() => [])
    ])
    if (s && typeof s === 'object') setStatus(s as CaptureStatus)
    if (clip && typeof clip === 'object' && 'enabled' in clip) {
      setClipboardMonitoring(Boolean((clip as { enabled: unknown }).enabled))
    }
    if (Array.isArray(wf)) setWatchedFolders(wf as typeof watchedFolders)
  }, [])

  useEffect(() => {
    void load()
    const offCapture = window.api.proOn?.('capture:status-changed', (next: unknown) => {
      if (next && typeof next === 'object') setStatus(next as CaptureStatus)
    })
    const offClip = window.api.proOn?.('clipboard:monitoring-changed', (next: unknown) => {
      if (next && typeof next === 'object' && 'enabled' in next) {
        setClipboardMonitoring(Boolean((next as { enabled: unknown }).enabled))
      }
    })
    return () => {
      offCapture?.()
      offClip?.()
    }
  }, [load])

  const lastAt = status.pipeline?.stats?.lastCapturedAt

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-neutral-100">Capture & processing</h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            Status: {status.state} · Last frame{' '}
            {lastAt ? new Date(lastAt).toLocaleString() : 'none yet'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {status.state === 'capturing' ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                const next = await window.api.proInvoke?.('capture:pause')
                if (next && typeof next === 'object') setStatus(next as CaptureStatus)
              }}
            >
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
              Resume capture
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await window.api.proInvoke?.('capture:reprocess-today')
              } finally {
                setBusy(false)
              }
            }}
          >
            Re-process today
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await window.api.proInvoke?.('pro:storage:prune', 30)
              } finally {
                setBusy(false)
              }
            }}
          >
            Prune &gt;30d
          </Button>
          {status.state === 'permission-required' ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void availableDesktopApi().openScreenRecordingSettings?.()}
            >
              Review permissions
            </Button>
          ) : null}
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-neutral-800/80 pt-3">
        <div>
          <div className="text-xs font-medium text-neutral-200">Clipboard monitoring</div>
          <p className="mt-0.5 text-xs text-neutral-400">
            Save copied text, files, and images to your local clipboard history.
          </p>
        </div>
        <Switch
          aria-label="Monitor clipboard"
          checked={clipboardMonitoring}
          onCheckedChange={async (checked) => {
            setClipboardMonitoring(checked)
            await window.api.proInvoke?.('clipboard:monitoring:set', checked).catch(() => null)
          }}
        />
      </div>
      <div className="space-y-2.5 border-t border-neutral-800/80 pt-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-neutral-200">
              Watched folders ({watchedFolders.length})
            </div>
            <p className="mt-0.5 text-xs text-neutral-400">
              Index local folders so God Mode can reference your documents.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              const dir = await availableDesktopApi().pickLocalFolder?.({
                title: 'Watch folder for local context'
              })
              if (typeof dir === 'string' && dir) {
                await window.api.proInvoke?.('pro:watcher:folders:add', dir)
                await load()
              }
            }}
          >
            Add folder
          </Button>
        </div>
        {watchedFolders.length > 0 ? (
          <div className="space-y-1.5">
            {watchedFolders.map((wf) => (
              <div
                key={wf.folder}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-300"
              >
                <span className="truncate">
                  {wf.folder} ({wf.indexedFiles} docs)
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await window.api.proInvoke?.('pro:watcher:folders:remove', wf.folder)
                    await load()
                  }}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function ComputerUseSettingsSection(): React.JSX.Element {
  return (
    <SettingsCard
      title="Computer use"
      summary="Supervised browser and desktop automation runs locally with explicit approvals."
    >
      <p className="text-sm text-neutral-400">
        Supervised browser and desktop automation runs locally with explicit approvals.
      </p>
    </SettingsCard>
  )
}

export function SyncSettingsSection(): React.JSX.Element {
  return (
    <SettingsCard
      title="Device sync"
      summary="Direct encrypted LAN sync across your desktop and mobile devices. Manage peers in Devices."
    >
      <p className="text-sm text-neutral-400">
        Direct encrypted LAN sync across your desktop and mobile devices. Manage peers in Devices.
      </p>
    </SettingsCard>
  )
}

export function IdentitySettingsSection(): React.JSX.Element {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    void availableDesktopApi()
      .idGet?.()
      .then((id: unknown) => {
        if (id && typeof id === 'object') {
          const v = id as { name?: string; email?: string }
          setName(v.name ?? '')
          setEmail(v.email ?? '')
        }
      })
      .catch(() => {})
  }, [])

  return (
    <SettingsCard title="You" summary="Manage your name and email on this device.">
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setSaved(false)
            }}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-sm text-neutral-100"
          />
          <input
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setSaved(false)
            }}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-sm text-neutral-100"
          />
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            await availableDesktopApi().idSet?.({ name, email })
            setSaved(true)
          }}
        >
          {saved ? 'Saved' : 'Save identity'}
        </Button>
      </div>
    </SettingsCard>
  )
}

export function ProactiveSettingsSection(): React.JSX.Element {
  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-2">
      <h2 className="text-sm font-semibold text-neutral-100">Proactive delivery</h2>
      <p className="text-xs text-neutral-400">
        Morning briefings and meeting preparation notifications run locally.
      </p>
    </section>
  )
}

export function SecretarySettingsSection(): React.JSX.Element {
  const [doc, setDoc] = useState('')

  useEffect(() => {
    void availableDesktopApi()
      .secretaryPrefsGet?.()
      .then((res: unknown) => {
        if (typeof res === 'string') setDoc(res)
      })
      .catch(() => {})
  }, [])

  return (
    <SettingsCard
      title="What EnHydro has learned"
      summary="Review and edit your standing preferences."
    >
      <div className="space-y-3">
        <textarea
          rows={3}
          value={doc}
          onChange={(e) => setDoc(e.target.value)}
          placeholder="Standing preferences distilled from your approvals and feedback…"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 p-2.5 text-xs text-neutral-100"
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void availableDesktopApi().secretaryPrefsSet?.(doc)}
          >
            Save preferences
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              const res = (await availableDesktopApi().secretaryPrefsDistill?.()) as
                { doc?: string } | undefined
              if (typeof res?.doc === 'string') setDoc(res.doc)
            }}
          >
            Distill from history
          </Button>
        </div>
      </div>
    </SettingsCard>
  )
}

export function ProPlanSettingsSection(): React.JSX.Element {
  return (
    <SettingsCard title="EnHydro" summary="All features are local and unlocked on this device.">
      <p className="text-sm text-neutral-400">
        All features are local and unlocked on this device.
      </p>
    </SettingsCard>
  )
}

export function TaskWorkspaceSlot(): React.JSX.Element {
  const [tasks, setTasks] = useState<
    Array<{ id?: string; taskId?: string; title?: string; status?: string }>
  >([])
  const [widthPct, setWidthPct] = useState(40)

  useEffect(() => {
    void availableDesktopApi()
      .tasks?.list?.(50)
      .then((list: unknown) => {
        if (Array.isArray(list)) {
          setTasks(list as Array<{ id?: string; taskId?: string; title?: string; status?: string }>)
        }
      })
      .catch(() => {})

    const offTask = availableDesktopApi().tasks?.onChanged?.((task: unknown) => {
      if (!task || typeof task !== 'object') return
      const t = task as { id?: string; taskId?: string; title?: string; status?: string }
      const key = t.taskId ?? t.id
      if (!key) return
      setTasks((prev) => {
        const filtered = prev.filter((item) => (item.taskId ?? item.id) !== key)
        return [t, ...filtered]
      })
    })
    const offSessions = availableDesktopApi().browser?.onSessionsState?.(() => {
      // subscribed for live browser task updates
    })
    return () => {
      offTask?.()
      offSessions?.()
    }
  }, [])

  return (
    <div data-testid="task-side-panel" className="flex h-full flex-col gap-4 p-6">
      <div
        role="separator"
        tabIndex={0}
        aria-label="Resize Chat and task"
        aria-valuemin={20}
        aria-valuemax={80}
        aria-valuenow={widthPct}
        aria-valuetext={`Task workspace ${widthPct}%`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setWidthPct((w) => Math.min(80, w + 5))
          else if (e.key === 'ArrowRight') setWidthPct((w) => Math.max(20, w - 5))
        }}
        className="h-1 cursor-col-resize bg-neutral-800"
      />
      <h1 className="text-2xl font-semibold text-neutral-100">Tasks</h1>
      <ProPowerToolbar />
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
          No active or completed automation runs yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {tasks.map((t, idx) => {
            const key = t.taskId ?? t.id ?? String(idx)
            return (
              <li
                key={key}
                data-testid={`task-details-${key}`}
                className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3 text-sm text-neutral-200"
              >
                <span>{t.title || key}</span>
                <span className="text-xs text-neutral-500">{t.status || 'completed'}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
