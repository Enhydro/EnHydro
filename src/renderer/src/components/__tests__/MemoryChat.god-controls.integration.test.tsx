// @vitest-environment jsdom
// God has Chat's controls. Its turns are routine turns, its connectors choice is its own, and what
// is asked of it from outside is a chat turn whatever the composer is set to make.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatBoundary, installBoundary, renderChat, send } from './harness/chat-boundary'
import { MemoryChat } from '../MemoryChat'
import type { GodChatRequest } from '../MemoryChat/interfaces'
import { TooltipProvider } from '../ui/tooltip'
import { clearRegisteredHooks, registerHook } from '../../bootstrap/hookRegistry'
import { CHAT_VIDEO_HOOK, type ChatVideoController } from '../../lib/chat-video'

function god(request: GodChatRequest = { count: 0 }): React.JSX.Element {
  return (
    <TooltipProvider>
      <MemoryChat
        god={{
          name: 'Ares',
          context: () => '',
          useAllTools: false,
          useMemory: false,
          voiceMode: false,
          request,
          welcome: (ask) => <button onClick={() => ask('Starter prompt')}>Starter prompt</button>
        }}
      />
    </TooltipProvider>
  )
}

function boundaryWithModels(): ChatBoundary {
  const boundary = new ChatBoundary()
  Object.assign(boundary.api, {
    imageGenStatus: vi.fn(async () => ({ available: true, models: [], active: '' })),
    generateImage: vi.fn(async () => ({ dataUrl: 'data:image/png;base64,AA', path: '/i.png' }))
  })
  installBoundary(boundary)
  return boundary
}

function videoController(): ChatVideoController {
  const state = { available: true, startImage: false, job: null }
  return {
    getState: () => state,
    subscribe: () => () => {},
    refresh: () => {},
    generate: vi.fn(() => new Promise<never>(() => {})),
    cancel: async () => true,
    acknowledge: async () => true,
    onConversationUpdated: () => () => {}
  }
}

/** Menus open on pointer down; a click in jsdom closes them again. */
const openMenu = async (name: string | RegExp): Promise<void> => {
  fireEvent.pointerDown(await screen.findByRole('button', { name }), {
    button: 0,
    ctrlKey: false
  })
}
const button = (name: string): HTMLElement => screen.getByRole('button', { name })
const noButton = (name: string): boolean => screen.queryByRole('button', { name }) === null
const toolTurn = async (boundary: ChatBoundary, index = 0): Promise<Record<string, unknown>> => {
  await waitFor(() => expect(boundary.toolQueries.length).toBeGreaterThan(index))
  const { options } = boundary.toolQueries[index]!
  await act(async () => boundary.resolve(index, 'Done'))
  return options
}

const typeAndSend = async (
  text: string,
  user: ReturnType<typeof userEvent.setup>
): Promise<void> => {
  const composer = await screen.findByPlaceholderText(/^describe /i)
  await user.clear(composer)
  await user.type(composer, text)
  await user.click(button('Send'))
}

beforeEach(() => {
  ;(Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {}
})
afterEach(() => {
  cleanup()
  clearRegisteredHooks()
  window.localStorage.clear()
})

describe('God turns and connectors', () => {
  it('sends a routine turn with connectors on by default', async () => {
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())

    await send('Email Sam', user)

    expect(await toolTurn(boundary)).toMatchObject({
      actionSource: 'routine',
      connectors: true,
      allTools: false,
      assistantOnly: true
    })
    expect(boundary.api.saveSetting.mock.calls.map(([key]) => key)).not.toContain(
      'composerConnectorsOn'
    )
  })

  it('keeps its connectors choice apart from Chat', async () => {
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())
    await waitFor(() => expect(button('Connectors').getAttribute('aria-pressed')).toBe('true'))

    await user.click(button('Connectors'))

    await waitFor(() => expect(boundary.settings.godConnectorsOn).toBe(false))
    expect(boundary.settings).not.toHaveProperty('composerConnectorsOn')
    await send('Email Sam', user)
    expect(await toolTurn(boundary)).toMatchObject({ connectors: false })
  })

  it('restores a switched-off choice without taking Chat’s', async () => {
    const boundary = boundaryWithModels()
    Object.assign(boundary.settings, { godConnectorsOn: false, composerConnectorsOn: true })
    const user = userEvent.setup()
    render(god())
    await waitFor(() => expect(boundary.api.getSettings).toHaveBeenCalled())

    await send('Email Sam', user)

    expect(await toolTurn(boundary)).toMatchObject({ connectors: false })
    expect(button('Connectors').getAttribute('aria-pressed')).toBe('false')
    expect(boundary.api.saveSetting.mock.calls.map(([key]) => key)).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/ConnectorsOn/)])
    )
  })

  it('leaves Chat with connectors off and no action source', async () => {
    const boundary = boundaryWithModels()
    boundary.settings.godConnectorsOn = true
    const user = userEvent.setup()
    renderChat({ conversationId: 'conversation-b' })
    await screen.findByText('Conversation B baseline')
    await user.click(button('Connectors'))
    await user.click(button('Connectors'))

    await send('Hello', user)

    await waitFor(() => expect(boundary.calls).toHaveLength(1))
    const { options } = boundary.toolQueries[0]!
    expect(options).toMatchObject({ connectors: false })
    expect(options).not.toHaveProperty('actionSource')
    expect(boundary.settings.godConnectorsOn).toBe(true)
    await act(async () => boundary.resolve(0, 'Hi'))
  })
})

