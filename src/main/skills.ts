// Skills — reusable instruction packs the user drops into the .skills folder and
// invokes from chat with /skill-name (like Claude Code skills). Each skill is a
// folder under userData/.skills containing a SKILL.md with YAML-ish frontmatter
// (name, description) followed by the instruction body. A bare <name>.md directly
// under .skills also works. Everything is local; nothing leaves the machine.

import { app } from 'electron'
import path from 'path'
import fs from 'fs'
import { randomUUID } from 'node:crypto'
import type { SkillRevision } from '../shared/skill-revisions'
import {
  parseSkill,
  slugify,
  triggerToFrontmatter,
  type Skill,
  type SkillTrigger
} from './skills-parse'
import { STARTER_SKILLS } from './starter-skills'
import { extractJsonObject } from './json-extract'

export interface SkillChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// Re-export the pure types so existing importers of './skills' are unchanged.
export type { Skill }

export function skillsDir(): string {
  return path.join(app.getPath('userData'), '.skills')
}

const SAMPLE = `---
name: proofread
description: Fix grammar, spelling, and clarity without changing meaning or tone.
---
You are a careful proofreader. Correct grammar, spelling, and punctuation, and
improve clarity, but DO NOT change the meaning, voice, or tone. Return only the
corrected text. If the input is already clean, return it unchanged.
`

/** Names of the starter skills already offered, so one the user deleted does not come back. */
const STARTER_RECORD = '.starter-skills.json'

