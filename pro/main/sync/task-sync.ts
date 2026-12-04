/**
 * Task replication between this desktop and its paired devices: a durable op log of
 * `task_launch`, `task_run` and `task_control` records, exchanged over the shared Sync
 * engine. This device publishes the tasks it executes and answers controls aimed at them.
 */
import { randomUUID } from 'node:crypto'
import {
  acceptsSyncedTaskStateOp,
  createAppliedWinnerCheckpointStore,
  loadOps,
  loadOpWatermarks,
  migrateOpStore,
  OpLog,
  parseSyncedTaskLaunch,
  parseSyncedTaskRun,
  persistOp,
  StateSync,
  SyncEngine,
  TASK_CONTROL_ENTITY,
  TASK_LAUNCH_ENTITY,
  TASK_RUN_ENTITY,
  type DeviceInfo,
  type Op,
  type OpStoreDriver,
  type PairedDevice,
  type PairingEntitlementHostAdapter,
  type SyncedTaskControlResult,
  type SyncedTaskRun,
  type TransportBridge
} from '@offgrid/sync'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import {
  getTaskRun,
  onTaskRunEnded,
  recordTaskRun,
  removeTaskRuns
} from '@offgrid/core/main/tasks/task-history'
import {
  disposeTaskRunFrameProjection,
  evictTerminalTaskRunFrame,
  observeTaskRunFrame,
  syncedTaskRunFromSnapshot
} from './task-run-projection'
import {
  applySyncedTaskControl,
  configureTaskControlSync,
  disposeTaskControlSync
} from './task-control-sync'

const STATE_CHANNEL = 'state'
const ENTITIES = [TASK_LAUNCH_ENTITY, TASK_RUN_ENTITY, TASK_CONTROL_ENTITY] as const

/** Pairing trust, kept by the host (sync-service). */
export interface TaskSyncPeers {
  secretOf(deviceId: string): string | undefined
  mayPair(deviceId: string): boolean
  save(device: PairedDevice): void
  /** The code a joining device must present now; undefined when pairing is closed. */
  takePairingCode(): string | undefined
}

export interface TaskSyncOptions {
  api: ProMainApi
  device: DeviceInfo
  transport: TransportBridge
  pairingEntitlement: PairingEntitlementHostAdapter
  peers: TaskSyncPeers
  onChanged(): void
}

export interface TaskSync {
  /** Accept paired and pairing devices. Safe to call again. */
  listen(port: number): Promise<void>
  pair(host: string, port: number, code: string): Promise<void>
  reconnect(device: DeviceInfo, membershipId?: string): Promise<void>
  /** Record one local task change. */
  publishTask(taskId: string, kind: 'put' | 'delete'): void
  disconnect(deviceId: string): void
  notifyRevoked(deviceId: string, membershipId: string): Promise<void>
  opCount(): number
  isConnected(deviceId: string): boolean
  stop(): Promise<void>
}

function opStoreDriver(api: ProMainApi): OpStoreDriver {
  return {
    exec: (sql) => void api.getDB().exec(sql),
    run: (sql, params = []) =>
      void api
        .getDB()
        .prepare(sql)
        .run(...params),
    all: <TRow>(sql: string, params: readonly unknown[] = []) =>
      api
        .getDB()
        .prepare(sql)
        .all(...params) as TRow[]
  }
}

