// Op-log replication core — PURE, platform-agnostic TypeScript.
//
// This is deliberately free of Electron / SQLite / React Native imports so the
// SAME file can move into @offgrid/sync (or @offgrid/memory) and be reused by
// Off Grid Mobile. The host injects persistence (a single-op writer) and a
// per-entity materializer; everything else — Lamport clock, version vectors,
// last-writer-wins, tombstones, convergence — lives here.
//
// Convergence model (ROADMAP 1.2): every change is an append-only Op. Records
// are merged whole-record by last-writer-wins, keyed by (lamport, deviceId).
// Deletes are tombstone ops that win the same way. Given the same set of ops,
// every device materializes identical tables regardless of arrival order.

import {
  createRecordProvenance,
  isRecordProvenance,
  type RecordProvenance,
} from "./record-provenance";
import { assertStateSyncOp } from "./state-contract";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";

export type OpKind = "put" | "delete";

export interface Op {
  /** Globally-unique op id (uuid). The dedup key across devices. */
  opId: string;
  /** Logical record type, e.g. 'conversation' | 'message' | 'project'. */
  entity: string;
  /** Stable id of the record this op mutates (must be a UUID, not autoincrement). */
  entityId: string;
  kind: OpKind;
  /** Full record fields for a 'put' (whole-record LWW). Omitted for 'delete'. */
  fields?: Record<string, unknown>;
  /** Lamport logical clock. */
  lamport: number;
  /** Origin device id. */
  deviceId: string;
  /** Wall-clock ms (display / human tiebreak only — never used for ordering). */
  ts: number;
  /**
   * Immutable creation provenance for the logical record.
   *
   * Optional on the wire only for backwards compatibility with persisted ops created before
   * provenance existed. New local ops always carry it, including tombstones.
   */
  provenance?: RecordProvenance;
}

/**
 * Do two field sets say the same thing?
 *
 * Key order is not meaning, so it is normalised before comparing - two records built by different code
 * paths can carry the same facts in a different order. Values are compared as JSON because that is
 * exactly what travels on the wire and what gets persisted: if the serialised form is identical, no
 * peer and no table could tell the two apart.
 */
export function sameStateFields(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
): boolean {
  if (a === undefined || b === undefined) return a === b;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys
    .sort()
    .every(
      (key) => key in b && JSON.stringify(a[key]) === JSON.stringify(b[key]),
    );
}

/** Version vector: per-device highest lamport seen. */
export type VersionVector = Record<string, number>;
/** Version vectors scoped by logical entity, so filtered categories do not create gaps. */
export type EntityVersionVector = Record<string, VersionVector>;

export interface StateSummaryCoordinate {
  readonly count: number;
  readonly digest: string;
  readonly buckets?: Record<string, { count: number; digest: string }>;
}

export type EntityStateSummary = Record<string, Record<string, StateSummaryCoordinate>>;

/** Stable placement only; each bucket's contents still use a cryptographic digest. */
export function stateSummaryBucket(entityId: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(entityId)) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return (hash & 63).toString(16).padStart(2, "0");
}

/**
 * How the op-log writes materialized state into the host's real store.
 *
 * The final argument is the exact winning operation. An asynchronous external owner must retain
 * its op id with the durable result and present that id when it checkpoints completion.
 */
export interface Materializer {
  put(
    entity: string,
    entityId: string,
    fields: Record<string, unknown>,
    provenance: RecordProvenance | undefined,
    winner: Op,
  ): void | boolean;
  remove(
    entity: string,
    entityId: string,
    provenance: RecordProvenance | undefined,
    winner: Op,
  ): void | boolean;
}

