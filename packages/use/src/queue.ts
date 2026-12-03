/**
 * The durable queue - the goqite/sqliteq pattern on the host's SQLite.
 *
 * SQS-style semantics: enqueue (deduped by idempotency key), receive (an
 * atomic lease with a visibility timeout), extend (for long work), complete,
 * release. A message whose lease expires becomes deliverable again, so a
 * crashed worker never strands work; a held lease blocks a second worker, so
 * two workers never run the same message.
 *
 * Platform-free: the queue owns its SQL but talks through the tiny SqlDriver
 * interface below. Desktop injects better-sqlite3; mobile injects its own
 * SQLite. Atomicity comes from single-statement UPDATE ... RETURNING, so the
 * driver needs no transaction API.
 */

export interface SqlDriver {
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
}

export interface QueueMessage {
  id: string
  idempotencyKey: string
  /** Opaque to the queue - the engine stores the ActionRecord JSON here. */
  body: string
  /** Delivery attempts consumed (incremented on each successful receive). */
  attempts: number
  /** Epoch ms until which the current lease holds; null when not leased. */
  leasedUntil: number | null
  /** Epoch ms before which the message is not deliverable; null = run now. */
  triggerAt: number | null
  createdAt: number
  updatedAt: number
}

export interface DurableQueueOptions {
  /** How long a received message stays invisible to other workers. Default 30s. */
  visibilityMs?: number
  /** Injectable clock, so tests advance time instead of sleeping. */
  now?: () => number
}

interface Row {
  id: string
  idempotency_key: string
  body: string
  attempts: number
  leased_until: number | null
  trigger_at: number | null
  created_at: number
  updated_at: number
}

const toMessage = (row: Row): QueueMessage => ({
  id: row.id,
  idempotencyKey: row.idempotency_key,
  body: row.body,
  attempts: row.attempts,
  leasedUntil: row.leased_until,
  triggerAt: row.trigger_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at
})

export class DurableQueue {
  private readonly visibilityMs: number
  private readonly now: () => number

  constructor(
    private readonly db: SqlDriver,
    options: DurableQueueOptions = {}
  ) {
    this.visibilityMs = options.visibilityMs ?? 30_000
    this.now = options.now ?? Date.now
  }

  /** Idempotent; hosts call it once at startup. */
  async migrate(): Promise<void> {
    await this.db.run(
      `CREATE TABLE IF NOT EXISTS use_queue (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT NOT NULL UNIQUE,
        body TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        leased_until INTEGER,
        trigger_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
    await this.db.run(
      `CREATE INDEX IF NOT EXISTS use_queue_eligible
       ON use_queue (leased_until, trigger_at, created_at)`
    )
  }

  /**
   * Enqueue once. A duplicate idempotency key is a no-op that reports
   * `enqueued: false` - the exactly-once guarantee starts here.
   */
  async enqueue(message: {
    id: string
    idempotencyKey: string
    body: string
    triggerAt?: number
  }): Promise<{ enqueued: boolean }> {
    const now = this.now()
    const result = await this.db.run(
      `INSERT INTO use_queue (id, idempotency_key, body, attempts, leased_until, trigger_at, created_at, updated_at)
       VALUES (?, ?, ?, 0, NULL, ?, ?, ?)
       ON CONFLICT(idempotency_key) DO NOTHING`,
      [message.id, message.idempotencyKey, message.body, message.triggerAt ?? null, now, now]
    )
    return { enqueued: result.changes > 0 }
  }

  /**
   * Atomically lease the oldest eligible message: not leased (or lease
   * expired), and past its trigger time. Returns undefined when nothing is
   * due - including while another worker holds a live lease.
   */
  async receive(): Promise<QueueMessage | undefined> {
    const now = this.now()
    const row = await this.db.get<Row>(
      `UPDATE use_queue
       SET leased_until = ?, attempts = attempts + 1, updated_at = ?
       WHERE id = (
         SELECT id FROM use_queue
         WHERE (leased_until IS NULL OR leased_until <= ?)
           AND (trigger_at IS NULL OR trigger_at <= ?)
         ORDER BY created_at ASC, id ASC
         LIMIT 1
       )
       RETURNING *`,
      [now + this.visibilityMs, now, now, now]
    )
    return row ? toMessage(row) : undefined
  }

  /** Push the lease out for long-running work (the auto-extend loop calls this). */
  async extend(id: string): Promise<boolean> {
    const now = this.now()
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = ?, updated_at = ?
       WHERE id = ? AND leased_until IS NOT NULL AND leased_until > ?`,
      [now + this.visibilityMs, now, id, now]
    )
    return result.changes > 0
  }

  /** Persist an updated body (the engine checkpoints record + snapshot here). */
  async update(id: string, body: string): Promise<boolean> {
    const result = await this.db.run(`UPDATE use_queue SET body = ?, updated_at = ? WHERE id = ?`, [
      body,
      this.now(),
      id
    ])
    return result.changes > 0
  }

  /** The message is done - remove it. */
  async complete(id: string): Promise<boolean> {
    const result = await this.db.run(`DELETE FROM use_queue WHERE id = ?`, [id])
    return result.changes > 0
  }

  /**
   * Clear every lease. For single-worker hosts at startup: leases held by a
   * previous (crashed or quit) process are provably stale because only one
   * worker ever runs, so waiting out their visibility window is pure delay.
   */
  async releaseAll(): Promise<number> {
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = NULL, updated_at = ? WHERE leased_until IS NOT NULL`,
      [this.now()]
    )
    return result.changes
  }

  /** Give the lease back early so the message is immediately deliverable again. */
  async release(id: string): Promise<boolean> {
    const now = this.now()
    const result = await this.db.run(
      `UPDATE use_queue SET leased_until = NULL, updated_at = ? WHERE id = ? AND leased_until IS NOT NULL`,
      [now, id]
    )
    return result.changes > 0
  }

  /** Queue depth (all messages, leased or not) - for health surfaces. */
  async size(): Promise<number> {
    const row = await this.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM use_queue`)
    return row?.n ?? 0
  }
}
