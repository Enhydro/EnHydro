import {
  REMOVE_WINS_ENTITIES,
  type EntityVersionVector,
  type Op,
} from "./oplog";
import { isRecordProvenance, type RecordProvenance } from "./record-provenance";

/**
 * The op-log's storage: ONE schema, ONE set of statements, for every platform.
 *
 * This exists because the two hosts had drifted into different answers for the same question. Desktop
 * persisted ops as SQLite rows with an index. Mobile kept the entire log in a single AsyncStorage
 * value and rewrote all of it - JSON.stringify of every op - on every append. On device that log had
 * grown to 1,752 ops, and rebuilding state from it blocked the JS thread for eleven seconds and got
 * the app killed by iOS.
 *
 * Neither host was wrong about SQLite; only one of them had got round to it. So the schema and the
 * queries move HERE, and a host supplies nothing but a driver. Two hosts cannot drift on something
 * neither of them owns.
 *
 * Deliberately NOT an ORM and not a query builder: ops are an append-only table with one index, and
 * the value of writing it once is that the SQL is identical everywhere.
 */

/**
 * The smallest surface a host's SQLite binding must expose.
 *
 * Satisfied by better-sqlite3 (desktop, via a thin wrapper) and op-sqlite (mobile) alike. Sync rather
 * than async because both bindings are synchronous, and pretending otherwise would put a promise
 * between the op-log and its durability for no reason.
 */
export interface OpStoreDriver {
  /** Run one or more statements with no result — schema work. */
  exec(sql: string): void;
  /** Run a parameterised statement with no result. */
  run(sql: string, params?: readonly unknown[]): void;
  /** Run a parameterised query and return its rows. */
  all<TRow>(sql: string, params?: readonly unknown[]): TRow[];
}

interface OpRow {
  op_id: string;
  entity: string;
  entity_id: string;
  kind: string;
  fields: string | null;
  lamport: number;
  device_id: string;
  ts: number;
  provenance: string | null;
}

/**
 * A variable list has a bound on how many placeholders one statement may carry, and the first
 * targeted retirement on a long-lived install can drop many external control ops at once.
 */
const DELETE_CHUNK = 500;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS sync_ops (
    op_id TEXT PRIMARY KEY,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    fields TEXT,
    lamport INTEGER NOT NULL,
    device_id TEXT NOT NULL,
    ts INTEGER NOT NULL,
    provenance TEXT
  );
  CREATE INDEX IF NOT EXISTS sync_ops_entity ON sync_ops (entity, entity_id);
  CREATE TABLE IF NOT EXISTS sync_applied_winners (
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    op_id TEXT NOT NULL,
    PRIMARY KEY (entity, entity_id)
  );
  CREATE TABLE IF NOT EXISTS sync_op_watermarks (
    entity TEXT NOT NULL,
    device_id TEXT NOT NULL,
    lamport INTEGER NOT NULL,
    PRIMARY KEY (entity, device_id)
  );