export interface OpLogOptions {
  deviceId: string;
  /** Current display name. Snapshotted only when a logical record is first created. */
  deviceName?: string;
  /** Live name owner for hosts that support renaming without rebuilding the op-log. */
  getDeviceName?: () => string;
  materializer: Materializer;
  /** Persist an op; a returned Op can supply stored fields. Other return values are ignored. */
  persist?: (op: Op) => unknown;
  /** Generate a uuid (host injects: crypto.randomUUID on Node, a polyfill on RN). */
  uuid: () => string;
  /** Wall clock ms. Injected so the core stays free of Date.now (testable). */
  now: () => number;
  /** Ops already on disk, to rehydrate the log at startup. */
  persisted?: Op[];
  /** Durable receive position, including positions recovered from a legacy compacted store. */
  persistedEntityVersionVector?: EntityVersionVector;
  /**
   * Forget explicitly retired external control ops (e.g. DELETE FROM sync_ops WHERE op_id IN …).
   *
   * General operation history is never passed here. The external-control owner uses this only when
   * a remote control has no durable local materialization and its sender owns retry state.
   */
  forget?: (opIds: readonly string[]) => void;
  /** Host-local proof that this exact winning op already reached the materialized owner. */
  hasAppliedWinner?: (op: Op) => boolean;
  /** Persist host-local proof only after materialization succeeds. */
  markAppliedWinner?: (op: Op) => void;
  /**
   * A remote record the materializer could not write (a shape this build does not store). The op
   * stays in the log, not marked applied, so a later replay or a newer build still applies it; the
   * host reports it. Without this the throw escaped ingest and stopped every record after it.
   */
  onMaterializeError?: (op: Op, error: unknown) => void;
  /**
   * Entities whose deletes are absorbing. Defaults to REMOVE_WINS_ENTITIES.
   *
   * A default rather than a host setting on purpose: two hosts that answered this differently would
   * materialize different tables from the same log, which is the one thing this file exists to stop.
   */
  removeWinsEntities?: readonly string[];
}

/**
 * Records whose DELETE is absorbing: once removed, the record never comes back.
 *
 * Plain last-writer-wins is wrong for a chat message, because the two ops are routinely CONCURRENT.
 * A reply generated on one phone is a live preview on the other until its put op lands; pressing
 * resend in that window writes a tombstone on a device whose clock has not yet seen that put. The
 * put then ties on lamport (or leads it) and wins, so the reply the user just replaced reappears
 * beside its replacement. A message is never legitimately re-created under the same id, so a delete
 * here means "gone", not "gone as of my clock".
 *
 * Everything else keeps plain LWW: re-sharing a file or re-adding a document under a stable id is a
 * real thing a user does, and a permanent tombstone would make the second attempt do nothing.
 */
export const REMOVE_WINS_ENTITIES: readonly string[] = ["message"];

/** True if op A wins over op B under LWW (higher lamport, deviceId breaks ties). */
function wins(a: Op, b: Op): boolean {
  if (a.lamport !== b.lamport) return a.lamport > b.lamport;
  if (a.deviceId !== b.deviceId) return a.deviceId > b.deviceId;
  return a.opId > b.opId; // total order even for same device (shouldn't collide)
}

/**
 * True if op A wins over op B for a record whose deletes are absorbing.
 *
 * A delete beats a put whatever the clocks say; two ops of the same kind still resolve by LWW, so
 * the ordering stays total and every device picks the same winner from the same set of ops.
 */
function winsWithRemoveWins(a: Op, b: Op): boolean {
  if (a.kind !== b.kind) return a.kind === "delete";
  return wins(a, b);
}

/** Stable creation order for selecting provenance independently of the current LWW winner. */
function createdBefore(a: Op, b: Op): boolean {
  if (a.lamport !== b.lamport) return a.lamport < b.lamport;
  if (a.deviceId !== b.deviceId) return a.deviceId < b.deviceId;
  return a.opId < b.opId;
}

export class OpLog {
  private ops = new Map<string, Op>(); // opId -> op
  private readonly winnerByRecord = new Map<string, Op>();
  private clock = 0;
  private readonly removeWins: ReadonlySet<string>;
  private readonly seenByEntity: EntityVersionVector = {};

  constructor(private readonly opts: OpLogOptions) {
    this.removeWins = new Set(
      opts.removeWinsEntities ?? REMOVE_WINS_ENTITIES,
    );
    for (const [entity, vector] of Object.entries(
      opts.persistedEntityVersionVector ?? {},
    )) {
      this.seenByEntity[entity] = { ...vector };
      for (const lamport of Object.values(vector)) {
        if (lamport > this.clock) this.clock = lamport;
      }
    }
    for (const op of opts.persisted ?? []) {
      this.ops.set(op.opId, op);
      this.noteWinner(op);
      this.noteSeen(op);
      if (op.lamport > this.clock) this.clock = op.lamport;
    }
  }

