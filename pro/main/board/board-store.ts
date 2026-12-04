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
  setOutcome(id: string, outcome: RunOutcome): void
  /** Runs left running by a closed app reopen paused. Returns how many. */
  pauseInterruptedRuns(): number
  appendMessage(message: NewBoardMessage): BoardMessage
  listMessages(runId: string): BoardMessage[]
}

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
`

function toRun(row: RunRow): BoardRun {
  return {
    id: row.id,
    projectId: row.project_id,
    conversationId: row.conversation_id,
    goal: row.goal,
    agents: JSON.parse(row.agents_json) as BoardRun['agents'],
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
