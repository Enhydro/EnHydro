import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'

function addColumnIfMissing(
  db: ReturnType<ProMainApi['getDB']>,
  table: string,
  column: string,
  definition: string
): void {
  try {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>
    if (cols.length > 0 && !cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
    }
  } catch {
    // Table may not exist yet or column already added
  }
}

export function ensureProCrmSchema(api: ProMainApi): void {
  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS pro_kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS frames (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts DATETIME DEFAULT CURRENT_TIMESTAMP,
      surface TEXT,
      app TEXT,
      window_title TEXT,
      url TEXT,
      image_path TEXT,
      text TEXT,
      source TEXT,
      processing_status TEXT NOT NULL DEFAULT 'observed',
      processing_error TEXT,
      processing_error_code TEXT,
      processed_at DATETIME,
      attempt_count INTEGER NOT NULL DEFAULT 0,
      transient_failure_count INTEGER NOT NULL DEFAULT 0,
      retry_after DATETIME,
      blocked_min_context INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_frames_ts ON frames(ts);
    CREATE INDEX IF NOT EXISTS idx_frames_image_path ON frames(image_path);

    CREATE TABLE IF NOT EXISTS observations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      summary TEXT,
      surface TEXT,
      surface_app TEXT,
      url TEXT,
      category TEXT DEFAULT 'work',
      source_session_id TEXT,
      source_key TEXT,
      engagement REAL DEFAULT 0,
      salience REAL DEFAULT 0,
      ts DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_observations_ts ON observations(ts);

    CREATE TABLE IF NOT EXISTS observation_frames (
      observation_id INTEGER NOT NULL,
      frame_id INTEGER NOT NULL,
      PRIMARY KEY (observation_id, frame_id)
    );

    CREATE TABLE IF NOT EXISTS observation_entities (
      observation_id INTEGER NOT NULL,
      entity_id INTEGER NOT NULL,
      role TEXT,
      PRIMARY KEY (observation_id, entity_id)
    );

    CREATE TABLE IF NOT EXISTS entity_aliases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      value TEXT NOT NULL,
      UNIQUE(entity_id, kind, value)
    );

    CREATE TABLE IF NOT EXISTS deleted_entities (
      name TEXT NOT NULL COLLATE NOCASE,
      type TEXT NOT NULL DEFAULT 'Person',
      deleted_at INTEGER NOT NULL,
      PRIMARY KEY (name, type)
    );

    CREATE TABLE IF NOT EXISTS merge_dismissals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_a INTEGER NOT NULL,
      entity_b INTEGER NOT NULL,
      dismissed_at INTEGER NOT NULL,
      UNIQUE(entity_a, entity_b)
    );

    CREATE TABLE IF NOT EXISTS action_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      raw_text TEXT,
      due TEXT,
      due_at INTEGER,
      entity_name TEXT,
      entity_id INTEGER,
      source_app TEXT,
      source_summary TEXT,
      source_ts INTEGER,
      confidence REAL DEFAULT 0.8,
      status TEXT DEFAULT 'open',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items(status);

    CREATE TABLE IF NOT EXISTS meetings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      transcript TEXT,
      summary TEXT,
      audio_path TEXT,
      started_at INTEGER,
      ended_at INTEGER,
      duration_sec INTEGER,
      created_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      start_ts INTEGER NOT NULL,
      end_ts INTEGER,
      source TEXT DEFAULT 'local',
      attendees_json TEXT DEFAULT '[]',
      location TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS day_journals (
      day_start_sec INTEGER PRIMARY KEY,
      text TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS day_plans (
      day_start_sec INTEGER PRIMARY KEY,
      plan_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    `
  )

  const db = api.getDB()
  addColumnIfMissing(db, 'entities', 'hidden', 'INTEGER NOT NULL DEFAULT 0')
  addColumnIfMissing(db, 'entities', 'parent_id', 'INTEGER')
  addColumnIfMissing(db, 'entities', 'photo_path', 'TEXT')
  addColumnIfMissing(db, 'entities', 'confirmed', 'INTEGER NOT NULL DEFAULT 0')
  addColumnIfMissing(db, 'action_items', 'due_at', 'INTEGER')
}

export function getProKv<T>(api: ProMainApi, key: string, fallback: T): T {
  try {
    const row = api
      .getDB()
      .prepare('SELECT value FROM pro_kv WHERE key = ?')
      .get(key) as { value: string } | undefined
    if (!row) return fallback
    return JSON.parse(row.value) as T
  } catch {
    return fallback
  }
}

export function setProKv(api: ProMainApi, key: string, value: unknown): void {
  api
    .getDB()
    .prepare(
      `INSERT INTO pro_kv (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .run(key, JSON.stringify(value), Date.now())
}
