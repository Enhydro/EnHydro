import { BrowserWindow } from 'electron'
import { isActionGateParked, resolveActionGate } from '@offgrid/core/main/actions/gate-host'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { executeGodMutation } from '../god/god-tools'

export interface ApprovalRecord {
  id: number
  actionId: string
  kind: string
  title: string
  detail: string
  source: string
  connector: string
  connectorId: number
  tool: string
  args: Record<string, unknown>
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed'
  reason: string | null
  conversationId: string | null
  createdAt: number
  resolvedAt: number | null
  /** Pending, with its action parked at the gate now, so approving it runs it. */
  waiting: boolean
}

const CHANGED_CHANNEL = 'pro:mcp-approvals:changed'
const SECRETARY_PREFS_KEY = 'secretary:prefs:doc'

function broadcastApprovalsChanged(): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(CHANGED_CHANNEL)
      win.webContents.send('approvals:changed')
    }
  }
}

function mapRow(row: Record<string, unknown>): ApprovalRecord {
  let args: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(String(row.args_json ?? '{}')) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      args = parsed as Record<string, unknown>
    }
  } catch {
    args = {}
  }
  const actionId = String(row.action_id)
  const status = (row.status ?? 'pending') as ApprovalRecord['status']
  return {
    id: Number(row.id),
    actionId,
    kind: String(row.kind ?? 'mcp'),
    title: String(row.title ?? ''),
    detail: String(row.detail ?? ''),
    source: String(row.source ?? ''),
    connector: String(row.connector ?? ''),
    connectorId: Number(row.connector_id ?? 0),
    tool: String(row.tool ?? ''),
    args,
    status,
    reason: row.reason ? String(row.reason) : null,
    conversationId: row.conversation_id ? String(row.conversation_id) : null,
    createdAt: Number(row.created_at ?? Date.now()),
    resolvedAt: row.resolved_at ? Number(row.resolved_at) : null,
    waiting: status === 'pending' && (isActionGateParked(actionId) || actionId.startsWith('god_'))
  }
}

