// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { Profiler } from 'react'
import { ApprovalPopup } from '../ApprovalPopup'

interface Row {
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
  status: string
  reason: string | null
  conversationId: string | null
  createdAt: number
  resolvedAt: number | null
  waiting: boolean
}

function row(overrides: Partial<Row> = {}): Row {
  return {
    id: 1,
    actionId: 'act_1',
    kind: 'native',
    title: 'Send the weekly report to Sam',
    detail: '',
    source: 'routine',
    connector: '',
    connectorId: 0,
    tool: '',
    args: { to: 'sam@example.com', text: 'Here is the report.' },
    status: 'pending',
    reason: null,
    conversationId: null,
    createdAt: 1_000,
    resolvedAt: null,
    waiting: true,
    ...overrides
  }
}

type Listener = () => void

let rows: Row[]
let listeners: Map<string, Set<Listener>>
let api: {
  approvalsList: Mock<(status?: string) => Promise<Row[]>>
  approvalsApprove: Mock<(id: number) => Promise<boolean>>
  approvalsReject: Mock<(id: number, reason?: string) => Promise<boolean>>
  proOn: Mock<(channel: string, cb: Listener) => () => void>
}

function emit(channel: string): void {
  for (const listener of listeners.get(channel) ?? []) listener()
}

