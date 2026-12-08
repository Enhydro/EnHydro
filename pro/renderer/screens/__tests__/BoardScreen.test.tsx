// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
import { setBeeTheme } from '@renderer/lib/labels'
import { BoardScreen } from '../BoardScreen'

function boardRun(overrides: Partial<BoardRun> = {}): BoardRun {
  return {
    id: 'run-1',
    projectId: 'project-1',
    conversationId: null,
    goal: 'Plan the launch',
    agents: [
      {
        id: 'a1',
        name: 'Planner',
        model: null,
        role: 'Plans',
        instructions: '',
        tools: [],
        skills: []
      },
      {
        id: 'a2',
        name: 'Reviewer',
        model: null,
        role: 'Reviews',
        instructions: '',
        tools: [],
        skills: []
      }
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
    pinned: false,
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
  listSkills: Mock<() => Promise<Array<{ name: string; description: string }>>>
  listeners: Set<(...args: unknown[]) => void>
  /** Replaces the run's snapshot and announces the change, as main does. */
  change: (next: BoardSnapshot) => void
}

const TOOLS: BoardToolInfo[] = [
  { name: 'calculator', title: 'Calculator', needsApproval: false, leavesDevice: false },
  { name: 'get_datetime', title: 'Date and time', needsApproval: false, leavesDevice: false },
  {
    name: 'mcp__1__delete_page',
    title: 'Docs: delete_page',
    needsApproval: true,
    leavesDevice: true
  }
]

const SKILLS = [
  { name: 'proofread', description: 'Improve writing' },
  { name: 'summarize', description: 'Summarize text' }
]

/**
 * The preload boundary: the board's IPC channels and the skill list answered from memory.
 * `older` runs are listed after the main one, newest first.
 */
function installBoard(
  initial: BoardSnapshot | null = null,
  older: readonly BoardSnapshot[] = []
): FakeBoard {
  const board = { snapshot: initial, older: [...older] }
  const listeners = new Set<(...args: unknown[]) => void>()
  const listSkills = vi.fn(async () => SKILLS)
  const current = (): BoardSnapshot => {
    if (!board.snapshot) throw new Error('No run')
    return board.snapshot
  }
  const proInvoke = vi.fn(async (channel: string, ...args: unknown[]): Promise<unknown> => {
    switch (channel) {
      case BOARD_CHANNELS.tools:
        return TOOLS
      case BOARD_CHANNELS.list:
        return [...(board.snapshot ? [board.snapshot] : []), ...board.older].map(({ run }) => run)
      case BOARD_CHANNELS.get:
        return (
          board.older.find(({ run }) => run.id === args[0]) ??
          (board.snapshot?.run.id === args[0] || board.older.length === 0 ? board.snapshot : null)
        )
      case BOARD_CHANNELS.delete: {
        const runId = args[0] as string
        if (board.snapshot?.run.id === runId) board.snapshot = null
        board.older = board.older.filter(({ run }) => run.id !== runId)
        for (const listener of listeners) listener(runId)
        return undefined
      }
      case BOARD_CHANNELS.start: {
        const input = args[0] as StartBoardInput
        board.snapshot = snapshotOf(
          boardRun({
            goal: input.goal,
            projectId: input.projectId,
            conversationId: input.conversationId ?? null
          })
        )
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
      listProjects: async () => [{ id: 'project-1', name: 'Launch' }],
      getRagConversations: async () => [{ id: 'chat-1', title: 'Launch chat' }],
      getInstalledModels: async () => [],
      getModelCatalog: async () => ({
        models: [
          { id: 'local:mini', name: 'Mini', kind: 'text' },
          { id: 'local:image', name: 'Image model', kind: 'image' }
        ]
      }),
      listSkills
    }
  })
  return {
    proInvoke,
    listSkills,
    listeners,
    change(next: BoardSnapshot): void {
      board.snapshot = next
      for (const listener of listeners) listener(next.run.id)
    }
  }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('BoardScreen', () => {
  it('starts a board for the selected chat and links back to it', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    const openChat = vi.fn()
    render(<BoardScreen onOpenChat={openChat} />)

    await user.type(await screen.findByLabelText('Goal'), 'Review the launch timing')
    await screen.findByRole('option', { name: 'Launch chat' })
    await user.selectOptions(screen.getByLabelText('Linked chat (optional)'), 'chat-1')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    await user.click(await screen.findByRole('button', { name: 'Open linked chat' }))
    expect(openChat).toHaveBeenCalledWith('chat-1')
    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({ conversationId: 'chat-1', projectId: null })
    )
    expect(screen.getByText('Send guidance from the linked chat.')).toBeTruthy()
  })

  it('starts a run from four default agents and the chosen project', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    await screen.findByRole('option', { name: 'Launch' })
    await user.selectOptions(screen.getByLabelText('Project (optional)'), 'project-1')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(await screen.findByRole('heading', { name: 'Plan the launch' })).toBeTruthy()
    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        goal: 'Plan the launch',
        projectId: 'project-1',
        agents: [
          expect.objectContaining({ name: 'Planner' }),
          expect.objectContaining({ name: 'Reviewer' }),
          expect.objectContaining({ name: 'Developer' }),
          expect.objectContaining({ name: 'Coordinator' })
        ]
      })
    )
  })

  it('sets a moderator, a local model and an output budget on a new run', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    Object.assign(window.api, { getInstalledModels: async () => ['local:mini', 'local:image'] })
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    await screen.findAllByRole('option', { name: 'Mini (local)' })
    const planner = within(screen.getByRole('group', { name: 'Agent 1' }))
    await user.selectOptions(planner.getByRole('combobox', { name: 'Model' }), 'local:mini')
    expect(screen.queryByRole('option', { name: 'Image model (local)' })).toBeNull()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Moderator' }), '2')
    const budget = screen.getByRole('spinbutton', { name: 'Output token limit' })
    await user.clear(budget)
    await user.type(budget, '300')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        maxOutputTokens: 300,
        agents: expect.arrayContaining([
          expect.objectContaining({ name: 'Planner', model: 'local:mini' }),
          expect.objectContaining({ name: 'Reviewer', moderator: true })
        ])
      })
    )
  })

  it('uses the Models list and assigns its already installed models independently', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    Object.assign(window.api, {
      getActiveModel: async () => 'catalog:second',
      getInstalledModels: async () => [
        'local:first.gguf',
        'catalog:second',
        'external:third',
        'remote:fourth'
      ],
      getModelCatalog: async () => ({
        models: [
          { id: 'local:first.gguf', name: 'First model', kind: 'text' },
          { id: 'catalog:second', name: 'Second model', kind: 'text' },
          { id: 'external:third', name: 'Third model', kind: 'vision' },
          { id: 'remote:fourth', name: 'Fourth model', kind: 'text', remoteServerId: 'server' },
          { id: 'catalog:pending', name: 'Pending model', kind: 'text' }
        ]
      })
    })
    render(<BoardScreen />)
    await user.type(await screen.findByLabelText('Goal'), 'Review the release')
    expect(screen.queryByRole('button', { name: /Import/ })).toBeNull()
    await screen.findAllByRole('option', { name: 'Third model (local)' })
    const selectModel = (position: number): HTMLElement =>
      within(screen.getByRole('group', { name: `Agent ${position}` })).getByRole('combobox', {
        name: 'Model'
      })
    expect(screen.queryByRole('option', { name: /Fourth model|Pending model/ })).toBeNull()
    await user.selectOptions(selectModel(1), 'local:first.gguf')
    await user.selectOptions(selectModel(2), 'external:third')
    await user.selectOptions(selectModel(4), '')
    await user.click(screen.getByRole('button', { name: 'Start run' }))
    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        agents: [
          expect.objectContaining({ model: 'local:first.gguf' }),
          expect.objectContaining({ model: 'external:third' }),
          expect.objectContaining({ name: 'Developer', model: 'catalog:second' }),
          expect.objectContaining({ name: 'Coordinator', model: null })
        ]
      })
    )
  })

  it('can reassign a stopped run to an installed model and continue the same thread', async () => {
    const user = userEvent.setup()
    const run = boardRun({ state: 'stopped' })
    const { proInvoke } = installBoard(
      snapshotOf(run, { messages: [boardMessage({ text: 'Previous reply' })] })
    )
    Object.assign(window.api, { getInstalledModels: async () => ['local:mini'] })
    render(<BoardScreen />)

    await screen.findAllByRole('option', { name: 'Mini' })
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Model for Planner' }),
      'local:mini'
    )
    await user.click(screen.getByRole('button', { name: 'Continue run' }))
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.setAgentModel, run.id, 'a1', 'local:mini')
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.resume, run.id, true)
    expect(screen.getByText('Previous reply')).toBeTruthy()
  })

  it('offers ready-made jobs and a custom one the user writes', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    const first = within(screen.getByRole('group', { name: 'Agent 1' }))
    const second = within(screen.getByRole('group', { name: 'Agent 2' }))
    expect(within(first.getByLabelText('Job')).getAllByRole('option')).toHaveLength(21)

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
        agents: expect.arrayContaining([
          expect.objectContaining({
            name: 'Reviewer-2',
            role: 'Checks proposals for gaps, risks and mistakes'
          }),
          expect.objectContaining({
            name: 'Librarian',
            role: 'Finds the sources',
            instructions: 'Name where each claim comes from.',
            skills: []
          })
        ])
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
        agents: expect.arrayContaining([
          expect.objectContaining({
            name: 'Planner',
            tools: ['calculator']
          })
        ])
      })
    )
  })

  it('lets each agent load only the skills the user ticks', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    const first = within(screen.getByRole('group', { name: 'Agent 1' }))
    await user.click(await first.findByText('Skills (none)'))
    expect(first.getByText('Improve writing')).toBeTruthy()
    await user.click(first.getByRole('checkbox', { name: /proofread/ }))
    expect(first.getByText('Skills (1)')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        agents: expect.arrayContaining([
          expect.objectContaining({ name: 'Planner', skills: ['proofread'] }),
          expect.objectContaining({ name: 'Reviewer', skills: [] })
        ])
      })
    )
  })

  it('says why skills could not be listed, and still starts a run without them', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { proInvoke, listSkills } = installBoard()
    listSkills.mockRejectedValueOnce(
      new Error("Error invoking remote method 'skills:list': Error: folder is unreadable")
    )
    render(<BoardScreen />)

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not list skills. folder is unreadable'
    )
    expect(screen.queryByText('Skills (none)')).toBeNull()
    await user.type(screen.getByLabelText('Goal'), 'Plan the launch')
    await user.click(screen.getByRole('button', { name: 'Start run' }))

    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({
        agents: Array.from({ length: 4 }, () => expect.objectContaining({ skills: [] }))
      })
    )
  })

  it('rejects duplicate names and stops adding agents at the configured limit', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)

    await user.type(await screen.findByLabelText('Goal'), 'Plan the launch')
    const addAgent = screen.getByRole('button', { name: 'Add agent' })
    for (let position = 5; position <= DEFAULT_RUN_LIMITS.maxAgents; position++) {
      await user.click(addAgent)
    }
    expect(addAgent).toHaveProperty('disabled', true)
    for (let position = DEFAULT_RUN_LIMITS.maxAgents; position >= 4; position--) {
      await user.click(screen.getByRole('button', { name: `Remove agent ${position}` }))
    }
    const third = screen.getByRole('group', { name: 'Agent 3' })
    await user.clear(within(third).getByLabelText('Name'))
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

  it('records which skill was picked for an agent', async () => {
    installBoard(
      snapshotOf(boardRun(), {
        messages: [boardMessage({ authorKind: 'skill', text: 'Used proofread.' })]
      })
    )
    render(<BoardScreen />)

    const thread = within(await screen.findByRole('log', { name: 'Board messages' }))
    expect(thread.getByText('Skill for Planner')).toBeTruthy()
    expect(thread.getByRole('article').dataset.tone).toBe('skill')
    expect(thread.getByText('Used proofread.')).toBeTruthy()
  })

  it("names the tools that suit an agent's job without ticking them", async () => {
    installBoard()
    render(<BoardScreen />)

    const first = within(await screen.findByRole('group', { name: 'Agent 1' }))

    expect(await first.findByText('Suggested for this job: Date and time')).toBeTruthy()
    expect(first.getByText('Tools (none)')).toBeTruthy()
  })

  it('lets the user pin and unpin posts on a project board, and lists what is pinned', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun(), {
        messages: [
          boardMessage({ pinned: true }),
          boardMessage({ id: 'message-2', text: 'Ship on Friday.' }),
          boardMessage({ id: 'message-3', authorKind: 'system', agentId: null, text: 'Reopened.' })
        ]
      })
    )
    render(<BoardScreen />)

    const pinned = within(await screen.findByRole('region', { name: 'Pinned decisions' }))
    expect(pinned.getByText('First step: list the risks.')).toBeTruthy()
    expect(pinned.queryByText('Ship on Friday.')).toBeNull()
    const thread = within(screen.getByRole('log', { name: 'Board messages' }))
    expect(thread.getAllByRole('button', { name: /pin/i })).toHaveLength(2)

    await user.click(thread.getByRole('button', { name: 'Pin' }))
    await user.click(thread.getByRole('button', { name: 'Unpin' }))

    const channel = BOARD_CHANNELS.setPinned
    expect(proInvoke).toHaveBeenCalledWith(channel, 'run-1', 'message-2', true)
    expect(proInvoke).toHaveBeenCalledWith(channel, 'run-1', 'message-1', false)
  })

  it('offers no pinning on a board without a project', async () => {
    installBoard(snapshotOf(boardRun({ projectId: null }), { messages: [boardMessage()] }))
    render(<BoardScreen />)

    const thread = within(await screen.findByRole('log', { name: 'Board messages' }))
    expect(thread.queryByRole('button', { name: 'Pin' })).toBeNull()
  })

  it('uses bee names when the theme is on, and sends the same data', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    setBeeTheme(true)
    try {
      render(<BoardScreen />)

      expect(screen.getByRole('heading', { name: 'Waggle Board' })).toBeTruthy()
      expect(await screen.findByRole('group', { name: 'Bee 1' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Add bee' })).toBeTruthy()
      expect(screen.getByLabelText('Hive (optional)')).toBeTruthy()
      await user.type(screen.getByLabelText('Goal'), 'Plan the launch')
      await user.click(screen.getByRole('button', { name: 'Start run' }))

      expect(proInvoke).toHaveBeenCalledWith(
        BOARD_CHANNELS.start,
        expect.objectContaining({
          goal: 'Plan the launch',
          projectId: null,
          agents: [
            expect.objectContaining({ name: 'Planner' }),
            expect.objectContaining({ name: 'Reviewer' }),
            expect.objectContaining({ name: 'Developer' }),
            expect.objectContaining({ name: 'Coordinator' })
          ]
        })
      )
    } finally {
      setBeeTheme(false)
    }
  })

  it("calls the user's own posts the Beekeeper's in the bee theme", async () => {
    installBoard(
      snapshotOf(boardRun(), {
        messages: [boardMessage({ authorKind: 'user', agentId: null, text: 'Go ahead.' })]
      })
    )
    setBeeTheme(true)
    try {
      render(<BoardScreen />)

      const thread = within(await screen.findByRole('log', { name: 'Board messages' }))
      expect(thread.getByText('Beekeeper')).toBeTruthy()
      expect(screen.getByRole('list', { name: 'Bees' })).toBeTruthy()
    } finally {
      setBeeTheme(false)
    }
  })

  it('shows a live recorded handoff in both layouts and jumps to the speaker’s post', async () => {
    const user = userEvent.setup()
    const run = boardRun()
    const planner = boardMessage()
    const reviewer = boardMessage({
      id: 'review',
      agentId: 'a2',
      replyTo: planner.id,
      mentions: ['a1', 'a2', 'unlisted'],
      text: 'I have checked the plan.'
    })
    const board = installBoard(
      snapshotOf(run, { messages: [planner], generatingAgentId: 'a2', loadingModel: true })
    )
    render(<BoardScreen />)
    const meetingTab = await screen.findByRole('tab', { name: 'Meeting Room' })
    expect(screen.getByRole('tab', { name: 'Thread' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.queryByRole('region', { name: 'At the meeting table' })).toBeNull()
    await user.click(meetingTab)
    const table = await screen.findByRole('region', { name: 'At the meeting table' })
    expect(
      within(table)
        .getByRole('button', { name: 'Reviewer, Review, Loading model, 0 messages' })
        .hasAttribute('disabled')
    ).toBe(true)

    act(() =>
      board.change(snapshotOf(run, { messages: [planner, reviewer], generatingAgentId: 'a1' }))
    )
    expect(await within(table).findByText('Reviewer → Planner')).toBeTruthy()
    expect(
      within(table)
        .getByRole('button', { name: 'Planner, Coordinator · Planning, Writing, 1 message' })
        .hasAttribute('disabled')
    ).toBe(false)
    expect(within(table).getByText('Messages').nextElementSibling?.textContent).toBe('2')
    expect(within(table).getByText('Handoffs').nextElementSibling?.textContent).toBe('1')
    const handoff = within(table).getByRole('button', { name: 'Reviewer to Planner, 1 message' })
    await user.click(handoff)
    expect(handoff.getAttribute('aria-pressed')).toBe('true')
    expect(table.querySelectorAll('.board-map-connection[data-focused="true"]')).toHaveLength(1)
    await user.click(handoff)
    expect(handoff.getAttribute('aria-pressed')).toBe('false')
    const reviewerSeat = within(table)
      .getByRole('button', { name: 'Reviewer, Review, Listening, 1 message' })
      .closest('li')
    expect(reviewerSeat?.getAttribute('data-role-color')).toBe('review')
    expect(reviewerSeat?.querySelector('.board-map-bubble')?.textContent).toBe(reviewer.text)
    const recentMessages = within(table).getByRole('region', { name: 'Recent messages' })
    expect(document.getElementById('board-message-review')).toBeNull()
    await user.click(
      within(recentMessages).getByRole('button', { name: /I have checked the plan/ })
    )
    await waitFor(() => expect(document.activeElement?.id).toBe('board-message-review'))
    expect(document.getElementById('board-message-review')?.dataset.highlighted).toBe('true')
    expect(screen.getByRole('tab', { name: 'Thread' }).getAttribute('aria-selected')).toBe('true')

    try {
      act(() => setBeeTheme(true))
      await user.click(await screen.findByRole('tab', { name: 'Hive' }))
      const hive = await screen.findByRole('region', { name: 'Inside the hive' })
      expect(within(hive).getByText('Reviewer → Planner')).toBeTruthy()
      expect(within(hive).getByRole('list', { name: 'Hive positions' })).toBeTruthy()
      expect(screen.queryByRole('region', { name: 'At the meeting table' })).toBeNull()
      await user.click(within(hive).getByRole('button', { name: /Reviewer, Review/ }))
      await waitFor(() => expect(document.activeElement?.id).toBe('board-message-review'))
      expect(document.activeElement?.getAttribute('data-highlighted')).toBe('true')
      await user.click(screen.getByRole('tab', { name: 'Hive' }))
      await user.click(screen.getByRole('button', { name: /Planner, Queen · Planning/ }))
      await waitFor(() => expect(document.activeElement?.id).toBe(`board-message-${planner.id}`))
      expect(document.getElementById(`board-message-${planner.id}`)?.dataset.highlighted).toBe(
        'true'
      )
      expect(document.getElementById('board-message-review')?.dataset.highlighted).toBe('false')
    } finally {
      act(() => setBeeTheme(false))
    }
  })

  it('seats nine agents at the table and inside a twelve-cell Hive', async () => {
    const user = userEvent.setup()
    const seed = boardRun().agents[0]!
    const agents = Array.from({ length: 9 }, (_, index) => ({
      ...seed,
      id: `member-${index}`,
      name: `Member-${index + 1}`
    }))
    installBoard(snapshotOf(boardRun({ agents })))
    render(<BoardScreen />)
    await user.click(await screen.findByRole('tab', { name: 'Meeting Room' }))
    const seats = within(await screen.findByRole('list', { name: 'Table seats' })).getAllByRole(
      'listitem'
    )
    expect(seats).toHaveLength(9)
    expect(new Set(seats.map((seat) => seat.getAttribute('style'))).size).toBe(9)
    try {
      act(() => setBeeTheme(true))
      const hive = await screen.findByRole('region', { name: 'Inside the hive' })
      const occupied = within(hive).getAllByRole('listitem')
      const vacant = hive.querySelectorAll('.board-map-hive-vacancy')
      expect(occupied).toHaveLength(9)
      expect(vacant).toHaveLength(3)
      expect(new Set([...occupied, ...vacant].map((cell) => cell.getAttribute('style'))).size).toBe(
        12
      )
      expect(hive.querySelector('.board-map-queen-crown')).not.toBeNull()
    } finally {
      act(() => setBeeTheme(false))
    }
  })

  it('starts a continuous board without a token cap when the user selects it', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard()
    render(<BoardScreen />)
    await user.type(await screen.findByLabelText('Goal'), 'Keep reviewing the plan')
    await user.click(screen.getByRole('checkbox', { name: 'Continue until stopped' }))
    await user.click(screen.getByRole('checkbox', { name: 'Limit total output tokens' }))
    expect(screen.getByLabelText('Output token limit')).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('button', { name: 'Start run' }))
    expect(proInvoke).toHaveBeenCalledWith(
      BOARD_CHANNELS.start,
      expect.objectContaining({ continuous: true, maxOutputTokens: null })
    )
  })

  it('stops a run, which then takes no more posts or resumes', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun({ state: 'paused', pauseReason: 'needs-user' }))
    )
    render(<BoardScreen />)

    await user.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.stop, 'run-1')
    expect(await screen.findByText('Continue the run to add more posts.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Continue run' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause Planner' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Resume' })).toBeNull()
    expect(screen.queryByLabelText('Your message')).toBeNull()
  })

  it('allows pausing and unpausing participants on a stopped run without starting generation', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun({ state: 'stopped', endedAt: 5_000 }), { pausedAgentIds: ['a2'] })
    )
    render(<BoardScreen />)

    await user.click(await screen.findByRole('button', { name: 'Pause Planner' }))
    await user.click(screen.getByRole('button', { name: 'Unpause Reviewer' }))

    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.setAgentPaused, 'run-1', 'a1', true)
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.setAgentPaused, 'run-1', 'a2', false)
    expect(proInvoke).not.toHaveBeenCalledWith(BOARD_CHANNELS.resume, expect.anything())
    expect(proInvoke).not.toHaveBeenCalledWith(BOARD_CHANNELS.resume, expect.anything(), true)
    expect(proInvoke).not.toHaveBeenCalledWith(BOARD_CHANNELS.start, expect.anything())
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

  it('shows model names instead of raw model IDs on running and view-only boards', async () => {
    installBoard(
      snapshotOf(
        boardRun({
          projectId: null,
          state: 'running',
          agents: [
            {
              id: 'a1',
              name: 'Planner',
              model: 'local:mini',
              role: 'Plans',
              instructions: '',
              tools: [],
              skills: []
            }
          ]
        }),
        {
          messages: [
            boardMessage({
              id: 'm1',
              agentId: 'a1',
              model: 'local:mini'
            })
          ]
        }
      )
    )
    Object.assign((window as unknown as { api: Record<string, unknown> }).api, {
      getInstalledModels: async () => ['local:mini']
    })
    render(<BoardScreen />)

    await waitFor(() => {
      expect(screen.getAllByText('Mini')).toHaveLength(2)
    })
    expect(screen.queryByText('local:mini')).toBeNull()
  })

  it('can switch a spent run to continuous while blocking regular resume and posting', async () => {
    const user = userEvent.setup()
    const { proInvoke } = installBoard(
      snapshotOf(boardRun({ state: 'paused', pauseReason: 'turn-limit' }))
    )
    render(<BoardScreen />)

    expect((await screen.findByRole('status')).textContent).toContain(
      'used all 12 of its planned turns.'
    )
    expect(screen.getByRole('button', { name: 'Resume' })).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('Your message')).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Post' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('button', { name: 'Stop' })).toHaveProperty('disabled', false)
    await user.click(screen.getByRole('button', { name: 'Continue until stopped' }))
    expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.resume, 'run-1', true)
  })

  describe('deleting a board', () => {
    const budget = (): BoardSnapshot =>
      snapshotOf(boardRun({ id: 'run-2', goal: 'Review the budget', startedAt: 500 }))
    const runRow = (goal: string): ReturnType<typeof within> =>
      within(
        within(screen.getByRole('list', { name: 'Board runs' }))
          .getAllByRole('listitem')
          .find((row) => row.textContent?.includes(goal))!
      )
    const question = 'Delete this board and its messages?'

    it('asks first, keeps one question open, and cancels without deleting', async () => {
      const user = userEvent.setup()
      const { proInvoke } = installBoard(snapshotOf(boardRun()), [budget()])
      render(<BoardScreen />)
      await screen.findByRole('heading', { name: 'Plan the launch' })

      const trigger = runRow('Plan the launch').getByRole('button', { name: 'Delete board' })
      expect(trigger.getAttribute('title')).toBe('Plan the launch')
      await user.click(trigger)
      expect(screen.getAllByText(question)).toHaveLength(1)
      await user.click(runRow('Review the budget').getByRole('button', { name: 'Delete board' }))
      expect(screen.getAllByText(question)).toHaveLength(1)
      expect(runRow('Plan the launch').getByRole('button', { name: 'Delete board' })).toBeTruthy()
      // The question still says which board it is about, as text rather than a button.
      expect(screen.getByText('Review the budget')).toBeTruthy()
      expect(screen.queryByRole('button', { name: /Review the budget/ })).toBeNull()

      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByText(question)).toBeNull()
      expect(proInvoke).not.toHaveBeenCalledWith(BOARD_CHANNELS.delete, expect.anything())
    })

    it('deletes the open board and opens the next one', async () => {
      const user = userEvent.setup()
      const { proInvoke } = installBoard(snapshotOf(boardRun()), [budget()])
      render(<BoardScreen />)
      await screen.findByRole('heading', { name: 'Plan the launch' })

      await user.click(runRow('Plan the launch').getByRole('button', { name: 'Delete board' }))
      await user.click(screen.getByRole('button', { name: 'Delete' }))

      expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.delete, 'run-1')
      expect(await screen.findByRole('heading', { name: 'Review the budget' })).toBeTruthy()
      expect(
        within(screen.getByRole('list', { name: 'Board runs' })).getAllByRole('listitem')
      ).toHaveLength(1)
    })

    it('shows the new run form once the last board is deleted', async () => {
      const user = userEvent.setup()
      installBoard(snapshotOf(boardRun()))
      render(<BoardScreen />)
      await screen.findByRole('heading', { name: 'Plan the launch' })

      await user.click(screen.getByRole('button', { name: 'Delete board' }))
      await user.click(screen.getByRole('button', { name: 'Delete' }))

      expect(await screen.findByLabelText('Goal')).toBeTruthy()
      expect(screen.getByText('No runs yet. Set a goal and start one.')).toBeTruthy()
    })

    it('waits while deleting, says why it failed, and clears that on the next try', async () => {
      const user = userEvent.setup()
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const { proInvoke } = installBoard(snapshotOf(boardRun()), [budget()])
      const answer = proInvoke.getMockImplementation()!
      let fail: (error: Error) => void = () => {}
      proInvoke.mockImplementation((channel, ...args) =>
        channel === BOARD_CHANNELS.delete && args[0] === 'run-2'
          ? new Promise((_resolve, reject) => (fail = reject))
          : answer(channel, ...args)
      )
      render(<BoardScreen />)
      await screen.findByRole('heading', { name: 'Plan the launch' })

      await user.click(runRow('Review the budget').getByRole('button', { name: 'Delete board' }))
      await user.click(screen.getByRole('button', { name: 'Delete' }))
      expect(screen.getByRole('button', { name: 'Deleting…' })).toHaveProperty('disabled', true)
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', true)

      act(() =>
        fail(new Error("Error invoking remote method 'pro:board:delete': Error: disk is full"))
      )
      expect((await screen.findByRole('alert')).textContent).toContain(
        'Could not delete the board. disk is full'
      )
      expect(runRow('Review the budget').getByRole('button', { name: 'Delete board' })).toBeTruthy()

      await user.click(runRow('Plan the launch').getByRole('button', { name: 'Delete board' }))
      await user.click(screen.getByRole('button', { name: 'Delete' }))
      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
      expect(proInvoke).toHaveBeenCalledWith(BOARD_CHANNELS.delete, 'run-1')
    })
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

  it('reflects GPU vs CPU mode in the agent model selector', async () => {
    installBoard()
    Object.assign(window.api, {
      getInstalledModels: async () => ['local:mini'],
      getLlmSettings: async () => ({ gpuPlacement: 'manual', gpuLayers: 99 })
    })
    render(<BoardScreen />)
    await screen.findAllByRole('option', { name: 'Mini (local GPU)' })
  })
})
