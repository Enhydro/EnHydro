// State replication protocol over the @offgrid/sync 'state' app channel.
// PURE / platform-agnostic (same portability rationale as oplog.ts).
//
// Gossip is minimal and convergent:
//   • on connect, each peer sends `have` (its version vector)
//   • on receiving `have`, reply with `ops` the peer is missing
//   • on receiving `ops`, ingest them and acknowledge the exact admitted op ids
//   • on a local change, broadcast `ops:[op]` to connected peers
// One round-trip each direction reconciles two devices; live ops stream after.

import { stateSummaryBucket } from "./oplog";
import type { EntityStateSummary, EntityVersionVector, Op, StateSummaryCoordinate, VersionVector } from "./oplog";
import type { OpLog } from "./oplog";
import {
  batchStateSyncOps,
  isStateSyncOp,
  MAX_STATE_OPS_PER_MESSAGE,
  stateOpsMessageFits,
} from "./state-contract";

export {
  MAX_STATE_MESSAGE_BYTES,
  MAX_STATE_OPS_PER_MESSAGE,
  STATE_APP_ENVELOPE_RESERVE_BYTES,
  stateOpsMessageEncodedBytes,
} from "./state-contract";

export type StateMsg =
  | { t: "have"; vv: VersionVector; entityVv?: EntityVersionVector; stateSummary?: EntityStateSummary; exactRepair?: boolean; pullCatchup?: boolean; deferInventory?: string[] }
  | { t: "sync_request" }
  | { t: "ops"; ops: Op[]; progress?: StateSyncProgress }
  | { t: "ops_ack"; opIds: string[] }
  | { t: "repair_inventory"; records: RepairRecord[] }
  | { t: "repair_request"; records: RepairRecord[] };

interface RepairRecord {
  entity: string;
  entityId: string;
  opId: string;
}

interface ExplicitRecordDelivery {
  opId: string;
  acknowledged: boolean;
}

export interface StateSyncProgress {
  completed: number;
  total: number;
}

interface StateBackfill {
  batches: Op[][];
  completed: number;
  total: number;
}

const SUMMARY_REPAIR_ENTITIES = new Set(["project", "conversation", "message"]);
const MAX_REPAIR_RECORDS_PER_MESSAGE = 512;

export interface StateSyncOptions {
  oplog: OpLog;
  /** Parent-before-child entity order for catch-up and inbound materialization. */
  entityOrder?: readonly string[];
  /** Send a state message to one peer (host wires → sendApp(id,'state',msg)). */
  send: (deviceId: string, msg: StateMsg) => void;
  /**
   * Observation of the protocol, in COUNTS only - never records, never fields.
   *
   * Without it, "the peer never sent the ops" and "the ops arrived and were all already known"
   * look identical from the outside, which is exactly the state a stuck mesh presents. Defined here
   * so every host reports the same numbers rather than inventing its own.
   */
  log?: (message: string) => void;
  /** Admit an inbound op before it can be persisted, forwarded, or materialized. */
  acceptInboundOp?: (
    op: Op,
    currentWinner?: Op,
    winner?: (entity: string, entityId: string) => Op | undefined,
  ) => boolean;
  /** Maximum operations in one catch-up message. The receive ceiling remains protocol-wide. */
  backfillBatchSize?: number;
  /** Optional host scheduler used to yield between catch-up messages. */
  scheduleBackfill?: (send: () => void) => void;
  /** Current item progress for a bounded peer catch-up. Live single-record updates omit it. */
  onCatchupProgress?: (progress: StateSyncProgress | undefined) => void;
  /** Keep large optional records as identities until the host opens their owning surface. */
  shouldRequestRecord?: (record: RepairRecord) => boolean;
  /** Record types whose identities are requested only when their owning surface opens. */
  deferInventoryEntities?: readonly string[];
  /** Match the host's outbound record policy before advertising identities or summaries. */
  canAdvertiseRecord?: (deviceId: string, op: Op) => boolean;
  /** Yield between digest chunks so Mobile can service navigation and taps during catch-up. */
  yieldToHost?: () => Promise<void>;
}

