// @vitest-environment jsdom

import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatBoundary, installBoundary, renderChat } from './harness/chat-boundary'

describe('<MemoryChat/> sent-message Markdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {}
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders Markdown and turns bare domains into secure links', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      {
        id: 1,
        role: 'user',
        content:
          '**Research:** github.com/off-grid-ai and getoffgridai.co. Keep `example.com` as code and hello@example.com as text.'
      }
    ]
    installBoundary(boundary)
    renderChat({ conversationId: 'conversation-a' })

    const message = await screen.findByTestId('chat-message-1')
    expect(within(message).getByText('Research:').tagName).toBe('STRONG')
    expect(
      within(message).getByRole('link', { name: 'github.com/off-grid-ai' }).getAttribute('href')
    ).toBe('https://github.com/off-grid-ai')
    expect(
      within(message).getByRole('link', { name: 'getoffgridai.co' }).getAttribute('href')
    ).toBe('https://getoffgridai.co/')
    expect(within(message).getByText('example.com').tagName).toBe('CODE')
    expect(within(message).queryByRole('link', { name: 'example.com' })).toBeNull()
    expect(
      within(message).getByRole('link', { name: 'hello@example.com' }).getAttribute('href')
    ).toBe('mailto:hello@example.com')
  })

  it('renders a reply table as a table with a header row', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      {
        id: 2,
        role: 'assistant',
        content:
          'Here are the plans:\n\n| Plan | Price |\n| --- | --- |\n| Team | $40 |\n| Solo | $4.99 |'
      }
    ]
    installBoundary(boundary)
    renderChat({ conversationId: 'conversation-a' })

    const message = await screen.findByTestId('chat-message-2')
    const table = within(message).getByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'Plan' })).toBeTruthy()
    expect(within(table).getByRole('cell', { name: '$4.99' })).toBeTruthy()
  })

  it('renders reply math while money, code and citations stay as written', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      {
        id: 4,
        role: 'assistant',
        content:
          'Solve $x^5 - 15x^3 + 45x - 17 = 0$ for under $5 or $10 [S1].\n\n$$\\frac{a}{b}$$\n\nRun `echo $x$` then 2*3.',
        context: {
          unified: [
            {
              kind: 'meeting',
              refId: 42,
              title: 'Weekly launch review',
              snippet: 'The team approved the revised launch plan.',
              surface: 'Meetings',
              ts: Date.UTC(2026, 7, 24, 16, 0, 0),
              imagePath: null
            }
          ]
        }
      },
      { id: 5, role: 'user', content: 'Why is \\(x^2\\) never negative?' }
    ]
    installBoundary(boundary)
    renderChat({ conversationId: 'conversation-a' })

    const reply = await screen.findByTestId('chat-message-4')
    expect(reply.querySelectorAll('.katex').length).toBe(2)
    expect(reply.querySelector('.katex-display')).not.toBeNull()
    expect(reply.textContent).toContain('for under $5 or $10')
    expect(within(reply).getByText('echo $x$').tagName).toBe('CODE')
    expect(reply.textContent).toContain('2*3')
    expect(within(reply).getByRole('button', { name: 'S1' })).toBeTruthy()

    const question = await screen.findByTestId('chat-message-5')
    expect(question.querySelector('.katex')).not.toBeNull()
    expect(question.textContent).toContain('never negative?')
  })

  it('keeps the sentences before and after a Mermaid diagram beside its artifact card', async () => {
    const boundary = new ChatBoundary()
    boundary.messages['conversation-a'] = [
      {
        id: 3,
        role: 'assistant',
        content:
          'Here is the rollout flow.\n\n```mermaid\ngraph TD\n  A[Scope] --> B[Kickoff]\n```\n\nPriya owns the first step.'
      }
    ]
    installBoundary(boundary)
    renderChat({ conversationId: 'conversation-a' })

    const message = await screen.findByTestId('chat-message-3')
    expect(within(message).getByText('Here is the rollout flow.')).toBeTruthy()
    expect(within(message).getByText('Priya owns the first step.')).toBeTruthy()
    expect(within(message).getByRole('button', { name: 'Diagram' })).toBeTruthy()
    expect(within(message).queryByText(/graph TD/)).toBeNull()
  })
})
