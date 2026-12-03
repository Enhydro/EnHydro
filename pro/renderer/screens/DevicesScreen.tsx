import { useCallback, useEffect, useState } from 'react'
import { ArrowsClockwise, Broadcast, Devices, Gear, QrCode, Trash } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

function DeterministicQrSvg({ value, size = 96 }: { value: string; size?: number }): React.JSX.Element {
  const cells = 11
  const cell = size / cells
  const rects: React.JSX.Element[] = []
  let seed = 0
  for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) >>> 0
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const corner =
        (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3)
      const bit = corner || (((seed >> ((r * cells + c) % 24)) ^ (r * 7 + c * 13)) & 1) === 1
      if (bit) {
        rects.push(
          <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="#0a0a0a" />
        )
      }
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Pairing QR code">
      <rect width={size} height={size} fill="#ffffff" />
      {rects}
    </svg>
  )
}

interface SyncDevice {
  id: string
  name: string
  platform: string
  connected?: boolean
  lastSeen?: number
}

interface SyncStatusSnapshot {
  localDevice: { id: string; name: string; platform: string }
  port: number
  ops: number
  pairingCode: { status: string; code: string }
  settings: {
    port: number
    optionalSending: boolean
    syncModelSettings: boolean
    syncClipboard: boolean
  }
  savedDevices: SyncDevice[]
  availableDevices: SyncDevice[]
  scanning: boolean
}