export class StateSync {
  private readonly entityRank: ReadonlyMap<string, number>;
  private readonly pendingBackfill = new Map<string, StateBackfill>();
  private readonly scheduledBackfill = new Set<string>();
  private readonly deferredInventory = new Map<string, Map<string, RepairRecord>>();
  private readonly pullPeers = new Set<string>();
  /**
   * Exact delivery state for destination-gated record sends.
   *
   * Aggregate vectors cannot represent an intentionally withheld record followed by a later record
   * from the same entity and origin. This session-local map therefore tracks only `sendRecord`
   * deliveries, by logical record, and only after the receiver acknowledges the exact op id.
   */
  private readonly explicitDeliveries = new Map<
    string,
    Map<string, ExplicitRecordDelivery>
  >();

  constructor(private readonly opts: StateSyncOptions) {
    this.entityRank = new Map(
      (opts.entityOrder ?? []).map((entity, index) => [entity, index]),
    );
  }

  /** A peer connected: advertise our version vector so it can backfill us; we
   *  backfill it when its own `have` arrives. */
  onConnect(deviceId: string): void {
    // A new authenticated connection is a new delivery session. The peer may have removed local
    // state while offline, so an acknowledgement from the old session must never suppress repair.
    this.explicitDeliveries.delete(deviceId);
    this.deferredInventory.delete(deviceId);
    this.advertise(deviceId, this.opts.deferInventoryEntities);
  }

  private advertise(deviceId: string, deferInventory: readonly string[] = []): void {
    if (this.opts.yieldToHost && this.opts.oplog.size() >= 256) {
      void this.advertiseYielding(deviceId, deferInventory).catch(error => {
        this.opts.log?.(`[StateSync] have preparation failed to=${short(deviceId)}: ${String(error)}`);
      });
      return;
    }
    const startedAt = Date.now();
    const entityVv = this.opts.oplog.entityVersionVector();
    const vectorMs = Date.now() - startedAt;
    const records = this.advertisedRecords(deviceId);
    const recordsMs = Date.now() - startedAt - vectorMs;
    this.opts.log?.(
      `[StateSync] advertising to=${short(deviceId)} entities=${Object.keys(entityVv).length}`,
    );
    const stateSummary = this.advertisedSummary(deviceId, records);
    this.opts.log?.(`[StateSync] prepared have to=${short(deviceId)} ms=${Date.now() - startedAt} vectorMs=${vectorMs} recordsMs=${recordsMs} summaryMs=${Date.now() - startedAt - vectorMs - recordsMs}`);
    this.opts.send(deviceId, {
      t: "have",
      vv: this.opts.oplog.versionVector(),
      entityVv,
      stateSummary,
      exactRepair: true,
      deferInventory: [...deferInventory],
      // Updated peers exchange winner identities first. A legacy peer ignores this field and
      // continues its existing push catch-up, so mixed-version meshes still converge.
      pullCatchup: true,
    });
  }

  private async advertiseYielding(
    deviceId: string,
    deferInventory: readonly string[],
  ): Promise<void> {
    const startedAt = Date.now();
    const yieldCurrent = this.opts.yieldToHost!;
    this.opts.log?.(`[StateSync] preparing have to=${short(deviceId)} yielding=yes`);
    const entityVv = this.opts.oplog.entityVersionVector();
    const records = await this.advertisedRecordsYielding(deviceId, yieldCurrent);
    const stateSummary = await this.advertisedSummaryYielding(deviceId, records, yieldCurrent);
    this.opts.log?.(`[StateSync] prepared have to=${short(deviceId)} ms=${Date.now() - startedAt} yielding=yes`);
    this.opts.send(deviceId, {
      t: "have",
      vv: this.opts.oplog.versionVector(),
      entityVv,
      stateSummary,
      exactRepair: true,
      deferInventory: [...deferInventory],
      pullCatchup: true,
    });
  }

  /** Ask an already-connected peer to advertise its current entity watermarks again. */
  requestSync(deviceId: string): void {
    this.opts.send(deviceId, { t: "sync_request" });
  }

  supportsPullCatchup(deviceId: string): boolean {
    return this.pullPeers.has(deviceId);
  }

  /** Fetch identities previously advertised by a peer when their owning surface needs them. */
  requestDeferredRecords(deviceId: string, wants: (record: RepairRecord) => boolean): void {
    const deferred = this.deferredInventory.get(deviceId);
    if (!deferred) {
      // No advertised identities survived this startup. Ask once through the ordinary have
      // exchange; the peer can now reveal the deferred entity for this visible surface.
      this.advertise(deviceId);
      return;
    }
    const selected: RepairRecord[] = [];
    for (const [key, record] of deferred) {
      if (!wants(record)) continue;
      selected.push(record);
      deferred.delete(key);
    }
    for (const records of chunkItems(selected, MAX_REPAIR_RECORDS_PER_MESSAGE)) {
      this.opts.send(deviceId, { t: "repair_request", records });
    }
  }

