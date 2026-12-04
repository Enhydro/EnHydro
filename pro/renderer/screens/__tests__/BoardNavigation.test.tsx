// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { clearProFeaturesRenderer } from '../../../../src/renderer/src/bootstrap/loadProFeaturesRenderer'
import { registerHook } from '../../../../src/renderer/src/bootstrap/hookRegistry'
import { registerNav } from '../../../../src/renderer/src/bootstrap/navRegistry'
import { registerProView } from '../../../../src/renderer/src/bootstrap/proView'
import { registerScreen } from '../../../../src/renderer/src/bootstrap/screenRegistry'
import { registerSettingsSection } from '../../../../src/renderer/src/bootstrap/sectionRegistry'
import {
  installAppBoundary,
  installAppBrowserBoundary,
  installAppStorage
} from '../../../../src/renderer/src/__tests__/harness/app-boundary'
import { activateRenderer } from '../../activate-renderer'

describe('the Board in the app shell', () => {
  beforeAll(() => {
    installAppStorage().setItem('onboarding_completed', 'true')
    installAppBoundary({ isPro: true, proInvoke: async () => [], proOn: () => () => undefined })
    installAppBrowserBoundary()
    window.history.replaceState(null, '', '/projects')
    activateRenderer({
      registerScreen,
      registerNav,
      // Other screens' slots stay empty: this checks the Board's own wiring.
      registerSlot: () => undefined,
      registerSettingsSection,
      registerHook,
      registerProView
    })
  })

  afterAll(() => {
    cleanup()
    clearProFeaturesRenderer()
    vi.unstubAllGlobals()
  })

  it('opens from its sidebar row, at its own address', async () => {
    const user = userEvent.setup()
    const { default: App } = await import('../../../../src/renderer/src/App')
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Board' }))

    expect(await screen.findByRole('heading', { name: 'Board' })).toBeTruthy()
    expect(await screen.findByRole('form', { name: 'New run' })).toBeTruthy()
    expect(window.location.pathname).toBe('/board')
  }, 30_000)
})
