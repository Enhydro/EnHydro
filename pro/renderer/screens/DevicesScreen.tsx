import { useEffect, useState } from 'react'
import { ArrowsClockwise, Devices, Gear, QrCode, Trash } from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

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
  pairingQr?: string | null
  pairingAddresses?: string[]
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
  const [joinOpen, setJoinOpen] = useState(false)
  const [joinHost, setJoinHost] = useState('')
  const [joinPort, setJoinPort] = useState('45454')
  const [joinCode, setJoinCode] = useState('')
  const [pairingBusy, setPairingBusy] = useState(false)
  const [pairingError, setPairingError] = useState('')

  // Follow a change of route while rendering; only clearing an unknown subroute is an effect.
  const [seenSubroute, setSeenSubroute] = useState(ctx?.navigationSubroute)
  if (seenSubroute !== ctx?.navigationSubroute) {
    setSeenSubroute(ctx?.navigationSubroute)
    setSubtab(normalizeTab(ctx?.navigationSubroute))
  }

  useEffect(() => {
    const valid = normalizeTab(ctx?.navigationSubroute)
    if (ctx?.navigationSubroute && valid === 'devices' && ctx.navigationSubroute !== 'devices') {
      ctx.setNavigationSubroute(null)
    }
  }, [ctx?.navigationSubroute, ctx])

  useEffect(() => {
    void window.api
      .proInvoke?.('pro:sync:status')
      .catch(() => null)
      .then((result: unknown) => {
        const s = result as SyncStatusSnapshot | null
        if (s) {
          setStatus(s)
          setPortInput(String(s.port))
        }
      })
    const off = window.api.proOn?.('pro:sync:changed', (next: unknown) => {
      if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
    })
    return () => off?.()
  }, [])

  const toggleSetting = async (
    key: 'optionalSending' | 'syncModelSettings' | 'syncClipboard',
    value: boolean
  ): Promise<void> => {
    const next = await window.api.proInvoke?.('pro:sync:update-settings', { [key]: value })
    if (next && typeof next === 'object') setStatus(next as SyncStatusSnapshot)
  }

  async function pairingAction(channel: string, input?: unknown): Promise<boolean> {
    setPairingBusy(true)
    setPairingError('')
    try {
      const next = await window.api.proInvoke?.(channel, input)
      if (!next || typeof next !== 'object') throw new Error('Pairing is unavailable.')
      setStatus(next as SyncStatusSnapshot)
      return true
    } catch (error) {
      setPairingError(error instanceof Error ? error.message : 'Pairing failed.')
      return false
    } finally {
      setPairingBusy(false)
    }
  }

  return (
    <PageShell
      title="Devices"
      description="Sync tasks with an EnHydro-compatible device over your local network."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setJoinOpen(true)}>
            <Devices className="h-4 w-4" />
            Join a device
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

      {pairingError ? (
        <p role="alert" className="mb-4 text-sm text-red-300">
          {pairingError}
        </p>
      ) : null}

      {joinOpen ? (
        <form
          aria-label="Join an EnHydro device"
          className="mb-6 max-w-md space-y-3 rounded-xl border border-neutral-700 bg-neutral-900 p-5"
          onSubmit={async (event) => {
            event.preventDefault()
            if (
              await pairingAction('pro:sync:pair', {
                host: joinHost,
                port: joinPort,
                code: joinCode
              })
            ) {
              setJoinOpen(false)
              setJoinCode('')
            }
          }}
        >
          <p className="text-sm text-neutral-300">
            Enter the address and code shown on the device sending the invitation.
          </p>
          <label className="block text-sm">
            Device address
            <input
              required
              value={joinHost}
              onChange={(event) => setJoinHost(event.target.value)}
              className="mt-1 block w-full rounded border border-neutral-700 bg-neutral-950 p-2"
            />
          </label>
          <label className="block text-sm">
            Port
            <input
              required
              inputMode="numeric"
              value={joinPort}
              onChange={(event) => setJoinPort(event.target.value)}
              className="mt-1 block w-full rounded border border-neutral-700 bg-neutral-950 p-2"
            />
          </label>
          <label className="block text-sm">
            Pairing code
            <input
              required
              autoComplete="off"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value)}
              className="mt-1 block w-full rounded border border-neutral-700 bg-neutral-950 p-2"
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pairingBusy}>
              Pair
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setJoinCode('')
                setJoinOpen(false)
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {qrOpen && status?.pairingQr ? (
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
            <QRCodeSVG title="Pairing QR code" value={status.pairingQr} size={200} marginSize={4} />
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
                disabled={pairingBusy}
                onClick={() => void pairingAction('pro:sync:generate-code')}
              >
                <ArrowsClockwise className="h-3.5 w-3.5" />
                {status.pairingCode.code ? 'Refresh' : 'Generate code'}
              </Button>
            </div>
            {status.pairingCode.code ? (
              <div className="flex items-center gap-4">
                {status.pairingQr ? (
                  <div className="rounded-lg bg-white p-2">
                    <QRCodeSVG
                      title="Pairing QR code"
                      value={status.pairingQr}
                      size={96}
                      marginSize={4}
                    />
                  </div>
                ) : null}
                <div className="space-y-2">
                  <div className="font-mono text-2xl tracking-widest text-emerald-300">
                    {status.pairingCode.code}
                  </div>
                  {(status.pairingAddresses ?? []).map((address) => (
                    <p className="text-sm text-neutral-300" key={address}>
                      {address}:{status.port}
                    </p>
                  ))}
                  {status.pairingQr ? (
                    <Button size="sm" variant="secondary" onClick={() => setQrOpen(true)}>
                      <QrCode className="h-4 w-4" />
                      Show larger QR code
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">
                Generate a one-time code to pair another device.
              </p>
            )}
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
                        onClick={() =>
                          void window.api.proInvoke?.('pro:sync:send-model', dev.id, '')
                        }
                      >
                        Send model
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEvictTarget(dev)}>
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
              <p className="text-xs text-neutral-500">No nearby EnHydro devices discovered yet.</p>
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
