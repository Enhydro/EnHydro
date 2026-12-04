// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest'
import {
  BOARD_CHANNELS,
  DEFAULT_RUN_LIMITS,
  type BoardMessage,
  type BoardRun,
  type BoardSnapshot,
  type BoardToolInfo,
  type StartBoardInput
} from '../../../shared/board'
import { BoardScreen } from '../BoardScreen'

function boardRun(overrides: Partial<BoardRun> = {}): BoardRun {
  return {
    id: 'run-1',
    projectId: 'project-1',
    conversationId: null,
    goal: 'Plan the launch',
    agents: [
      { id: 'a1', name: 'Planner', model: null, role: 'Plans', instructions: '', tools: [] },
      { id: 'a2', name: 'Reviewer', model: null, role: 'Reviews', instructions: '', tools: [] }
    ],
    limits: DEFAULT_RUN_LIMITS,
    state: 'running',
    pauseReason: null,
    startedAt: 1_000,
    endedAt: null,
    ...overrides
  }
}

function boardMessage(overrides: Partial<BoardMessage> = {}): BoardMessage {
  return {
    id: 'message-1',
    runId: 'run-1',
    authorKind: 'agent',
    agentId: 'a1',
    model: null,
    replyTo: null,
    mentions: [],
    text: 'First step: list the risks.',
    tokens: null,
    createdAt: 2_000,
    ...overrides
  }
}

function snapshotOf(
  run: BoardRun,
  overrides: Partial<Omit<BoardSnapshot, 'run'>> = {}
): BoardSnapshot {
  return { run, messages: [], pausedAgentIds: [], generatingAgentId: null, ...overrides }
}

interface FakeBoard {
  proInvoke: Mock<(channel: string, ...args: unknown[]) => Promise<unknown>>
  listeners: Set<(...args: unknown[]) => void>
  /** Replaces the run's snapshot and announces the change, as main does. */
  change: (next: BoardSnapshot) => void
}

const TOOLS: BoardToolInfo[] = [
  { name: 'calculator', title: 'Calculator', needsApproval: false, leavesDevice: false },
  {
    name: 'mcp__1__delete_page',
    title: 'Docs: delete_page',
    needsApproval: true,
    leavesDevice: true
  }
]