  /**
   * Replay one winning logical record without consulting aggregate version-vector watermarks.
   *
   * Per-destination consent can intentionally withhold one record while later records advance the
   * same entity vector. Exact replay closes that hole once the record becomes eligible.
   */
  sendRecord(deviceId: string, entity: string, entityId: string): boolean {
    const winner = this.opts.oplog.winningOp(entity, entityId);
    if (!winner) return false;
    const recordKey = logicalRecordKey(entity, entityId);
    const deliveries = this.explicitDeliveries.get(deviceId);
    const delivery = deliveries?.get(recordKey);
    if (delivery?.opId === winner.opId && delivery.acknowledged) return false;
    const nextDeliveries = deliveries ?? new Map<string, ExplicitRecordDelivery>();
    nextDeliveries.set(recordKey, {
      opId: winner.opId,
      acknowledged: false,
    });
    this.explicitDeliveries.set(deviceId, nextDeliveries);
    this.opts.send(deviceId, { t: "ops", ops: [winner] });
    return true;
  }

  /** Inbound message on the 'state' channel from a paired peer. */
  onMessage(deviceId: string, data: unknown): void {
    const msg = validStateMessage(data);
    if (!msg) {
      this.opts.log?.(`[StateSync] dropped a malformed message from ${short(deviceId)}`);
      return;
    }
    if (msg.t === "have") {
      if (!msg.pullCatchup) this.pullPeers.delete(deviceId);
      if (msg.pullCatchup) {
        if (this.opts.yieldToHost && this.opts.oplog.size() >= 256) {
          this.pullPeers.add(deviceId);
          void this.sendPullInventoryYielding(deviceId, msg).catch(error => {
            this.opts.log?.(`[StateSync] inventory preparation failed to=${short(deviceId)}: ${String(error)}`);
          });
          return;
        }
        const startedAt = Date.now();
        this.pullPeers.add(deviceId);
        const afterKnownEntities = this.entityRank.size;
        const deferredEntities = new Set(msg.deferInventory ?? []);
        const records = this.advertisedRecords(deviceId)
          .filter(record => !deferredEntities.has(record.entity))
          .sort((left, right) =>
          (this.entityRank.get(left.entity) ?? afterKnownEntities) -
          (this.entityRank.get(right.entity) ?? afterKnownEntities),
          );
        const localSummary = this.advertisedSummary(deviceId, records);
        const missing = records.filter(record => {
          // Only the winner's device is needed: copying the winner reads its payload from disk.
          const winnerDevice = this.opts.oplog.winningOpDevice(record.entity, record.entityId);
          if (!winnerDevice) return false;
          const local = localSummary[record.entity]?.[winnerDevice];
          const peer = msg.stateSummary?.[record.entity]?.[winnerDevice];
          if (sameSummaryCoordinate(local, peer)) return false;
          const bucket = stateSummaryBucket(record.entityId);
          return !sameSummaryCoordinate(local?.buckets?.[bucket], peer?.buckets?.[bucket]);
        });
        this.opts.log?.(
          `[StateSync] inventory to=${short(deviceId)} records=${missing.length} total=${records.length} ms=${Date.now() - startedAt} ${entityCounts(missing)}`,
        );
        this.sendRepairInventory(deviceId, missing);
        return;
      }
      const watermarkMissing = msg.entityVv
        ? this.opts.oplog.opsSinceEntities(msg.entityVv)
        : this.opts.oplog.opsSince(msg.vv);
      const repairWinners = msg.stateSummary
        ? this.summaryRepairWinners(msg.stateSummary)
        : [];
      const repair = msg.exactRepair ? [] : repairWinners;
      const seen = new Set<string>();
      const missing = this.orderOps(
        [...watermarkMissing, ...repair].filter(op => {
          if (seen.has(op.opId)) return false;
          seen.add(op.opId);
          return true;
        }),
      );
      this.opts.log?.(
        `[StateSync] have from=${short(deviceId)} entityScoped=${msg.entityVv ? "yes" : "no"} backfilling=${missing.length} repairing=${repair.length} inventory=${msg.exactRepair ? repairWinners.length : 0}`,
      );
      // The receiver admits bounded batches. A late peer can be missing more than that, so sending the
      // complete history as one message makes it reject every op in the batch. Chunk here under the
      // same shared limit, so a large first sync progresses instead of failing as malformed traffic.
      const batches = chunkOps(missing, this.opts.backfillBatchSize).flatMap(batchStateSyncOps);
      this.sendBackfill(deviceId, batches);
      if (msg.exactRepair) {
        this.sendRepairInventory(
          deviceId,
          repairWinners.map(({ entity, entityId, opId }) => ({ entity, entityId, opId })),
        );
      }
    } else if (msg.t === "ops") {
      // Applied is what matters. Received without applied means every op was already known, which is
      // convergence; received with nothing materialising downstream is a materializer problem, not a
      // transport one.
      const ordered = this.orderOps(msg.ops);
      const admitted: Op[] = [];
      const applied: Op[] = [];
      // Ingest in declared parent-before-child order. A child admission can then inspect a parent
      // from the same wire batch through the real op-log, rather than trusting unpersisted fields.
      for (const op of ordered) {
        // An exact duplicate already passed admission when it entered this durable log. A summary
        // repair can legitimately send thousands of these after two peers report different winner
        // inventories. Acknowledge the stored operation without scanning the complete log again for
        // its current winner; that scan made a no-op repair block Mobile's JS thread for seconds.
        if (this.opts.oplog.has(op.opId)) {
          admitted.push(op);
          continue;
        }
        const accepted = this.opts.acceptInboundOp?.(
          op,
          this.opts.oplog.winningOp(op.entity, op.entityId),
          (entity, entityId) => this.opts.oplog.winningOp(entity, entityId),
        ) ?? true;
        if (!accepted) continue;
        admitted.push(op);
        applied.push(...this.opts.oplog.ingest([op]));
      }
      // Entity NAMES, never ids or fields: a batch that keeps arriving and applying nothing is a peer
      // whose watermark for that entity never advances, and the entity is the only clue to which side
      // is dropping it. Counts alone could not tell chats from model settings.
      this.opts.log?.(
        `[StateSync] ops from=${short(deviceId)} received=${msg.ops.length} refused=${ordered.length - admitted.length} applied=${applied.length} ${entityCounts(msg.ops)}`,
      );
      // Acknowledgement means "this exact op entered my durable log", including an op already
      // present there. Refused ops are excluded, so privacy policy can never be mistaken for
      // delivery. A sender can now stop an explicit repair loop without a wall-clock watermark.
      if (admitted.length > 0) {
        this.opts.send(deviceId, {
          t: "ops_ack",
          opIds: admitted.map(({ opId }) => opId),
        });
      }
      if (msg.progress) {
        this.opts.onCatchupProgress?.(msg.progress);
      }
    } else if (msg.t === "ops_ack") {
      const deliveries = this.explicitDeliveries.get(deviceId);
      if (!deliveries) return;
      const acknowledged = new Set(msg.opIds);
      for (const delivery of deliveries.values()) {
        if (acknowledged.has(delivery.opId)) delivery.acknowledged = true;
      }
    } else if (msg.t === "repair_inventory") {
      const missing = msg.records.filter(record => !this.opts.oplog.has(record.opId));
      const immediate = missing.filter(record => {
        if (this.opts.shouldRequestRecord?.(record) ?? true) return true;
        const deferred = this.deferredInventory.get(deviceId) ?? new Map<string, RepairRecord>();
        deferred.set(logicalRecordKey(record.entity, record.entityId), record);
        this.deferredInventory.set(deviceId, deferred);
        return false;
      });
      this.opts.log?.(
        `[StateSync] repair inventory from=${short(deviceId)} records=${msg.records.length} requesting=${immediate.length} deferred=${missing.length - immediate.length}`,
      );
      if (immediate.length > 0) {
        this.opts.send(deviceId, { t: "repair_request", records: immediate });
      }
    } else if (msg.t === "repair_request") {
      const seen = new Set<string>();
      const repair = msg.records.flatMap(({ entity, entityId, opId }) => {
        const winner = this.opts.oplog.winningOp(entity, entityId);
        if (!winner || winner.opId !== opId || seen.has(winner.opId)) return [];
        seen.add(winner.opId);
        return [winner];
      });
      this.opts.log?.(
        `[StateSync] repair request from=${short(deviceId)} requested=${msg.records.length} sending=${repair.length}`,
      );
      this.sendBackfill(
        deviceId,
        chunkOps(this.orderOps(repair), this.opts.backfillBatchSize).flatMap(batchStateSyncOps),
        true,
      );
    } else {
      this.opts.log?.(`[StateSync] sync_request from=${short(deviceId)}`);
      this.onConnect(deviceId);
    }
  }

