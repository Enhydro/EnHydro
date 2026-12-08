/**
 * Which of an agent's allowed skills its turn needs. A direct user request takes priority
 * over asking the model to choose.
 */
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { findSkillInvocation } from '@offgrid/core/shared/skill-invocation'
import type { BoardAgent, BoardMessage } from '../../shared/board'

export type BoardSkills = ProMainApi['skills']

export interface PickedSkill {
  name: string
  instructions: string
}

export interface SkillPick {
  agent: BoardAgent
  goal: string
  history: readonly BoardMessage[]
  llm: Pick<ProMainApi['llm'], 'chatMessages'>
  skills: BoardSkills
  signal: AbortSignal
}

const PICKER_RULES =
  'You choose whether a skill helps an agent with its next post. A skill is a set of written instructions. Choose one only if the task is the kind of work its description names. Most tasks need none. Answer with exactly one skill name from the list, or the word none. No other text.'
/** The posts the picker is shown, and how much of each. */
const SHOWN_POSTS = 2
const MAX_POST_CHARS = 1_000
const MAX_PICK_TOKENS = 48

function question(
  pick: SkillPick,
  allowed: readonly { name: string; description: string }[]
): string {
  const posts = pick.history
    .filter((message) => message.authorKind === 'user' || message.authorKind === 'agent')
    .slice(-SHOWN_POSTS)
    .map((message) =>
      JSON.stringify({ author: message.authorKind, text: message.text.slice(0, MAX_POST_CHARS) })
    )
  return [
    `AGENT: ${pick.agent.name}. Job: ${pick.agent.instructions || pick.agent.role}`,
    `BOARD GOAL: ${pick.goal}`,
    ...(posts.length > 0 ? ['LATEST POSTS:', ...posts] : []),
    'SKILLS:',
    ...allowed.map((skill) => `- ${skill.name}: ${skill.description}`),
    '- none: no skill fits',
    'Answer:'
  ].join('\n')
}

/** Letters and digits only, so quotes, slashes and full stops around a name do not matter. */
function bare(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
}

export async function pickSkill(pick: SkillPick): Promise<PickedSkill | null> {
  const { agent, llm, skills, signal } = pick
  if (agent.skills.length === 0) return null
  const allowed = skills.list().filter((skill) => agent.skills.includes(skill.name))
  if (allowed.length === 0) return null
  signal.throwIfAborted()
  const instruction = pick.history.findLast((message) => message.authorKind === 'user')?.text
  const requested = findSkillInvocation(instruction ?? pick.goal, allowed)
  if (requested) {
    const skill = skills.get(requested.name)
    return skill ? { name: skill.name, instructions: skill.instructions } : null
  }
  const response = await llm.chatMessages(
    [
      { role: 'system', content: PICKER_RULES },
      { role: 'user', content: question(pick, allowed) }
    ],
    undefined,
    MAX_PICK_TOKENS,
    { disableThinking: true, signal }
  )
  signal.throwIfAborted()
  const answer = bare(response.replace(/<think\b[^>]*>[\s\S]*?(<\/think>|$)/gi, ''))
  const chosen = allowed.find((skill) => bare(skill.name) === answer)
  const skill = chosen ? skills.get(chosen.name) : null
  return skill ? { name: skill.name, instructions: skill.instructions } : null
}
