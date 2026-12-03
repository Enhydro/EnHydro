// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { ConversationTitleActions } from '../ConversationTitleActions'
import { ChatBoundary } from './harness/chat-boundary'

afterEach(cleanup)

it('opens the actions menu without selecting the row and reports failed deletion', async () => {
  const user = userEvent.setup()
  const onRowClick = vi.fn()
  const onDelete = vi.fn().mockRejectedValueOnce(new Error('Disk is busy')).mockResolvedValueOnce(undefined)
  const conversation = new ChatBoundary().conversations[0]!

  render(
    <div onClick={onRowClick}>
      <ConversationTitleActions conversation={conversation} onRenamed={() => {}} onDelete={onDelete} />
    </div>
  )
  const actions = screen.getByRole('button', { name: 'Conversation actions for Conversation A' })
  await user.click(actions)
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Could not delete this chat')
  expect(onRowClick).not.toHaveBeenCalled()

  await user.click(actions)
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
  await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(2))
  expect(screen.queryByRole('alert')).toBeNull()
})