export function createTaskSync(options: TaskSyncOptions): TaskSync {
  const { api, device, peers } = options
  const driver = opStoreDriver(api)
  migrateOpStore(driver)
  const checkpoints = createAppliedWinnerCheckpointStore(driver)
  const results = new Map<string, SyncedTaskControlResult>()
  const connected = new Set<string>()
  const revocationAcks = new Map<string, (data: unknown) => void>()
  let stopped = false
  let listening: Promise<void> | null = null
  let listeningPort: number | undefined

  /** A peer's run, shown in this desktop's task history. Never overwrites another owner's row. */
  const materializeRun = (run: SyncedTaskRun): void => {
    const existing = getTaskRun(run.taskId)
    if (existing && existing.executionDeviceId !== run.executionDevice.id) return
    recordTaskRun({
      taskId: run.taskId,
      journeyId: run.conversationId,
      kind: run.kind,
      title: run.title,
      status: run.status,
      ...(run.summary ? { summary: run.summary } : {}),
      steps: run.progress.map((entry) => entry.label),
      at: run.updatedAt,
      executionDeviceId: run.executionDevice.id,
      executionDeviceName: run.executionDevice.name,
      launchId: run.launchId,
      requestingDeviceId: run.requestingDeviceId
    })
  }

  const publishRun = (fields: Record<string, unknown>): void => {
    if (stopped) return
    const taskId = String(fields.taskId)
    const result = results.get(taskId)
    const next = { ...fields, ...(result ? { latestControlResult: result } : {}) }
    // A task without the identity peers require (for example no conversation) stays local.
    if (!parseSyncedTaskRun(next)) return
    record(TASK_RUN_ENTITY, taskId, 'put', next)
  }

  const publishTask = (taskId: string, kind: 'put' | 'delete'): void => {
    if (stopped) return
    if (kind === 'delete') {
      if (oplog.winningOpDevice(TASK_RUN_ENTITY, taskId) === device.id) {
        record(TASK_RUN_ENTITY, taskId, 'delete')
      }
      return
    }
    const task = getTaskRun(taskId)
    if (!task || (task.executionDeviceId && task.executionDeviceId !== device.id)) return
    const run = syncedTaskRunFromSnapshot(task)
    // Peers admit a run only against its launch. A task started here is launched by this device.
    if (
      run.requestingDeviceId === device.id &&
      !oplog.winningOp(TASK_LAUNCH_ENTITY, run.launchId)
    ) {
      const launch = {
        version: 1,
        launchId: run.launchId,
        conversationId: run.conversationId,
        kind: run.kind,
        requestingDeviceId: device.id,
        executionDeviceId: device.id,
        requestedAt: run.startedAt
      }
      if (!parseSyncedTaskLaunch(launch)) return
      record(TASK_LAUNCH_ENTITY, run.launchId, 'put', launch)
    }
    publishRun({ ...run })
    observeTaskRunFrame(taskId, publishRun)
  }

  const oplog: OpLog = new OpLog({
    deviceId: device.id,
    deviceName: device.name,
    uuid: randomUUID,
    now: Date.now,
    persisted: loadOps(driver),
    persistedEntityVersionVector: loadOpWatermarks(driver),
    persist: (op) => persistOp(driver, op),
    hasAppliedWinner: (op) => checkpoints.has(op),
    markAppliedWinner: (op) => checkpoints.mark(op),
    onMaterializeError: (op, error) =>
      console.warn(`[sync] ${op.entity} record could not be applied`, error),
    materializer: {
      put(entity, entityId, fields, provenance, winner) {
        if (winner.deviceId === device.id) return
        if (entity === TASK_RUN_ENTITY) {
          const run = parseSyncedTaskRun(fields)
          if (run) materializeRun(run)
        } else if (entity === TASK_CONTROL_ENTITY) {
          // Applying a control changes the task, which records here again: leave this ingest first.
          queueMicrotask(() => {
            if (stopped) return
            applySyncedTaskControl(
              entityId,
              fields,
              provenance,
              (taskId, result) => {
                results.set(taskId, result)
                publishTask(taskId, 'put')
              },
              (controlId) => record(TASK_CONTROL_ENTITY, controlId, 'delete')
            )
          })
        }
      },
      remove(entity, entityId, _provenance, winner) {
        if (entity !== TASK_RUN_ENTITY || winner.deviceId === device.id) return
        if (getTaskRun(entityId)?.executionDeviceId === winner.deviceId) removeTaskRuns([entityId])
      }
    }
  })

  const engine = new SyncEngine({
    localDevice: device,
    transport: options.transport,
    pairingEntitlement: options.pairingEntitlement,
    getPassphrase: () => peers.takePairingCode(),
    getSharedSecret: (deviceId) => peers.secretOf(deviceId),
    pairingPersistence: {
      begin: (peer) => {
        if (!peers.mayPair(peer.id)) throw new Error('This device does not belong to the local group.')
      },
      commit: (paired) => peers.save(paired),
      rollback: () => {}
    },
    onPaired: (paired) => {
      connected.add(paired.id)
      state.onConnect(paired.id)
      options.onChanged()
    },
    onDisconnected: (deviceId) => {
      connected.delete(deviceId)
      options.onChanged()
    },
    onAppMessage: (deviceId, channel, data) => {
      if (channel === 'enhydro:membership-revoked-ack') revocationAcks.get(deviceId)?.(data)
      if (channel === STATE_CHANNEL && peers.secretOf(deviceId)) state.onMessage(deviceId, data)
    }
  })

  const state: StateSync = new StateSync({
    oplog,
    entityOrder: ENTITIES,
    send: (deviceId, message) => void engine.sendApp(deviceId, STATE_CHANNEL, message),
    // Only a record's own author may deliver it, and only task records are replicated here.
    acceptInboundOp: (op, current, winner) =>
      (ENTITIES as readonly string[]).includes(op.entity) &&
      connected.has(op.deviceId) &&
      (op.entity === TASK_CONTROL_ENTITY
        ? op.kind === 'put' && op.provenance?.originDeviceId === op.deviceId
        : acceptsSyncedTaskStateOp(op, current, winner))
  })

  function record(
    entity: string,
    entityId: string,
    kind: Op['kind'],
    fields?: Record<string, unknown>
  ): void {
    const op = oplog.record(entity, entityId, kind, fields)
    for (const deviceId of connected) {
      engine.sendApp(deviceId, STATE_CHANNEL, { t: 'ops', ops: [op] })
    }
    options.onChanged()
  }

  configureTaskControlSync(device.id, (deviceId) =>
    peers.secretOf(deviceId) ? undefined : 'unpaired'
  )
  const offEnded = onTaskRunEnded((task) => void evictTerminalTaskRunFrame(task.taskId))

  return {
    listen(port) {
      if (listening && listeningPort !== port) {
        return Promise.reject(new Error('Restart EnHydro to use the new sync port.'))
      }
      listeningPort = port
      device.port = port
      listening ??= engine.start(port).catch((error) => {
        listening = null
        listeningPort = undefined
        device.port = 0
        throw error
      })
      return listening
    },
    async pair(host, port, code) {
      const id = await engine.identify(host, port)
      if (!id || id === device.id) throw new Error('No other EnHydro device answered at that address.')
      await engine.pair({ id, name: host, platform: 'linux', version: '1', host, port }, code)
    },
    async reconnect(peer, membershipId) {
      const secret = peers.secretOf(peer.id)
      if (secret && !connected.has(peer.id)) {
        await engine.reconnect(peer, secret, membershipId)
      }
    },
    publishTask,
    disconnect(deviceId) {
      connected.delete(deviceId)
      engine.disconnect(deviceId)
    },
    async notifyRevoked(deviceId, membershipId) {
      connected.delete(deviceId)
      await new Promise<void>((resolve) => {
        const done = (): void => {
          clearTimeout(timer)
          revocationAcks.delete(deviceId)
          resolve()
        }
        const timer = setTimeout(done, 1_000)
        revocationAcks.set(deviceId, (data) => {
          if (data === membershipId) done()
        })
        if (!engine.sendApp(deviceId, 'enhydro:membership-revoked', { membershipId })) done()
      })
    },
    opCount: () => oplog.size(),
    isConnected: (deviceId) => connected.has(deviceId),
    async stop() {
      stopped = true
      offEnded()
      disposeTaskControlSync()
      disposeTaskRunFrameProjection()
      await listening?.catch(() => {})
      await engine.stop()
    }
  }
}
