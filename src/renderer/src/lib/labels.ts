// Names a person sees that the bee theme (Settings > UI) can swap. Off by default. Only names change:
// ids, stored data, IPC channels and text sent to a model keep the standard words.
//
// Each entry is a whole phrase so a translation can order its words; msg() keeps the standard ones in
// the string catalog.

import { useSyncExternalStore } from 'react'
import { msg } from '@offgrid/i18n'
import { FEATURE_NAMES } from '@offgrid/features'

const STANDARD = {
  project: msg('Project'),
  projects: FEATURE_NAMES.projects,
  newProject: msg('New project'),
  addToProject: msg('Add to project'),
  openProject: msg('Open project'),
  deleteProject: msg('Delete project'),
  findProject: msg('Find a project'),
  projectView: msg('Project view'),
  projectNamePlaceholder: msg('Project name…'),
  newProjectNamePlaceholder: msg('New project name…  (Enter to create, Esc to cancel)'),
  noProjectsYet: msg('No projects yet. Create one to configure a knowledge base.'),
  selectOrCreateProject: msg('Select or create a project to get started.'),
  chatProjectMemory: msg('Project memory'),
  board: msg('Board'),
  addAgent: msg('Add agent'),
  agent: msg('Agent'),
  agents: msg('Agents'),
  you: msg('You'),
  messageBoard: msg('Agent message board'),
  reviewCouncil: msg('Review Council'),
  projectMemory: msg('Project Memory'),
  smartRouter: msg('Smart Router'),
  researcher: msg('Researcher'),
  builder: msg('Builder'),
  safetyChecker: msg('Safety checker'),
  moderator: msg('Moderator')
}

export type Labels = Readonly<Record<keyof typeof STANDARD, string>>

const BEE: Labels = {
  project: msg('Hive'),
  projects: msg('Hives'),
  newProject: msg('New hive'),
  addToProject: msg('Add to hive'),
  openProject: msg('Open hive'),
  deleteProject: msg('Delete hive'),
  findProject: msg('Find a hive'),
  projectView: msg('Hive view'),
  projectNamePlaceholder: msg('Hive name…'),
  newProjectNamePlaceholder: msg('New hive name…  (Enter to create, Esc to cancel)'),
  noProjectsYet: msg('No hives yet. Create one to configure a knowledge base.'),
  selectOrCreateProject: msg('Select or create a hive to get started.'),
  chatProjectMemory: msg('Hive memory'),
  board: msg('Waggle Board'),
  addAgent: msg('Add bee'),
  agent: msg('Bee'),
  agents: msg('Bees'),
  you: msg('Beekeeper'),
  messageBoard: msg('Waggle Board'),
  reviewCouncil: msg('Hive Council'),
  projectMemory: msg('Honeycomb'),
  smartRouter: msg('Scout Router'),
  researcher: msg('Scout'),
  builder: msg('Worker'),
  safetyChecker: msg('Guard'),
  moderator: msg('Lead bee')
}

const KEY = 'og-bee-theme'
const CHANGED = 'og:bee-theme-changed'

/** Holds the choice for this session when storage refuses the write. */
let unsaved: boolean | null = null

export function beeThemeOn(): boolean {
  if (unsaved !== null) return unsaved
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

export function setBeeTheme(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
    unsaved = null
  } catch {
    unsaved = on
  }
  window.dispatchEvent(new Event(CHANGED))
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGED, onChange)
  // `storage` is how a change made in another window arrives.
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function useBeeTheme(): boolean {
  return useSyncExternalStore(subscribe, beeThemeOn)
}

export function useLabels(): Labels {
  return useBeeTheme() ? BEE : STANDARD
}
