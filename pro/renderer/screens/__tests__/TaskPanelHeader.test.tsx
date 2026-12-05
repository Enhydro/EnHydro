// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { WatchedBrowserPane } from '../../components/browser/WatchedBrowserPane'

beforeEach(() => {
  // A desktop with no task history and no browser rail.
  Object.assign(window, { api: {} })
})
afterEach(cleanup)

it('has its own header inside Chat', () => {
  render(<WatchedBrowserPane standalone />)
  expect(screen.getByRole('heading', { name: 'Tasks' })).toBeTruthy()
})

it('has no header row when the page title line holds its buttons', () => {
  const actions = document.createElement('div')
  render(<WatchedBrowserPane standalone headerActions={actions} />)
  expect(screen.getByTestId('task-side-panel').querySelector('header')).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Tasks' })).toBeNull()
})
