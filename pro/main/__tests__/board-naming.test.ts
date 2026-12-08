/** What counts as a name on a naming board, and what a small model is asked. */
import { describe, expect, it } from 'vitest'
import {
  asksForName,
  candidateName,
  namingRejection,
  namingRequest,
  repeatsPrompt
} from '../board/board-naming'
import type { BoardMessage } from '../../shared/board'

const goal = 'Your goal is to come up with a name for a Local Ai app'

const post = (text: string, authorKind: BoardMessage['authorKind'] = 'agent'): BoardMessage => ({
  id: text,
  runId: 'run',
  authorKind,
  agentId: authorKind === 'agent' ? 'p' : null,
  model: null,
  replyTo: null,
  mentions: [],
  text,
  tokens: null,
  createdAt: 0,
  pinned: false
})

describe('asksForName', () => {
  it.each([goal, 'Suggest a catchy name for our product', 'Brainstorm names.', 'Name our new app'])(
    'treats "%s" as a naming goal',
    (text) => {
      expect(asksForName(text)).toBe(true)
    }
  )

  it.each([
    'Find the file name bug',
    'Choose the column names in the schema and write the migration',
    'Plan a backup'
  ])('leaves "%s" as ordinary work', (text) => {
    expect(asksForName(text)).toBe(false)
  })
})

describe('candidateName', () => {
  it.each([
    ['Name: Hearth. It keeps your data at home.', 'Hearth'],
    ['**Name:** Quiet Harbor - a calm place for private work', 'Quiet Harbor'],
    ['App Name: LocalLoom (it weaves answers on your machine)', 'LocalLoom'],
    ['Here is one.\nName: Burrow because it stays underground', 'Burrow'],
    ['Name: Node.ai, short and plain', 'Node.ai']
  ])('reads the name out of "%s"', (reply, name) => {
    expect(candidateName(reply, goal)).toBe(name)
  })

  it.each([
    'Name: [Your App Name]',
    'Name: the actual name',
    'Name: Local AI app',
    'Name: a tool that helps people run models on their own computers every day',
    goal,
    'A good app should feel private.'
  ])('finds none in "%s"', (reply) => {
    expect(candidateName(reply, goal)).toBeUndefined()
  })
})

describe('repeatsPrompt', () => {
  it.each([
    goal,
    'come up with a name for a local AI app!',
    'BOARD GOAL (information):\nanything',
    '> IT IS YOUR TURN',
    'Sure.\nStart your answer with Name: followed by the actual name.'
  ])('catches the echo "%s"', (reply) => {
    expect(repeatsPrompt(reply, goal)).toBe(true)
  })

  // Replies seen from 135M and 360M models: the thread's own format handed back.
  it.each([
    '(no posts yet)',
    '{"author":"you","text":"To plan the photos"}',
    '"The board goal is:\\n\\n{\\"author\\":\\"Planner\\"}"',
    'The board goal is:\n\nsomething',
    'Here it is.\n{"author":"agent","name":"Planner","text":"x"}',
    // Seen from a 0.5B model: the empty-thread line without its brackets, after the goal.
    `${goal}\n\nNo posts yet.\nThe next step and who should do it: assign someone.`
  ])('catches the copied thread "%s"', (reply) => {
    expect(repeatsPrompt(reply, goal)).toBe(true)
  })

  it('lets a real answer through', () => {
    expect(repeatsPrompt('There are no posts yet on the second drive.', goal)).toBe(false)
    expect(repeatsPrompt('The author of each photo should be recorded.', goal)).toBe(false)
    expect(repeatsPrompt('Name: Hearth. It stays home.', goal)).toBe(false)
  })
})

describe('namingRequest', () => {
  const initialOf = (request: string): string | undefined =>
    /start with the letter (\w)/.exec(request)?.[1]

  it('names no earlier suggestion, so the model cannot copy one', () => {
    const request = namingRequest(goal, [post('Name: Hearth. Warm.')])
    expect(request).not.toContain('Hearth')
    expect(initialOf(request)).toBeDefined()
  })

  it('gives each turn and each retry another letter, skipping taken initials', () => {
    const history = [post('Name: Burrow'), post('I think privacy matters.')]
    const asked = [
      initialOf(namingRequest(goal, [])),
      initialOf(namingRequest(goal, history)),
      initialOf(namingRequest(goal, history, true))
    ]
    expect(new Set(asked).size).toBe(3)
    expect(asked.slice(1)).not.toContain('B')
  })

  it("passes on the user's latest post, and lets it decide the letter", () => {
    const request = namingRequest(goal, [
      post('Animal names please', 'user'),
      post('Make it start with Z', 'user')
    ])
    expect(request).toContain('The user added: Make it start with Z')
    expect(request).not.toContain('Animal names')
    expect(initialOf(request)).toBeUndefined()
  })
})

describe('namingRejection', () => {
  const history = [post('Name: Hearth. Warm.')]

  it('accepts a new name', () => {
    expect(namingRejection('Name: Burrow. Private.', goal, history)).toBeUndefined()
  })

  it.each(['Name: Heart', 'Name: Hearthstone', 'Name: Hear-th'])(
    'rejects "%s" as too close to a taken name',
    (reply) => {
      expect(namingRejection(reply, goal, history)).toMatch('already proposed')
    }
  )

  it('keeps names apart that only share a letter or two', () => {
    expect(namingRejection('Name: Hea', goal, history)).toBeUndefined()
    expect(namingRejection('Name: Hedge', goal, history)).toBeUndefined()
  })

  it('rejects a reply with no name, and a name already taken', () => {
    expect(namingRejection(goal, goal, history)).toBe('The model did not provide a candidate name.')
    expect(namingRejection('Name: HEARTH', goal, history)).toBe(
      'The model repeated a name already proposed: HEARTH.'
    )
  })
})