  /** Per-device highest lamport — what we tell a peer we already have. */
  versionVector(): VersionVector {
    const vv: VersionVector = {};
    for (const vector of Object.values(this.seenByEntity)) {
      for (const [deviceId, lamport] of Object.entries(vector)) {
        if (!(deviceId in vv) || lamport > vv[deviceId]) vv[deviceId] = lamport;
      }
    }
    return vv;
  }

  /** Per-entity version vectors used when hosts filter categories for privacy. */
  entityVersionVector(): EntityVersionVector {
    return Object.fromEntries(
      Object.entries(this.seenByEntity).map(([entity, vector]) => [
        entity,
        { ...vector },
      ]),
    );
  }

  /** Ops the peer (described by their version vector) hasn't seen yet. */
  opsSince(peerVV: VersionVector): Op[] {
    const out: Op[] = [];
    for (const op of this.ops.values()) {
      if (op.lamport > (peerVV[op.deviceId] ?? 0)) out.push(op);
    }
    return out.sort((a, b) => a.lamport - b.lamport);
  }

  /** Ops missing from entity-scoped watermarks. */
  opsSinceEntities(peerVV: EntityVersionVector): Op[] {
    const out: Op[] = [];
    for (const op of this.ops.values()) {
      if (op.lamport > (peerVV[op.entity]?.[op.deviceId] ?? 0)) out.push(op);
    }
    return out.sort((a, b) => a.lamport - b.lamport);
  }

  /** Whether this exact operation is already in the durable log. */
  has(opId: string): boolean {
    return this.ops.has(opId);
  }

  /** Whether this logical record has any persisted history, including a tombstone. */
  hasHistory(entity: string, entityId: string): boolean {
    for (const op of this.ops.values()) {
      if (op.entity === entity && op.entityId === entityId) return true;
    }
    return false;
  }

  /**
   * Every logical record this log holds for one entity.
   *
   * The durable answer to "which files does this device know about", which nothing in memory can give
   * after a restart. Exposed as ids only: the caller asks for the ones it cares about, so a sweep over
   * every record's fields is never the price of finding the two that are still waiting.
   */
  entityIds(entity: string): string[] {
    const ids = new Set<string>();
    for (const op of this.ops.values()) {
      if (op.entity === entity) ids.add(op.entityId);
    }
    return [...ids];
  }

  /**
   * Does op A beat op B for their record?
   *
   * THE single answer, shared by winner selection and compaction. Compaction keeps exactly the
   * winner, so asking this question two different ways would let it drop a tombstone and keep the
   * put underneath it - resurrecting, on disk, the record the user deleted.
   */
  private beats(a: Op, b: Op): boolean {
    return this.removeWins.has(a.entity)
      ? winsWithRemoveWins(a, b)
      : wins(a, b);
  }

  /** Current winning op for one logical record, used for exact destination-gated replay. */
  winningOp(entity: string, entityId: string): Op | undefined {
    const winner = this.winnerByRecord.get(recordKey(entity, entityId));
    return winner ? copyOp(winner) : undefined;
  }

  /** The device that wrote one record's current winner, without reading its payload from disk. */
  winningOpDevice(entity: string, entityId: string): string | undefined {
    return this.winnerByRecord.get(recordKey(entity, entityId))?.deviceId;
  }

  /** Current winners for selected entities, including tombstones. */
  winningOps(entities: ReadonlySet<string>): Op[] {
    return [...this.winnerByRecord.values()]
      .filter(winner => entities.has(winner.entity))
      .map(copyOp);
  }

  /** Opaque winner identities for pull-based catch-up, without copying record fields. */
  winningOpIdentities(
    include: (op: Op) => boolean = () => true,
  ): Array<{ entity: string; entityId: string; opId: string }> {
    return [...this.winnerByRecord.values()]
      .filter(include)
      .map(({ entity, entityId, opId }) => ({ entity, entityId, opId }));
  }

