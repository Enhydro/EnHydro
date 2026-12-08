/** The board's states and authors in plain words. */
import type { BoardMessage, BoardRun, PauseReason } from '../../shared/board'

export const RUN_STATE_LABELS: Record<BoardRun['state'], string> = {
  running: 'Running',
  paused: 'Paused',
  stopped: 'Stopped'
}

/** A run paused by a cumulative limit cannot continue. */
export function reachedRunLimit(run: BoardRun): boolean {
  return (
    run.state === 'paused' &&
    (run.pauseReason === 'turn-limit' || run.pauseReason === 'token-limit')
  )
}

function pauseExplanation(reason: PauseReason, run: BoardRun): string {
  switch (reason) {
    case 'turn-limit':
      return `The run used all ${run.limits.maxTurns} of its planned turns. Choose Continue until stopped to keep going.`
    case 'token-limit':
      return run.limits.maxOutputTokens === null
        ? 'The run reached its output token limit. Start a new run to continue.'
        : `The run reached its output limit of ${run.limits.maxOutputTokens.toLocaleString()} tokens. Start a new run to continue.`
    case 'needs-user':
      return `The agents took ${run.limits.maxAgentRepliesBeforeUser} turns in a row. ${
        run.conversationId
          ? 'Send a message in the linked chat or resume to continue.'
          : run.projectId === null
            ? 'Resume to let them continue.'
            : 'Post a reply or resume to continue.'
      }`
    case 'needs-approval':
      return 'An agent asked to change something. Approve or decline it in Actions > Approvals.'
    case 'repetition':
      return 'An agent repeated one of its earlier replies.'
    case 'no-agent-available':
      return 'No agent can take a turn. Unpause an agent, then resume.'
    case 'model-unavailable':
      return 'No available agent returned a usable reply. The failed turns say why. Fix that if needed, then resume to try again.'
    case 'app-closed':
      return 'The app closed while this run was going.'
  }
}

export function runStatusDetail(run: BoardRun): string {
  if (run.state === 'running') return 'The agents are taking turns.'
  if (run.state === 'stopped')
    return 'The run is stopped. Continue run opens the same discussion with its history.'
  return run.pauseReason ? pauseExplanation(run.pauseReason, run) : 'The run is paused.'
}

export type MessageTone = 'user' | 'agent' | 'tool' | 'skill' | 'failed-turn' | 'notice'

export function messageTone(message: BoardMessage): MessageTone {
  if (message.authorKind !== 'system') return message.authorKind
  return message.agentId === null ? 'notice' : 'failed-turn'
}

/** `you` is what the user is called; the bee theme changes it. */
export function messageAuthor(message: BoardMessage, run: BoardRun, you: string): string {
  const agentName =
    run.agents.find((agent) => agent.id === message.agentId)?.name ?? 'Unknown agent'
  switch (messageTone(message)) {
    case 'user':
      return you
    case 'agent':
      return agentName
    case 'tool':
      return `Tool call by ${agentName}`
    case 'skill':
      return `Skill for ${agentName}`
    case 'failed-turn':
      return `Failed turn: ${agentName}`
    case 'notice':
      return 'Board notice'
  }
}
