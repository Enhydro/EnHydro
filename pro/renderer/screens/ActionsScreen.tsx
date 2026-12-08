import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Plus, Sparkle, X } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface ActionItem {
  id: number
  text: string
  due: string | null
  entityName: string | null
  entityId: number | null
  sourceApp: string | null
  status: 'suggested' | 'open' | 'done' | 'dismissed'
  createdAt: number
}

interface ApprovalItem {
  id: number
  actionId: string
  title: string
  detail: string
  source: string
  connector: string
  tool: string
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed'
  reason: string | null
  createdAt: number
}

/** Approving answers false when no action is parked behind the row, so nothing would run. */
const NOT_RUN_MESSAGE =
  'Nothing is waiting to run this action, so it was not approved. You can reject it.'

export function ActionsScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [tab, setTab] = useState<'todo' | 'approvals'>(ctx.actionsMode ?? 'todo')
  const [todoFilter, setTodoFilter] = useState<'suggested' | 'open' | 'done' | 'dismissed'>('open')
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'history'>('pending')
  const [entityFilter, setEntityFilter] = useState<{ id: number; name: string } | null>(
    ctx.actionsEntity ?? null
  )

  const [todos, setTodos] = useState<ActionItem[]>([])
  const [approvals, setApprovals] = useState<ApprovalItem[]>([])
  const [newTodo, setNewTodo] = useState('')
  const [expandedApproval, setExpandedApproval] = useState<number | null>(null)
  const [chatFormApproval, setChatFormApproval] = useState<ApprovalItem | null>(null)
  const [chatPrompt, setChatPrompt] = useState('')
  const [chatTitle, setChatTitle] = useState('')
  const [chatProject, setChatProject] = useState('')
  const [notRun, setNotRun] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      const [todoRes, appRes] = await Promise.all([
        availableDesktopApi()
          .crmListActions?.()
          .catch(() => []),
        availableDesktopApi()
          .approvalsList?.()
          .catch(() => [])
      ])
      setTodos(Array.isArray(todoRes) ? (todoRes as ActionItem[]) : [])
      setApprovals(Array.isArray(appRes) ? (appRes as ApprovalItem[]) : [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const offCrm = availableDesktopApi().onCrmChanged?.(() => void load())
    const offApp = window.api.proOn?.('approvals:changed', () => void load())
    const offMcp = window.api.proOn?.('pro:mcp-approvals:changed', () => void load())
    return () => {
      offCrm?.()
      offApp?.()
      offMcp?.()
    }
  }, [load])

  useEffect(() => {
    if (ctx.actionsMode) setTab(ctx.actionsMode)
  }, [ctx.actionsMode])

  useEffect(() => {
    if (ctx.actionsEntity !== undefined) setEntityFilter(ctx.actionsEntity)
  }, [ctx.actionsEntity])

  const filteredTodos = useMemo(() => {
    return todos.filter((item) => {
      if (item.status !== todoFilter) return false
      if (entityFilter && item.entityId !== entityFilter.id) return false
      return true
    })
  }, [todos, todoFilter, entityFilter])

  const filteredApprovals = useMemo(() => {
    return approvals.filter((item) =>
      approvalFilter === 'pending' ? item.status === 'pending' : item.status !== 'pending'
    )
  }, [approvals, approvalFilter])

  const setTodoStatus = async (
    id: number,
    status: 'open' | 'done' | 'dismissed'
  ): Promise<void> => {
    await availableDesktopApi().crmSetActionStatus?.(id, status)
    await load()
  }

  return (
    <PageShell
      title="Actions"
      description="To-dos extracted from your work and actions waiting for your approval."
      actions={
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Actions view" className="flex gap-1.5">
            {(
              [
                ['todo', 'To do'],
                ['approvals', 'Approvals']
              ] as const
            ).map(([val, label]) => (
              <label
                key={val}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs ${
                  tab === val
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
                }`}
              >
                <input
                  type="radio"
                  name="actions-mode"
                  className="sr-only"
                  checked={tab === val}
                  onChange={() => setTab(val)}
                />
                {label}
              </label>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await availableDesktopApi().crmProposeActions?.()
              await load()
            }}
          >
            <Sparkle className="h-4 w-4" />
            Suggest actions
          </Button>
        </div>
      }
    >
      {notRun ? (
        <p role="alert" className="mb-4 text-sm text-red-400">
          {NOT_RUN_MESSAGE}
        </p>
      ) : null}

      {chatFormApproval ? (
        <form
          aria-label="Add the final details, then start it in Chat"
          className="mb-6 max-w-xl space-y-3 rounded-xl border border-neutral-700 bg-neutral-900 p-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setNotRun(false)
            const claimed =
              chatFormApproval.source === 'intent-bridge'
                ? await window.api.proInvoke?.('approvals:approve-for-chat', chatFormApproval.id)
                : await availableDesktopApi().approvalsReject?.(
                    chatFormApproval.id,
                    'Moved to Chat for review.'
                  )
            setNotRun(claimed === false)
            setChatFormApproval(null)
            await load()
            if (claimed) {
              window.dispatchEvent(
                new CustomEvent('og:navigate', {
                  detail: {
                    view: 'memory-chat',
                    draftPrompt: chatPrompt || chatFormApproval.title
                  }
                })
              )
            }
          }}
        >
          <h2 className="text-sm font-medium text-neutral-100">
            Add the final details, then start it in Chat
          </h2>
          <div className="space-y-1">
            <label htmlFor="act-chat-prompt" className="block text-xs text-neutral-300">
              What should EnHydro do? *
            </label>
            <textarea
              id="act-chat-prompt"
              required
              rows={2}
              value={chatPrompt}
              onChange={(e) => setChatPrompt(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="act-chat-title" className="block text-xs text-neutral-300">
              title *
            </label>
            <input
              id="act-chat-title"
              required
              type="text"
              value={chatTitle}
              onChange={(e) => setChatTitle(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="act-chat-project" className="block text-xs text-neutral-300">
              project *
            </label>
            <input
              id="act-chat-project"
              required
              type="text"
              value={chatProject}
              onChange={(e) => setChatProject(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Start in chat
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setChatFormApproval(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Loading actions…</p>
      ) : tab === 'todo' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="radiogroup" aria-label="To-do status" className="flex flex-wrap gap-1.5">
              {(['suggested', 'open', 'done', 'dismissed'] as const).map((st) => (
                <label
                  key={st}
                  className={`cursor-pointer rounded-lg border px-3 py-1 text-xs capitalize ${
                    todoFilter === st
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="todo-status"
                    className="sr-only"
                    checked={todoFilter === st}
                    onChange={() => setTodoFilter(st)}
                  />
                  {st}
                </label>
              ))}
            </div>
            {entityFilter ? (
              <div className="flex items-center gap-2 text-xs text-neutral-300">
                <span>Filtered to {entityFilter.name}</span>
                <Button size="sm" variant="ghost" onClick={() => setEntityFilter(null)}>
                  Clear filter
                </Button>
              </div>
            ) : null}
          </div>

          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!newTodo.trim()) return
              await availableDesktopApi().crmAddTodo?.(newTodo.trim())
              setNewTodo('')
              setTodoFilter('open')
              await load()
            }}
          >
            <input
              type="text"
              placeholder="Add a to-do…"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              className="flex-1 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          <table aria-label="To-dos" className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-800 text-xs text-neutral-500">
                <th className="py-2 pr-4 font-medium">Item</th>
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTodos.map((item) => (
                <tr key={item.id} className="border-b border-neutral-900">
                  <td className="py-2.5 pr-4 text-neutral-100">
                    <div>{item.text}</div>
                    {item.entityName ? (
                      <div className="text-xs text-neutral-500">{item.entityName}</div>
                    ) : null}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-neutral-500">
                    {item.sourceApp || 'Manual'}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      {item.status === 'suggested' ? (
                        <>
                          <Button size="sm" onClick={() => void setTodoStatus(item.id, 'open')}>
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void setTodoStatus(item.id, 'dismissed')}
                          >
                            Dismiss
                          </Button>
                        </>
                      ) : item.status === 'open' ? (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            aria-label="Toggle done"
                            onClick={() => void setTodoStatus(item.id, 'done')}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Done
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void setTodoStatus(item.id, 'dismissed')}
                          >
                            Dismiss
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void setTodoStatus(item.id, 'open')}
                        >
                          Restore
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTodos.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-xs text-neutral-500">
                    No {todoFilter} to-dos.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div role="radiogroup" aria-label="Approval status" className="flex gap-1.5">
            {(
              [
                ['pending', 'Pending'],
                ['history', 'History']
              ] as const
            ).map(([val, label]) => (
              <label
                key={val}
                className={`cursor-pointer rounded-lg border px-3 py-1 text-xs ${
                  approvalFilter === val
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
                }`}
              >
                <input
                  type="radio"
                  name="approval-status"
                  className="sr-only"
                  checked={approvalFilter === val}
                  onChange={() => setApprovalFilter(val)}
                />
                {label}
              </label>
            ))}
          </div>

          <table aria-label="Approvals" className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-800 text-xs text-neutral-500">
                <th className="py-2 pr-4 font-medium">Action</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Controls</th>
              </tr>
            </thead>
            <tbody>
              {filteredApprovals.map((app) => (
                <tr key={app.id} className="border-b border-neutral-900 align-top">
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-neutral-100">{app.title}</div>
                    <div className="text-xs text-neutral-500">
                      {app.connector || app.source} {app.tool ? `· ${app.tool}` : ''}
                    </div>
                    {expandedApproval === app.id && app.detail ? (
                      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-neutral-950 p-2 text-xs text-neutral-300">
                        {app.detail}
                      </pre>
                    ) : null}
                  </td>
                  <td className="py-2.5 pr-4 text-xs capitalize text-neutral-400">{app.status}</td>
                  <td className="py-2.5 text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedApproval((cur) => (cur === app.id ? null : app.id))
                        }
                      >
                        Show details
                      </Button>
                      {app.status === 'pending' ? (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setChatFormApproval(app)
                              setChatPrompt(app.detail || app.title)
                              setChatTitle(app.title)
                              setChatProject(app.connector || 'General')
                            }}
                          >
                            Review in Chat
                          </Button>
                          <Button
                            size="sm"
                            onClick={async () => {
                              setNotRun(false)
                              const approved = await availableDesktopApi().approvalsApprove?.(
                                app.id
                              )
                              setNotRun(approved === false)
                              await load()
                            }}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              await availableDesktopApi().approvalsReject?.(
                                app.id,
                                'Rejected in Actions'
                              )
                              await load()
                            }}
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredApprovals.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-xs text-neutral-500">
                    No {approvalFilter} approvals.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  )
}