  /** Mobile builds a large inventory without monopolizing its UI JavaScript thread. */
  async winningOpIdentitiesYielding(
    include: (op: Op) => boolean,
    yieldToHost: () => Promise<void>,
  ): Promise<Array<{ entity: string; entityId: string; opId: string }>> {
    const identities: Array<{ entity: string; entityId: string; opId: string }> = [];
    let inspected = 0;
    for (const op of this.winnerByRecord.values()) {
      if (include(op)) identities.push({ entity: op.entity, entityId: op.entityId, opId: op.opId });
      if (++inspected % 64 === 0) await yieldToHost();
    }
    return identities;
  }

  /** A compact inventory that can reveal a missing record below a version watermark. */
  entityStateSummary(
    entities: ReadonlySet<string>,
    include: (op: Op) => boolean = () => true,
  ): EntityStateSummary {
    const identities = new Map<string, string[]>();
    const bucketIdentities = new Map<string, Map<string, string[]>>();
    for (const op of this.winnerByRecord.values()) {
      if (!entities.has(op.entity) || !include(op)) continue;
      const key = `${op.entity}\u0000${op.deviceId}`;
      const values = identities.get(key) ?? [];
      const identity = `${op.entityId}\u0000${op.opId}`;
      values.push(identity);
      identities.set(key, values);
      const buckets = bucketIdentities.get(key) ?? new Map<string, string[]>();
      const bucket = stateSummaryBucket(op.entityId);
      const bucketValues = buckets.get(bucket) ?? [];
      bucketValues.push(identity);
      buckets.set(bucket, bucketValues);
      bucketIdentities.set(key, buckets);
    }
    const summary: EntityStateSummary = {};
    for (const [key, values] of identities) {
      const [entity, deviceId] = key.split("\u0000");
      values.sort();
      const buckets = Object.fromEntries(
        [...(bucketIdentities.get(key) ?? [])].map(([bucket, bucketValues]) => {
          bucketValues.sort();
          return [bucket, {
            count: bucketValues.length,
            digest: bytesToHex(sha256(new TextEncoder().encode(bucketValues.join("\n")))),
          }];
        }),
      );
      (summary[entity] ??= {})[deviceId] = {
        count: values.length,
        digest: bytesToHex(sha256(new TextEncoder().encode(values.join("\n")))),
        buckets,
      };
    }
    return summary;
  }

  /** Same cryptographic summary as above, computed in frame-sized pieces on Mobile. */
  async entityStateSummaryYielding(
    entities: ReadonlySet<string>,
    include: (op: Op) => boolean,
    yieldToHost: () => Promise<void>,
  ): Promise<EntityStateSummary> {
    const identities = new Map<string, string[]>();
    const bucketIdentities = new Map<string, Map<string, string[]>>();
    let inspected = 0;
    for (const op of this.winnerByRecord.values()) {
      if (entities.has(op.entity) && include(op)) {
        const key = `${op.entity}\u0000${op.deviceId}`;
        const identity = `${op.entityId}\u0000${op.opId}`;
        const values = identities.get(key) ?? [];
        values.push(identity);
        identities.set(key, values);
        const buckets = bucketIdentities.get(key) ?? new Map<string, string[]>();
        const bucket = stateSummaryBucket(op.entityId);
        const bucketValues = buckets.get(bucket) ?? [];
        bucketValues.push(identity);
        buckets.set(bucket, bucketValues);
        bucketIdentities.set(key, buckets);
      }
      if (++inspected % 64 === 0) await yieldToHost();
    }
    const summary: EntityStateSummary = {};
    for (const [key, values] of identities) {
      const [entity, deviceId] = key.split("\u0000");
      values.sort();
      const buckets: Record<string, { count: number; digest: string }> = {};
      for (const [bucket, bucketValues] of bucketIdentities.get(key) ?? []) {
        bucketValues.sort();
        buckets[bucket] = {
          count: bucketValues.length,
          digest: await yieldingStateDigest(bucketValues, yieldToHost),
        };
      }
      (summary[entity] ??= {})[deviceId] = {
        count: values.length,
        digest: await yieldingStateDigest(values, yieldToHost),
        buckets,
      };
    }
    return summary;
  }