  private summaryRepairWinners(peer: EntityStateSummary): Op[] {
    const local = this.opts.oplog.entityStateSummary(SUMMARY_REPAIR_ENTITIES);
    return this.opts.oplog.winningOps(SUMMARY_REPAIR_ENTITIES).filter(op =>
      !sameSummaryCoordinate(local[op.entity]?.[op.deviceId], peer[op.entity]?.[op.deviceId]),
    );
  }

  private advertisedRecords(deviceId: string): RepairRecord[] {
    return this.opts.oplog.winningOpIdentities(op =>
      this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
    );
  }

  private advertisedRecordsYielding(
    deviceId: string,
    yieldCurrent: () => Promise<void>,
  ): Promise<RepairRecord[]> {
    return this.opts.oplog.winningOpIdentitiesYielding(
      op => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
      yieldCurrent,
    );
  }

  private advertisedSummary(deviceId: string, records: readonly RepairRecord[]): EntityStateSummary {
    const entities = new Set(records.map(record => record.entity));
    return this.opts.oplog.entityStateSummary(entities, op =>
      this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
    );
  }

  private advertisedSummaryYielding(
    deviceId: string,
    records: readonly RepairRecord[],
    yieldCurrent: () => Promise<void>,
  ): Promise<EntityStateSummary> {
    const entities = new Set(records.map(record => record.entity));
    return this.opts.oplog.entityStateSummaryYielding(
      entities,
      op => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
      yieldCurrent,
    );
  }