describe('God controls', () => {
  it('shows Chat’s controls and keeps its own fixed ones hidden', async () => {
    boundaryWithModels()
    render(god())

    await screen.findByRole('button', { name: 'Gallery' })
    for (const name of ['Connectors', 'Tools', 'Skills', 'Model settings', 'Image', 'Video']) {
      expect(button(name)).toBeTruthy()
    }
    expect(noButton('God')).toBe(true)
    expect(noButton('Thinking')).toBe(true)
    expect(screen.queryByRole('button', { name: /voice mode/i })).toBeNull()
  })

  it('offers media, project, skills, tools and connectors in the plus menu', async () => {
    boundaryWithModels()
    render(god())

    await openMenu('Composer options')

    const items = (await screen.findAllByRole('menuitem')).map((item) => item.textContent ?? '')
    for (const label of [
      'Generate image',
      'Generate video',
      'Add to project',
      'Skills',
      'Tools',
      'Connectors'
    ]) {
      expect(items.some((text) => text.includes(label))).toBe(true)
    }
    expect(items.some((text) => text.includes('Assistant'))).toBe(false)
  })

  it('sends the chosen project and leaves Chat’s memory scope alone', async () => {
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())

    await openMenu(/no project/i)
    expect(screen.queryByRole('menuitem', { name: /all memory/i })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: /no memory/i })).toBeNull()
    await user.click(await screen.findByRole('menuitem', { name: /Project Beta/ }))
    await send('Plan it', user)

    expect(await toolTurn(boundary)).toMatchObject({
      projectId: 'project-beta',
      allMemory: false
    })
    expect(boundary.settings).not.toHaveProperty('composerNoMemory')
    expect(button('Project Beta')).toBeTruthy()
  })

  it.each([
    ['Skills', 'Skills'],
    ['Model settings', 'Model settings'],
    ['Active models', 'Active models']
  ])('opens %s', async (control, panel) => {
    boundaryWithModels()
    const user = userEvent.setup()
    render(god())

    await user.click(await screen.findByRole('button', { name: control }))

    expect(await screen.findByRole('dialog', { name: panel })).toBeTruthy()
  })
})

describe('God image and video', () => {
  it('makes a picture in image mode, with the style presets shown', async () => {
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())

    await user.click(await screen.findByRole('button', { name: 'Image' }))
    await user.click(await screen.findByRole('button', { name: 'Image options' }))
    expect(screen.queryByRole('button', { name: 'Starter prompt' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Photoreal' })).toBeTruthy()
    await typeAndSend('a lighthouse', user)

    const { generateImage } = boundary.api as unknown as { generateImage: ReturnType<typeof vi.fn> }
    await waitFor(() => expect(generateImage).toHaveBeenCalledOnce())
    expect(boundary.toolQueries).toEqual([])
  })

  it.each(['Image', 'Video'])(
    'runs a routine as a chat turn while the composer is in %s mode',
    async (modeButton) => {
      const controller = videoController()
      registerHook(CHAT_VIDEO_HOOK, () => controller)
      const boundary = boundaryWithModels()
      const user = userEvent.setup()
      const view = render(god())
      await user.click(await screen.findByRole('button', { name: modeButton }))
      await waitFor(() => expect(button(modeButton).getAttribute('aria-pressed')).toBe('true'))

      view.rerender(god({ count: 1, ask: 'Run the morning routine' }))

      expect(await toolTurn(boundary)).toMatchObject({ actionSource: 'routine' })
      expect(boundary.toolQueries[0]!.query).toBe('Run the morning routine')
      expect(controller.generate).not.toHaveBeenCalled()
    }
  )

  it('sends a starter as a chat turn while the composer is in video mode', async () => {
    const controller = videoController()
    registerHook(CHAT_VIDEO_HOOK, () => controller)
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())
    await user.click(await screen.findByRole('button', { name: 'Video' }))

    await user.click(button('Starter prompt'))

    await toolTurn(boundary)
    expect(controller.generate).not.toHaveBeenCalled()
  })

  it('makes a clip from a typed turn in video mode', async () => {
    const controller = videoController()
    registerHook(CHAT_VIDEO_HOOK, () => controller)
    const boundary = boundaryWithModels()
    const user = userEvent.setup()
    render(god())
    await user.click(await screen.findByRole('button', { name: 'Video' }))

    await typeAndSend('a lighthouse', user)

    await waitFor(() => expect(controller.generate).toHaveBeenCalledOnce())
    expect(boundary.toolQueries).toEqual([])
  })
})
