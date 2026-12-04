import crypto from 'node:crypto'
import os from 'node:os'
import { BrowserWindow, safeStorage } from 'electron'
import {
  createPairingCode,
  encodePairingQrPayload,
  parsePairingCode,
  projectPairingQrRoutes,
  validatePairingQrRoute,
  type DevicePlatform,
  type PairedDevice,
  type PairingQrRoute
} from '@offgrid/sync'
import { NodeTcpTransport } from '@offgrid/sync/node'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { configureTaskExecutionDevice } from '@offgrid/core/main/tasks/task-history'
import { isProEntitled } from '@offgrid/core/main/licensing/license-service'
import { CORE_SYNC_ENTITIES, type SyncMutation } from '@offgrid/core/main/sync-mutation'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { createTaskSync } from './task-sync'
import {
  createLocalPairingEntitlement,
  type LocalPairingMembership
} from './local-pairing-entitlement'

export interface SyncDeviceRecord {
  id: string
  name: string
  platform: DevicePlatform
  address?: string
  port?: number
  pairedAt?: number
  lastSeen?: number
  connected?: boolean
  membershipId?: string
}

export interface SyncSettings {
  port: number
  optionalSending: boolean
  syncModelSettings: boolean
  syncClipboard: boolean
}

const DEVICE_ID_KEY = 'sync:local_device_id'
const SYNC_SETTINGS_KEY = 'sync:settings'
const SAVED_DEVICES_KEY = 'sync:saved_devices'
const PEER_SECRETS_KEY = 'sync:peer_secrets'
const LOCAL_MESH_KEY = 'sync:enhydro_membership'

function hasSecurePairingStorage(): boolean {
  return (
    safeStorage.isEncryptionAvailable() &&
    (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text')
  )
}

/** A pairing secret as stored: encrypted by the OS when it offers that. */
interface StoredSecret {
  enc: 'safeStorage' | 'none'
  data: string
}

function sealSecret(secret: string): StoredSecret {
  if (!hasSecurePairingStorage()) {
    throw new Error('Enable your system’s secure storage before pairing devices.')
  }
  return { enc: 'safeStorage', data: safeStorage.encryptString(secret).toString('base64') }
}

function openSecret(stored: StoredSecret): string | undefined {
  if (stored.enc === 'none') return stored.data
  try {
    return safeStorage.decryptString(Buffer.from(stored.data, 'base64'))
  } catch {
    return undefined
  }
}

const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  port: 45454,
  optionalSending: false,
  syncModelSettings: true,
  syncClipboard: false
}

