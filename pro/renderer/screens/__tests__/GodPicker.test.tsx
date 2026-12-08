// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GOD_IDS, GODS, godByName } from '../../../shared/gods'
import { DEFAULT_GOD_SETTINGS } from '../../../shared/god-settings'
import { GodPicker } from '../GodPicker'

afterEach(cleanup)

describe('gods', () => {
  it('knows a god by name however it is typed, and no voice for another name', () => {
    expect(godByName(' ATHENA ')).toBe(GODS.athena)
    expect(godByName('Jarvis')).toBeNull()
    expect(godByName(DEFAULT_GOD_SETTINGS.name)).toBe(GODS.ares)
  })

  it('keeps the choices out of view until the user opens the picker', async () => {
    render(<GodPicker companion="Hermes" disabled={false} onPick={vi.fn()} />)
    const user = userEvent.setup()
    const trigger = screen.getByRole('combobox', { name: 'Assistant: Hermes' })
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.click(trigger)
    const choices = screen.getByRole('listbox')
    expect(within(choices).getAllByRole('option')).toHaveLength(GOD_IDS.length)
    expect(within(choices).getByRole('option', { selected: true }).textContent).toContain('Hermes')

    await user.keyboard('{Escape}')
    // The list closes and hands focus back a frame after the key press.
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })

  it('marks none for a name of the user’s own, and gives the picked god’s name', async () => {
    const onPick = vi.fn()
    render(<GodPicker companion="Jarvis" disabled={false} onPick={onPick} />)
    const user = userEvent.setup()
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Assistant: Jarvis' }))
    await user.keyboard('{Enter}')
    const choices = screen.getByRole('listbox')
    expect(within(choices).queryByRole('option', { selected: true })).toBeNull()
    // Typing reaches the list only once focus has moved into it.
    await waitFor(() => expect(choices.contains(document.activeElement)).toBe(true))
    await user.keyboard('at{Enter}')
    expect(onPick).toHaveBeenCalledWith('Athena')
  })
})