function offeredStarters(record: string): string[] {
  if (!fs.existsSync(record)) return []
  const parsed: unknown = JSON.parse(fs.readFileSync(record, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error('the starter skill record is not a list')
  return parsed.filter((name): name is string => typeof name === 'string')
}

/** Adds starter skills this profile has not had yet. A skill of the same name is left alone. */
function addStarterSkills(dir: string): void {
  const record = path.join(dir, STARTER_RECORD)
  try {
    const offered = offeredStarters(record)
    const fresh = STARTER_SKILLS.filter((skill) => !offered.includes(skill.name))
    if (fresh.length === 0) return
    const taken = new Set(
      fs.readdirSync(dir).map((entry) => readEntry(dir, entry)?.name.toLowerCase())
    )
    for (const skill of fresh) {
      const folder = path.join(dir, slugify(skill.name))
      if (taken.has(skill.name) || fs.existsSync(folder)) continue
      fs.mkdirSync(folder)
      const markdown = `---
name: ${skill.name}
description: ${skill.description}
---
${skill.instructions}
`
      fs.writeFileSync(path.join(folder, 'SKILL.md'), markdown, { flag: 'wx' })
    }
    writeAtomically(record, JSON.stringify([...offered, ...fresh.map((skill) => skill.name)]))
  } catch (error) {
    console.error('[skills] could not add the starter skills', error)
  }
}

/** Create the .skills folder (and a sample skill) the first time it's needed. */
function ensureSkillsDir(): string {
  const dir = skillsDir()
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
    try {
      const sample = path.join(dir, 'proofread')
      fs.mkdirSync(sample, { recursive: true })
      fs.writeFileSync(path.join(sample, 'SKILL.md'), SAMPLE)
      fs.writeFileSync(
        path.join(dir, 'README.txt'),
        'Drop a skill here as <name>/SKILL.md (or <name>.md) with frontmatter:\n\n---\nname: my-skill\ndescription: what it does\n---\n<instructions>\n\nInvoke it in chat with /my-skill.\n'
      )
    } catch {
      /* best effort */
    }
  }
  // Remove the retired bundled product without touching a user-created skill that happens to use
  // the same folder name.
  try {
    const folder = path.join(dir, 'proposal-deck')
    const markdown = fs.readFileSync(path.join(folder, 'SKILL.md'), 'utf8')
    if (
      markdown.includes('name: proposal-deck') &&
      markdown.includes('Create a client proposal through the proposal_deck tool.')
    ) {
      fs.rmSync(folder, { recursive: true, force: true })
    }
  } catch {
    /* The retired bundled skill is absent or the profile is read-only. */
  }
  addStarterSkills(dir)
  return dir
}

/** Read one skill from a .skills entry (folder with SKILL.md, or a .md file). */
function readEntry(dir: string, entry: string): Skill | null {
  const full = path.join(dir, entry)
  try {
    const stat = fs.statSync(full)
    if (stat.isDirectory()) {
      const md = path.join(full, 'SKILL.md')
      if (fs.existsSync(md)) return parseSkill(fs.readFileSync(md, 'utf8'), entry)
      return null
    }
    if (entry.toLowerCase().endsWith('.md') && entry.toLowerCase() !== 'readme.md') {
      return parseSkill(fs.readFileSync(full, 'utf8'), entry.replace(/\.md$/i, ''))
    }
  } catch {
    /* skip */
  }
  return null
}

/** All installed skills (name + description; instructions omitted for the list). */
export function listSkills(): { name: string; description: string }[] {
  const dir = ensureSkillsDir()
  let entries: string[] = []
  try {
    entries = fs.readdirSync(dir)
  } catch {
    return []
  }
  const out: { name: string; description: string }[] = []
  for (const e of entries) {
    const s = readEntry(dir, e)
    if (s && s.name) out.push({ name: s.name, description: s.description })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export interface SkillSaveInput {
  name: string
  description: string
  instructions: string
  originalName?: string
  trigger?: SkillTrigger | null
  action?: string
  connectors?: boolean
  command?:
    { kind: 'create' } | { kind: 'update'; expected: Pick<Skill, 'description' | 'instructions'> }
}

/** Create or update a skill folder (<slug>/SKILL.md). Renaming removes the old one. */
export function saveSkill(input: SkillSaveInput): Skill {
  const dir = ensureSkillsDir()
  const name = input.name.trim() || 'skill'
  if (input.command) return saveChatCommand(dir, name, input)
  if (input.originalName && input.originalName.trim().toLowerCase() !== name.toLowerCase()) {
    try {
      deleteSkill(input.originalName)
    } catch {
      /* best effort */
    }
  }
  const folder = path.join(dir, slugify(name))
  fs.mkdirSync(folder, { recursive: true })
  const lines = [`name: ${name}`, `description: ${input.description.trim()}`]
  if (input.trigger) {
    const { trigger, trigger_config } = triggerToFrontmatter(input.trigger)
    lines.push(`trigger: ${trigger}`, `trigger_config: ${trigger_config}`)
    if (input.action && input.action.trim())
      lines.push(`action: ${input.action.trim().replace(/\n/g, ' ')}`)
    lines.push(`connectors: ${input.connectors === false ? 'false' : 'true'}`)
  }
  const md = `---\n${lines.join('\n')}\n---\n${input.instructions.trim()}\n`
  fs.writeFileSync(path.join(folder, 'SKILL.md'), md)
  return parseSkill(md, name)
}

function saveChatCommand(dir: string, name: string, input: SkillSaveInput): Skill {
  const command = input.command!
  const description = input.description.replace(/\s+/g, ' ').trim()
  const instructions = input.instructions.trim()
  if (!description || description.length > 200 || !instructions || instructions.length > 8000) {
    throw new Error('Enter a description and instructions within the displayed limits.')
  }
  if (!/^[a-z0-9][a-z0-9_-]{0,59}$/i.test(name)) {
    throw new Error('Use a slash command of up to 60 letters, numbers, hyphens, or underscores.')
  }
  const existing = fs
    .readdirSync(dir)
    .find((entry) => readEntry(dir, entry)?.name.toLowerCase() === name.toLowerCase())
  if (command.kind === 'create') {
    const folder = path.join(dir, slugify(name))
    if (existing || fs.existsSync(folder)) throw new Error('That slash command is already in use.')
    fs.mkdirSync(folder)
    const markdown = `---\nname: ${name}\ndescription: ${description}\n---\n${instructions}\n`
    fs.writeFileSync(path.join(folder, 'SKILL.md'), markdown, { flag: 'wx' })
    return parseSkill(markdown, name)
  }

  if (!existing) throw new Error('This skill was removed. Open an installed skill or create one.')
  const location = path.join(dir, existing)
  const file = fs.statSync(location).isDirectory() ? path.join(location, 'SKILL.md') : location
  const current = readEntry(dir, existing)
  if (
    !current ||
    current.description !== command.expected.description ||
    current.instructions !== command.expected.instructions
  ) {
    throw new Error('This skill changed after you opened it. Reopen it before saving.')
  }
  if (current.description === description && current.instructions === instructions) return current
  const lines = [`name: ${current.name}`, `description: ${description}`]
  if (current.trigger) {
    const { trigger, trigger_config } = triggerToFrontmatter(current.trigger)
    lines.push(`trigger: ${trigger}`, `trigger_config: ${trigger_config}`)
    if (current.action) lines.push(`action: ${current.action}`)
    lines.push(`connectors: ${current.connectors !== false}`)
  }
  const markdown = `---\n${lines.join('\n')}\n---\n${instructions}\n`
  const revisions = readRevisions(file)
  const previous = revisions[0]
  if (
    !previous ||
    previous.description !== current.description ||
    previous.instructions !== current.instructions
  ) {
    writeAtomically(
      revisionsPath(file),
      JSON.stringify(
        [
          {
            id: randomUUID(),
            savedAt: Date.now(),
            description: current.description,
            instructions: current.instructions
          },
          ...revisions
        ].slice(0, 25)
      )
    )
  }
  writeAtomically(file, markdown)
  return parseSkill(markdown, name)
}

function revisionsPath(skillFile: string): string {
  return `${skillFile}.revisions.json`
}

function writeAtomically(file: string, content: string): void {
  const staged = path.join(path.dirname(file), `.${randomUUID()}.skill-tmp`)
  try {
    fs.writeFileSync(staged, content, { flag: 'wx' })
    fs.renameSync(staged, file)
  } finally {
    if (fs.existsSync(staged)) fs.unlinkSync(staged)
  }
}

function readRevisions(skillFile: string): SkillRevision[] {
  const file = revisionsPath(skillFile)
  if (!fs.existsSync(file)) return []
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!Array.isArray(parsed)) throw new Error('Could not read the revision history.')
  return parsed.filter(
    (entry): entry is SkillRevision =>
      entry &&
      typeof entry.id === 'string' &&
      Number.isFinite(entry.savedAt) &&
      typeof entry.description === 'string' &&
      typeof entry.instructions === 'string'
  )
}

export function listSkillRevisions(name: string): SkillRevision[] {
  const dir = ensureSkillsDir()
  const target = name.trim().toLowerCase()
  const entry = fs
    .readdirSync(dir)
    .find((item) => readEntry(dir, item)?.name.toLowerCase() === target)
  if (!entry) return []
  const location = path.join(dir, entry)
  return readRevisions(
    fs.statSync(location).isDirectory() ? path.join(location, 'SKILL.md') : location
  )
}

/** Delete a skill by name (removes its folder or .md file). */
export function deleteSkill(name: string): boolean {
  const dir = skillsDir()
  let entries: string[] = []
  try {
    entries = fs.readdirSync(dir)
  } catch {
    return false
  }
  const target = name.trim().toLowerCase()
  for (const e of entries) {
    const s = readEntry(dir, e)
    if (s && s.name.toLowerCase() === target) {
      try {
        const location = path.join(dir, e)
        if (fs.statSync(location).isFile()) fs.rmSync(revisionsPath(location), { force: true })
        fs.rmSync(location, { recursive: true, force: true })
        return true
      } catch {
        return false
      }
    }
  }
  return false
}

/** Full skills that have an automation trigger (for the skills engine). */
export function listTriggeredSkills(): Skill[] {
  const dir = ensureSkillsDir()
  let entries: string[] = []
  try {
    entries = fs.readdirSync(dir)
  } catch {
    return []
  }
  const out: Skill[] = []
  for (const e of entries) {
    const s = readEntry(dir, e)
    if (s && s.name && s.trigger) out.push(s)
  }
  return out
}

/** Full skill (with instructions) by name, case-insensitive. */
export function getSkill(name: string): Skill | null {
  const target = name.trim().toLowerCase()
  const dir = ensureSkillsDir()
  let entries: string[] = []
  try {
    entries = fs.readdirSync(dir)
  } catch {
    return null
  }
  for (const e of entries) {
    const s = readEntry(dir, e)
    if (s && s.name.toLowerCase() === target) return s
  }
  return null
}

export interface DistilledSkillDraft {
  name: string
  description: string
  instructions: string
}

const SKILL_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    instructions: { type: 'string' }
  },
  required: ['name', 'description', 'instructions'],
  additionalProperties: false
} as const