export function DevicesScreen({ ctx }: { ctx?: ProViewContext }): React.JSX.Element {
  const [status, setStatus] = useState<SyncStatusSnapshot | null>(null)
  const normalizeTab = (sub?: string | null): 'devices' | 'sharing' | 'activity' | 'files' =>
    sub === 'sharing' || sub === 'activity' || sub === 'files' ? sub : 'devices'
  const [subtab, setSubtab] = useState<'devices' | 'sharing' | 'activity' | 'files'>(() =>
    normalizeTab(ctx?.navigationSubroute)
  )
  const [qrOpen, setQrOpen] = useState(false)
  const [connOpen, setConnOpen] = useState(false)
  const [portInput, setPortInput] = useState('45454')
  const [evictTarget, setEvictTarget] = useState<SyncDevice | null>(null)

  useEffect(() => {
    const valid = normalizeTab(ctx?.navigationSubroute)
    setSubtab(valid)
    if (ctx?.navigationSubroute && valid === 'devices' && ctx.navigationSubroute !== 'devices') {
      ctx.setNavigationSubroute(null)
    }
  }, [ctx?.navigationSubroute, ctx])

  const load = useCallback(async (): Promise<void> => {
    const s = (await window.api.proInvoke?.('pro:sync:status').catch(() => null)) as
      | SyncStatusSnapshot
      | null
    if (s) {
      setStatus(s)
      setPortInput(String(s.port))
    }
  }, [])

  useEffect(() => {
    void load()
    const off = window.api.proOn?.('pro:sync:changed', (next: unknown) => {
      if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
    })
    return () => off?.()
  }, [load])

  const toggleSetting = async (
    key: 'optionalSending' | 'syncModelSettings' | 'syncClipboard',
    value: boolean
  ): Promise<void> => {
    const next = await window.api.proInvoke?.('pro:sync:update-settings', { [key]: value })
    if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
  }

  const qrPayload = status
    ? JSON.stringify({
        deviceId: status.localDevice.id,
        name: status.localDevice.name,
        port: status.port,
        code: status.pairingCode.code
      })
    : ''

  return (
    <PageShell
      title="Devices"
      description="Pair your computer and phone over your local network — encrypted peer-to-peer."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={status?.scanning ? 'default' : 'secondary'}
            size="sm"
            aria-pressed={Boolean(status?.scanning)}
            onClick={async () => {
              const next = await window.api.proInvoke?.('pro:sync:scan')
              if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
            }}
          >
            <Broadcast className="h-4 w-4" />
            Find nearby devices
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Connection settings. Sync port ${status?.port ?? 45454}`}
            onClick={() => setConnOpen(true)}
          >
            <Gear className="h-4 w-4" />
            Port {status?.port ?? 45454}
          </Button>
        </div>
      }
    >
      <nav aria-label="Devices control center" className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ['devices', 'Devices', null],
            ['sharing', 'Sync sharing', 'sharing'],
            ['activity', 'Activity', 'activity'],
            ['files', 'Files', 'files']
          ] as const
        ).map(([id, label, sub]) => (
          <Button
            key={id}
            size="sm"
            aria-current={subtab === id ? 'page' : undefined}
            variant={subtab === id ? 'default' : 'secondary'}
            onClick={() => {
              setSubtab(id)
              ctx?.setNavigationSubroute(sub)
            }}
          >
            {label}
          </Button>
        ))}
      </nav>

      {qrOpen && status ? (
        <div
          role="dialog"
          aria-label="Pair a device"
          className="mb-6 max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-100">Pair a device</h2>
            <Button size="sm" variant="ghost" onClick={() => setQrOpen(false)}>
              Close
            </Button>
          </div>
          <div className="flex justify-center rounded-xl bg-white p-4">
            <DeterministicQrSvg value={qrPayload} size={200} />
          </div>
          <div className="text-center font-mono text-xl tracking-widest text-emerald-300">
            {status.pairingCode.code}
          </div>
        </div>
      ) : null}

      {connOpen ? (
        <div
          role="dialog"
          aria-label="Connection settings"
          className="mb-6 max-w-md rounded-xl border border-neutral-700 bg-neutral-900 p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-neutral-100">Connection settings</h2>
          <div className="space-y-1">
            <label htmlFor="sync-port-input" className="block text-xs text-neutral-300">
              Sync port
            </label>
            <input
              id="sync-port-input"
              aria-label="Sync port"
              type="text"
              value={portInput}
              onChange={(e) => setPortInput(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
            />
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={async () => {
                const next = await window.api.proInvoke?.('pro:sync:set-port', Number(portInput))
                if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
                setConnOpen(false)
              }}
            >
              Save
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setConnOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {subtab === 'sharing' && status ? (
        <section className="max-w-lg space-y-3">
          {(
            [
              ['Optional sending enabled', 'optionalSending', status.settings.optionalSending],
              ['Sync Model settings', 'syncModelSettings', status.settings.syncModelSettings],
              ['Sync Copied text', 'syncClipboard', status.settings.syncClipboard]
            ] as const
          ).map(([label, key, checked]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3"
            >
              <span className="text-sm text-neutral-200">{label}</span>
              <button
                type="button"
                role="switch"
                aria-label={label}
                aria-checked={checked}
                onClick={() => void toggleSetting(key, !checked)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  checked
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {checked ? 'On' : 'Off'}
              </button>
            </div>
          ))}
        </section>
      ) : status ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section
            role="region"
            aria-label="Pairing code"
            className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-neutral-100">Pairing code</h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void window.api.proInvoke?.('pro:sync:generate-code')}
              >
                <ArrowsClockwise className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-white p-2">
                <DeterministicQrSvg value={qrPayload} size={96} />
              </div>
              <div className="space-y-2">
                <div className="font-mono text-2xl tracking-widest text-emerald-300">
                  {status.pairingCode.code}
                </div>
                <Button size="sm" variant="secondary" onClick={() => setQrOpen(true)}>
                  <QrCode className="h-4 w-4" />
                  Show larger QR code
                </Button>
              </div>
            </div>
          </section>

          <section
            role="region"
            aria-label="Saved"
            className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3"
          >
            <h2 className="text-sm font-medium text-neutral-100">
              Saved ({status.savedDevices.length})
            </h2>
            {status.savedDevices.length === 0 ? (
              <p className="text-xs text-neutral-500">No paired devices yet.</p>
            ) : (
              <ul className="space-y-2">
                {status.savedDevices.map((dev) => (
                  <li
                    key={dev.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950/60 px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <Devices className="h-4 w-4 text-neutral-400" />
                      <div>
                        <div className="text-sm text-neutral-100">{dev.name}</div>
                        <div className="text-xs text-neutral-500">{dev.platform}</div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void window.api.proInvoke?.('pro:sync:send-model', dev.id, '')}
                      >
                        Send model
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEvictTarget(dev)}
                      >
                        <Trash className="h-3.5 w-3.5" />
                        Evict
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {evictTarget ? (
              <div className="flex items-center justify-between rounded-lg border border-red-800/60 bg-red-950/30 p-3 text-xs text-red-200">
                <span>Remove {evictTarget.name}?</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEvictTarget(null)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await window.api.proInvoke?.('pro:sync:evict', evictTarget.id)
                      setEvictTarget(null)
                    }}
                  >
                    Evict device
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <section
            role="region"
            aria-label="Available"
            className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3 lg:col-span-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-neutral-100">Available on local network</h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const next = await window.api.proInvoke?.('pro:sync:rescan')
                  if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
                }}
              >
                Rescan network
              </Button>
            </div>
            {status.availableDevices.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No nearby EnHydro devices discovered yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {status.availableDevices.map((dev) => (
                  <li
                    key={dev.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-800 px-3 py-2 text-sm text-neutral-200"
                  >
                    <span>{dev.name}</span>
                    <span className="text-xs text-neutral-500">{dev.platform}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <p className="text-sm text-neutral-500">Loading device sync status…</p>
      )}
    </PageShell>
  )
}
