// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SettingsPanel } from '../SettingsPanel'
import { clearRegisteredSlots, registerSlot, SLOTS } from '../../bootstrap/slotRegistry'

afterEach(() => {
  cleanup()
  clearRegisteredSlots()
  vi.restoreAllMocks()
})

describe('<SettingsPanel/> tool settings', () => {
  it('shows the stored group state after a partial save fails', async () => {
    const stored = [
      { name: 'calendar_create_event', description: 'Create an event.', enabled: true },
      { name: 'calendar_list_events', description: 'List events.', enabled: true }
    ]
    ;(window as unknown as { api: Record<string, unknown> }).api = {
      getLlmSettings: async () => ({}),
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => ({}),
      getTranscriptionInfo: async () => null,
      listTools: async () => stored.map((tool) => ({ ...tool })),
      setToolEnabled: async (name: string, enabled: boolean) => {
        if (name === 'calendar_list_events') throw new Error('Save failed')
        stored.find((tool) => tool.name === name)!.enabled = enabled
      },
      mcpList: async () => []
    }
    const user = userEvent.setup()
    const view = render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
    await user.click(await screen.findByRole('switch', { name: 'Enable Calendar tools' }))
    await waitFor(() =>
      expect(
        screen.getByRole('switch', { name: 'Enable Calendar tools' }).hasAttribute('data-mixed')
      ).toBe(true)
    )
    view.unmount()
    render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
    await user.click(await screen.findByRole('button', { name: /^Calendar/ }))
    expect(
      screen
        .getByRole('switch', { name: 'Enable calendar_create_event' })
        .getAttribute('aria-checked')
    ).toBe('false')
    expect(
      screen
        .getByRole('switch', { name: 'Enable calendar_list_events' })
        .getAttribute('aria-checked')
    ).toBe('true')
  })

  it('turns all chat tools off from the side panel', async () => {
    const saved: Array<[string, unknown]> = []
    ;(window as unknown as { api: Record<string, unknown> }).api = {
      getLlmSettings: async () => ({}),
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => ({ toolsEnabled: true }),
      getTranscriptionInfo: async () => null,
      listTools: async () => [],
      mcpList: async () => [],
      saveSetting: async (key: string, value: unknown) => {
        saved.push([key, value])
      }
    }

    render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
    const toggle = await screen.findByRole('switch', { name: 'Enable tools' })
    await userEvent.click(toggle)

    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(saved).toContainEqual(['toolsEnabled', false])
  })

  describe('"Let tools run without asking"', () => {
    const toolsApi = (
      settings: Record<string, unknown>,
      saveSetting: (key: string, value: unknown) => Promise<void>
    ): Record<string, unknown> => ({
      getLlmSettings: async () => ({}),
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => settings,
      getTranscriptionInfo: async () => null,
      listTools: async () => [],
      mcpList: async () => [],
      saveSetting
    })

    it('is off by default and says what it allows', async () => {
      ;(window as unknown as { api: Record<string, unknown> }).api = toolsApi({}, async () => {})
      render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)

      const toggle = await screen.findByRole('switch', { name: 'Let tools run without asking' })
      expect(toggle.getAttribute('aria-checked')).toBe('false')
      expect(
        screen.getByText(
          'God, Boards and routines run tools without asking first, including sending, changing and deleting, and driving the browser and computer. A web page or message they read could ask for this. Requests from a paired browser still ask, and anything already waiting stays waiting.'
        )
      ).toBeTruthy()
    })

    it('shows a stored switch-on time as on', async () => {
      ;(window as unknown as { api: Record<string, unknown> }).api = toolsApi(
        { toolsAutonomousSince: 1_700_000_000_000 },
        async () => {}
      )
      render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
      const toggle = await screen.findByRole('switch', { name: 'Let tools run without asking' })
      await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('true'))
    })

    it('saves the time it was turned on, and 0 when turned off', async () => {
      const saved: Array<[string, unknown]> = []
      ;(window as unknown as { api: Record<string, unknown> }).api = toolsApi(
        {},
        async (key, value) => {
          saved.push([key, value])
        }
      )
      const before = Date.now()
      render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
      const toggle = await screen.findByRole('switch', { name: 'Let tools run without asking' })

      await userEvent.click(toggle)
      await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('true'))
      const [key, since] = saved.at(-1)!
      expect(key).toBe('toolsAutonomousSince')
      expect(typeof since).toBe('number')
      expect(since as number).toBeGreaterThanOrEqual(before)
      expect(since as number).toBeLessThanOrEqual(Date.now())

      await userEvent.click(toggle)
      await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('false'))
      expect(saved.at(-1)).toEqual(['toolsAutonomousSince', 0])
    })

    it('puts the switch back and shows why when saving fails', async () => {
      ;(window as unknown as { api: Record<string, unknown> }).api = toolsApi({}, async () => {
        throw new Error('The settings file is read-only.')
      })
      render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)
      const toggle = await screen.findByRole('switch', { name: 'Let tools run without asking' })

      await userEvent.click(toggle)
      expect((await screen.findByRole('alert')).textContent).toMatch(/settings file is read-only/)
      expect(toggle.getAttribute('aria-checked')).toBe('false')
    })
  })

  it('shows and saves the maximum tool-call setting', async () => {
    let settings = { maxToolCalls: 25 }
    const saved: Array<{ maxToolCalls?: number }> = []
    const setLlmSettings = async (patch: {
      maxToolCalls?: number
    }): Promise<{ maxToolCalls: number }> => {
      saved.push(patch)
      settings = { ...settings, ...patch }
      return settings
    }
    ;(window as unknown as { api: Record<string, unknown> }).api = {
      getLlmSettings: async () => settings,
      setLlmSettings,
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => ({}),
      getTranscriptionInfo: async () => null,
      listTools: async () => [],
      mcpList: async () => []
    }

    render(<SettingsPanel embedded onClose={() => {}} />)

    const slider = await screen.findByRole('slider', { name: 'Maximum tool calls' })
    expect(slider.getAttribute('aria-valuenow')).toBe('25')
    const user = userEvent.setup()
    slider.focus()
    // The browser owns the native range's pointer and arrow-key behavior.
    fireEvent.change(slider, { target: { value: '42' } })
    expect(slider.getAttribute('aria-valuenow')).toBe('42')
    expect(saved).toEqual([])
    await user.tab()

    await waitFor(() => expect(saved).toEqual([{ maxToolCalls: 42 }]))
    expect(screen.getByText('42')).toBeTruthy()
  })

  it('hosts licensed task settings in the shared Tasks tab', async () => {
    registerSlot(SLOTS.taskSettings, () => <div>Task settings content</div>)
    ;(window as unknown as { api: Record<string, unknown> }).api = {
      getLlmSettings: async () => ({}),
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => ({}),
      getTranscriptionInfo: async () => null,
      listTools: async () => [],
      mcpList: async () => []
    }

    render(<SettingsPanel embedded onClose={() => {}} />)
    await userEvent.click(screen.getByRole('radio', { name: 'tasks' }))

    expect(screen.getByText('Task settings content')).toBeTruthy()
  })

  it('groups related tools and keeps group and individual control', async () => {
    const saved: Array<[string, boolean]> = []
    ;(window as unknown as { api: Record<string, unknown> }).api = {
      getLlmSettings: async () => ({}),
      getModelCatalog: async () => ({ models: [] }),
      getActiveModel: async () => null,
      getSettings: async () => ({}),
      getTranscriptionInfo: async () => null,
      listTools: async () => [
        {
          name: 'computer_use',
          description: 'Control the Mac.',
          enabled: true
        },
        {
          name: 'web_use',
          description: 'Browse the web.',
          enabled: true
        },
        {
          name: 'calendar_create_event',
          description: 'Create a calendar event.',
          enabled: true
        },
        {
          name: 'calendar_list_events',
          description: 'List calendar events.',
          enabled: true
        },
        {
          name: 'calculator',
          description: 'Calculate a maths or science expression exactly.',
          enabled: true
        }
      ],
      setToolEnabled: async (name: string, enabled: boolean) => {
        saved.push([name, enabled])
      },
      mcpList: async () => []
    }

    render(<SettingsPanel embedded initialTab="tools" onClose={() => {}} />)

    expect(await screen.findByRole('heading', { name: 'Assistant' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Calendar' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Utilities' })).toBeTruthy()
    expect(screen.queryByRole('switch', { name: 'Enable computer_use' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /^Assistant/ }))

    expect(screen.getByRole('switch', { name: 'Enable computer_use' })).toBeTruthy()
    expect(screen.getByRole('switch', { name: 'Enable web_use' })).toBeTruthy()

    await userEvent.click(screen.getByRole('switch', { name: 'Enable Calendar tools' }))

    await waitFor(() =>
      expect(saved).toEqual([
        ['calendar_create_event', false],
        ['calendar_list_events', false]
      ])
    )
    expect(screen.getByText('0 of 2 on')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: /^Calendar/ }))
    await userEvent.click(screen.getByRole('switch', { name: 'Enable calendar_create_event' }))

    await waitFor(() =>
      expect(saved).toEqual([
        ['calendar_create_event', false],
        ['calendar_list_events', false],
        ['calendar_create_event', true]
      ])
    )
    expect(screen.getByText('1 of 2 on')).toBeTruthy()
    expect(
      screen.getByRole('switch', { name: 'Enable Calendar tools' }).hasAttribute('data-mixed')
    ).toBe(true)
  })
})
