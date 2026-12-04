import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { CHAT_JOB, modalityQueue } from '@offgrid/core/main/modality-queue/queue'
import { parseSkillDraft } from '../../shared/skill-draft'

export function registerSkillDrafts(api: ProMainApi): void {
  api.registerIpcHandler(
    'pro:skills:draft',
    async (_event, input?: { brief?: unknown; current?: unknown } | null) => {
      const brief = typeof input?.brief === 'string' ? input.brief.trim() : ''
      if (!brief || brief.length > 2000)
        throw new Error('Describe the skill in 2,000 characters or fewer.')
      const current = input?.current ? parseSkillDraft(JSON.stringify(input.current)) : undefined

      const response = await modalityQueue.run(CHAT_JOB, () =>
        api.llm.chatMessages(
          [
            {
              role: 'system',
              content: [
                'Draft one reusable instruction skill for chats. Reply with a JSON object containing only name, description, and instructions, all strings.',
                'Use a lowercase hyphenated name, one short description, and clear steps. Ask for missing inputs when needed.',
                'If a draft is provided, revise it according to the user’s request and keep its command name.',
                'A skill may instruct the chat model to use its calculator tool for arithmetic when available. Never claim a tool has run without its result.',
                'Do not call tools, create files, or propose background triggers during drafting. The user reviews and saves the result.'
              ].join(' ')
            },
            { role: 'user', content: JSON.stringify({ request: brief, current }) }
          ],
          90000,
          1200,
          { disableThinking: true, signal: api.runtimeSignal }
        )
      )
      try {
        const draft = parseSkillDraft(response)
        return current ? { ...draft, name: current.name } : draft
      } catch {
        throw new Error(
          'The model did not return a usable draft. Try a shorter brief or a different chat model.'
        )
      }
    }
  )
}
