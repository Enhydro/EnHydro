export interface SkillDraft {
  name: string
  description: string
  instructions: string
}

export const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function parseSkillDraft(response: string): SkillDraft {
  const text = response.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i, '$1')
  const value: unknown = JSON.parse(text)
  if (!value || typeof value !== 'object')
    throw new Error('The model did not return a skill draft.')
  const draft = value as Partial<SkillDraft>
  const name =
    typeof draft.name === 'string'
      ? draft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 60)
          .replace(/^-+|-+$/g, '')
      : ''
  const description =
    typeof draft.description === 'string'
      ? draft.description.replace(/\s+/g, ' ').trim().slice(0, 200)
      : ''
  const instructions = typeof draft.instructions === 'string' ? draft.instructions.trim() : ''
  if (!name || !description || !instructions || instructions.length > 8000) {
    throw new Error('The draft needs a name, a description, and instructions.')
  }
  return { name, description, instructions }
}
