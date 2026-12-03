export type ProNotificationTargetKind =
  | 'execution-chat'
  | 'action'
  | 'approval'
  | 'meeting'
  | 'entity'
  | 'replay'

export interface ProNotificationTarget {
  kind: ProNotificationTargetKind
  id: string | number
}

export function createProNotificationTarget(
  kind: ProNotificationTargetKind | string,
  id: string | number
): ProNotificationTarget {
  return { kind: kind as ProNotificationTargetKind, id }
}

export function resolveProNotificationTarget(
  rawTarget: unknown
): Record<string, unknown> | undefined {
  if (!rawTarget || typeof rawTarget !== 'object') return undefined
  const t = rawTarget as Record<string, unknown>
  if (typeof t.view === 'string') return t
  if (t.kind === 'execution-chat' && typeof t.id === 'string' && t.id.trim()) {
    return { view: 'chat', conversationId: t.id }
  }
  if (t.kind === 'action' && t.id !== undefined) {
    return { view: 'actions', actionId: Number(t.id) }
  }
  if (t.kind === 'approval' && t.id !== undefined) {
    return { view: 'actions', actionsMode: 'approvals', approvalId: Number(t.id) }
  }
  if (t.kind === 'meeting' && t.id !== undefined) {
    return { view: 'meetings', meetingId: Number(t.id) }
  }
  if (t.kind === 'entity' && t.id !== undefined) {
    return { view: 'entities', entityId: Number(t.id) }
  }
  return undefined
}
