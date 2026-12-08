import { useCallback, useEffect, useState } from 'react'
import { Check, Clock, X } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import { PageShell } from '@renderer/components/PageShell'

interface McpApproval {
  actionId: string
  title: string
  detail: string
  source: string
  connector: string
  connectorId: number
  tool: string
  args: Record<string, unknown>
  createdAt: number
}

const LIST_CHANNEL = 'pro:mcp-approvals:list'
const RESOLVE_CHANNEL = 'pro:mcp-approvals:resolve'
const CHANGED_CHANNEL = 'pro:mcp-approvals:changed'

export function McpApprovalsScreen(): React.JSX.Element {
  const [items, setItems] = useState<McpApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.proInvoke?.(LIST_CHANNEL)
      setItems(Array.isArray(result) ? (result as McpApproval[]) : [])
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load MCP approvals.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const unsubscribe = window.api.proOn?.(CHANGED_CHANNEL, () => {
      void refresh()
    })
    return () => unsubscribe?.()
  }, [refresh])

  const decide = async (actionId: string, decision: 'approve' | 'reject'): Promise<void> => {
    setBusy(actionId)
    try {
      const result = await window.api.proInvoke?.(RESOLVE_CHANNEL, actionId, decision)
      if (result !== true) {
        setError('This approval is no longer active. Refresh the queue and try again.')
        await refresh()
        return
      }
      setItems((current) => current.filter((item) => item.actionId !== actionId))
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not resolve this approval.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <PageShell
      title="MCP approvals"
      description="Review connector changes before they run. Reads do not appear here."
      eyebrow="Actions · local approval"
      actions={
        <Button variant="secondary" size="sm" onClick={() => void refresh()}>
          Refresh
        </Button>
      }
    >
      <div className="space-y-3">
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-200"
          >
            {error}
          </div>
        ) : null}
        {loading ? <p className="text-sm text-neutral-500">Loading approvals…</p> : null}
        {!loading && items.length === 0 ? (
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-6">
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-200">
              <Clock size={16} />
              No MCP changes are waiting for approval
            </div>
            <p className="mt-2 text-sm text-neutral-500">
              Connector writes from unattended actions will appear here before execution.
            </p>
          </div>
        ) : null}
        {items.map((item) => (
          <article
            key={item.actionId}
            className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-neutral-500">
                  {item.connector} · {item.tool}
                </p>
                <h2 className="mt-1 text-sm font-medium text-neutral-100">{item.title}</h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Source: {item.source} · {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy !== null}
                  onClick={() => void decide(item.actionId, 'reject')}
                >
                  <X size={14} />
                  Decline
                </Button>
                <Button
                  size="sm"
                  disabled={busy !== null}
                  onClick={() => void decide(item.actionId, 'approve')}
                >
                  <Check size={14} />
                  Approve
                </Button>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-neutral-400">
                Review action details
              </summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-neutral-950/70 p-3 text-xs text-neutral-300">
                {item.detail}
              </pre>
            </details>
          </article>
        ))}
      </div>
    </PageShell>
  )
}
