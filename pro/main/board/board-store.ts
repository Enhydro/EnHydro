/** Board runs and messages in the app's encrypted database. */
import { randomUUID } from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import type {
  BoardAuthorKind,
  BoardMessage,
  BoardRun,
  NewBoardMessage,
  PauseReason,
  RunOutcome,
  RunState
} from '../../shared/board'

type NewBoardRun = Pick<BoardRun, 'projectId' | 'conversationId' | 'goal' | 'agents' | 'limits'>

export interface BoardStore {
  createRun(run: NewBoardRun): BoardRun
  getRun(id: string): BoardRun | null
  /** Newest first. */
  listRuns(): BoardRun[]
  setOutcome(id: string, outcome: RunOutcome): void
  markRunning(id: string): void
  setAgentPaused(runId: string, agentId: string, paused: boolean): void
  listPausedAgentIds(runId: string): string[]
  /** Runs left running by a closed app reopen paused. Returns how many. */
  pauseInterruptedRuns(): number
  appendMessage(message: NewBoardMessage): BoardMessage
  listMessages(runId: string): BoardMessage[]
}

/** An agent as stored: runs saved before agents had tools have none. */
type StoredAgent = Omit<BoardRun['agents'][number], 'tools'> & { tools?: string[] }

interface RunRow {
  id: string
  project_id: string | null
  conversation_id: string | null
  goal: string
  agents_json: string
  limits_json: string
  state: RunState
  pause_reason: PauseReason | null
  started_at: number
  ended_at: number | null
}

interface MessageRow {
  id: string
  run_id: string
  author_kind: BoardAuthorKind
  agent_id: string | null
  model: string | null
  reply_to: string | null
  mentions_json: string
  text: string
  tokens: number | null
  created_at: number
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS pro_board_runs (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    conversation_id TEXT,
    goal TEXT NOT NULL,
    agents_json TEXT NOT NULL,
    limits_json TEXT NOT NULL,
    state TEXT NOT NULL,
    pause_reason TEXT,
    started_at INTEGER NOT NULL,
    ended_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS pro_board_messages (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    run_id TEXT NOT NULL,
    author_kind TEXT NOT NULL,
    agent_id TEXT,
    model TEXT,
    reply_to TEXT,
    mentions_json TEXT NOT NULL,
    text TEXT NOT NULL,
    tokens INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS pro_board_messages_run ON pro_board_messages (run_id, seq);
  CREATE TABLE IF NOT EXISTS pro_board_paused_agents (
    run_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    PRIMARY KEY (run_id, agent_id)
  );
`

function toRun(row: RunRow): BoardRun {
  return {
    id: row.id,
    projectId: row.project_id,
    conversationId: row.conversation_id,
    goal: row.goal,
    agents: (JSON.parse(row.agents_json) as StoredAgent[]).map((agent) => ({
      ...agent,
      tools: agent.tools ?? []
    })),
    limits: JSON.parse(row.limits_json) as BoardRun['limits'],
    state: row.state,
    pauseReason: row.pause_reason,
    startedAt: row.started_at,
    endedAt: row.ended_at
  }
}

function toMessage(row: MessageRow): BoardMessage {
  return {
    id: row.id,
    runId: row.run_id,
    authorKind: row.author_kind,
    agentId: row.agent_id,
    model: row.model,
    replyTo: row.reply_to,
    mentions: JSON.parse(row.mentions_json) as string[],
    text: row.text,
    tokens: row.tokens,
    createdAt: row.created_at
  }
}

export function createBoardStore(api: Pick<ProMainApi, 'getDB' | 'runMigration'>): BoardStore {
  api.runMigration(SCHEMA)
  const db = api.getDB()

  const getRun = (id: string): BoardRun | null => {
    const row = db.prepare('SELECT * FROM pro_board_runs WHERE id = ?').get(id) as
      RunRow | undefined
    return row ? toRun(row) : null
  }

  return {
    getRun,
    listRuns() {
      const rows = db
        .prepare('SELECT * FROM pro_board_runs ORDER BY started_at DESC, rowid DESC')
        .all() as RunRow[]
      return rows.map(toRun)
    },
    markRunning(id) {
      db.prepare(
        `UPDATE pro_board_runs SET state = 'running', pause_reason = NULL, ended_at = NULL
         WHERE id = ?`
      ).run(id)
    },
    setAgentPaused(runId, agentId, paused) {
      const sql = paused
        ? 'INSERT OR IGNORE INTO pro_board_paused_agents (run_id, agent_id) VALUES (?, ?)'
        : 'DELETE FROM pro_board_paused_agents WHERE run_id = ? AND agent_id = ?'
      db.prepare(sql).run(runId, agentId)
    },
    listPausedAgentIds(runId) {
      const rows = db
        .prepare('SELECT agent_id FROM pro_board_paused_agents WHERE run_id = ?')
        .all(runId) as Array<{ agent_id: string }>
      return rows.map((row) => row.agent_id)
    },
    createRun(run) {
      const id = randomUUID()
      db.prepare(
        `INSERT INTO pro_board_runs
           (id, project_id, conversation_id, goal, agents_json, limits_json, state, started_at)
         VALUES (?, ?, ?, ?, ?, ?, 'running', ?)`
      ).run(
        id,
        run.projectId,
        run.conversationId,
        run.goal,
        JSON.stringify(run.agents),
        JSON.stringify(run.limits),
        Date.now()
      )
      return {
        ...run,
        id,
        state: 'running',
        pauseReason: null,
        startedAt: getRun(id)!.startedAt,
        endedAt: null
      }
    },
    setOutcome(id, outcome) {
      db.prepare(
        'UPDATE pro_board_runs SET state = ?, pause_reason = ?, ended_at = ? WHERE id = ?'
      ).run(
        outcome.state,
        outcome.state === 'paused' ? outcome.reason : null,
        outcome.state === 'stopped' ? Date.now() : null,
        id
      )
    },
    pauseInterruptedRuns() {
      return db
        .prepare(
          `UPDATE pro_board_runs SET state = 'paused', pause_reason = 'app-closed'
           WHERE state = 'running'`
        )
        .run().changes
    },
    appendMessage(message) {
      const saved: BoardMessage = { ...message, id: randomUUID(), createdAt: Date.now() }
      db.prepare(
        `INSERT INTO pro_board_messages
           (id, run_id, author_kind, agent_id, model, reply_to, mentions_json, text, tokens,
            created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        saved.id,
        saved.runId,
        saved.authorKind,
        saved.agentId,
        saved.model,
        saved.replyTo,
        JSON.stringify(saved.mentions),
        saved.text,
        saved.tokens,
        saved.createdAt
      )
      return saved
    },
    listMessages(runId) {
      const rows = db
        .prepare('SELECT * FROM pro_board_messages WHERE run_id = ? ORDER BY seq')
        .all(runId) as MessageRow[]
      return rows.map(toMessage)
    }
  }
}
