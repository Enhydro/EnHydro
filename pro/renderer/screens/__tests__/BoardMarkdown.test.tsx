// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_RUN_LIMITS, type BoardMessage, type BoardRun } from '../../../shared/board'
import { BoardThread } from '../../board/BoardThread'

const RUN: BoardRun = {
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
    }
  ],
  limits: DEFAULT_RUN_LIMITS,
  state: 'running',
  pauseReason: null,
  startedAt: 1_000,
  endedAt: null
}

function boardMessage(overrides: Partial<BoardMessage>): BoardMessage {
  return {
    id: 'message-1',
    runId: 'run-1',
    authorKind: 'agent',
    agentId: 'a1',
    model: null,
    replyTo: null,
    mentions: [],
    text: '',
    tokens: null,
    createdAt: 2_000,
    pinned: false,
    ...overrides
  }
}

describe('Board posts show formatted Markdown', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'api', { configurable: true, value: {} })
  })

  afterEach(() => {
    cleanup()
  })

  it('formats agent posts and keeps tool records literal', () => {
    render(
      <BoardThread
        run={RUN}
        highlightedMessageId={null}
        messages={[
          boardMessage({ id: 'm1', text: 'The **answer** is $x^2 + 1$.' }),
          boardMessage({ id: 'm2', authorKind: 'tool', text: 'calculator: **x** $y$' })
        ]}
      />
    )

    const agentPost = document.getElementById('board-message-m1')!
    expect(within(agentPost).getByText('answer').tagName).toBe('STRONG')
    expect(agentPost.querySelector('.katex')).not.toBeNull()

    const toolPost = document.getElementById('board-message-m2')!
    expect(toolPost.textContent).toContain('calculator: **x** $y$')
    expect(toolPost.querySelector('strong')).toBeNull()
    expect(toolPost.querySelector('.katex')).toBeNull()
  })

  it('formats pinned posts and the run summary', () => {
    render(
      <BoardThread
        run={RUN}
        highlightedMessageId={null}
        messages={[boardMessage({ id: 'm1', text: 'Ship **Friday** at $t_0$.', pinned: true })]}
        summary={{
          completedTurns: 1,
          failedTurns: 0,
          findings: [{ messageId: 'm1', text: 'Use **Friday** and $\\frac{a}{b}$' }],
          memoryProposals: [{ messageId: 'm1', text: 'Remember ==the date==' }]
        }}
      />
    )

    const pinned = screen.getByRole('region', { name: 'Pinned decisions' })
    expect(within(pinned).getByText('Friday').tagName).toBe('STRONG')
    expect(pinned.querySelector('.katex')).not.toBeNull()

    const summary = screen.getByRole('region', { name: 'Run summary' })
    expect(within(summary).getByText('Friday').tagName).toBe('STRONG')
    expect(summary.querySelector('.katex')).not.toBeNull()
    expect(summary.querySelector('mark')?.textContent).toBe('the date')
    expect(within(summary).getAllByRole('link', { name: 'View source' })).toHaveLength(2)
  })

  it('keeps a finding cut mid-formula visible', () => {
    render(
      <BoardThread
        run={RUN}
        highlightedMessageId={null}
        messages={[]}
        summary={{
          completedTurns: 1,
          failedTurns: 0,
          findings: [{ messageId: 'm1', text: 'Area is $$\\pi r^' }],
          memoryProposals: []
        }}
      />
    )

    const summary = screen.getByRole('region', { name: 'Run summary' })
    expect(summary.textContent).toContain('Area is $$\\pi r^')
  })
})
