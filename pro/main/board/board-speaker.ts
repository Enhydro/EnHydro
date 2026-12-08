/**
 * Which agent is best placed to speak next, asked of a model. Turn limits and fairness stay with
 * the run loop, which offers only the agents who may speak and ignores any other answer.
 */
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import type { BoardAgent, BoardMessage } from '../../shared/board'

export interface SpeakerQuestion {
  goal: string
  candidates: readonly BoardAgent[]
  /** Every agent on the board, to name who wrote what. */
  agents: readonly BoardAgent[]
  history: readonly BoardMessage[]
  llm: Pick<ProMainApi['llm'], 'chatMessages'>
  signal: AbortSignal
}

const PICKER_RULES =
  'You lead a discussion. Pick who should speak next: the one whose job best fits what is needed now. Answer with exactly one name from the list. No other text.'
/** The posts the picker is shown, and how much of each. */
const SHOWN_POSTS = 3
const MAX_POST_CHARS = 600
const MAX_JOB_CHARS = 200
const MAX_PICK_TOKENS = 24

function question({ goal, candidates, agents, history }: SpeakerQuestion): string {
  const posts = history
    .filter((message) => message.authorKind === 'user' || message.authorKind === 'agent')
    .slice(-SHOWN_POSTS)
    .map((message) => {
      const author = agents.find((agent) => agent.id === message.agentId)?.name ?? 'The user'
      return `${author} wrote: ${message.text.slice(0, MAX_POST_CHARS).replace(/\s+/g, ' ')}`
    })
  return [
    `Goal: ${goal}`,
    ...(posts.length > 0 ? ['Latest posts:', ...posts] : []),
    'Who can speak next:',
    ...candidates.map(
      (agent) => `- ${agent.name}: ${(agent.instructions || agent.role).slice(0, MAX_JOB_CHARS)}`
    ),
    'Name:'
  ].join('\n')
}

/** The one candidate the reply names, or null when it names none or several. */
function namedCandidate(reply: string, candidates: readonly BoardAgent[]): string | null {
  const answer = reply.replace(/<think\b[^>]*>[\s\S]*?(<\/think>|$)/gi, '')
  const words = new Set(answer.toLowerCase().match(/[\w-]+/g) ?? [])
  const named = candidates.filter((agent) => words.has(agent.name.toLowerCase()))
  return named.length === 1 ? named[0]!.id : null
}

export async function askForSpeaker(pick: SpeakerQuestion): Promise<string | null> {
  pick.signal.throwIfAborted()
  const reply = await pick.llm.chatMessages(
    [
      { role: 'system', content: PICKER_RULES },
      { role: 'user', content: question(pick) }
    ],
    undefined,
    MAX_PICK_TOKENS,
    // A choice between names has a likeliest answer; sampling only makes it arbitrary.
    { disableThinking: true, temperature: 0, signal: pick.signal }
  )
  return namedCandidate(reply, pick.candidates)
}
