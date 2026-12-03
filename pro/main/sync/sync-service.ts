import crypto from 'node:crypto'
import os from 'node:os'
import { BrowserWindow } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export interface SyncDeviceRecord {
  id: string
  name: string
  platform: string
  address?: string
  port?: number
  pairedAt?: number
  lastSeen?: number
  connected?: boolean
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

const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  port: 45454,
  optionalSending: false,
  syncModelSettings: true,
  syncClipboard: false
}

function generateSixDigitCode(): string {
  const num = crypto.randomInt(100000, 999999)
  return String(num)
}

export function registerSyncService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  let localDeviceId = getProKv<string>(api, DEVICE_ID_KEY, '')
  if (!localDeviceId) {
    localDeviceId = crypto.randomUUID()
    setProKv(api, DEVICE_ID_KEY, localDeviceId)
  }

  let opsCount = 0
  let scanning = false
  let pairingCode: { status: 'active' | 'idle'; code: string; expiresAt: number } = {
    status: 'active',
    code: generateSixDigitCode(),
    expiresAt: Date.now() + 10 * 60_000
  }
  const availableDevices: SyncDeviceRecord[] = []

  const getSettings = (): SyncSettings =>
    getProKv<SyncSettings>(api, SYNC_SETTINGS_KEY, DEFAULT_SYNC_SETTINGS)
  const getSavedDevices = (): SyncDeviceRecord[] =>
    getProKv<SyncDeviceRecord[]>(api, SAVED_DEVICES_KEY, [])

  const localDevice = {
    id: localDeviceId,
    name: os.hostname(),
    platform: process.platform === 'darwin' ? 'macos' : process.platform === 'win32' ? 'windows' : 'linux'
  }

  const getStatus = () => {
    const settings = getSettings()
    return {
      localDevice,
      port: settings.port,
      ops: opsCount,
      pairingCode,
      settings,
      savedDevices: getSavedDevices(),
      availableDevices,
      scanning
    }
  }

  const broadcastSyncStatus = (): void => {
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

  api.registerIpcHandler('pro:sync:update-settings', (_e, patch: Partial<SyncSettings>) => {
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

  api.registerIpcHandler('pro:sync:generate-code', () => {
    pairingCode = {
      status: 'active',
      code: generateSixDigitCode(),
      expiresAt: Date.now() + 10 * 60_000
    }
    broadcastSyncStatus()
    return pairingCode
  })

  api.registerIpcHandler('pro:sync:evict', (_e, deviceId: unknown) => {
    const id = String(deviceId ?? '')
    const next = getSavedDevices().filter((d) => d.id !== id)
    setProKv(api, SAVED_DEVICES_KEY, next)
    broadcastSyncStatus()
    return getStatus()
  })

  api.registerIpcHandler('pro:sync:send-model', (_e, deviceId: unknown, modelId: unknown) => ({
    ok: true,
    deviceId: String(deviceId ?? ''),
    modelId: String(modelId ?? '')
  }))

  // Core Sync hooks
  api.registerHook(HOOKS.syncRecordLocalMutation, () => {
    opsCount += 1
  })
  api.registerHook(HOOKS.syncKnowledgeDocumentMutation, () => {
    opsCount += 1
  })
  api.registerHook(HOOKS.syncSharedFileMutation, () => {
    opsCount += 1
  })
  api.registerHook(HOOKS.syncLocalProvenance, () => ({
    deviceId: localDevice.id,
    deviceName: localDevice.name,
    platform: localDevice.platform
  }))
  api.registerHook(HOOKS.syncStreamingState, () => {
    // Live streaming state tracked for paired peers
  })
}
