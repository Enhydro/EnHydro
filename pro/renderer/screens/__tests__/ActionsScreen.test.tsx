// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { ActionsScreen } from '../ActionsScreen'

const NOT_RUN = 'Nothing is waiting to run this action, so it was not approved. You can reject it.'

const pendingRow = {
  id: 4,
  actionId: 'act_4',
  title: 'Send the weekly report',
  detail: 'To Sam',
  source: 'routine',
  connector: '',
  tool: '',
  status: 'pending',
  reason: null,
  createdAt: 1
}

let api: {
  approvalsList: Mock<() => Promise<(typeof pendingRow)[]>>
  approvalsApprove: Mock<(id: number) => Promise<boolean>>
  approvalsReject: Mock<(id: number, reason?: string) => Promise<boolean>>
  proInvoke: Mock<(channel: string, id: number) => Promise<boolean>>
}

beforeEach(() => {
  api = {
    approvalsList: vi.fn(async () => [pendingRow]),
    approvalsApprove: vi.fn(async () => true),
    approvalsReject: vi.fn(async () => true),
    proInvoke: vi.fn(async () => true)
  }
  ;(window as unknown as { api: typeof api }).api = api
})

afterEach(() => cleanup())

const renderApprovals = async (): Promise<void> => {
  render(<ActionsScreen ctx={{ actionsMode: 'approvals' } as ProViewContext} />)
  await screen.findByText('Send the weekly report')
}

describe('<ActionsScreen/> approvals', () => {
  it('says so when Approve ran nothing, and clears that on the next attempt', async () => {
    api.approvalsApprove.mockResolvedValueOnce(false)
    const user = userEvent.setup()
    await renderApprovals()
    expect(screen.queryByRole('alert')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    expect((await screen.findByRole('alert')).textContent).toBe(NOT_RUN)

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(api.approvalsApprove).toHaveBeenCalledTimes(2)
  })

  it('rejects a parked action without approving when Review in Chat hands a draft to Chat', async () => {
    api.approvalsReject.mockResolvedValueOnce(false)
    const navigated = vi.fn()
    window.addEventListener('og:navigate', navigated)
    const user = userEvent.setup()
    await renderApprovals()

    try {
      await user.click(screen.getByRole('button', { name: 'Review in Chat' }))
      await user.click(screen.getByRole('button', { name: 'Start in chat' }))
      expect((await screen.findByRole('alert')).textContent).toBe(NOT_RUN)
      expect(api.approvalsReject).toHaveBeenCalledWith(4, 'Moved to Chat for review.')
      expect(api.approvalsApprove).not.toHaveBeenCalled()
      expect(api.proInvoke).not.toHaveBeenCalled()
      expect(navigated).not.toHaveBeenCalled()

      await user.click(screen.getByRole('button', { name: 'Review in Chat' }))
      await user.click(screen.getByRole('button', { name: 'Start in chat' }))
      await waitFor(() => expect(navigated).toHaveBeenCalledOnce())
      expect(api.approvalsApprove).not.toHaveBeenCalled()
      expect(api.proInvoke).not.toHaveBeenCalled()
      expect(screen.queryByRole('alert')).toBeNull()
    } finally {
      window.removeEventListener('og:navigate', navigated)
    }
  })

  it('uses approve-for-chat for intent-bridge proposals when handing off to Chat', async () => {
    api.approvalsList.mockResolvedValue([{ ...pendingRow, source: 'intent-bridge' }])
    api.proInvoke.mockResolvedValueOnce(false)
    const navigated = vi.fn()
    window.addEventListener('og:navigate', navigated)
    const user = userEvent.setup()
    await renderApprovals()

    try {
      await user.click(screen.getByRole('button', { name: 'Review in Chat' }))
      await user.click(screen.getByRole('button', { name: 'Start in chat' }))
      expect((await screen.findByRole('alert')).textContent).toBe(NOT_RUN)
      expect(api.proInvoke).toHaveBeenCalledWith('approvals:approve-for-chat', 4)
      expect(navigated).not.toHaveBeenCalled()

      await user.click(screen.getByRole('button', { name: 'Review in Chat' }))
      await user.click(screen.getByRole('button', { name: 'Start in chat' }))
      await waitFor(() => expect(navigated).toHaveBeenCalledOnce())
      expect(screen.queryByRole('alert')).toBeNull()
    } finally {
      window.removeEventListener('og:navigate', navigated)
    }
  })
})
