/**
 * Small local models copy a long board thread back instead of answering. A board whose goal is
 * to name something therefore gets a short request, and its reply must hold a real new name.
 */
import type { BoardMessage } from '../../shared/board'

/** "Come up with a name for ...", but not work that only mentions names, such as column names. */
const ASKS_TO_PICK =
  /\b(?:come up with|suggest|propose|brainstorm|choose|pick|think of)\s+(?:(?:a|an|some|the)\s+)?(?:[\w-]+\s+){0,2}?names?(?=\s+for\b|\s*(?:[.!?]|$))/i
const ASKS_TO_NAME =
  /\bname\s+(?:our|my|the|this)\s+(?:[\w-]+\s+){0,2}?(?:app|product|project|company|tool)\b/i
/** List and bold marks a model puts around a label. */
const LINE_MARKS = /^[\s*-]+/
const NAME_LABEL = /^(?:app )?name\**:/i
/** Where a name ends and the reason for it begins. */
const NAME_END = /(?<=\s)-(?=\s)|[.!?:;,](?=\s|$)|[(—–]|\sbecause\b/i
const BRACKETS = /[<>[\]{}]|followed by/i
const STAND_IN =
  /^(?:(?:a|an|the|your|one) )?(?:(?:actual|original|candidate|distinctive|app) )?(?:name|app)$/i
const PROMPT_HEADING = /^["'`>\s]*(?:BOARD (?:GOAL|THREAD)|PINNED BY THE USER|IT IS YOUR TURN)\b/i
const PROMPT_ASK = /Suggest one distinctive name|Start your answer with Name:/i
/** The thread's empty line, or a lead-in a model puts before retelling the board. */
const COPIED_OPENING = /^["'`>\s]*(?:\(no posts yet\)|The board goal is\b)/i
/** The empty-thread line on a line of its own, which models also write without its brackets. */
const COPIED_EMPTY_THREAD = /^\W*no posts yet\W*$/im
/** A post line in the thread's own JSON form, however many times it has been escaped. */
const COPIED_POST_LINE = /\{\\*"author\\*":/
const MAX_NAME_WORDS = 5
const MAX_NAME_CHARS = 40
const MAX_USER_CHARS = 600
/** Names opening with this many shared letters read as one name: Lumi, Lumisoft, Lumifly. */
const SHARED_OPENING_CHARS = 4
/** Initials that begin plenty of good names, handed out one per turn. */
const INITIALS = [...'BKMTRSHPFDGVCNWJ']
export const NAMING_TEMPERATURE = 1

const normalized = (value: string): string =>
  value
    .toLowerCase()
    .replace(/^\s*your goal is to\s+/, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export const asksForName = (goal: string): boolean =>
  ASKS_TO_PICK.test(goal) || ASKS_TO_NAME.test(goal)

/** Whether the text is the board's own prompt or the goal handed back instead of an answer. */
export function repeatsPrompt(text: string, goal: string): boolean {
  const copied = [PROMPT_HEADING, PROMPT_ASK, COPIED_OPENING, COPIED_EMPTY_THREAD, COPIED_POST_LINE]
  return copied.some((pattern) => pattern.test(text)) || normalized(text) === normalized(goal)
}

/** The name a reply proposes, if it proposes a real one. */
export function candidateName(text: string, goal: string): string | undefined {
  const line = text
    .split('\n')
    .map((raw) => raw.replace(LINE_MARKS, ''))
    .find((raw) => NAME_LABEL.test(raw))
  const name = line
    ?.replace(NAME_LABEL, '')
    .replace(LINE_MARKS, '')
    .split(NAME_END)[0]
    ?.replace(/[*_"'`“”]/g, '')
    .trim()
  if (!name || name.length > MAX_NAME_CHARS || name.split(/\s+/).length > MAX_NAME_WORDS) {
    return undefined
  }
  // Words lifted from the goal ("Local AI app") describe the thing; they do not name it.
  if (
    BRACKETS.test(name) ||
    STAND_IN.test(name) ||
    ` ${normalized(goal)} `.includes(` ${normalized(name)} `)
  ) {
    return undefined
  }
  return name
}

/** The distinct names agents have already put on the board, oldest first. */
export function proposedNames(history: readonly BoardMessage[], goal: string): string[] {
  const names = history.flatMap((message) =>
    message.authorKind === 'agent' && !repeatsPrompt(message.text, goal)
      ? (candidateName(message.text, goal) ?? [])
      : []
  )
  return [...new Map(names.map((name) => [normalized(name), name])).values()]
}

/**
 * The letter for this turn, preferring one no name starts with yet. Listing the names already
 * taken instead made small models write them again.
 */
function nextInitial(goal: string, history: readonly BoardMessage[], retry: boolean): string {
  const taken = new Set(proposedNames(history, goal).map((name) => name.charAt(0).toUpperCase()))
  const open = INITIALS.filter((letter) => !taken.has(letter))
  const letters = open.length > 0 ? open : INITIALS
  const turn = history.filter((message) => message.agentId !== null).length + (retry ? 1 : 0)
  return letters[turn % letters.length]!
}

export function namingRequest(
  goal: string,
  history: readonly BoardMessage[],
  retry = false
): string {
  const said = history.findLast((message) => message.authorKind === 'user')?.text
  const direction = said && normalized(said) !== normalized(goal) ? said : ''
  const pinned = history
    .filter((message) => message.pinned)
    .map((message) => `- ${message.text.trim().slice(0, 200)}`)
    .slice(-5)
  return [
    goal,
    pinned.length > 0 ? `Pinned decisions to respect:\n${pinned.join('\n')}` : '',
    direction ? `The user added: ${direction.slice(0, MAX_USER_CHARS)}` : '',
    // The user's own direction may fix how the name starts.
    direction ? '' : `The name must start with the letter ${nextInitial(goal, history, retry)}.`,
    'Suggest one distinctive name for the app. Give the name and a short reason.',
    'Start your answer with Name: followed by the actual name.'
  ]
    .filter(Boolean)
    .join('\n')
}

/** The same name, or one that opens the same way. */
function tooClose(first: string, second: string): boolean {
  const [a, b] = [first, second].map((name) => normalized(name).replaceAll(' ', '')) as [
    string,
    string
  ]
  const opening = a.slice(0, SHARED_OPENING_CHARS)
  return a === b || (opening.length === SHARED_OPENING_CHARS && b.startsWith(opening))
}

/** Why a reply does not count as a new name, or undefined when it does. */
export function namingRejection(
  text: string,
  goal: string,
  history: readonly BoardMessage[]
): string | undefined {
  const name = candidateName(text, goal)
  if (!name) return 'The model did not provide a candidate name.'
  const taken = proposedNames(history, goal).some((used) => tooClose(used, name))
  return taken ? `The model repeated a name already proposed: ${name}.` : undefined
}
