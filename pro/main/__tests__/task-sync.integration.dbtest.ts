/**
 * Task sync between this desktop and a paired peer: the real sync service, task history and
 * task guard on one side, the shared Sync engine on the other, over real TCP on this machine.
 * Only Electron's OS boundary is replaced.
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it, vi } from 'vitest'
import {
  acceptsSyncedTaskStateOp,
  OpLog,
  parseSyncedTaskRun,
  StateSync,
  SyncEngine,
  type PairedDevice,
  type SyncedTaskRun
} from '@offgrid/sync'
import { NodeTcpTransport } from '@offgrid/sync/node'
import { createLocalPairingEntitlement, type LocalPairingMembership } from '../sync/local-pairing-entitlement'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-task-sync-'))
const previousDataDir = process.env.OFFGRID_DATA_DIR
process.env.OFFGRID_DATA_DIR = root
const handlers = new Map<string, (...args: unknown[]) => unknown>()

vi.mock('electron', () => ({
  app: { getPath: () => root, getAppPath: () => process.cwd(), isPackaged: false },
  BrowserWindow: { getAllWindows: () => [] },
  WebContentsView: class {},
  ipcMain: { handle: () => undefined, on: () => undefined },
  safeStorage: {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => 'gnome_libsecret',
    encryptString: (value: string) => Buffer.from(value),
    decryptString: (value: Buffer) => value.toString('utf8')
  }
}))

const { getDB, runMigration } = await import('../../../src/main/database')
const { registerHook } = await import('../../../src/main/bootstrap/hookRegistry')
const taskHistory = await import('../../../src/main/tasks/task-history')
const { VisionGuard } = await import('../../../src/main/vision/vision-guard')
const { registerVisionSession } = await import('../../../src/main/vision/vision-controller')
const { registerSyncService } = await import('../sync/sync-service')
const { registerBundledProEntitlement } = await import('../../../src/main/licensing/license-service')
const unregisterEntitlement = registerBundledProEntitlement()

const shutdown: Array<() => void | Promise<void>> = []
registerSyncService({
  getDB,
  runMigration,
  registerHook,
  registerIpcHandler: (channel: string, handler: (...args: unknown[]) => unknown) =>
    void handlers.set(channel, handler),
  registerShutdownOwner: (_name: string, stop: () => void | Promise<void>) => {
    shutdown.push(stop)
    return () => {}
  }
} as unknown as Parameters<typeof registerSyncService>[0])
const invoke = async <T>(channel: string, ...args: unknown[]): Promise<T> =>
  (await handlers.get(channel)!(undefined, ...args)) as T

async function freePort(): Promise<number> {
  const server = net.createServer()
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as net.AddressInfo
  await new Promise((resolve) => server.close(resolve))
  return port
}

/** A phone: its own op log and engine, applying only records the shared rules admit. */
function peer(): {
  engine: SyncEngine
  log: OpLog
  entitlement: ReturnType<typeof createLocalPairingEntitlement>
  revocation(): unknown
  send(entity: string, id: string): void
} {
  const records = new Map<string, Record<string, unknown>>()
  const log = new OpLog({
    deviceId: 'peer-phone',
    deviceName: 'Synthetic phone',
    uuid: randomUUID,
    now: Date.now,
    materializer: {
      put: (entity, id, fields) => void records.set(`${entity}:${id}`, fields),
      remove: (entity, id) => void records.delete(`${entity}:${id}`)
    }
  })
  let desktopId = ''
  let secret = ''
  let pendingPeer: PairedDevice | undefined
  let revoked: unknown
  let membership: LocalPairingMembership | null = null
  const entitlement = createLocalPairingEntitlement('peer-phone', {
    read: () => membership,
    write: (value) => { membership = value },
    canOwn: () => false,
    seal: () => { throw new Error('A joining phone must not create an owner key') },
    open: () => { throw new Error('A joining phone has no owner key') }
  })
  const engine: SyncEngine = new SyncEngine({
    localDevice: {
      id: 'peer-phone',
      name: 'Synthetic phone',
      platform: 'android',
      version: '1',
      host: '127.0.0.1',
      port: 0
    },
    transport: new NodeTcpTransport(),
    pairingEntitlement: entitlement,
    pairingPersistence: {
      begin: (device) => {
        if (!entitlement.allowsPeer(device.id)) throw new Error('Unexpected pairing owner')
        pendingPeer = device
      },
      commit: (device) => {
        if (pendingPeer?.id !== device.id) throw new Error('Pairing was not staged')
        secret = device.sharedSecret
        desktopId = device.id
        pendingPeer = undefined
      },
      rollback: () => {
        pendingPeer = undefined
      }
    },
    getSharedSecret: () => secret,
    onPaired: (device: PairedDevice) => {
      state.onConnect(device.id)
    },
    onAppMessage: (id, channel, data) => {
      if (channel === 'state') state.onMessage(id, data)
      if (
        channel === 'enhydro:membership-revoked' &&
        id === desktopId &&
        data &&
        typeof data === 'object' &&
        'membershipId' in data &&
        typeof data.membershipId === 'string'
      ) {
        revoked = data
        engine.sendApp(id, 'enhydro:membership-revoked-ack', data.membershipId)
      }
    }
  })
  const state = new StateSync({
    oplog: log,
    entityOrder: ['task_launch', 'task_run', 'task_control'],
    send: (id, message) => void engine.sendApp(id, 'state', message),
    acceptInboundOp: acceptsSyncedTaskStateOp
  })
  return {
    engine,
    log,
    entitlement,
    revocation: () => revoked,
    send(entity, id) {
      engine.sendApp(desktopId, 'state', { t: 'ops', ops: [log.winningOp(entity, id)] })
    }
  }
}

