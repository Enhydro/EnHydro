// @vitest-environment jsdom

import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryChat } from '../MemoryChat'
import { TooltipProvider } from '../ui/tooltip'
import { ChatBoundary, installBoundary, send } from './harness/chat-boundary'

function SkillMentionJourney(): React.ReactElement {
  const [chatTarget, setChatTarget] = useState<
    { conversationId?: string; presetId?: string } | undefined
  >({ conversationId: 'conversation-a' })

  return (
    <TooltipProvider>
      <MemoryChat
        openTarget={chatTarget}
        onTargetConsumed={() => setChatTarget(undefined)}
        onOpenSkillPreset={(preset) => setChatTarget({ presetId: preset.id })}
      />
    </TooltipProvider>
  )
}

describe('<MemoryChat/> clickable skill mentions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {}
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('keeps the removed proposal deck command as plain text', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      {
        id: 1,
        role: 'user',
        content: '/proposal-deck **Start a new client proposal.**'
      }
    ]
    installBoundary(boundary)
    render(<SkillMentionJourney />)

    const proposalMessage = await screen.findByTestId('chat-message-1')
    expect(within(proposalMessage).getByText('Start a new client proposal.').tagName).toBe('STRONG')
    expect(
      within(proposalMessage).queryByRole('button', {
        name: /open \/proposal-deck skill/i
      })
    ).toBeNull()
  })

  it('opens the exact installed skill and keeps unknown slash text plain', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      { id: 1, role: 'user', content: '/proofread Make this clearer.' },
      { id: 2, role: 'user', content: '/usr/local/bin is a path.' }
    ]
    boundary.api.listSkills.mockResolvedValue([
      { name: 'proofread', description: 'Make writing clearer' }
    ])
    Object.assign(boundary.api, {
      getSkill: vi.fn(async (name: string) =>
        name === 'proofread'
          ? {
              name: 'proofread',
              description: 'Make writing clearer',
              instructions: 'Preserve the meaning.',
              trigger: null
            }
          : null
      )
    })
    installBoundary(boundary)
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <MemoryChat openTarget={{ conversationId: 'conversation-a' }} />
      </TooltipProvider>
    )

    await user.click(await screen.findByRole('button', { name: 'Open /proofread skill' }))

    const panel = await screen.findByRole('dialog', { name: 'Skills' })
    expect(within(panel).getByDisplayValue('proofread')).toBeTruthy()
    expect(within(panel).getByDisplayValue('Preserve the meaning.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open /usr skill' })).toBeNull()
  })

  it.each([
    ['/calculator-check 8 * 7', '8 * 7'],
    [
      'Please use the calculator check skill for 8 * 7',
      'Please use the calculator check skill for 8 * 7'
    ]
  ])('loads a newly saved skill for %s in an already-open chat', async (input, request) => {
    const boundary = new ChatBoundary()
    let notify: () => void = () => {}
    Object.assign(boundary.api, {
      onSkillsChanged: (callback: () => void) => {
        notify = callback
        return () => {}
      },
      getSkill: async () => ({
        name: 'calculator-check',
        instructions: 'Use the calculator to verify the result.'
      })
    })
    installBoundary(boundary)
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <MemoryChat />
      </TooltipProvider>
    )
    await waitFor(() => expect(boundary.api.listSkills).toHaveBeenCalled())
    boundary.api.listSkills.mockResolvedValue([
      { name: 'calculator-check', description: 'Verify arithmetic' }
    ])
    await act(async () => notify())

    await send(input, user)
    await waitFor(() => expect(boundary.toolQueries).toHaveLength(1))
    expect(boundary.toolQueries[0]?.query).toBe(
      `# Skill: calculator-check\nUse the calculator to verify the result.\n\n${request}`
    )
    await act(async () => boundary.resolve(0, '56'))
  })
})