  /**
   * Replay the current winner for every persisted logical record.
   *
   * Hosts call this after their materializer dependencies are ready. Version vectors deliberately
   * retain persisted ops across restart, so replay must also come from this owner; otherwise an
   * ephemeral materializer cannot recover and peers correctly decline to resend already-seen ops.
   */
  rematerializeAll(): number {
    let count = 0;
    for (const [entity, entityId] of this.rematerializationPlan()) {
      if (this.rematerialize(entity, entityId)) count += 1;
    }
    return count;
  }

  /**
   * WHICH records a replay would touch, without touching them.
   *
   * Exposed so a host can drive the replay itself - in batches, yielding between them - instead of
   * being handed one synchronous loop. On device that loop blocked the JS thread for 11 seconds over
   * 1,752 records and the app was killed mid-way through it: no frames, no timers, and the allocator
   * never got a chance to catch up.
   *
   * This owner still decides WHAT is replayed and in what order; the host decides WHEN to yield.
   */
  rematerializationPlan(): Array<[string, string]> {
    const records = new Map<string, Set<string>>();
    for (const op of this.ops.values()) {
      const ids = records.get(op.entity) ?? new Set<string>();
      ids.add(op.entityId);
      records.set(op.entity, ids);
    }
    const plan: Array<[string, string]> = [];
    for (const [entity, entityIds] of records) {
      for (const entityId of entityIds) plan.push([entity, entityId]);
    }
    return plan;
  }

  /** Replay ONE record. The unit a host batches; see rematerializationPlan. */
  rematerializeRecord(entity: string, entityId: string): boolean {
    return this.rematerialize(entity, entityId);
  }

  /**
   * Checkpoint a winner after an external owner proves that its durable state is present.
   *
   * External materializers can finish asynchronously, so dispatching their callback is not proof.
   * The owner must retain the applied op id with its durable result and present that exact id here.
   */
  checkpointMaterializedRecord(
    entity: string,
    entityId: string,
    appliedOpId: string,
  ): boolean {
    // Identity only: the checkpoint never needs the payload.
    const winner = this.winnerByRecord.get(recordKey(entity, entityId));
    // Entity identity alone is not proof. An older asynchronous write can finish after a newer
    // winner enters the log. It must never checkpoint that newer winner as a side effect.
    if (
      !winner ||
      winner.opId !== appliedOpId ||
      this.opts.hasAppliedWinner?.(winner)
    ) {
      return false;
    }
    this.opts.markAppliedWinner?.(winner);
    return true;
  }

  /**
   * Record a LOCAL change. Returns the op (caller broadcasts it to peers).
   *
   * A put that says exactly what is already recorded is NOT a change, and writing one anyway is how
   * this log grew to 23,000 entries for a few hundred records - one image had 32 ops of which 2 said
   * anything different. Callers are allowed to be eager: re-announcing every shared file after a
   * preference is saved is a reasonable thing for a caller to want, and it stops manufacturing history
   * here rather than each caller having to remember not to.
   *
   * The already-recorded op is returned, so a caller that broadcasts it still helps any peer that has
   * not seen it - version vectors decide that, and peers drop what they already hold by op id.
   */
  record(
    entity: string,
    entityId: string,
    kind: OpKind,
    fields?: Record<string, unknown>,
  ): Op {
    const held = this.winnerByRecord.get(recordKey(entity, entityId));
    // Only absorbing deletes can reuse a tombstone; LWW deletes need a fresh clock.
    if (
      kind === "delete" &&
      held?.kind === "delete" &&
      this.removeWins.has(entity)
    ) return copyOp(held);
    if (kind === "put" && fields) {
      // Only against a put: after a delete, the same fields ARE news - the record is coming back.
      if (held?.kind === "put") {
        const current = copyOp(held);
        if (sameStateFields(current.fields, fields)) return current;
      }
    }
    const op: Op = {
      opId: this.opts.uuid(),
      entity,
      entityId,
      kind,
      fields: kind === "put" ? fields : undefined,
      lamport: this.clock + 1,
      deviceId: this.opts.deviceId,
      ts: this.opts.now(),
      provenance: this.provenanceFor(entity, entityId),
    };
    // Reject before the op is stored, persisted or materialized. The same assertion owns inbound
    // admission, so a local record can never be valid here and malformed on every peer.
    assertStateSyncOp(op);
    this.clock = op.lamport;
    this.ops.set(op.opId, op);
    this.noteWinner(op);
    this.noteSeen(op);
    // Persisted after the op is applied, as hosts expect; then the stored copy can replace it.
    this.keepStored(op, this.opts.persist?.(op));
    this.rematerialize(entity, entityId);
    return op;
  }

