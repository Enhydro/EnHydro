import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteSkill, getSkill, listSkills, saveSkill, skillsDir } from '../skills'
import { STARTER_SKILLS } from '../starter-skills'

const { profile } = vi.hoisted(() => ({ profile: { path: '' } }))
vi.mock('electron', () => ({ app: { getPath: () => profile.path } }))

const names = (): string[] => listSkills().map((skill) => skill.name)

beforeEach(() => {
  profile.path = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-starter-skills-'))
})

afterEach(() => {
  fs.rmSync(profile.path, { force: true, recursive: true })
})

describe('starter skills', () => {
  it('are installed whole into a new profile beside the sample', () => {
    expect(names()).toEqual([...STARTER_SKILLS.map((skill) => skill.name), 'proofread'].sort())
    for (const skill of STARTER_SKILLS) expect(getSkill(skill.name)).toMatchObject(skill)
  })

  it('reach a profile that already had a skills folder', () => {
    fs.mkdirSync(skillsDir(), { recursive: true })
    expect(names()).toEqual(STARTER_SKILLS.map((skill) => skill.name).sort())
  })

  it('never replace a skill the user already had under the same name', () => {
    fs.mkdirSync(skillsDir(), { recursive: true })
    fs.writeFileSync(
      path.join(skillsDir(), 'mine.md'),
      '---\nname: summarize\ndescription: My own.\n---\nMy way.\n'
    )
    expect(getSkill('summarize')?.instructions).toBe('My way.')
    expect(names().filter((name) => name === 'summarize')).toHaveLength(1)
  })

  it('keep an edit and do not bring back a deleted one', () => {
    names()
    const edited = getSkill('code-review')!
    saveSkill({ ...edited, instructions: 'Only security.' })
    deleteSkill('study-quiz')

    expect(names()).not.toContain('study-quiz')
    expect(getSkill('code-review')?.instructions).toBe('Only security.')
  })

  it('are short and described, so a small model can pick and hold them', () => {
    for (const skill of STARTER_SKILLS) {
      expect(skill.name).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(skill.description.length).toBeLessThanOrEqual(120)
      expect(skill.instructions.length).toBeLessThanOrEqual(600)
    }
  })
})