export function registerApprovalsService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS pro_approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_id TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL DEFAULT 'mcp',
      title TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '',
      connector TEXT NOT NULL DEFAULT '',
      connector_id INTEGER NOT NULL DEFAULT 0,
      tool TEXT NOT NULL DEFAULT '',
      args_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      reason TEXT,
      conversation_id TEXT,
      created_at INTEGER NOT NULL,
      resolved_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS pro_approval_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      approval_id INTEGER NOT NULL,
      event TEXT NOT NULL,
      detail TEXT,
      created_at INTEGER NOT NULL
    );
    `
  )

  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  const logAudit = (approvalId: number, event: string, detail?: string): void => {
    db()
      .prepare(
        'INSERT INTO pro_approval_audit (approval_id, event, detail, created_at) VALUES (?, ?, ?, ?)'
      )
      .run(approvalId, event, detail ?? null, Date.now())
  }

  /** An action offered again keeps its row, which must agree with what the gate is about to do:
   *  a rejection stands, and anything else that was already finished is asked again. */
  const reofferApproval = (
    actionId: string,
    payload: {
      kind: string
      title: string
      detail: string
      source: string
      connector: string
      connectorId: number
      tool: string
      argsJson: string
    }
  ): void => {
    const row = db()
      .prepare('SELECT id, status FROM pro_approvals WHERE action_id = ?')
      .get(actionId) as { id: number; status: ApprovalRecord['status'] } | undefined
    if (!row) return
    if (row.status === 'rejected') {
      // The gate parks as soon as this proposal returns, so the rejection follows it.
      queueMicrotask(() =>
        resolveActionGate(actionId, {
          kind: 'reject',
          reason: 'You rejected this action, so it did not run.'
        })
      )
      return
    }
    if (row.status === 'pending') {
      db()
        .prepare(
          `UPDATE pro_approvals
           SET status = 'pending', kind = ?, title = ?, detail = ?, source = ?, connector = ?, connector_id = ?, tool = ?, args_json = ?
           WHERE id = ?`
        )
        .run(
          payload.kind,
          payload.title,
          payload.detail,
          payload.source,
          payload.connector,
          payload.connectorId,
          payload.tool,
          payload.argsJson,
          row.id
        )
      return
    }
    db()
      .prepare(
        `UPDATE pro_approvals
         SET status = 'pending', kind = ?, title = ?, detail = ?, source = ?, connector = ?, connector_id = ?, tool = ?, args_json = ?,
             resolved_at = NULL
         WHERE id = ?`
      )
      .run(
        payload.kind,
        payload.title,
        payload.detail,
        payload.source,
        payload.connector,
        payload.connectorId,
        payload.tool,
        payload.argsJson,
        row.id
      )
    logAudit(row.id, 'asked_again')
  }

  const proposeApproval = (request: unknown): boolean | undefined => {
    if (typeof request !== 'object' || request === null) return undefined
    const v = request as Record<string, unknown>
    const actionId =
      typeof v.actionId === 'string'
        ? v.actionId
        : `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const title = typeof v.title === 'string' ? v.title : 'Pending action'
    const detail = typeof v.detail === 'string' ? v.detail : ''
    const source = typeof v.source === 'string' ? v.source : 'assistant'
    const connector = typeof v.connector === 'string' ? v.connector : ''
    const connectorId = Number.isSafeInteger(v.connectorId) ? Number(v.connectorId) : 0
    const tool = typeof v.tool === 'string' ? v.tool : ''
    const kind = typeof v.kind === 'string' ? v.kind : 'mcp'
    const args =
      typeof v.args === 'object' && v.args !== null && !Array.isArray(v.args)
        ? (v.args as Record<string, unknown>)
        : {}

    // Match strict MCP mutation contract when kind === 'mcp'
    if (
      kind === 'mcp' &&
      v.actionType === 'connector' &&
      !['mutate', 'irreversible'].includes(String(v.risk))
    ) {
      return undefined
    }

    const argsJson = JSON.stringify(args)
    const now = Date.now()
    const info = db()
      .prepare(
        `INSERT OR IGNORE INTO pro_approvals
          (action_id, kind, title, detail, source, connector, connector_id, tool, args_json, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
      .run(
        actionId,
        kind,
        title,
        detail,
        source,
        connector,
        connectorId,
        tool,
        argsJson,
        now
      )

    if (info.changes > 0) logAudit(Number(info.lastInsertRowid), 'proposed', title)
    else {
      reofferApproval(actionId, {
        kind,
        title,
        detail,
        source,
        connector,
        connectorId,
        tool,
        argsJson
      })
    }
    // An action offered again (after a restart) keeps its row; it is waiting again all the same.
    broadcastApprovalsChanged()
    return true
  }

  api.registerHook(HOOKS.actionsProposeApproval, proposeApproval)
  api.registerHook(HOOKS.legacyMcpProposeApproval, proposeApproval)

  api.registerHook(HOOKS.actionsWithdrawApproval, (actionId: unknown, reason: unknown) => {
    if (typeof actionId !== 'string' || typeof reason !== 'string') return
    const row = db()
      .prepare(`SELECT id FROM pro_approvals WHERE action_id = ? AND status = 'pending'`)
      .get(actionId) as { id: number } | undefined
    if (!row) return
    const res = db()
      .prepare(
        `UPDATE pro_approvals SET status = 'rejected', reason = ?, resolved_at = ?
         WHERE action_id = ? AND status = 'pending'`
      )
      .run(reason, Date.now(), actionId)
    if (res.changes !== 1) return
    logAudit(row.id, 'withdrawn', reason)
    broadcastApprovalsChanged()
  })

  api.registerHook(HOOKS.actionsResolveChatDecision, async () => null)

  api.registerHook(HOOKS.actionsObserveTaskResult, (task: unknown) => {
    if (!task || typeof task !== 'object') return
    const t = task as { id?: string; status?: string }
    if (!t.id || !t.status) return
    if (t.status === 'completed' || t.status === 'failed') {
      const status = t.status === 'completed' ? 'executed' : 'failed'
      db()
        .prepare('UPDATE pro_approvals SET status = ?, resolved_at = ? WHERE action_id = ?')
        .run(status, Date.now(), t.id)
      broadcastApprovalsChanged()
    }
  })

  api.registerHook(
    HOOKS.actionsObserveChatToolResult,
    (
      _conversationId: string,
      call?: { name?: string; status?: string; result?: string } | null
    ) => {
      if (!call?.name) return
      const pending = db()
        .prepare(
          `SELECT id FROM pro_approvals WHERE tool = ? AND status = 'approved' ORDER BY resolved_at DESC LIMIT 1`
        )
        .get(call.name) as { id: number } | undefined
      if (pending) {
        const nextStatus = call.status === 'failed' ? 'failed' : 'executed'
        db().prepare('UPDATE pro_approvals SET status = ? WHERE id = ?').run(nextStatus, pending.id)
        logAudit(pending.id, nextStatus, call.result?.slice(0, 400))
        broadcastApprovalsChanged()
      }
    }
  )

  // Legacy/MCP approvals IPC (kept for full compatibility)
  api.registerIpcHandler('pro:mcp-approvals:list', () => {
    const rows = db()
      .prepare(`SELECT * FROM pro_approvals WHERE status = 'pending' ORDER BY created_at DESC`)
      .all() as Array<Record<string, unknown>>
    return rows.map(mapRow)
  })

  api.registerIpcHandler(
    'pro:mcp-approvals:resolve',
    (_event, actionId: unknown, decision: unknown) => {
      if (typeof actionId !== 'string' || (decision !== 'approve' && decision !== 'reject')) {
        return false
      }
      const row = db()
        .prepare(`SELECT id FROM pro_approvals WHERE action_id = ? AND status = 'pending'`)
        .get(actionId) as { id: number } | undefined
      if (!row) return false

      const resolved = resolveActionGate(
        actionId,
        decision === 'approve'
          ? { kind: 'approve' }
          : { kind: 'reject', reason: 'Declined in the MCP approvals queue.' }
      )
      if (!resolved) return false

      const status = decision === 'approve' ? 'approved' : 'rejected'
      db()
        .prepare('UPDATE pro_approvals SET status = ?, resolved_at = ? WHERE id = ?')
        .run(status, Date.now(), row.id)
      logAudit(row.id, status)
      broadcastApprovalsChanged()
      return true
    }
  )

  // Standard Approvals IPC
  api.registerIpcHandler('approvals:list', (_e, status?: unknown) => {
    const rows = (
      typeof status === 'string' && status && status !== 'all'
        ? db()
            .prepare('SELECT * FROM pro_approvals WHERE status = ? ORDER BY created_at DESC')
            .all(status)
        : db().prepare('SELECT * FROM pro_approvals ORDER BY created_at DESC').all()
    ) as Array<Record<string, unknown>>
    return rows.map(mapRow)
  })

  api.registerIpcHandler('approvals:provenance', (_e, id: unknown) => {
    const row = db().prepare('SELECT * FROM pro_approvals WHERE id = ?').get(Number(id)) as
      Record<string, unknown> | undefined
    if (!row) return null
    const audit = db()
      .prepare('SELECT * FROM pro_approval_audit WHERE approval_id = ? ORDER BY created_at ASC')
      .all(Number(id))
    return { approval: mapRow(row), audit }
  })

  api.registerIpcHandler('approvals:execution-chat', (_e, id: unknown) => {
    const row = db()
      .prepare('SELECT conversation_id FROM pro_approvals WHERE id = ?')
      .get(Number(id)) as { conversation_id: string | null } | undefined
    return { conversationId: row?.conversation_id ?? null }
  })

  api.registerIpcHandler('approvals:approve', (_e, id: unknown) => {
    const numId = Number(id)
    const row = db()
      .prepare(
        `SELECT id, action_id, tool, args_json FROM pro_approvals WHERE id = ? AND status = 'pending'`
      )
      .get(numId) as
      | { id: number; action_id: string; tool: string; args_json: string }
      | undefined
    if (!row) return false
    if (resolveActionGate(row.action_id, { kind: 'approve' })) {
      const res = db()
        .prepare(
          `UPDATE pro_approvals SET status = 'approved', resolved_at = ? WHERE id = ? AND status = 'pending'`
        )
        .run(Date.now(), numId)
      if (res.changes !== 1) return false
      logAudit(numId, 'approved')
      broadcastApprovalsChanged()
      return true
    }
    // Durable fallback for God mutations that outlived an app restart.
    if (row.action_id.startsWith('god_')) {
      let parsedArgs: Record<string, unknown> = {}
      try {
        const raw = JSON.parse(row.args_json || '{}') as unknown
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          parsedArgs = raw as Record<string, unknown>
        }
      } catch {
        parsedArgs = {}
      }
      const toolName =
        row.tool.trim() || (typeof parsedArgs.tool === 'string' ? parsedArgs.tool.trim() : '')
      if (!toolName) return false
      try {
        const output = executeGodMutation(api, toolName, parsedArgs)
        const res = db()
          .prepare(
            `UPDATE pro_approvals SET status = 'executed', resolved_at = ? WHERE id = ? AND status = 'pending'`
          )
          .run(Date.now(), numId)
        if (res.changes !== 1) return false
        logAudit(numId, 'executed', output.slice(0, 400))
        broadcastApprovalsChanged()
        return true
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        db()
          .prepare(
            `UPDATE pro_approvals SET status = 'failed', reason = ?, resolved_at = ? WHERE id = ? AND status = 'pending'`
          )
          .run(msg, Date.now(), numId)
        logAudit(numId, 'failed', msg.slice(0, 400))
        broadcastApprovalsChanged()
        return false
      }
    }
    return false
  })

  // Atomic pending->approved claim so repeated calls never re-execute.
  // Only intent-bridge proposals are executed via Chat; parked actions must use approvals:approve.
  api.registerIpcHandler('approvals:approve-for-chat', (_e, id: unknown) => {
    const numId = Number(id)
    if (!Number.isFinite(numId)) return false
    const row = db()
      .prepare(`SELECT action_id, source FROM pro_approvals WHERE id = ? AND status = 'pending'`)
      .get(numId) as { action_id: string; source: string } | undefined
    if (!row || row.source !== 'intent-bridge') return false
    const res = db()
      .prepare(
        `UPDATE pro_approvals SET status = 'approved', resolved_at = ? WHERE id = ? AND status = 'pending'`
      )
      .run(Date.now(), numId)
    if (res.changes !== 1) return false
    logAudit(numId, 'approved_for_chat')
    broadcastApprovalsChanged()
    return true
  })

  api.registerIpcHandler('approvals:reject', (_e, id: unknown, reason?: unknown) => {
    const numId = Number(id)
    const cleanReason =
      typeof reason === 'string' && reason.trim() ? reason.trim() : 'Rejected by user.'
    const row = db()
      .prepare(`SELECT id, action_id FROM pro_approvals WHERE id = ? AND status = 'pending'`)
      .get(numId) as { id: number; action_id: string } | undefined
    if (!row) return false
    const res = db()
      .prepare(
        `UPDATE pro_approvals SET status = 'rejected', reason = ?, resolved_at = ? WHERE id = ? AND status = 'pending'`
      )
      .run(cleanReason, Date.now(), numId)
    if (res.changes !== 1) return false
    resolveActionGate(row.action_id, { kind: 'reject', reason: cleanReason })
    logAudit(numId, 'rejected', cleanReason)
    broadcastApprovalsChanged()
    return true
  })

  api.registerIpcHandler('approvals:audit', (_e, limit?: unknown) => {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50))
    return db()
      .prepare(
        `SELECT a.id, a.approval_id AS approvalId, a.event, a.detail, a.created_at AS createdAt,
                p.title, p.connector, p.tool
         FROM pro_approval_audit a
         LEFT JOIN pro_approvals p ON p.id = a.approval_id
         ORDER BY a.created_at DESC LIMIT ?`
      )
      .all(safeLimit)
  })

  // Secretary preferences
  api.registerIpcHandler('secretary:prefs:get', () =>
    getProKv<string>(api, SECRETARY_PREFS_KEY, '')
  )

  api.registerIpcHandler('secretary:prefs:set', (_e, doc: unknown) => {
    const text = String(doc ?? '')
    setProKv(api, SECRETARY_PREFS_KEY, text)
    return { ok: true, doc: text }
  })

  api.registerIpcHandler('secretary:prefs:distill', () => {
    const rejected = db()
      .prepare(
        `SELECT title, reason FROM pro_approvals WHERE status = 'rejected' ORDER BY resolved_at DESC LIMIT 10`
      )
      .all() as Array<{ title: string; reason: string | null }>
    const existing = getProKv<string>(api, SECRETARY_PREFS_KEY, '')
    if (rejected.length === 0) return { ok: true, doc: existing }
    const distilled = rejected
      .map((r) => `- Avoid: ${r.title}${r.reason ? ` (${r.reason})` : ''}`)
      .join('\n')
    const combined = existing ? `${existing}\n${distilled}` : distilled
    setProKv(api, SECRETARY_PREFS_KEY, combined)
    return { ok: true, doc: combined }
  })

  api.registerShutdownOwner('approvals', () => {
    const rows = db()
      .prepare(`SELECT action_id FROM pro_approvals WHERE status = 'pending'`)
      .all() as Array<{ action_id: string }>
    for (const r of rows) {
      resolveActionGate(r.action_id, {
        kind: 'reject',
        reason: 'Pro access ended before this action was approved.'
      })
    }
    broadcastApprovalsChanged()
  })
}