`;

/** Create the table and index if they are not there. Safe to call on every launch. */
export function migrateOpStore(driver: OpStoreDriver): void {
  driver.exec(SCHEMA);
  // Seed the durable receive position for databases created before watermarks were added.
  driver.exec(`
    INSERT INTO sync_op_watermarks (entity, device_id, lamport)
    SELECT entity, device_id, MAX(lamport)
      FROM sync_ops
     GROUP BY entity, device_id
    ON CONFLICT(entity, device_id) DO UPDATE SET
      lamport = MAX(sync_op_watermarks.lamport, excluded.lamport);
  `);
  // A column added after the table shipped. PRAGMA rather than a version number, so a device that
  // skipped a release still lands in the right shape.
  //
  // Only acted on when the PRAGMA actually answered. An empty result means we could not inspect the
  // table - not that the column is missing - and CREATE TABLE above already declares it, so adding it
  // again fails with "duplicate column name" and takes the whole migration down with it.
  const columns = driver.all<{ name: string }>("PRAGMA table_info(sync_ops)");
  if (
    columns.length > 0 &&
    !columns.some(({ name }) => name === "provenance")
  ) {
    driver.exec("ALTER TABLE sync_ops ADD COLUMN provenance TEXT");
  }
  // Lookup indexes only, created after `provenance` is guaranteed to exist. Additive and idempotent:
  // an older build opens, reads and writes the same tables and simply maintains these as well.
  //
  // `sync_ops_winner` covers every column the metadata-only startup loads read, so they never touch
  // the table rows - whose large `fields` payloads sit, in overflow pages, BEFORE `provenance`.
  // `sync_applied_winners_op` serves the op-id DELETE in `forgetOps`, which the record-keyed primary
  // key cannot.
  driver.exec(`
    CREATE INDEX IF NOT EXISTS sync_ops_winner ON sync_ops
      (entity, entity_id, lamport DESC, device_id DESC, op_id DESC, kind, ts, provenance);
    CREATE INDEX IF NOT EXISTS sync_applied_winners_op ON sync_applied_winners (op_id);
  `);
}

const rowToOp = (row: OpRow): Op => {
  const provenance = row.provenance
    ? (JSON.parse(row.provenance) as unknown)
    : undefined;
  return {
    opId: row.op_id,
    entity: row.entity,
    entityId: row.entity_id,
    kind: row.kind === "delete" ? "delete" : "put",
    ...(row.fields
      ? { fields: JSON.parse(row.fields) as Record<string, unknown> }
      : {}),
    lamport: Number(row.lamport),
    deviceId: row.device_id,
    ts: Number(row.ts),
    // Validated, not trusted: a row written by an older build may carry a shape this one does not
    // recognise, and a bad provenance must not take the whole log's load down with it.
    ...(isRecordProvenance(provenance)
      ? { provenance: provenance as RecordProvenance }
      : {}),
  };
};

/**
 * Every op, oldest first.
 *
 * Ordered by lamport so a host replaying them applies causally-earlier changes first. The op-log
 * merges by last-writer-wins and does not depend on arrival order, but a stable order makes a
 * device's own log readable when something has gone wrong.
 */
export function loadOps(
  driver: OpStoreDriver,
  options: { lazyFields?: boolean } = {},
): Op[] {
  return driver
    .all<OpRow>(
      `SELECT op_id, entity, entity_id, kind, ${options.lazyFields ? "NULL AS fields" : "fields"}, lamport, device_id, ts, provenance
         FROM sync_ops ORDER BY lamport ASC, op_id ASC`,
    )
    .map(row => {
      const op = rowToOp(row);
      return options.lazyFields ? storedOp(driver, op) : op;
    });
}

/** Keep receipt metadata in memory; read an immutable payload only when it is used. */
function storedOp(driver: OpStoreDriver, op: Op): Op {
  if (op.kind === "delete") return op;
  const { fields: _fields, ...metadata } = op;
  return {
    ...metadata,
    get fields(): Record<string, unknown> | undefined {
      const [row] = driver.all<{ fields: string | null }>(
        "SELECT fields FROM sync_ops WHERE op_id = ?",
        [metadata.opId],
      );
      return row?.fields
        ? JSON.parse(row.fields) as Record<string, unknown>
        : undefined;
    },
  };
}

/**
 * Load only the current whole-record winners while retaining exact history on disk.
 *
 * Long-lived installations can hold many superseded whole-record snapshots. Parsing all of their
 * `fields` into a mobile JavaScript heap can exhaust Hermes before the in-memory log is usable. The
 * durable watermarks still preserve the exact receive position, and the untouched rows remain
 * available on disk; the runtime only needs each record's current winner.
 */
export function loadWinningOps(
  driver: OpStoreDriver,
  options: { lazyFields?: boolean } = {},
): Op[] {
  const removeWinsPlaceholders = REMOVE_WINS_ENTITIES.map(() => "?").join(", ");
  return driver
    .all<OpRow>(
      `WITH ranked AS (
         SELECT op_id, entity, entity_id, kind, ${options.lazyFields ? "NULL AS fields" : "fields"}, lamport, device_id, ts, provenance,
                ROW_NUMBER() OVER (
                  PARTITION BY entity, entity_id
                  ORDER BY
                    CASE
                      WHEN entity IN (${removeWinsPlaceholders}) AND kind = 'delete' THEN 1
                      ELSE 0
                    END DESC,
                    lamport DESC,
                    device_id DESC,
                    op_id DESC
                ) AS winner_rank
           FROM sync_ops
       )
       SELECT op_id, entity, entity_id, kind, fields, lamport, device_id, ts, provenance
         FROM ranked
        WHERE winner_rank = 1
        ORDER BY lamport ASC, op_id ASC`,
      REMOVE_WINS_ENTITIES,
    )
    .map(row => {
      const op = rowToOp(row);
      return options.lazyFields ? storedOp(driver, op) : op;
    });
}

/**
 * Persist one op.
 *
 * INSERT OR IGNORE because an op id is globally unique and immutable: re-persisting one is a no-op,
 * not a conflict. This is what makes ingest idempotent when a peer resends what we already hold.
 */
export function persistOp(
  driver: OpStoreDriver,
  op: Op,
  options: { lazyFields: true },
): Op;
export function persistOp(
  driver: OpStoreDriver,
  op: Op,
  options?: { lazyFields?: false },
): void;
export function persistOp(
  driver: OpStoreDriver,
  op: Op,
  options: { lazyFields?: boolean },
): Op | void;
export function persistOp(
  driver: OpStoreDriver,
  op: Op,
  options: { lazyFields?: boolean } = {},
): Op | void {
  driver.run(
    `INSERT OR IGNORE INTO sync_ops
       (op_id, entity, entity_id, kind, fields, lamport, device_id, ts, provenance)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      op.opId,
      op.entity,
      op.entityId,
      op.kind,
      op.fields ? JSON.stringify(op.fields) : null,
      op.lamport,
      op.deviceId,
      op.ts,
      op.provenance ? JSON.stringify(op.provenance) : null,
    ],
  );
  driver.run(
    `INSERT INTO sync_op_watermarks (entity, device_id, lamport)
     VALUES (?, ?, ?)
     ON CONFLICT(entity, device_id) DO UPDATE SET
       lamport = MAX(sync_op_watermarks.lamport, excluded.lamport)`,
    [op.entity, op.deviceId, op.lamport],
  );
  if (options.lazyFields) return storedOp(driver, op);
}

