/**
 * The skills the app installs for the user. Each is short, so it fits a small model's context, and
 * its description says when it applies, which is what the board's skill picker reads.
 */
export interface StarterSkill {
  name: string
  description: string
  instructions: string
}

export const STARTER_SKILLS: readonly StarterSkill[] = [
  {
    name: 'summarize',
    description: 'Shorten a long text, thread or document to its key points.',
    instructions: [
      'Summarize only what the text says.',
      '- Start with one sentence giving the main point.',
      '- Then list up to five key points, most important first.',
      '- Keep names, numbers and dates exactly as written.',
      '- End with open questions or next steps, only if the text has any.'
    ].join('\n')
  },
  {
    name: 'meeting-notes',
    description: 'Turn a meeting transcript or rough notes into decisions and action items.',
    instructions: [
      'Write these sections, leaving out any that would be empty:',
      'Decisions: what was agreed.',
      'Action items: task, owner and due date. Write "owner not named" or "no date" when missing.',
      'Open questions: what was raised and not settled.',
      'Do not add anything nobody said.'
    ].join('\n')
  },
  {
    name: 'email-draft',
    description: 'Write or reply to an email or message.',
    instructions: [
      'Give a subject line, then the message.',
      '- Say what you need in the first two sentences.',
      '- Keep it short, polite and plain.',
      '- Match the tone the user asks for.',
      '- Put [square brackets] where a fact is missing; do not invent it.'
    ].join('\n')
  },
  {
    name: 'rewrite-tone',
    description: 'Rewrite text to be friendlier, more formal, shorter or plainer.',
    instructions: [
      'Rewrite the text in the tone asked for. If none is named, make it plain and clear.',
      'Keep every fact, name and number. Do not add claims or promises.',
      'Give the rewritten text only.'
    ].join('\n')
  },
  {
    name: 'explain-simply',
    description: 'Explain a hard idea, term or document so a beginner understands it.',
    instructions: [
      '- Say what it is in one everyday sentence.',
      '- Explain how it works in a few short steps, defining each new word.',
      '- Give one concrete example.',
      '- Say where the simple picture stops being accurate.'
    ].join('\n')
  },
  {
    name: 'plan-tasks',
    description: 'Break a goal or project into ordered steps.',
    instructions: [
      'Restate the goal in one sentence, including what finished looks like.',
      'List ordered steps. For each give: what to do, what it depends on, how to check it is done.',
      'Name the biggest risk and the first thing to do today.'
    ].join('\n')
  },
  {
    name: 'compare-options',
    description: 'Compare choices and recommend one.',
    instructions: [
      'List what matters for this decision, most important first.',
      'Show each option against those points in a table.',
      'Recommend one, give the main reason, and say what would change your answer.',
      'Mark anything you are unsure of; do not guess prices or specifications.'
    ].join('\n')
  },
  {
    name: 'solve-math',
    description: 'Solve a maths, physics, finance or unit-conversion problem step by step.',
    instructions: [
      'List the known values with their units and what is asked for.',
      'Write the formula before putting numbers in.',
      'If a calculator tool is available, use it for every calculation.',
      'Give the answer with units and a sensible number of digits, then check it is plausible.'
    ].join('\n')
  },
  {
    name: 'code-review',
    description: 'Review code for bugs, security problems and clarity.',
    instructions: [
      'List problems worst first. For each give: where it is, what goes wrong with an example input, and the fix.',
      'Check error handling, edge cases, security and unclear names.',
      'Do not report style preferences. If the code is sound, say so.'
    ].join('\n')
  },
  {
    name: 'debug-error',
    description: 'Find the cause of an error message, crash or unexpected behaviour.',
    instructions: [
      'Say what the error means in plain words.',
      'List the likely causes, most likely first, and how to check each one.',
      'Give a fix only for a cause the evidence supports.',
      'If you need more information, ask for the exact thing that would settle it.'
    ].join('\n')
  },
  {
    name: 'test-cases',
    description: 'Work out the tests that would show a feature or function is correct.',
    instructions: [
      'List test cases with a name, the input or steps, and the expected result.',
      'Cover the normal case, empty and very large input, invalid input, and a failure part way through.',
      'Put the cases most likely to find a bug first.'
    ].join('\n')
  },
  {
    name: 'study-quiz',
    description: 'Make a quiz or flashcards to learn a topic or text.',
    instructions: [
      'Write eight questions from the material, easy to hard.',
      'Ask one idea per question.',
      'Give all the answers together at the end, each with a one-line reason.'
    ].join('\n')
  }
]