beforeEach(() => {
  rows = []
  listeners = new Map()
  api = {
    approvalsList: vi.fn(async () => rows.filter((entry) => entry.status === 'pending')),
    approvalsApprove: vi.fn(async (id: number) => {
      rows = rows.map((entry) => (entry.id === id ? { ...entry, status: 'approved' } : entry))
      return true
    }),
    approvalsReject: vi.fn(async (id: number) => {
      rows = rows.map((entry) => (entry.id === id ? { ...entry, status: 'rejected' } : entry))
      return true
    }),
    proOn: vi.fn((channel: string, cb: Listener) => {
      const set = listeners.get(channel) ?? new Set<Listener>()
      set.add(cb)
      listeners.set(channel, set)
      return () => set.delete(cb)
    })
  }
  ;(window as unknown as { api: typeof api }).api = api
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const renderPopup = (): ReturnType<typeof render> => render(<ApprovalPopup approveDelayMs={0} />)

async function enabledApprove(): Promise<HTMLElement> {
  const approve = await screen.findByRole('button', { name: 'Approve' })
  await waitFor(() => expect(approve.hasAttribute('disabled')).toBe(false))
  return approve
}

describe('<ApprovalPopup/>', () => {
  it('shows an action that is waiting, in full', async () => {
    const long = 'Here is the report.\n'.repeat(40)
    rows = [
      row({
        kind: 'mcp',
        title: 'notion-create-pages via Notion',
        tool: 'notion-create-pages',
        connector: 'Notion',
        args: { connectorId: 3, tool: 'notion-create-pages', args: { title: 'Plan', body: long } }
      })
    ]
    renderPopup()

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Create pages in Notion')).toBeTruthy()
    expect(within(dialog).getByText('Notion')).toBeTruthy()
    expect(within(dialog).getByText('Plan')).toBeTruthy()
    const body = within(dialog).getByText((_, node) => node?.textContent === long)
    expect(body.className).toMatch(/whitespace-pre-wrap/)
    expect(body.className).toMatch(/break-words/)
    expect(within(dialog).queryByText(/cannot be undone/i)).toBeNull()
    expect(api.approvalsList).toHaveBeenCalledWith('pending')
  })

  it('shows every argument as it will run, whatever its name or value', async () => {
    rows = [
      row({
        kind: 'mcp',
        title: 'Post a message',
        tool: 't',
        args: {
          connectorId: 3,
          tool: 't',
          args: { source: 'main', kind: 'x', body: 'ok', note: '', meta: { risk: 'high' } }
        }
      })
    ]
    renderPopup()

    const dialog = await screen.findByRole('dialog')
    const shown = Object.fromEntries(
      Array.from(dialog.querySelectorAll('dl > div'), (entry) => [
        entry.querySelector('dt')?.textContent,
        entry.querySelector('dd')?.textContent
      ])
    )
    expect(shown).toEqual({
      Source: 'main',
      Kind: 'x',
      Body: 'ok',
      Note: '""',
      Meta: JSON.stringify({ risk: 'high' }, null, 2)
    })
  })

  it('shows nothing for a pending row with nothing waiting behind it', async () => {
    rows = [row({ waiting: false })]
    renderPopup()
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalled())
    await act(async () => {})
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('puts focus on "Decide later", never on Approve', async () => {
    rows = [row()]
    renderPopup()
    const later = await screen.findByRole('button', { name: 'Decide later' })
    await waitFor(() => expect(document.activeElement).toBe(later))
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'Approve' }))
  })

  it('keeps Approve disabled for a moment after an item appears', async () => {
    rows = [row()]
    render(<ApprovalPopup />)
    const approve = await screen.findByRole('button', { name: 'Approve' })
    expect(approve.hasAttribute('disabled')).toBe(true)
    await waitFor(() => expect(approve.hasAttribute('disabled')).toBe(false), { timeout: 2_000 })
  })

  it('approves, then shows the next waiting action, oldest first', async () => {
    rows = [
      row({ id: 2, actionId: 'act_2', title: 'Newer action', createdAt: 2_000 }),
      row({ id: 1, actionId: 'act_1', title: 'Older action', createdAt: 1_000 })
    ]
    const user = userEvent.setup()
    renderPopup()

    expect(await screen.findByText('Older action')).toBeTruthy()
    await user.click(await enabledApprove())
    expect(api.approvalsApprove).toHaveBeenCalledWith(1)
    expect(await screen.findByText('Newer action')).toBeTruthy()
    expect(screen.queryByText('Older action')).toBeNull()
  })

  it('rejects', async () => {
    rows = [row()]
    const user = userEvent.setup()
    renderPopup()
    await enabledApprove()
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    expect(api.approvalsReject).toHaveBeenCalledWith(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(api.approvalsApprove).not.toHaveBeenCalled()
  })

  it('"Decide later" moves on and leaves the action waiting', async () => {
    rows = [
      row({ id: 1, title: 'First action', createdAt: 1_000 }),
      row({ id: 2, actionId: 'act_2', title: 'Second action', createdAt: 2_000 })
    ]
    const user = userEvent.setup()
    renderPopup()

    expect(await screen.findByText('First action')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Decide later' }))
    expect(await screen.findByText('Second action')).toBeTruthy()

    // Escape is "Decide later" too, and a later reload does not bring the first one back.
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await act(async () => emit('approvals:changed'))
    await waitFor(() => expect(api.approvalsList.mock.calls.length).toBeGreaterThan(1))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(api.approvalsApprove).not.toHaveBeenCalled()
    expect(api.approvalsReject).not.toHaveBeenCalled()
    expect(rows.every((entry) => entry.status === 'pending')).toBe(true)
  })

  it('closes when a change elsewhere takes the action out of the queue', async () => {
    rows = [row()]
    renderPopup()
    await screen.findByRole('dialog')

    rows = [{ ...rows[0]!, status: 'approved' }]
    await act(async () => emit('approvals:changed'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('appears when a change event brings a new waiting action', async () => {
    renderPopup()
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalledOnce())
    expect(screen.queryByRole('dialog')).toBeNull()

    rows = [row({ title: 'Just arrived' })]
    await act(async () => emit('approvals:changed'))
    expect(await screen.findByText('Just arrived')).toBeTruthy()
  })

  it('keeps the action and says so when approving fails', async () => {
    rows = [row()]
    api.approvalsApprove.mockResolvedValueOnce(false)
    const user = userEvent.setup()
    renderPopup()

    await user.click(await enabledApprove())
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not be approved/i)
    expect(screen.getByText('Send the weekly report to Sam')).toBeTruthy()

    api.approvalsReject.mockRejectedValueOnce(new Error('The database is locked.'))
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/database is locked/))
    expect(screen.getByText('Send the weekly report to Sam')).toBeTruthy()
  })

  it('disables the buttons while a decision is on its way', async () => {
    rows = [row()]
    let finish: (ok: boolean) => void = () => {}
    api.approvalsApprove.mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve
        })
    )
    const user = userEvent.setup()
    renderPopup()

    await user.click(await enabledApprove())
    expect(screen.getByRole('button', { name: 'Approve' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Reject' }).hasAttribute('disabled')).toBe(true)
    await act(async () => finish(false))
  })

  it('keeps Approve disabled until the list is reloaded after a decision', async () => {
    rows = [row()]
    const user = userEvent.setup()
    renderPopup()
    const approve = await enabledApprove()

    let reload: (value: Row[]) => void = () => {}
    api.approvalsList.mockImplementationOnce(
      () =>
        new Promise<Row[]>((resolve) => {
          reload = resolve
        })
    )
    await user.click(approve)
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(screen.getByRole('button', { name: 'Approve' }).hasAttribute('disabled')).toBe(true)
    await act(async () => reload([]))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('moves focus to "Decide later" when the item changes during a decision', async () => {
    rows = [row({ title: 'First action' })]
    let finish: (ok: boolean) => void = () => {}
    api.approvalsApprove.mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve
        })
    )
    const user = userEvent.setup()
    renderPopup()
    await user.click(await enabledApprove())

    rows = [row({ id: 2, actionId: 'act_2', title: 'Second action' })]
    await act(async () => emit('approvals:changed'))
    expect(await screen.findByText('Second action')).toBeTruthy()
    const later = screen.getByRole('button', { name: 'Decide later' })
    await waitFor(() => expect(document.activeElement).toBe(later))

    // Still busy: it takes focus, but does nothing until the decision is back.
    await user.click(later)
    expect(screen.getByText('Second action')).toBeTruthy()
    await act(async () => finish(true))
  })

  it('never shows a new item with Approve enabled, even for one frame', async () => {
    rows = [
      row({ id: 1, title: 'First action', createdAt: 1_000 }),
      row({ id: 2, actionId: 'act_2', title: 'Second action', createdAt: 2_000 })
    ]
    const approveDisabledPerCommit: boolean[] = []
    const record = (): void => {
      if (!screen.queryByText('Second action')) return
      const approve = screen.getByText('Approve').closest('button')!
      approveDisabledPerCommit.push(approve.disabled)
    }
    const user = userEvent.setup()
    render(
      <Profiler id="popup" onRender={record}>
        <ApprovalPopup approveDelayMs={50} />
      </Profiler>
    )
    await user.click(await enabledApprove())
    expect(await screen.findByText('Second action')).toBeTruthy()
    expect(approveDisabledPerCommit[0]).toBe(true)
  })

  it('honours an action that cannot be approved yet', async () => {
    rows = [row({ title: 'approve', args: { goal: 'yes' } })]
    renderPopup()
    expect(await screen.findByText('Add the task details before you approve.')).toBeTruthy()
    await act(async () => {})
    expect(screen.getByRole('button', { name: 'Approve' }).hasAttribute('disabled')).toBe(true)
  })

  it('ignores an older list that answers after a newer one', async () => {
    let answerFirst: (value: Row[]) => void = () => {}
    api.approvalsList.mockImplementationOnce(
      () =>
        new Promise<Row[]>((resolve) => {
          answerFirst = resolve
        })
    )
    renderPopup()
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalledOnce())

    await act(async () => emit('approvals:changed'))
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalledTimes(2))
    await act(async () => answerFirst([row({ title: 'Stale action' })]))
    expect(screen.queryByText('Stale action')).toBeNull()
  })

  it('stops listening when it unmounts', async () => {
    const view = renderPopup()
    await waitFor(() => expect(api.approvalsList).toHaveBeenCalledOnce())
    expect(listeners.get('approvals:changed')?.size).toBe(1)
    view.unmount()
    expect(listeners.get('approvals:changed')?.size).toBe(0)
  })
})
