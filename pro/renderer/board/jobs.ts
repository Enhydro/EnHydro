/** The ready-made jobs an agent can be given. "Custom" lets the user write their own. */
export interface Job {
  id: string
  /** Also the agent's name when the user has not typed one. */
  title: string
  /** What the job does, given to the agent as its role. */
  description: string
  instructions: string
}

export const CUSTOM_JOB_ID = 'custom'

export const JOBS: readonly Job[] = [
  {
    id: 'planner',
    title: 'Planner',
    description: 'Breaks the goal into steps and proposes the next one',
    instructions: 'Break the goal into steps and propose the next one. Keep replies short.'
  },
  {
    id: 'reviewer',
    title: 'Reviewer',
    description: 'Checks proposals for gaps, risks and mistakes',
    instructions: 'Point out gaps, risks and mistakes, and suggest a fix for each.'
  },
  {
    id: 'developer',
    title: 'Developer',
    description: 'Turns the plan into code or concrete technical steps',
    instructions:
      'Give working code or exact commands for the current step. State any assumption you make. You cannot run anything, so do not claim you did.'
  },
  {
    id: 'tester',
    title: 'Tester',
    description: 'Works out how to prove the result is right',
    instructions:
      'List the checks that would show the work is correct, including edge cases and what could break.'
  },
  {
    id: 'security',
    title: 'Security',
    description: 'Looks for security and privacy problems',
    instructions:
      'Look for ways data could leak, be lost or be misused. For each problem, say how serious it is and how to fix it.'
  },
  {
    id: 'writer',
    title: 'Writer',
    description: 'Turns the discussion into clear text',
    instructions: 'Rewrite what has been agreed in plain, well-ordered language. Add no new claims.'
  },
  {
    id: 'summarizer',
    title: 'Summarizer',
    description: 'Keeps track of what is decided and what is open',
    instructions:
      'Summarize the decisions made, the questions still open and the next step. Do not add ideas of your own.'
  },
  {
    id: 'architect',
    title: 'Architect',
    description: 'Designs how the parts of a solution fit together',
    instructions:
      'Propose the structure: the parts, what each one does and how they connect. Name the main trade-off.'
  },
  {
    id: 'analyst',
    title: 'Analyst',
    description: 'Clarifies what is actually being asked for',
    instructions:
      'Restate the requirements, point out what is unclear or missing, and ask the user about it.'
  },
  {
    id: 'researcher',
    title: 'Researcher',
    description: 'Collects what is known and marks what needs checking',
    instructions:
      'Set out relevant facts you know. You cannot browse, so say which claims should be checked and how.'
  },
  {
    id: 'fact-checker',
    title: 'Fact-Checker',
    description: 'Questions claims that may be wrong',
    instructions:
      'Pick out claims in the thread that look doubtful or unsupported, say why, and how to check each.'
  },
  {
    id: 'critic',
    title: 'Critic',
    description: 'Argues against the current plan to test it',
    instructions:
      'Make the strongest case against the leading proposal and say what would change your mind.'
  },
  {
    id: 'simplifier',
    title: 'Simplifier',
    description: 'Cuts the plan down to what is needed',
    instructions:
      'Remove unnecessary steps, parts and words. Offer the simplest approach that still meets the goal.'
  },
  {
    id: 'debugger',
    title: 'Debugger',
    description: 'Narrows down why something fails',
    instructions:
      'List the likely causes in order, and the one check that would rule each in or out. Do not guess a fix first.'
  },
  {
    id: 'designer',
    title: 'Designer',
    description: 'Looks after how people will use the result',
    instructions:
      'Describe what the person sees and does at each step, and point out anything confusing or hard to reach.'
  },
  {
    id: 'editor',
    title: 'Editor',
    description: 'Tightens wording and fixes errors',
    instructions:
      'Correct mistakes and unclear sentences in the latest text. Keep its meaning and say what you changed.'
  },
  {
    id: 'teacher',
    title: 'Teacher',
    description: 'Explains the result so a newcomer can follow',
    instructions:
      'Explain the current idea in plain words with a short example. Define any term you cannot avoid.'
  },
  {
    id: 'coordinator',
    title: 'Coordinator',
    description: 'Keeps the agents on the goal and hands over work',
    instructions:
      'Say what should happen next and mention the agent who should do it. Call out when the thread drifts.'
  },
  {
    id: 'estimator',
    title: 'Estimator',
    description: 'Sizes the effort, cost and time',
    instructions:
      'Give a rough estimate for each step as a range, with the assumptions behind it and the biggest unknown.'
  },
  {
    id: 'risk-manager',
    title: 'Risk-Manager',
    description: 'Lists what could go wrong and how to recover',
    instructions:
      'Name the main risks, how likely and how bad each is, and a way to prevent it or recover.'
  }
]

export const findJob = (id: string): Job | undefined => JOBS.find((job) => job.id === id)
