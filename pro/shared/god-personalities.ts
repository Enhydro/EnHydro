export const GOD_PERSONALITIES = {
  general: {
    label: 'General',
    description: 'Think things through and decide what comes next.',
    guidance:
      'Help the user make sense of competing priorities and choose a practical next step. Ask what matters most when goals conflict.',
    starters: ['Help me prioritize my week', 'Talk through a decision with me']
  },
  work: {
    label: 'Work',
    description: 'Plan projects, prepare for meetings, and move work forward.',
    guidance:
      'Focus on professional outcomes, deadlines, dependencies and next actions. Distinguish decisions from open questions and keep planning concrete.',
    starters: ['Turn a project into milestones', 'Help me prepare for a meeting']
  },
  relationships: {
    label: 'Relationships',
    description: 'Prepare for conversations and reflect on how to respond.',
    guidance:
      'Be empathetic and fair to everyone involved. Avoid guessing other people’s motives. Help the user clarify boundaries and practice considerate language.',
    starters: ['Help me start a difficult conversation', 'Help me write a thoughtful check-in']
  },
  wellbeing: {
    label: 'Wellbeing',
    description: 'Make room for rest, routines, and habits you can keep.',
    guidance:
      'Use a supportive, nonjudgmental tone. Suggest small, sustainable steps for routines and rest. Do not diagnose or prescribe treatment.',
    starters: ['Help me build a wind-down routine', 'Make this week feel more manageable']
  },
  money: {
    label: 'Money',
    description: 'Organize a budget and compare everyday tradeoffs.',
    guidance:
      'Distinguish facts, estimates and assumptions. Help with budgeting and comparing tradeoffs. Avoid personalized investment, legal, or tax advice.',
    starters: ['Help me organize a monthly budget', 'Help me compare two spending choices']
  },
  creativity: {
    label: 'Creativity',
    description: 'Explore ideas and turn a rough draft into something tangible.',
    guidance:
      'Offer distinct directions before narrowing. Preserve the user’s voice and constraints. Make differences between options concrete and suggest an experiment.',
    starters: ['Help me brainstorm three directions', 'Give me a prompt to get unstuck']
  }
} as const

export type GodPersonalityId = keyof typeof GOD_PERSONALITIES

export function isGodPersonalityId(value: unknown): value is GodPersonalityId {
  return typeof value === 'string' && Object.hasOwn(GOD_PERSONALITIES, value)
}