/** Durable per-entity receive position. This value must never move backwards. */
export function loadOpWatermarks(
  driver: OpStoreDriver,
): EntityVersionVector {
  const rows = driver.all<{
    entity: string;
    device_id: string;
    lamport: number;
  }>("SELECT entity, device_id, lamport FROM sync_op_watermarks");
  const watermarks: EntityVersionVector = {};
  for (const row of rows) {
    (watermarks[row.entity] ??= {})[row.device_id] = Number(row.lamport);
  }
  return watermarks;
}

export interface AppliedWinnerCheckpointStore {
  /** True only when this exact winning operation was already applied on this host. */
  has(op: Pick<Op, "entity" | "entityId" | "opId">): boolean;
  /** Record a successful materialization. A later winner replaces the checkpoint atomically. */
  mark(op: Pick<Op, "entity" | "entityId" | "opId">): void;
}

interface AppliedWinnerRow {
  entity: string;
  entity_id: string;
  op_id: string;
}

/**
 * Durable, host-local proof that a specific winning operation reached its materialized owner.
 *
 * A timestamp cannot provide this proof: clocks can tie, move backwards, or describe a losing op.
 * The op id is the replication identity, scoped by the record identity that it won for. The cache
 * avoids one SQLite read per record during startup; every write is persisted before the cache moves.
 */
export function createAppliedWinnerCheckpointStore(
  driver: OpStoreDriver,
): AppliedWinnerCheckpointStore {
  const key = (entity: string, entityId: string): string =>
    `${entity}\u0000${entityId}`;
  const held = new Map(
    driver
      .all<AppliedWinnerRow>(
        "SELECT entity, entity_id, op_id FROM sync_applied_winners",
      )
      .map((row) => [key(row.entity, row.entity_id), row.op_id] as const),
  );
  return {
    has: (op) => held.get(key(op.entity, op.entityId)) === op.opId,
    mark: (op) => {
      driver.run(
        `INSERT INTO sync_applied_winners (entity, entity_id, op_id)
         VALUES (?, ?, ?)
         ON CONFLICT(entity, entity_id) DO UPDATE SET op_id = excluded.op_id`,
        [op.entity, op.entityId, op.opId],
      );
      held.set(key(op.entity, op.entityId), op.opId);
    },
  };
}

/** Drop ops the log has compacted away, in chunks SQLite will accept. */
export function forgetOps(
  driver: OpStoreDriver,
  opIds: readonly string[],
): void {
  for (let at = 0; at < opIds.length; at += DELETE_CHUNK) {
    const batch = opIds.slice(at, at + DELETE_CHUNK);
    driver.run(
      `DELETE FROM sync_ops WHERE op_id IN (${batch.map(() => "?").join(",")})`,
      batch,
    );
    driver.run(
      `DELETE FROM sync_applied_winners WHERE op_id IN (${batch.map(() => "?").join(",")})`,
      batch,
    );
  }
}

/** How many ops are stored. For diagnostics, and to decide whether a migration has work to do. */
export function countOps(driver: OpStoreDriver): number {
  const rows = driver.all<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sync_ops",
  );
  return Number(rows[0]?.n ?? 0);
}
