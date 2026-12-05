/**
 * What the approval popup shows: queued approvals that have an action waiting behind them, oldest
 * first, and how each one reads.
 */
import {
  approvalListTitle,
  labelFor,
  presentActionApproval
} from '@renderer/components/actions/action-approval-presentation'

export interface WaitingApproval {
  id: number
  kind: string
  title: string
  connector: string
  tool: string
  args: Record<string, unknown>
  createdAt: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function waitingApproval(row: unknown): WaitingApproval | null {
  if (!isRecord(row) || row.status !== 'pending' || row.waiting !== true) return null
  if (typeof row.id !== 'number' || !Number.isFinite(row.id)) return null
  return {
    id: row.id,
    kind: typeof row.kind === 'string' ? row.kind : '',
    title: typeof row.title === 'string' ? row.title : '',
    connector: typeof row.connector === 'string' ? row.connector : '',
    tool: typeof row.tool === 'string' ? row.tool : '',
    args: isRecord(row.args) ? row.args : {},
    createdAt: typeof row.createdAt === 'number' ? row.createdAt : 0
  }
}

/** The approvals list (newest first) as the waiting ones, oldest first. */
export function waitingOldestFirst(rows: unknown): WaitingApproval[] {
  if (!Array.isArray(rows)) return []
  return rows
    .map(waitingApproval)
    .filter((approval): approval is WaitingApproval => approval !== null)
    .sort((a, b) => a.createdAt - b.createdAt || a.id - b.id)
}

export interface ApprovalView {
  title: string
  description: string
  canApprove: boolean
  warning?: string
  details: Array<{ key: string; label: string; value: string }>
}

/** A connector approval stores its call as `{ connectorId, tool, args }`: show the call's own args. */
function shownArgs(approval: WaitingApproval): Record<string, unknown> {
  const inner = approval.args.args
  return approval.kind === 'mcp' && isRecord(inner) ? inner : approval.args
}

/** The value as it will run: nothing trimmed, hidden or reworded. */
function exactText(value: unknown): string {
  return typeof value === 'string' && value !== '' ? value : JSON.stringify(value, null, 2)
}

/** The queue stores no risk, so nothing here claims whether the action can be undone. */
export function viewApproval(approval: WaitingApproval): ApprovalView {
  const args = shownArgs(approval)
  const { description, canApprove, warning } = presentActionApproval({
    actionType: approval.kind,
    title: approval.title,
    args,
    risk: ''
  })
  return {
    title: approvalListTitle(approval),
    description,
    canApprove,
    ...(warning ? { warning } : {}),
    details: Object.entries(args).map(([key, value]) => ({
      key,
      label: labelFor(key),
      value: exactText(value)
    }))
  }
}
