import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deleteSkill, getSkill, listSkillRevisions, saveSkill } from '../skills'

const { profile } = vi.hoisted(() => ({ profile: { path: '' } }))
vi.mock('electron', () => ({ app: { getPath: () => profile.path } }))

beforeEach(() => {
  profile.path = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-skill-revisions-'))
})

afterEach(() => {
  fs.rmSync(profile.path, { force: true, recursive: true })
})

it('retains each replaced revision and allows restoring it without overwriting a newer edit', () => {
  const original = saveSkill({
    name: 'calculator-check',
    description: 'Check arithmetic.',
    instructions: 'Use the calculator.',
    command: { kind: 'create' }
  })
  const updated = saveSkill({
    ...original,
    instructions: 'Use the calculator and show the result.',
    command: { kind: 'update', expected: original }
  })
  expect(listSkillRevisions(original.name)).toMatchObject([{ instructions: original.instructions }])
  expect(() => saveSkill({ ...original, command: { kind: 'update', expected: original } }))
    .toThrow('This skill changed')

  const [previous] = listSkillRevisions(original.name)
  saveSkill({
    ...previous!,
    name: original.name,
    command: { kind: 'update', expected: updated }
  })
  expect(getSkill(original.name)?.instructions).toBe(original.instructions)
  expect(listSkillRevisions(original.name)).toHaveLength(2)
  expect(deleteSkill(original.name)).toBe(true)
  expect(listSkillRevisions(original.name)).toEqual([])
})