  /** Merge REMOTE ops. Returns those newly accepted (unseen), for chaining. */
  ingest(incoming: Op[]): Op[] {
    const accepted: Op[] = [];
    const touched = new Set<string>(); // `${entity} ${entityId}`
    for (const op of incoming) {
      if (this.ops.has(op.opId)) continue;
      this.ops.set(op.opId, op);
      this.noteWinner(op);
      this.noteSeen(op);
      if (op.lamport > this.clock) this.clock = op.lamport; // advance our clock
      this.keepStored(op, this.opts.persist?.(op));
      accepted.push(op);
      touched.add(`${op.entity} ${op.entityId}`);
    }
    for (const key of touched) {
      const [entity, entityId] = key.split(" ");
      try {
        this.rematerialize(entity, entityId);
      } catch (error) {
        const winner = this.winnerByRecord.get(recordKey(entity, entityId));
        if (winner) this.opts.onMaterializeError?.(winner, error);
      }
    }
    return accepted;
  }

  private noteSeen(op: Op): void {
    if (op.entity === '__proto__' || op.entity === 'constructor' || op.entity === 'prototype') return;
    if (op.deviceId === '__proto__' || op.deviceId === 'constructor' || op.deviceId === 'prototype') return;
    const vector = (this.seenByEntity[op.entity] ??= Object.create(null));
    if ((vector[op.deviceId] ?? 0) < op.lamport) vector[op.deviceId] = op.lamport;
  }

  /**
   * A host's persist may hand back the stored op (payload read from disk on use): keep that in place
   * of the in-memory one. Existing callbacks can return a row count or a driver result, and only the
   * same operation may replace it; persistence never changes its identity.
   */
  private keepStored(op: Op, result: unknown): void {
    if (!result || typeof result !== "object") return;
    const stored = result as Partial<Op>;
    const same =
      stored.opId === op.opId &&
      stored.entity === op.entity && stored.entityId === op.entityId &&
      stored.kind === op.kind && stored.lamport === op.lamport &&
      stored.deviceId === op.deviceId && stored.ts === op.ts;
    if (!same || stored === op || this.ops.get(op.opId) !== op) return;
    this.ops.set(op.opId, stored as Op);
    const key = recordKey(op.entity, op.entityId);
    if (this.winnerByRecord.get(key) === op) this.winnerByRecord.set(key, stored as Op);
  }

  private noteWinner(op: Op): void {
    const key = recordKey(op.entity, op.entityId);
    const current = this.winnerByRecord.get(key);
    if (!current || this.beats(op, current)) this.winnerByRecord.set(key, op);
  }

  /** Recompute the winning op for one record and push it to the materializer. */
  private rematerialize(entity: string, entityId: string): boolean {
    // The applied-winner proof is the op's identity, so an already-applied record is skipped before
    // its payload is read; a startup replay of a large, settled log otherwise reads every payload.
    const held = this.winnerByRecord.get(recordKey(entity, entityId));
    if (!held || this.opts.hasAppliedWinner?.(held)) return false;
    const winner = copyOp(held);
    const provenance = this.provenanceFor(entity, entityId);
    const applied =
      winner.kind === "delete"
        ? this.opts.materializer.remove(entity, entityId, provenance, winner)
        : this.opts.materializer.put(
            entity,
            entityId,
            winner.fields ?? {},
            provenance,
            winner,
          );
    if (applied === false) return false;
    this.opts.markAppliedWinner?.(winner);
    return true;
  }