  private async sendPullInventoryYielding(
    deviceId: string,
    msg: Extract<StateMsg, { t: "have" }>,
  ): Promise<void> {
    const startedAt = Date.now();
    const yieldCurrent = this.opts.yieldToHost!;
    this.opts.log?.(`[StateSync] preparing inventory to=${short(deviceId)} yielding=yes`);
    const deferredEntities = new Set(msg.deferInventory ?? []);
    const records = (await this.advertisedRecordsYielding(deviceId, yieldCurrent))
      .filter(record => !deferredEntities.has(record.entity));
    const afterKnownEntities = this.entityRank.size;
    records.sort((left, right) =>
      (this.entityRank.get(left.entity) ?? afterKnownEntities) -
      (this.entityRank.get(right.entity) ?? afterKnownEntities),
    );
    const localSummary = await this.advertisedSummaryYielding(deviceId, records, yieldCurrent);
    const missing: RepairRecord[] = [];
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      const winnerDevice = this.opts.oplog.winningOpDevice(record.entity, record.entityId);
      if (winnerDevice) {
        const local = localSummary[record.entity]?.[winnerDevice];
        const peer = msg.stateSummary?.[record.entity]?.[winnerDevice];
        if (!sameSummaryCoordinate(local, peer)) {
          const bucket = stateSummaryBucket(record.entityId);
          if (!sameSummaryCoordinate(local?.buckets?.[bucket], peer?.buckets?.[bucket]))
            missing.push(record);
        }
      }
      if (index % 64 === 63) await yieldCurrent();
    }
    this.opts.log?.(
      `[StateSync] inventory to=${short(deviceId)} records=${missing.length} total=${records.length} ms=${Date.now() - startedAt} yielding=yes ${entityCounts(missing)}`,
    );
    this.sendRepairInventory(deviceId, missing);
  }

  private sendRepairInventory(deviceId: string, records: RepairRecord[]): void {
    const batches = chunkItems(records, MAX_REPAIR_RECORDS_PER_MESSAGE);
    if (!this.opts.scheduleBackfill) {
      for (const batch of batches) {
        this.opts.send(deviceId, { t: "repair_inventory", records: batch });
      }
      return;
    }
    const sendNext = (): void => {
      const batch = batches.shift();
      if (!batch) return;
      this.opts.scheduleBackfill?.(() => {
        this.opts.send(deviceId, { t: "repair_inventory", records: batch });
        sendNext();
      });
    };
    sendNext();
  }

  private sendBackfill(deviceId: string, batches: Op[][], append = false): void {
    const total = batches.reduce((count, batch) => count + batch.length, 0);
    if (total === 0) return;
    if (!this.opts.scheduleBackfill) {
      let completed = 0;
      for (const ops of batches) {
        completed += ops.length;
        this.opts.send(deviceId, {
          t: "ops",
          ops,
          progress: { completed, total },
        });
      }
      return;
    }
    if (batches.length === 0) return;
    // Multiple bounded repair requests can arrive before the scheduled send. Keep all of them;
    // replacing the pending batch here silently drops every request except the last one.
    const pending = append ? this.pendingBackfill.get(deviceId) : undefined;
    if (pending) {
      pending.batches.push(...batches);
      pending.total += total;
      return;
    }
    // A fresh peer inventory supersedes work that has not left this device yet.
    this.pendingBackfill.set(deviceId, { batches, completed: 0, total });
    if (this.scheduledBackfill.has(deviceId)) return;
    this.scheduledBackfill.add(deviceId);
    this.scheduleNextBackfill(deviceId);
  }

  private scheduleNextBackfill(deviceId: string): void {
    this.opts.scheduleBackfill?.(() => {
      const backfill = this.pendingBackfill.get(deviceId);
      const ops = backfill?.batches.shift();
      if (!backfill || !ops) {
        this.pendingBackfill.delete(deviceId);
        this.scheduledBackfill.delete(deviceId);
        return;
      }
      backfill.completed += ops.length;
      this.opts.send(deviceId, {
        t: "ops",
        ops,
        progress: { completed: backfill.completed, total: backfill.total },
      });
      if (backfill.batches.length > 0) {
        this.scheduleNextBackfill(deviceId);
      } else {
        this.pendingBackfill.delete(deviceId);
        this.scheduledBackfill.delete(deviceId);
      }
    });
  }

  private orderOps(ops: readonly Op[]): Op[] {
    if (this.entityRank.size === 0) return [...ops];
    const afterKnownEntities = this.entityRank.size;
    return ops
      .map((op, index) => ({ op, index }))
      .sort((left, right) => {
        const entityOrder =
          (this.entityRank.get(left.op.entity) ?? afterKnownEntities) -
          (this.entityRank.get(right.op.entity) ?? afterKnownEntities);
        return entityOrder || left.index - right.index;
      })
      .map(({ op }) => op);
  }
}

