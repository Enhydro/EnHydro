// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatBoundary, installBoundary, renderChat } from './harness/chat-boundary'

describe('<MemoryChat/> theme surfaces', () => {
  beforeEach(() => {
    ;(Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {}
    globalThis.requestAnimationFrame = (callback: FrameRequestCallback): number => {
      callback(0)
      return 1
    }
  })

  afterEach(() => {
    cleanup()
    delete document.documentElement.dataset.theme
    vi.unstubAllGlobals()
  })

  it.each(['light', 'dark'] as const)(
    'renders preset cards and the composer from semantic tokens in %s theme',
    async (theme) => {
      document.documentElement.dataset.theme = theme
      const boundary = new ChatBoundary()
      installBoundary(boundary)
      renderChat({ conversationId: 'conversation-a' })

      const composer = await screen.findByTestId('chat-composer')
      const hero = screen.getByTestId('chat-empty-hero')
      const preset = screen.getByTestId('explore-preset-train-my-feed')
      const editor = within(composer).getByRole('textbox', { name: 'Message' })
      const composerSurface = editor.closest('[data-focus-surface="chat-composer"]')!
      const controls = within(composer).getByRole('group', { name: 'Chat controls' })
      const presetSurface = preset.closest('[class*="divide-border"]')!

      expect(composerSurface.className).toContain('bg-card')
      expect(composerSurface.className).toContain('border-input')
      expect(composerSurface.className).not.toContain('bg-neutral-950')
      expect(composerSurface.nextElementSibling).toBe(controls)
      expect(composer.className).toContain('max-w-[90rem]')
      expect(within(controls).getByRole('button', { name: 'Composer options' })).toBeTruthy()
      expect(within(controls).getByRole('button', { name: 'Send' })).toBeTruthy()
      expect(composer.parentElement?.className).toBe('w-full')
      expect(hero.querySelector('svg')?.classList.contains('text-primary')).toBe(true)
      expect(presetSurface.className).toContain('bg-background')
      expect(presetSurface.className).toContain('border-border')
      expect(presetSurface.className).not.toContain('bg-neutral-950')
      expect(preset.className).not.toContain('bg-neutral-950')
    }
  )

  it('marks active chat modes and gives them a visible selected surface', async () => {
    const boundary = new ChatBoundary()
    boundary.api.isPro = true
    installBoundary(boundary)
    renderChat({ conversationId: 'conversation-a' })
    const controls = within(await screen.findByTestId('chat-composer')).getByRole('group', {
      name: 'Chat controls'
    })
    const user = userEvent.setup()
    for (const name of ['God', 'Thinking', 'Tools', 'Connectors']) {
      const button = within(controls).getByRole('button', { name })
      if (button.getAttribute('aria-pressed') !== 'true') await user.click(button)
      expect(button.getAttribute('aria-pressed')).toBe('true')
      await user.click(button)
      expect(button.getAttribute('aria-pressed')).toBe('false')
    }
  })
})