  /**
   * Resolve immutable creation provenance independently of the latest LWW mutation.
   *
   * All new ops copy the first provenance. For a legacy record, fall back to the device that
   * authored its earliest retained op so a later editor is never silently relabelled as creator.
   */
  private provenanceFor(entity: string, entityId: string): RecordProvenance {
    const current = this.winnerByRecord.get(recordKey(entity, entityId));
    if (current?.provenance) return current.provenance;
    let earliest: Op | undefined;
    let earliestWithProvenance: Op | undefined;
    for (const op of this.ops.values()) {
      if (op.entity !== entity || op.entityId !== entityId) continue;
      if (!earliest || createdBefore(op, earliest)) earliest = op;
      if (
        isRecordProvenance(op.provenance) &&
        (!earliestWithProvenance || createdBefore(op, earliestWithProvenance))
      ) {
        earliestWithProvenance = op;
      }
    }
    if (earliestWithProvenance?.provenance)
      return earliestWithProvenance.provenance;
    if (earliest) {
      return {
        originDeviceId: earliest.deviceId,
        originDeviceName: earliest.deviceId,
      };
    }
    return createRecordProvenance({
      id: this.opts.deviceId,
      name:
        this.opts.getDeviceName?.() ||
        this.opts.deviceName ||
        this.opts.deviceId,
    });
  }

  /** Total ops held (diagnostics). */
  size(): number {
    return this.ops.size;
  }

  /**
   * Forget remote records that this host has not materialized.
   *
   * Some external entities use the op-log only as a destination-gated control plane. Their sender
   * owns retry state; a receiver owns a durable record only after it has the related bytes. Keeping a
   * control with no local materialization makes the receiver invent a second queue during startup
   * replay. The host supplies the ids it can actually materialize, while this owner supplies record
   * provenance and removes the complete history without duplicating either rule in a platform.
   */
  forgetUnmaterializedRemoteRecords(
    entity: string,
    materializedEntityIds: ReadonlySet<string>,
  ): { records: number; ops: number } {
    const entityIds = new Set<string>();
    for (const op of this.ops.values()) {
      if (op.entity === entity) entityIds.add(op.entityId);
    }
    const forgottenEntityIds = new Set<string>();
    for (const entityId of entityIds) {
      if (materializedEntityIds.has(entityId)) continue;
      if (
        this.provenanceFor(entity, entityId).originDeviceId ===
        this.opts.deviceId
      )
        continue;
      forgottenEntityIds.add(entityId);
    }
    if (forgottenEntityIds.size === 0) return { records: 0, ops: 0 };
    const opIds: string[] = [];
    for (const [opId, op] of this.ops) {
      if (op.entity === entity && forgottenEntityIds.has(op.entityId)) {
        opIds.push(opId);
      }
    }
    for (const opId of opIds) this.ops.delete(opId);
    for (const entityId of forgottenEntityIds) {
      this.winnerByRecord.delete(recordKey(entity, entityId));
    }
    this.opts.forget?.(opIds);
    return { records: forgottenEntityIds.size, ops: opIds.length };
  }

}

async function yieldingStateDigest(
  sortedIdentities: readonly string[],
  yieldToHost: () => Promise<void>,
): Promise<string> {
  const bytes = new TextEncoder().encode(sortedIdentities.join("\n"));
  const hash = sha256.create();
  for (let offset = 0; offset < bytes.length; offset += 1024) {
    hash.update(bytes.subarray(offset, offset + 1024));
    await yieldToHost();
  }
  return bytesToHex(hash.digest());
}

/**
 * A caller-owned copy of a held op, reading its payload exactly once.
 *
 * A stored op's `fields` may be a getter that reads and parses the row on every access. Spreading
 * the op and then testing and spreading `fields` again read it three times per copy. Same keys,
 * same order and same values as `{ ...op, fields: op.fields ? { ...op.fields } : undefined }`.
 */
function copyOp(op: Op): Op {
  const copy: Record<string, unknown> = {};
  let fields: Record<string, unknown> | undefined;
  let payloadRead = false;
  for (const key of Object.keys(op)) {
    if (key === "fields") {
      fields = op.fields;
      payloadRead = true;
      copy.fields = undefined; // Holds the key's position; set below.
    } else {
      copy[key] = (op as unknown as Record<string, unknown>)[key];
    }
  }
  if (!payloadRead) fields = op.fields;
  copy.fields = fields ? { ...fields } : undefined;
  return copy as unknown as Op;
}

function recordKey(entity: string, entityId: string): string {
  return `${entity}\u0000${entityId}`;
}
