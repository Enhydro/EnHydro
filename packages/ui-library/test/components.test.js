import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement as h, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AiContextMeter from '../src/operator/ai-context-meter.js'
import {
  AlertDialog,
  AlertDialogPopup,
  AlertDialogTitle
} from '../src/operator/animate/alert-dialog.js'
import {
  KeyValue,
  KeyValueItem,
  KeyValueList,
  KeyValueValueInput
} from '../src/operator/dice/key-value.js'
import { PromptInput } from '../src/operator/elements/prompt-input.js'
import { FilePreview } from '../src/operator/media/file-preview.js'
import { TextareaInlineCompletion } from '../src/operator/media/textarea-inline-completion.js'
import { Segmented } from '../src/operator/segmented.js'
import { TableVirtuoso } from '../src/operator/virtual-list.js'
import { MessageQueue } from '../src/operator/workflows/queue.js'
import { ToolTimeline } from '../src/operator/workflows/tool-timeline.js'
import { CopyButton } from '../src/ogad/ui/CopyButton.js'

afterEach(cleanup)

describe('KeyValue', () => {
  it('masks values, reveals one by name, and reports edits and pasted pairs', async () => {
    const user = userEvent.setup()
    const changed = vi.fn()
    function Secrets() {
      const [items, setItems] = useState([{ id: 'token', key: 'TOKEN', value: '' }])
      return h(
        KeyValue,
        {
          fixedKeys: true,
          masked: true,
          value: items,
          onValueChange: (next) => {
            changed(next)
            setItems(next)
          }
        },
        h(KeyValueList, null, () =>
          h(
            KeyValueItem,
            null,
            h(KeyValueValueInput, { 'aria-label': 'Token', revealLabel: 'Show Token' })
          )
        )
      )
    }
    render(h(Secrets))
    const input = screen.getByLabelText('Token', { selector: 'input' })
    await user.type(input, 'abc')
    expect(changed.mock.lastCall[0][0].value).toBe('abc')
    expect(input.type).toBe('password')
    await user.click(screen.getByRole('button', { name: 'Show Token' }))
    expect(input.type).toBe('text')
    await user.clear(input)
    await user.paste('TOKEN=pasted\nOTHER=ignored')
    expect(changed.mock.lastCall[0]).toEqual([{ id: 'token', key: 'TOKEN', value: 'pasted' }])
  })
})

describe('keyboard', () => {
  it('moves a segmented choice with the arrow keys', async () => {
    const user = userEvent.setup()
    const chosen = vi.fn()
    render(h(Segmented, { label: 'View', value: 'a', options: ['a', 'b'], onValueChange: chosen }))
    await user.tab()
    await user.keyboard('{ArrowRight>}')
    await user.keyboard('{/ArrowRight}')
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'b' }))
    expect(chosen).toHaveBeenCalledWith('b')
  })

  it('accepts a completion with Tab and dismisses it with Escape', async () => {
    const user = userEvent.setup()
    const accepted = vi.fn()
    const dismissed = vi.fn()
    render(
      h(TextareaInlineCompletion, {
        'aria-label': 'Message',
        value: 'Hel',
        onChange: () => {},
        suggestion: 'lo',
        onAccept: accepted,
        onDismiss: dismissed
      })
    )
    await user.click(screen.getByRole('textbox'))
    await user.keyboard('{Tab}{Escape}')
    expect(accepted).toHaveBeenCalledWith('Hello')
    expect(dismissed).toHaveBeenCalled()
  })

  it('saves and cancels a queued edit, and moves rows by offset', async () => {
    const user = userEvent.setup()
    const calls = { save: vi.fn(), cancel: vi.fn(), move: vi.fn() }
    render(
      h(MessageQueue, {
        items: [
          { id: '1', text: 'one', state: 'queued' },
          { id: '2', text: 'two', state: 'queued' }
        ],
        edit: { id: '1', text: 'one' },
        onEditChange: () => {},
        onSaveEdit: calls.save,
        onCancelEdit: calls.cancel,
        onMove: calls.move
      })
    )
    await user.keyboard('{Enter}{Escape}')
    expect(calls.save).toHaveBeenCalledOnce()
    expect(calls.cancel).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: 'Move queued message down' }))
    expect(calls.move).toHaveBeenCalledWith('1', 1)
  })

  it('closes an alert dialog with Escape', async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      h(
        AlertDialog,
        { open: true, onOpenChange: change },
        h(AlertDialogPopup, { 'aria-label': 'Confirm' }, h(AlertDialogTitle, null, 'Sure?'))
      )
    )
    expect(screen.getByRole('alertdialog', { name: 'Confirm' })).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(change).toHaveBeenCalledWith(false)
  })
})

describe('ToolTimeline', () => {
  it('keeps a step focused when its result arrives, then discloses it', async () => {
    const user = userEvent.setup()
    const entry = { id: '1', kind: 'tool', name: 'Search', state: 'running' }
    const { rerender } = render(h(ToolTimeline, { state: 'working', entries: [entry] }))
    const row = screen.getByRole('button', { name: 'Search' })
    expect(row.hasAttribute('aria-expanded')).toBe(false)
    row.focus()
    rerender(h(ToolTimeline, { state: 'done', entries: [{ ...entry, result: 'Found it' }] }))
    expect(document.activeElement).toBe(row)
    await user.keyboard(' ')
    expect(screen.getByText('Found it')).toBeTruthy()
  })
})

describe('surfaces', () => {
  it('submits the composer text', async () => {
    const user = userEvent.setup()
    const sent = vi.fn()
    render(
      h(
        PromptInput,
        { onSubmit: sent },
        h('textarea', { 'aria-label': 'Message' }),
        h('button', { type: 'submit' }, 'Send')
      )
    )
    await user.type(screen.getByRole('textbox'), 'hi')
    await user.click(screen.getByRole('button'))
    expect(sent.mock.calls[0][0]).toEqual({ text: 'hi', files: [] })
    expect(screen.getByRole('textbox').value).toBe('')
  })

  it('shows file text and says when a file is unavailable', () => {
    const { rerender } = render(h(FilePreview, { preview: { kind: 'text', text: 'line one' } }))
    expect(screen.getByRole('textbox', { name: 'File text' }).textContent).toContain('line one')
    rerender(h(FilePreview, { preview: { kind: 'unavailable', message: 'Gone' } }))
    expect(screen.getByRole('alert').textContent).toBe('Gone')
  })

  it('mounts every row when the viewport cannot be measured', () => {
    render(h(TableVirtuoso, { data: ['x', 'y'], itemContent: (_, item) => h('td', null, item) }))
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })

  it('lists where the context tokens went', async () => {
    const user = userEvent.setup()
    render(
      h(AiContextMeter, { used: 50, limit: 200, breakdown: [{ label: 'Prompt', tokens: 50 }] })
    )
    await user.click(screen.getByRole('button', { name: /Context 25% used/ }))
    expect(screen.getByText('Prompt')).toBeTruthy()
  })

  it('copies and says so', async () => {
    const user = userEvent.setup()
    render(h(CopyButton, { text: 'secret', label: 'Copy key' }))
    await user.click(screen.getByRole('button', { name: 'Copy key' }))
    expect(await navigator.clipboard.readText()).toBe('secret')
    expect(screen.getByRole('status').textContent).toBe('Copied')
  })
})