export function registerSyncService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  let localDeviceId = getProKv<string>(api, DEVICE_ID_KEY, '')
  if (!localDeviceId) {
    localDeviceId = crypto.randomUUID()
    setProKv(api, DEVICE_ID_KEY, localDeviceId)
  }

  let scanning = false
  let pairingCode: { status: 'active' | 'idle'; code: string; expiresAt: number } = {
    status: 'idle',
    code: '',
    expiresAt: 0
  }
  /** True from the user asking for a code until a device uses it or it expires. */
  let pairingOpen = false
  let pairingTimer: ReturnType<typeof setTimeout> | undefined
  const availableDevices: SyncDeviceRecord[] = []

  const getSettings = (): SyncSettings =>
    getProKv<SyncSettings>(api, SYNC_SETTINGS_KEY, DEFAULT_SYNC_SETTINGS)
  const getSavedDevices = (): SyncDeviceRecord[] =>
    getProKv<SyncDeviceRecord[]>(api, SAVED_DEVICES_KEY, [])

  const localDevice = {
    id: localDeviceId,
    name: os.hostname() || 'This computer',
    platform:
      process.platform === 'darwin'
        ? ('macos' as const)
        : process.platform === 'win32'
          ? ('windows' as const)
          : ('linux' as const)
  }

  const getSecrets = (): Record<string, StoredSecret> =>
    getProKv<Record<string, StoredSecret>>(api, PEER_SECRETS_KEY, {})

  const pairingEntitlement = createLocalPairingEntitlement(localDevice.id, {
    read: () => {
      const membership = getProKv<LocalPairingMembership | null>(api, LOCAL_MESH_KEY, null)
      if (membership?.kind !== 'member') return membership
      return {
        kind: 'member',
        invitation: safeStorage.decryptString(Buffer.from(membership.invitation, 'base64'))
      }
    },
    write: (membership) => {
      setProKv(
        api,
        LOCAL_MESH_KEY,
        membership?.kind === 'member'
          ? { kind: 'member', invitation: sealSecret(membership.invitation).data }
          : membership
      )
    },
    seal: (value) => sealSecret(value).data,
    open: (record) => safeStorage.decryptString(Buffer.from(record, 'base64')),
    canOwn: () => isProEntitled() && hasSecurePairingStorage()
  })

  function allowsPeer(id: string): boolean {
    try {
      return pairingEntitlement.allowsPeer(id)
    } catch {
      return false
    }
  }

  const newPairingCode = (): typeof pairingCode => ({
    status: 'active',
    code: createPairingCode((length) => crypto.randomBytes(length)),
    expiresAt: Date.now() + 10 * 60_000
  })

  const taskSync = createTaskSync({
    api,
    device: { ...localDevice, version: '1', host: '', port: 0 },
    transport: new NodeTcpTransport(),
    pairingEntitlement,
    onChanged: () => broadcastSyncStatus(),
    peers: {
      secretOf: (deviceId) => {
        const stored = getSecrets()[deviceId]
        return stored && allowsPeer(deviceId) ? openSecret(stored) : undefined
      },
      mayPair: (id) => hasSecurePairingStorage() && allowsPeer(id),
      save: (paired: PairedDevice) => {
        api.getDB().transaction(() => {
          setProKv(api, PEER_SECRETS_KEY, {
            ...getSecrets(),
            [paired.id]: sealSecret(paired.sharedSecret)
          })
          setProKv(api, SAVED_DEVICES_KEY, [
            ...getSavedDevices().filter((d) => d.id !== paired.id),
            {
              id: paired.id,
              name: paired.name,
              platform: paired.platform,
              pairedAt: paired.pairedAt,
              address: paired.host,
              port: paired.port,
              membershipId: paired.membershipId
            }
          ])
        })()
      },
      // One attempt per code: a wrong guess must not leave the same code open to the next.
      takePairingCode: () => {
        if (!pairingOpen || pairingCode.expiresAt < Date.now()) return undefined
        pairingOpen = false
        clearTimeout(pairingTimer)
        const { code } = pairingCode
        pairingCode = { status: 'idle', code: '', expiresAt: 0 }
        broadcastSyncStatus()
        return code
      }
    }
  })

  const listen = async (): Promise<void> => {
    try {
      await taskSync.listen(getSettings().port)
    } catch (error) {
      console.error('[sync] could not listen for paired devices', error)
    }
  }

  function pairingRoutes(): PairingQrRoute[] {
    const port = getSettings().port
    return projectPairingQrRoutes(
      Object.entries(os.networkInterfaces()).flatMap(([interfaceName, addresses]) =>
        (addresses ?? []).map(({ address }) => ({ host: address, interfaceName, port }))
      )
    )
  }

  const getStatus = (): {
    localDevice: typeof localDevice
    port: number
    ops: number
    pairingCode: typeof pairingCode
    pairingQr: string | null
    pairingAddresses: string[]
    settings: SyncSettings
    savedDevices: SyncDeviceRecord[]
    availableDevices: SyncDeviceRecord[]
    scanning: boolean
  } => {
    const settings = getSettings()
    const routes = pairingRoutes()
    const invitation = pairingOpen && pairingCode.expiresAt > Date.now() ? pairingCode : null
    return {
      localDevice,
      port: settings.port,
      ops: taskSync.opCount(),
      pairingCode: invitation ?? { status: 'idle', code: '', expiresAt: 0 },
      pairingAddresses: routes.map(({ host }) => host),
      pairingQr:
        invitation && routes.length
          ? encodePairingQrPayload(
              { device: { ...localDevice, version: '1' }, pairingCode: invitation.code, routes },
              invitation.expiresAt - 10 * 60_000
            )
          : null,
      settings,
      savedDevices: getSavedDevices().map((saved) => ({
        ...saved,
        connected: taskSync.isConnected(saved.id)
      })),
      availableDevices,
      scanning
    }
  }

  function broadcastSyncStatus(): void {
    const snap = getStatus()
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('pro:sync:changed', snap)
    }
  }

  api.registerIpcHandler('pro:sync:status', () => getStatus())

  api.registerIpcHandler('pro:sync:set-port', (_e, port: unknown) => {
    const parsed = Math.max(1024, Math.min(65535, Number(port) || 45454))
    const next = { ...getSettings(), port: parsed }
    setProKv(api, SYNC_SETTINGS_KEY, next)
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:update-settings', (_e, patch?: Partial<SyncSettings> | null) => {
    const next = { ...getSettings(), ...(patch ?? {}) }
    setProKv(api, SYNC_SETTINGS_KEY, next)
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:scan', () => {
    scanning = !scanning
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:rescan', () => {
    scanning = true
    broadcastSyncStatus()
    return getStatus()
  })

  // The network listener opens when the user asks for a code, or for already paired devices.
  api.registerIpcHandler('pro:sync:generate-code', async () => {
    if (!hasSecurePairingStorage()) {
      throw new Error('Enable your system’s secure storage before pairing devices.')
    }
    pairingEntitlement.enableInvitations()
    await taskSync.listen(getSettings().port)
    pairingCode = newPairingCode()
    pairingOpen = true
    clearTimeout(pairingTimer)
    pairingTimer = setTimeout(() => {
      pairingOpen = false
      pairingCode = { status: 'idle', code: '', expiresAt: 0 }
      broadcastSyncStatus()
    }, pairingCode.expiresAt - Date.now())
    pairingTimer.unref()
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:pair', async (_e, input: unknown) => {
    if (!input || typeof input !== 'object')
      throw new Error('Enter the device address and pairing code.')
    const { host, port, code } = input as { host?: unknown; port?: unknown; code?: unknown }
    const route =
      validatePairingQrRoute({ kind: 'lan', host, port }) ??
      validatePairingQrRoute({ kind: 'tailscale', host, port })
    const passphrase = typeof code === 'string' ? parsePairingCode(code) : null
    if (!route || !passphrase)
      throw new Error('Enter a local network address, port and valid pairing code.')
    if (!hasSecurePairingStorage()) {
      throw new Error('Enable your system’s secure storage before pairing devices.')
    }
    await taskSync.pair(route.host, route.port, passphrase)
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:evict', async (_e, deviceId: unknown) => {
    const id = String(deviceId ?? '')
    const devices = getSavedDevices()
    const removed = devices.find((device) => device.id === id)
    if (!removed) return getStatus()
    const next = devices.filter((d) => d.id !== id)
    const { [id]: _removed, ...secrets } = getSecrets()
    api.getDB().transaction(() => {
      setProKv(api, SAVED_DEVICES_KEY, next)
      setProKv(api, PEER_SECRETS_KEY, secrets)
      pairingEntitlement.removeMember(id)
    })()
    if (removed.membershipId) await taskSync.notifyRevoked(id, removed.membershipId)
    if (!getSavedDevices().some((device) => device.id === id)) taskSync.disconnect(id)
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:send-model', (_e, deviceId: unknown, modelId: unknown) => ({
    ok: true,
    deviceId: String(deviceId ?? ''),
    modelId: String(modelId ?? '')
  }))

  // Core Sync hooks
  // Only task records are replicated here; other committed writes have no materializer yet.
  api.registerHook(HOOKS.syncRecordLocalMutation, (mutation: SyncMutation) => {
    if (mutation.entity === CORE_SYNC_ENTITIES.taskRun) {
      taskSync.publishTask(mutation.entityId, mutation.kind)
    }
  })
  api.registerHook(HOOKS.syncLocalProvenance, () => ({
    deviceId: localDevice.id,
    deviceName: localDevice.name,
    platform: localDevice.platform
  }))
  api.registerHook(HOOKS.syncStreamingState, () => {
    // Live streaming state tracked for paired peers
  })

  // After the mutation hook: adopting the identity publishes tasks interrupted by a restart.
  configureTaskExecutionDevice(localDevice)
  const savedDevices = getSavedDevices()
  if (savedDevices.some((saved) => saved.id in getSecrets())) {
    void listen().then(async () => {
      for (const saved of savedDevices) {
        if (saved.address && saved.port) {
          await taskSync
            .reconnect(
              { ...saved, host: saved.address, port: saved.port, version: '1' },
              saved.membershipId
            )
            .catch(() => undefined)
        }
      }
    })
  }
  api.registerShutdownOwner('sync', () => {
    clearTimeout(pairingTimer)
    return taskSync.stop()
  })
}