function chunkOps(ops: Op[], requestedSize?: number): Op[][] {
  if (!requestedSize || requestedSize >= ops.length) return [ops];
  const size = Math.max(1, Math.floor(requestedSize));
  const chunks: Op[][] = [];
  for (let index = 0; index < ops.length; index += size) {
    chunks.push(ops.slice(index, index + size));
  }
  return chunks;
}

function chunkItems<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

/** Device ids are long and appear in every line; eight characters is enough to tell peers apart. */
function short(deviceId: string): string {
  return deviceId.slice(0, 8);
}

/** `entity:count` pairs for a batch, so a repeating batch names itself. */
function entityCounts(ops: readonly Pick<Op, "entity">[]): string {
  const counts = new Map<string, number>();
  for (const op of ops) counts.set(op.entity, (counts.get(op.entity) ?? 0) + 1);
  return [...counts.entries()].map(([entity, count]) => `${entity}:${count}`).join(",");
}

function logicalRecordKey(entity: string, entityId: string): string {
  return `${entity}\u0000${entityId}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function validId(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" && value.length > 0 && value.length <= maxLength
  );
}

function validVector(value: unknown): value is VersionVector {
  const vector = asRecord(value);
  if (!vector || Object.keys(vector).length > 1_000) return false;
  return Object.entries(vector).every(
    ([deviceId, lamport]) =>
      validId(deviceId, 256) &&
      typeof lamport === "number" &&
      Number.isSafeInteger(lamport) &&
      lamport >= 0,
  );
}

function validEntityVector(value: unknown): value is EntityVersionVector {
  const vector = asRecord(value);
  if (!vector || Object.keys(vector).length > 1_000) return false;
  return Object.entries(vector).every(
    ([entity, deviceVector]) =>
      validId(entity, 128) && validVector(deviceVector),
  );
}

function validSummaryCoordinate(value: unknown): value is StateSummaryCoordinate {
  const coordinate = asRecord(value);
  const buckets = coordinate?.buckets === undefined ? undefined : asRecord(coordinate.buckets);
  return Boolean(
    coordinate &&
      typeof coordinate.count === "number" &&
      Number.isSafeInteger(coordinate.count) &&
      coordinate.count >= 0 &&
      typeof coordinate.digest === "string" &&
      /^[0-9a-f]{64}$/.test(coordinate.digest) &&
      (buckets === undefined ||
        (buckets !== null && Object.keys(buckets).length <= 64 &&
          Object.entries(buckets).every(([bucket, summary]) =>
            /^[0-3][0-9a-f]$/.test(bucket) && validSummaryDigest(summary)))),
  );
}

function validSummaryDigest(value: unknown): boolean {
  const coordinate = asRecord(value);
  return Boolean(coordinate &&
    typeof coordinate.count === "number" &&
    Number.isSafeInteger(coordinate.count) &&
    coordinate.count >= 0 &&
    typeof coordinate.digest === "string" &&
    /^[0-9a-f]{64}$/.test(coordinate.digest));
}

function validStateSummary(value: unknown): value is EntityStateSummary {
  const summary = asRecord(value);
  if (!summary || Object.keys(summary).length > 1_000) return false;
  return Object.entries(summary).every(([entity, deviceSummary]) => {
    const devices = asRecord(deviceSummary);
    return validId(entity, 128) && devices !== null &&
      Object.keys(devices).length <= 1_000 &&
      Object.entries(devices).every(([deviceId, coordinate]) =>
        validId(deviceId, 256) && validSummaryCoordinate(coordinate));
  });
}

function validRepairRecord(value: unknown): value is RepairRecord {
  const repair = asRecord(value);
  return Boolean(
    repair &&
      validId(repair.entity, 128) &&
      validId(repair.entityId, 512) &&
      validId(repair.opId, 128),
  );
}

function validProgress(value: unknown): value is StateSyncProgress {
  const progress = asRecord(value);
  return Boolean(
    progress &&
      typeof progress.completed === "number" &&
      Number.isSafeInteger(progress.completed) &&
      progress.completed >= 0 &&
      typeof progress.total === "number" &&
      Number.isSafeInteger(progress.total) &&
      progress.total > 0 &&
      progress.completed <= progress.total,
  );
}

function sameSummaryCoordinate(
  left: StateSummaryCoordinate | undefined,
  right: StateSummaryCoordinate | undefined,
): boolean {
  return left?.count === right?.count && left?.digest === right?.digest;
}

function validStateMessage(value: unknown): StateMsg | null {
  const message = asRecord(value);
  if (!message) return null;
  if (message.t === "sync_request") return { t: "sync_request" };
  if (
    message.t === "ops_ack" &&
    Array.isArray(message.opIds) &&
    message.opIds.length > 0 &&
    message.opIds.length <= MAX_STATE_OPS_PER_MESSAGE &&
    message.opIds.every((opId) => validId(opId, 256))
  ) {
    return message as StateMsg;
  }
  if (message.t === "have") {
    if (
      !validVector(message.vv) ||
      (message.entityVv !== undefined && !validEntityVector(message.entityVv)) ||
      (message.stateSummary !== undefined && !validStateSummary(message.stateSummary)) ||
      (message.exactRepair !== undefined && typeof message.exactRepair !== "boolean") ||
      (message.pullCatchup !== undefined && typeof message.pullCatchup !== "boolean") ||
      (message.deferInventory !== undefined &&
        (!Array.isArray(message.deferInventory) ||
          message.deferInventory.length > 32 ||
          !message.deferInventory.every((entity) => validId(entity, 128))))
    ) {
      return null;
    }
    return message as StateMsg;
  }
  if (
    (message.t === "repair_inventory" || message.t === "repair_request") &&
    Array.isArray(message.records) &&
    message.records.length > 0 &&
    message.records.length <= MAX_REPAIR_RECORDS_PER_MESSAGE &&
    message.records.every(validRepairRecord)
  ) {
    return message as StateMsg;
  }
  if (
    message.t === "ops" &&
    Array.isArray(message.ops) &&
    message.ops.length <= MAX_STATE_OPS_PER_MESSAGE &&
    message.ops.every(isStateSyncOp) &&
    (message.progress === undefined || validProgress(message.progress)) &&
    stateOpsMessageFits(message.ops)
  ) {
    return message as StateMsg;
  }
  return null;
}
