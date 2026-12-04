/** The board's states and authors in plain words. */
import type { BoardMessage, BoardRun, PauseReason } from '../../shared/board'

export const RUN_STATE_LABELS: Record<BoardRun['state'], string> = {
  running: 'Running',
  paused: 'Paused',
  stopped: 'Stopped'
}

/** The turn limit covers a run's whole life, so a run paused by it can go no further. */
export function reachedTurnLimit(run: BoardRun): boolean {
  return run.state === 'paused' && run.pauseReason === 'turn-limit'
}

function pauseExplanation(reason: PauseReason, run: BoardRun): string {
  switch (reason) {
    case 'turn-limit':
      return `The run used all ${run.limits.maxTurns} of its agent turns. It cannot be resumed or posted to. Start a new run to continue.`
    case 'needs-user':
      return `The agents took ${run.limits.maxAgentRepliesBeforeUser} turns in a row. ${
        run.projectId === null
          ? 'Resume to let them continue.'
          : 'Post a reply or resume to continue.'
      }`
    case 'needs-approval':
      return 'An agent asked to change something. Approve or decline it in Actions > Approvals.'
    case 'repetition':
      return 'An agent repeated one of its earlier replies.'
    case 'no-agent-available':
      return 'No agent can take a turn. Unpause an agent, then resume.'
    case 'app-closed':
      return 'The app closed while this run was going.'
  }
}

export function runStatusDetail(run: BoardRun): string {
  if (run.state === 'running') return 'The agents are taking turns.'
  if (run.state === 'stopped') return 'The run is over. Its history is kept.'
  return run.pauseReason ? pauseExplanation(run.pauseReason, run) : 'The run is paused.'
}

export type MessageTone = 'user' | 'agent' | 'tool' | 'failed-turn' | 'notice'

export function messageTone(message: BoardMessage): MessageTone {
  if (message.authorKind !== 'system') return message.authorKind
  return message.agentId === null ? 'notice' : 'failed-turn'
}

export function messageAuthor(message: BoardMessage, run: BoardRun): string {
  const agentName =
    run.agents.find((agent) => agent.id === message.agentId)?.name ?? 'Unknown agent'
  switch (messageTone(message)) {
    case 'user':
      return 'You'
    case 'agent':
      return agentName
    case 'tool':
      return `Tool call by ${agentName}`
    case 'failed-turn':
      return `Failed turn: ${agentName}`
    case 'notice':
      return 'Board notice'
  }
}