function uniqueSkillName(baseName: string, existingNames: Set<string>): string {
  const base = slugify(baseName).slice(0, 50) || 'custom-skill'
  if (!existingNames.has(base)) return base
  for (let i = 2; i <= 99; i++) {
    const candidate = `${base}-${i}`
    if (!existingNames.has(candidate)) return candidate
  }
  return `${base}-${Date.now().toString(36).slice(-4)}`
}

/** Distill a reusable `/skill` draft from a conversation without saving or adding triggers. */
export async function distillSkillDraftFromChat(
  history: Array<{ role: string; content: string }>,
  chatFn: (
    messages: SkillChatMessage[],
    timeoutMs?: number,
    maxTokens?: number,
    opts?: {
      responseFormat?: unknown
      temperature?: number
      disableThinking?: boolean
    }
  ) => Promise<string>,
  existingNames: string[] = listSkills().map((s) => s.name)
): Promise<DistilledSkillDraft> {
  const turns = history
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim())
    .slice(-10)
    .map((m) => {
      const label = m.role === 'user' ? 'User' : 'Assistant'
      const body = m.content.trim().slice(0, 700)
      return `${label}: ${body}`
    })

  if (turns.length === 0) {
    throw new Error('Conversation has no messages to turn into a skill.')
  }

  let transcript = turns.join('\n\n')
  if (transcript.length > 4000) transcript = transcript.slice(-4000)

  const taken = new Set(existingNames.map((n) => slugify(n)))
  const raw = await chatFn(
    [
      {
        role: 'system',
        content:
          'You distill a successful chat workflow into a reusable local /skill instruction pack. ' +
          'Return ONLY JSON with keys: name (lowercase kebab-case slug, max 40 chars, not in taken list), ' +
          'description (one concise sentence <= 160 chars), and instructions (clear reusable prompt steps; ' +
          'replace one-off dates, file paths, names, or literals with {{placeholders}}).'
      },
      {
        role: 'user',
        content: `Existing skill names to avoid: ${Array.from(taken).slice(0, 40).join(', ') || 'none'}\n\n<conversation>\n${transcript}\n</conversation>`
      }
    ],
    45_000,
    360,
    {
      responseFormat: SKILL_DRAFT_SCHEMA,
      temperature: 0.2,
      disableThinking: true
    }
  )

  const parsed = extractJsonObject(raw) as Partial<DistilledSkillDraft> | null
  const name = uniqueSkillName(typeof parsed?.name === 'string' ? parsed.name : 'workflow', taken)
  const description =
    typeof parsed?.description === 'string' && parsed.description.trim()
      ? parsed.description.trim().slice(0, 200)
      : 'Reusable workflow distilled from chat.'
  const instructions =
    typeof parsed?.instructions === 'string' && parsed.instructions.trim()
      ? parsed.instructions.trim().slice(0, 8000)
      : turns
          .filter((t) => t.startsWith('User: '))
          .map((t) => t.slice(6))
          .join('\n\n')
          .slice(0, 8000)

  return { name, description, instructions }
}
