/**
 * Asks about each action waiting for approval, on whatever screen the user is on. One at a time,
 * oldest first. "Decide later" leaves the action in Actions > Approvals for this session.
 *
 * The popup can open while the user is typing, so focus lands on "Decide later" and Approve stays
 * disabled for a moment after each new item: a stray Enter or a double-click cannot approve it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@renderer/components/ui/dialog'
import { availableDesktopApi } from '../available-desktop-api'
import { viewApproval, waitingOldestFirst, type WaitingApproval } from './waiting-approvals'

const APPROVE_DELAY_MS = 600

type Decision = 'approve' | 'reject'

interface DecisionError {
  id: number
  message: string
}

function failureText(decision: Decision, error: unknown): string {
  if (error !== undefined) {
    return error instanceof Error ? error.message : String(error)
  }
  const verb = decision === 'approve' ? 'approved' : 'rejected'
  return `This action could not be ${verb}. It may have been decided somewhere else.`
}

export function ApprovalPopup({
  approveDelayMs = APPROVE_DELAY_MS
}: {
  approveDelayMs?: number
}): React.JSX.Element {
  const [waiting, setWaiting] = useState<WaitingApproval[]>([])
  const [later, setLater] = useState<ReadonlySet<number>>(() => new Set())
  const [busy, setBusy] = useState(false)
  const [armedId, setArmedId] = useState<number | null>(null)
  const [error, setError] = useState<DecisionError | null>(null)
  const latestLoad = useRef(0)
  const laterButton = useRef<HTMLButtonElement>(null)

  const load = useCallback(async (): Promise<void> => {
    const mine = ++latestLoad.current
    try {
      const rows = await availableDesktopApi().approvalsList?.('pending')
      if (mine === latestLoad.current) setWaiting(waitingOldestFirst(rows))
    } catch (cause) {
      console.warn('[approval-popup] could not list approvals', cause)
    }
  }, [])

  useEffect(() => {
    void load()
    const off = availableDesktopApi().proOn?.('approvals:changed', () => void load())
    return () => {
      // An answer that arrives after unmount is dropped as stale.
      latestLoad.current += 1
      off?.()
    }
  }, [load])

  const current = waiting.find((approval) => !later.has(approval.id))
  const currentId = current?.id

  useEffect(() => {
    if (currentId === undefined) return
    laterButton.current?.focus()
    const timer = setTimeout(() => setArmedId(currentId), approveDelayMs)
    return () => {
      clearTimeout(timer)
      // An item shown again waits again.
      setArmedId(null)
    }
  }, [currentId, approveDelayMs])

  const decideLater = (): void => {
    if (!current || busy) return
    const id = current.id
    setError(null)
    setLater((previous) => new Set(previous).add(id))
  }

  const decide = async (decision: Decision): Promise<void> => {
    if (!current || busy) return
    const id = current.id
    const api = availableDesktopApi()
    setBusy(true)
    setError(null)
    try {
      const done =
        decision === 'approve' ? await api.approvalsApprove?.(id) : await api.approvalsReject?.(id)
      if (done !== true) setError({ id, message: failureText(decision, undefined) })
      // Only the decided item: another may have taken its place and armed meanwhile.
      else setArmedId((armed) => (armed === id ? null : armed))
    } catch (cause) {
      setError({ id, message: failureText(decision, cause) })
    } finally {
      await load()
      setBusy(false)
    }
  }

  const view = current ? viewApproval(current) : null
  const shownError = error && error.id === currentId ? error.message : null

  return (
    <Dialog
      open={current !== undefined}
      onOpenChange={(open) => {
        if (!open) decideLater()
      }}
    >
      {current && view ? (
        <DialogContent
          aria-label="Approve this action"
          data-testid="approval-popup"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            laterButton.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>{view.title}</DialogTitle>
            <DialogDescription>{view.description}</DialogDescription>
          </DialogHeader>
          <dl className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto text-sm">
            {current.connector ? (
              <div>
                <dt className="text-xs text-neutral-400">App</dt>
                <dd className="whitespace-pre-wrap break-words">{current.connector}</dd>
              </div>
            ) : null}
            {view.details.map((detail) => (
              <div key={detail.key}>
                <dt className="text-xs text-neutral-400">{detail.label}</dt>
                <dd className="whitespace-pre-wrap break-words">{detail.value}</dd>
              </div>
            ))}
          </dl>
          {view.warning ? <p className="text-sm text-amber-400">{view.warning}</p> : null}
          {shownError ? (
            <p role="alert" className="text-sm text-red-400">
              {shownError}
            </p>
          ) : null}
          <DialogFooter>
            <Button ref={laterButton} variant="ghost" onClick={decideLater}>
              Decide later
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => void decide('reject')}>
              Reject
            </Button>
            <Button
              disabled={busy || armedId !== currentId || !view.canApprove}
              onClick={() => void decide('approve')}
            >
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
