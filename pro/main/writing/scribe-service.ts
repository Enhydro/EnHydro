import {
  analyzeDocument,
  createChecker,
  createDictionaryProvider,
  scoreText
} from '@offgrid/writing'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

const DICTIONARY_KEY = 'scribe:personal_dictionary'

export function registerScribeService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  const getDictionary = (): string[] => getProKv<string[]>(api, DICTIONARY_KEY, [])
  const dictProvider = createDictionaryProvider(getDictionary())
  const checker = createChecker({
    mode: 'review',
    dictionary: dictProvider
  })

  const checkText = async (
    text: unknown
  ): Promise<{
    issues: Array<{
      id: string
      from: number
      to: number
      message: string
      suggestions: ReturnType<typeof checker.check>[number]['replacements']
      category: ReturnType<typeof checker.check>[number]['category']
      severity: ReturnType<typeof checker.check>[number]['severity']
    }>
    score: number
    analysis: ReturnType<typeof analyzeDocument>
  }> => {
    const raw = String(text ?? '')
    await checker.ready()
    const rawIssues = checker.check(raw)
    const issues = rawIssues.map((issue, idx) => ({
      id: `${issue.ruleId ?? issue.category}-${issue.span[0]}-${idx}`,
      from: issue.span[0],
      to: issue.span[1],
      message: issue.message,
      suggestions: issue.replacements,
      category: issue.category,
      severity: issue.severity
    }))
    const score = scoreText(raw, rawIssues)
    const analysis = analyzeDocument(raw)
    return { issues, score, analysis }
  }

  api.registerIpcHandler('scribe:check', (_e, text: unknown) => checkText(text))

  api.registerIpcHandler('scribe:dictionary:list', () => getDictionary())

  api.registerIpcHandler('scribe:dictionary:add', (_e, word: unknown) => {
    const clean = String(word ?? '').trim()
    if (!clean) return getDictionary()
    const list = getDictionary()
    if (!list.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      const next = [...list, clean].sort((a, b) => a.localeCompare(b))
      setProKv(api, DICTIONARY_KEY, next)
      dictProvider.replace(next)
      return next
    }
    return list
  })

  api.registerIpcHandler('scribe:dictionary:remove', (_e, word: unknown) => {
    const clean = String(word ?? '')
      .trim()
      .toLowerCase()
    const next = getDictionary().filter((w) => w.toLowerCase() !== clean)
    setProKv(api, DICTIONARY_KEY, next)
    dictProvider.replace(next)
    return next
  })

  api.registerHook(HOOKS.extensionWritingRequest, async (request: unknown) => {
    if (!request || typeof request !== 'object') {
      return { ok: false, error: 'Invalid Scribe request' }
    }
    const req = request as { type?: string; text?: string }
    if (req.type === 'check' || typeof req.text === 'string') {
      const checked = await checkText(req.text)
      return { ok: true, ...checked }
    }
    return { ok: true, issues: [] }
  })
}
