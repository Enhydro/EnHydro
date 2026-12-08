// @vitest-environment jsdom
//
// Bee theme: names only. The real Settings toggle, App shell, Projects screen and composer are
// mounted; the preload bridge is the only fake.

import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { setBeeTheme, useLabels } from '@renderer/lib/labels'
import { NewProjectNameField } from '../components/NewProjectNameField'
import { TooltipProvider } from '../components/ui/tooltip'
import { UiSettingsSection } from '../components/UiSettingsSection'
import {
  APP_PROJECTS,
  installAppBoundary,
  installAppBrowserBoundary,
  installAppStorage
} from './harness/app-boundary'
import './harness/preload-icons'

let App: typeof import('../App').default

describe('bee theme', () => {
  beforeAll(async () => {
    installAppBoundary()
    installAppBrowserBoundary()
    ;({ default: App } = await import('../App'))
  }, 30_000)

  beforeEach(() => {
    installAppStorage().setItem('onboarding_completed', 'true')
    window.history.replaceState(null, '', '/projects')
    Element.prototype.scrollIntoView = (): void => {}
    installAppBoundary()
    installAppBrowserBoundary()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('is off for a new install, with standard names', () => {
    const { result } = renderHook(useLabels)
    render(<UiSettingsSection />)

    expect(screen.getByRole('switch', { name: 'Bee theme' }).getAttribute('aria-checked')).toBe(
      'false'
    )
    expect(screen.getByText(/only changes names/i)).toBeTruthy()
    expect(result.current).toMatchObject({
      project: 'Project',
      projects: 'Projects',
      agent: 'Agent',
      agents: 'Agents',
      you: 'You',
      messageBoard: 'Agent message board',
      reviewCouncil: 'Review Council',
      projectMemory: 'Project Memory',
      smartRouter: 'Smart Router',
      researcher: 'Researcher',
      builder: 'Builder',
      safetyChecker: 'Safety checker',
      moderator: 'Moderator'
    })
  })

  it('changes names while mounted when switched in Settings, and restores them', async () => {
    const user = userEvent.setup()
    const { result } = renderHook(useLabels)
    render(<UiSettingsSection />)

    await user.click(screen.getByRole('switch', { name: 'Bee theme' }))
    expect(result.current).toMatchObject({
      project: 'Hive',
      projects: 'Hives',
      agent: 'Bee',
      agents: 'Bees',
      you: 'Beekeeper',
      messageBoard: 'Waggle Board',
      reviewCouncil: 'Hive Council',
      projectMemory: 'Honeycomb',
      smartRouter: 'Scout Router',
      researcher: 'Scout',
      builder: 'Worker',
      safetyChecker: 'Guard',
      moderator: 'Lead bee'
    })
    expect(window.localStorage.getItem('og-bee-theme')).toBe('on')

    await user.click(screen.getByRole('switch', { name: 'Bee theme' }))
    expect(result.current.projects).toBe('Projects')
    expect(window.localStorage.getItem('og-bee-theme')).toBe('off')
  })

  it('still changes names for this session when the setting cannot be saved', () => {
    const { result } = renderHook(useLabels)
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('storage full')
    })

    act(() => setBeeTheme(true))
    expect(result.current.projects).toBe('Hives')

    vi.restoreAllMocks()
    act(() => setBeeTheme(false))
    expect(result.current.projects).toBe('Projects')
  })

  it('follows a change saved by another window', () => {
    const { result } = renderHook(useLabels)

    act(() => {
      window.localStorage.setItem('og-bee-theme', 'on')
      window.dispatchEvent(new StorageEvent('storage', { key: 'og-bee-theme' }))
    })

    expect(result.current.projects).toBe('Hives')
  })

  it('renames the sidebar, Projects screen and composer without touching stored projects', async () => {
    const createProject = vi.fn()
    const updateProject = vi.fn()
    installAppBoundary({ createProject, updateProject })
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <App />
      </TooltipProvider>
    )
    const stored = APP_PROJECTS[0]!.name

    expect(
      await screen.findByRole('heading', { name: 'Projects' }, { timeout: 5_000 })
    ).toBeTruthy()
    expect(await screen.findByRole('button', { name: stored })).toBeTruthy()

    act(() => setBeeTheme(true))
    expect(await screen.findByRole('heading', { name: stored })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Hives' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Find a hive' })).toBeTruthy()
    expect(screen.getByTitle('New hive')).toBeTruthy()
    expect(screen.getByText('Hive')).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Knowledge & settings' }))
    expect(screen.getByTitle('Delete hive')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Chat' }))
    const scope = await screen.findByTitle(/^Choose what this chat can draw on/)
    act(() => scope.focus())
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Hive memory')).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: 'New hive' })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: stored })).toBeTruthy()
    await user.keyboard('{Escape}')

    act(() => setBeeTheme(false))
    await user.click(screen.getByRole('button', { name: 'Projects' }))
    expect(await screen.findByTitle('New project')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Hives' })).toBeNull()
    expect(createProject).not.toHaveBeenCalled()
    expect(updateProject).not.toHaveBeenCalled()
  }, 30_000)

  it('names the new-project field in the composer', () => {
    render(
      <NewProjectNameField inputRef={null} onCreate={() => undefined} onCancel={() => undefined} />
    )
    expect(screen.getByPlaceholderText(/^New project name/)).toBeTruthy()

    act(() => setBeeTheme(true))
    expect(screen.getByPlaceholderText(/^New hive name/)).toBeTruthy()
    act(() => setBeeTheme(false))
  })
})