/** The preload boundary: the board's IPC channels answered from memory. */
function installBoard(initial: BoardSnapshot | null = null): FakeBoard {
  const board = { snapshot: initial }
  const listeners = new Set<(...args: unknown[]) => void>()
  const current = (): BoardSnapshot => {
    if (!board.snapshot) throw new Error('No run')
    return board.snapshot
  }
  const proInvoke = vi.fn(async (channel: string, ...args: unknown[]): Promise<unknown> => {
    switch (channel) {
      case BOARD_CHANNELS.tools:
        return TOOLS
      case BOARD_CHANNELS.list:
        return board.snapshot ? [board.snapshot.run] : []
      case BOARD_CHANNELS.get:
        return board.snapshot
      case BOARD_CHANNELS.start: {
        const input = args[0] as StartBoardInput
        board.snapshot = snapshotOf(boardRun({ goal: input.goal, projectId: input.projectId }))
        return board.snapshot
      }
      case BOARD_CHANNELS.stop:
        board.snapshot = { ...current(), run: { ...current().run, state: 'stopped' } }
        return board.snapshot
      default:
        return current()
    }
  })
  Object.assign(window, {
    api: {
      proInvoke,
      proOn: (channel: string, listener: (...args: unknown[]) => void) => {
        expect(channel).toBe(BOARD_CHANNELS.changed)
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      listProjects: async () => [{ id: 'project-1', name: 'Launch' }]
    }
  })
  return {
    proInvoke,
    listeners,
    change(next: BoardSnapshot): void {
      board.snapshot = next
      for (const listener of listeners) listener(next.run.id)
    }
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('BoardScreen', () => {
  it('starts a run from the two default agents and the chosen project', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    await screen.findByRole('option', { name: 'Launch' })
    await user.selectOptions(screen.getByLabelText('Project (optional)'), 'project-1')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(await screen.findByRole('heading', { name: 'Plan the launch' })).toBeTruthy()
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.start, {
      goal: 'Plan the launch',
      projectId: 'project-1',
      agents: [
        expect.objectContaining({ name: 'Planner' }),
        expect.objectContaining({ name: 'Reviewer' })
      ]
    })
  })

  it('offers ready-made jobs and a custom one the user writes', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    const first = within(screen.getByRole('group', { name: 'Agent 1' }))
    const second = within(screen.getByRole('group', { name: 'Agent 2' }))
    expect(first.getAllByRole('option').length).toBe(21) // 20 ready-made jobs and Custom

    await user.selectOptions(first.getByLabelText('Job'), 'Reviewer')
    expect(first.getByLabelText('Name')).toHaveProperty('value', 'Reviewer-2')

    await user.selectOptions(second.getByLabelText('Job'), 'Custom job…')
    expect(second.getByLabelText('Job description')).toHaveProperty('value', '')
    await user.type(second.getByLabelText('Name'), 'Librarian')
    await user.type(second.getByLabelText('Job description'), 'Finds the sources')
    await user.type(second.getByLabelText('Instructions'), 'Name where each claim comes from.')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        agents: [
          expect.objectContaining({
            name: 'Reviewer-2',
            role: 'Checks proposals for gaps, risks and mistakes'
          }),
          {
            name: 'Librarian',
            role: 'Finds the sources',
            instructions: 'Name where each claim comes from.',
            tools: []
          }
        ]
      })
    )
  })

  it('gives an agent only the tools the user ticks, and says what each one risks', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    const first = within(screen.getByRole('group', { name: 'Agent 1' }))
    await user.click(await first.findByText('Tools (none)'))
    expect(first.getByText('needs your approval, sends text off this computer')).toBeTruthy()
    await user.click(first.getByRole('checkbox', { name: /Calculator/ }))
    expect(first.getByText('Tools (1)')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        agents: [
          expect.objectContaining({ name: 'Planner', tools: ['calculator'] }),
          expect.objectContaining({ name: 'Reviewer', tools: [] })
        ]
      })
    )
  })

  it('does not start a run whose agents share a name, and allows at most four', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    await user.click(screen.getByRole('button', { name: 'Add agent' }))
    await user.click(screen.getByRole('button', { name: 'Add agent' }))
    expect(screen.getByRole('button', { name: 'Add agent' })).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('button', { name: 'Remove agent 4' }))
    const third = screen.getByRole('group', { name: 'Agent 3' })
    await user.type(within(third).getByLabelText('Name'), 'planner')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect((await screen.findByRole('alert')).textContent).toContain('must be different')
    expect(proInvoke).not.toHaveBeenCalledWith(BOARD_CHANNELS.start, expect.anything())
  })

  it('refetches the thread when the board reports a change, and unsubscribes on leave', async () => {
    const run = boardRun()
    const board = installBoard(snapshotOf(run, { generatingAgentId: 'a1' }))
    const view = render(<BoardScreen />)

    expect(await screen.findByText('No messages yet.')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('Planner is writing')

    board.change(
      snapshotOf(run, {
        messages: [
          boardMessage(),
          boardMessage({
            id: 'message-2',
            authorKind: 'system',
            agentId: 'a2',
            text: "Reviewer's turn failed: timed out"
          }),
          boardMessage({
            id: 'message-3',
            authorKind: 'system',
            agentId: null,
            text: 'The run was reopened.'
          })
        ]
      })
    )

    const thread = within(screen.getByRole('log', { name: 'Board messages' }))
    expect(await thread.findByText('First step: list the risks.')).toBeTruthy()
    expect(thread.getByText('Failed turn: Reviewer')).toBeTruthy()
    expect(thread.getByText('Board notice')).toBeTruthy()
    expect(screen.getByRole('status').textContent).not.toContain('is writing')

    view.unmount()
    expect(board.listeners.size).toBe(0)
  })

  it('stops a run, which then takes no more posts or resumes', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun({ state: 'paused', pauseReason: 'needs-user' }))
    )
    render(<BoardScreen />)

    await user.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.stop, 'run-1')
    expect(await screen.findByText('This run is stopped and takes no more posts.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Resume' })).toBeNull()
    expect(screen.queryByLabelText('Your message')).toBeNull()
  })

  it('posts a mention on a project board, and pauses and resumes', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun({ state: 'paused', pauseReason: 'app-closed' }))
    )
    render(<BoardScreen />)

    await user.click(await screen.findByRole('button', { name: 'Mention Reviewer' }))
    await user.type(screen.getByLabelText('Your message'), 'check this')
    await user.click(screen.getByRole('button', { name: 'Post' }))
    await user.click(screen.getByRole('button', { name: 'Pause Planner' }))
    await user.click(screen.getByRole('button', { name: 'Resume' }))

    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.post, 'run-1', '@Reviewer check this')
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.setAgentPaused, 'run-1', 'a1', true)
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.resume, 'run-1')
    await waitFor(() => expect(screen.getByLabelText('Your message')).toHaveProperty('value', ''))
  })

  it('gives a board without a project no post box, but keeps Stop and Resume', async () => {
    installBoard(
      snapshotOf(boardRun({ projectId: null, state: 'paused', pauseReason: 'needs-user' }))
    )
    render(<BoardScreen />)

    expect(await screen.findByText(/View only/)).toBeTruthy()
    expect(screen.queryByLabelText('Your message')).toBeNull()
    expect(screen.getByRole('button', { name: 'Stop' })).toHaveProperty('disabled', false)
    expect(screen.getByRole('button', { name: 'Resume' })).toHaveProperty('disabled', false)
  })

  it('cannot resume or post to a run that used all its turns', async () => {
    installBoard(snapshotOf(boardRun({ state: 'paused', pauseReason: 'turn-limit' })))
    render(<BoardScreen />)

    expect((await screen.findByRole('status')).textContent).toContain(
      'used all 12 of its agent turns. It cannot be resumed or posted to.'
    )
    expect(screen.getByRole('button', { name: 'Resume' })).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('Your message')).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Post' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Stop' })).toHaveProperty('disabled', false)
  })

  it('shows why runs could not load and recovers on retry', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { proInvoke } = installBoard(snapshotOf(boardRun()))
    proInvoke.mockRejectedValueOnce(
      new Error("Error invoking remote method 'pro:board:list': Error: database is locked")
    )
    render(<BoardScreen />)

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load runs. database is locked'
    )
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Plan the launch' })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