const phone = peer()

afterAll(async () => {
  await phone.engine.stop()
  for (const stop of shutdown) await stop()
  unregisterEntitlement()
  taskHistory.resetTaskHistoryForTests()
  getDB().close()
  if (previousDataDir === undefined) delete process.env.OFFGRID_DATA_DIR
  else process.env.OFFGRID_DATA_DIR = previousDataDir
  fs.rmSync(root, { recursive: true, force: true })
})

describe('a paired phone and a task running on this desktop', () => {
  it('receives the task, pauses it once and is cut off when evicted', async () => {
    const port = await freePort()
    await invoke('pro:sync:set-port', port)
    const status = await invoke<{ pairingCode: { code: string } }>('pro:sync:generate-code')
    const code = status.pairingCode.code
    const desktop = (await invoke<{ localDevice: { id: string; name: string } }>('pro:sync:status'))
      .localDevice
    const target = { ...desktop, platform: 'linux' as const, version: '1', host: '127.0.0.1', port }
    await expect(phone.entitlement.inspect()).resolves.toEqual({ status: 'unlicensed' })
    const paired = await phone.engine.pair(target, code)
    await expect(phone.entitlement.inspect()).resolves.toMatchObject({ status: 'licensed' })
    expect(phone.entitlement.allowsPeer(desktop.id)).toBe(true)
    await vi.waitFor(async () => {
      const status = await invoke<{ savedDevices: Array<{ id: string; connected: boolean }> }>(
        'pro:sync:status'
      )
      expect(status.savedDevices).toMatchObject([{ id: 'peer-phone', connected: true }])
    })

    taskHistory.recordTaskRun({
      taskId: 'synced-task',
      journeyId: 'synced-chat',
      kind: 'web_use',
      title: 'Read the synthetic page',
      status: 'running'
    })
    const guard = new VisionGuard({ taskId: 'synced-task', kind: 'web_use' })
    const release = registerVisionSession('synced-task', guard, new AbortController())
    const run = (): SyncedTaskRun | null =>
      parseSyncedTaskRun(phone.log.winningOp('task_run', 'synced-task')?.fields)
    await vi.waitFor(() => expect(run()?.status).toBe('running'))
    expect(run()?.executionDevice.id).toBe(desktop.id)

    phone.log.record('task_control', 'control-1', 'put', {
      version: 1,
      controlId: 'control-1',
      taskId: 'synced-task',
      conversationId: 'synced-chat',
      executionDeviceId: desktop.id,
      requestingDeviceId: 'peer-phone',
      sequence: 1,
      kind: 'pause',
      requestedAt: Date.now()
    })
    phone.send('task_control', 'control-1')
    await vi.waitFor(() =>
      expect(run()?.latestControlResult).toMatchObject({
        controlId: 'control-1',
        outcome: 'applied'
      })
    )
    expect(guard.isPaused).toBe(true)
    // The consumed intent is withdrawn on both sides.
    await vi.waitFor(() =>
      expect(phone.log.winningOp('task_control', 'control-1')?.kind).toBe('delete')
    )
    phone.engine.disconnect(desktop.id)
    const desktopConnected = async (): Promise<boolean> => {
      const status = await invoke<{ savedDevices: Array<{ connected: boolean }> }>('pro:sync:status')
      return status.savedDevices[0]?.connected ?? false
    }
    await vi.waitFor(async () => expect(await desktopConnected()).toBe(false))
    phone.log.record('task_control', 'expired-resume', 'put', {
      version: 1,
      controlId: 'expired-resume',
      taskId: 'synced-task',
      conversationId: 'synced-chat',
      executionDeviceId: desktop.id,
      requestingDeviceId: 'peer-phone',
      sequence: 2,
      kind: 'resume',
      requestedAt: Date.now() - 120_000
    })
    await phone.engine.reconnect(target, paired.sharedSecret, paired.membershipId)
    expect(phone.engine.isPaired(desktop.id)).toBe(true)
    await vi.waitFor(async () => expect(await desktopConnected()).toBe(true))
    phone.send('task_control', 'expired-resume')
    await vi.waitFor(() =>
      expect(run()?.latestControlResult).toMatchObject({
        controlId: 'expired-resume',
        outcome: 'rejected',
        message: 'This task control has expired. Try again.'
      })
    )
    expect(guard.isPaused).toBe(true)
    release()
    await invoke('pro:sync:evict', 'peer-phone')
    await vi.waitFor(() => expect(phone.revocation()).toEqual({ membershipId: paired.membershipId }))
    await vi.waitFor(() => expect(phone.engine.isPaired(desktop.id)).toBe(false))
    await expect(phone.engine.reconnect(target, paired.sharedSecret, paired.membershipId)).rejects.toThrow()
  }, 30_000)
})
