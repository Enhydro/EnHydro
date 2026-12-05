/** Board runs and messages in the app's encrypted database. */
import { randomUUID } from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import {
  DEFAULT_RUN_LIMITS,
  type BoardAuthorKind,
  type BoardMessage,
  type BoardRun,
  type NewBoardMessage,
  type PauseReason,
  type RunOutcome,
  type RunState
} from '../../shared/board'

type NewBoardRun = Pick<BoardRun, 'projectId' | 'conversationId' | 'goal' | 'agents' | 'limits'>

export interface BoardStore {
  createRun(run: NewBoardRun): BoardRun
  getRun(id: string): BoardRun | null
  openChatRun(conversationId: string): BoardRun | null
  /** Newest first. */
  listRuns(): BoardRun[]
  setOutcome(id: string, outcome: RunOutcome): void
  markRunning(id: string, limits: BoardRun['limits']): void
  setAgents(id: string, agents: BoardRun['agents']): void
  setAgentPaused(runId: string, agentId: string, paused: boolean): void
  listPausedAgentIds(runId: string): string[]
  /** Runs left running by a closed app reopen paused. Returns how many. */
  pauseInterruptedRuns(): number
  appendMessage(message: NewBoardMessage): BoardMessage
  setPinned(messageId: string, pinned: boolean): void
  listMessages(runId: string): BoardMessage[]
  /** Removes the run with its messages, their pins and token estimates, and its paused agents. */
  deleteRun(id: string): void
}

/** An agent as stored: older runs were saved before agents had tools or skills. */
type StoredAgent = Omit<BoardRun['agents'][number], 'tools' | 'skills'> & {
  tools?: string[]
  skills?: string[]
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
  pinned: 0 | 1
  estimated_tokens: 0 | 1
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
  CREATE TABLE IF NOT EXISTS pro_board_pins (
    message_id TEXT PRIMARY KEY
  );
  CREATE TABLE IF NOT EXISTS pro_board_estimated_tokens (
    message_id TEXT PRIMARY KEY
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
      tools: agent.tools ?? [],
      skills: agent.skills ?? []
    })),
    limits: {
      ...DEFAULT_RUN_LIMITS,
      ...(JSON.parse(row.limits_json) as Partial<BoardRun['limits']>)
    },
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
    ...(row.estimated_tokens === 1 ? { estimatedTokens: true } : {}),
    createdAt: row.created_at,
    pinned: row.pinned === 1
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
    openChatRun(conversationId) {
      const row = db
        .prepare(
          `SELECT * FROM pro_board_runs WHERE conversation_id = ? AND state <> 'stopped'
           AND (pause_reason IS NULL OR pause_reason NOT IN ('turn-limit', 'token-limit'))
           ORDER BY rowid DESC LIMIT 1`
        )
        .get(conversationId) as RunRow | undefined
      return row ? toRun(row) : null
    },
    listRuns() {
      const rows = db
        .prepare('SELECT * FROM pro_board_runs ORDER BY started_at DESC, rowid DESC')
        .all() as RunRow[]
      return rows.map(toRun)
    },
    markRunning(id, limits) {
      db.prepare(
        `UPDATE pro_board_runs SET state = 'running', pause_reason = NULL, ended_at = NULL, limits_json = ?
         WHERE id = ?`
      ).run(JSON.stringify(limits), id)
    },
    setAgents(id, agents) {
      db.prepare('UPDATE pro_board_runs SET agents_json = ? WHERE id = ?').run(
        JSON.stringify(agents),
        id
      )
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
    appendMessage: db.transaction((message: NewBoardMessage): BoardMessage => {
      const saved: BoardMessage = {
        ...message,
        id: randomUUID(),
        createdAt: Date.now(),
        pinned: false
      }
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
      if (saved.estimatedTokens) {
        db.prepare('INSERT INTO pro_board_estimated_tokens (message_id) VALUES (?)').run(saved.id)
      }
      return saved
    }),
    deleteRun: db.transaction((id: string): void => {
      const ofRun = 'message_id IN (SELECT id FROM pro_board_messages WHERE run_id = ?)'
      db.prepare(`DELETE FROM pro_board_pins WHERE ${ofRun}`).run(id)
      db.prepare(`DELETE FROM pro_board_estimated_tokens WHERE ${ofRun}`).run(id)
      db.prepare('DELETE FROM pro_board_messages WHERE run_id = ?').run(id)
      db.prepare('DELETE FROM pro_board_paused_agents WHERE run_id = ?').run(id)
      db.prepare('DELETE FROM pro_board_runs WHERE id = ?').run(id)
    }),
    setPinned(messageId, pinned) {
      const sql = pinned
        ? 'INSERT OR IGNORE INTO pro_board_pins (message_id) VALUES (?)'
        : 'DELETE FROM pro_board_pins WHERE message_id = ?'
      db.prepare(sql).run(messageId)
    },
    listMessages(runId) {
      const rows = db
        .prepare(
          `SELECT message.*, pin.message_id IS NOT NULL AS pinned,
                  estimate.message_id IS NOT NULL AS estimated_tokens
           FROM pro_board_messages AS message
           LEFT JOIN pro_board_pins AS pin ON pin.message_id = message.id
           LEFT JOIN pro_board_estimated_tokens AS estimate ON estimate.message_id = message.id
           WHERE message.run_id = ? ORDER BY message.seq`
        )
        .all(runId) as MessageRow[]
      return rows.map(toMessage)
    }
  }
}
