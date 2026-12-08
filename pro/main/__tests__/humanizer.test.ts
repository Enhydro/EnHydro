import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'enhydro-humanizer-test-'))

vi.mock('electron', () => ({
  BrowserWindow: {
    getAllWindows: () => []
  }
}))

vi.mock('@offgrid/core/main/runtime-env', () => ({
  modelsDir: () => tmpRoot
}))

import { analyzeHumanScore, cleanupAiCliches, humanizeText } from '../writing/humanizer'
import {
  buildHumanizerPrompt,
  getHumanizerModelStatus,
  HUMANIZER_PROMPT_INSTR,
  HUMANIZER_PROMPT_SEP
} from '../writing/humanizer-model'

describe('AI Humanizer', () => {
  beforeEach(() => {
    fs.mkdirSync(tmpRoot, { recursive: true })
  })

  afterEach(() => {
    const folder = path.join(tmpRoot, 'humanizer')
    if (fs.existsSync(folder)) {
      fs.rmSync(folder, { recursive: true, force: true })
    }
  })

  it('scores AI-cliche text lower than natural human prose', () => {
    const aiText =
      'It is important to note that we must delve into this rich tapestry. Moreover, this evolving landscape underscores a testament to progress. In conclusion, it plays a crucial role.'
    const humanText =
      'We shipped the patch Tuesday morning. Two edge cases broke in staging, so we rolled back the cache layer and fixed the timeout.'

    const aiRes = analyzeHumanScore(aiText)
    const humanRes = analyzeHumanScore(humanText)

    expect(aiRes.score).toBeLessThan(65)
    expect(aiRes.flags.length).toBeGreaterThanOrEqual(4)
    expect(humanRes.score).toBeGreaterThan(85)
    expect(humanRes.flags).toHaveLength(0)
  })

  it('cleans up common AI cliches', () => {
    const cleaned = cleanupAiCliches(
      'It is important to note that we delve into a rich tapestry.'
    )
    expect(cleaned.toLowerCase()).not.toContain('delve')
    expect(cleaned.toLowerCase()).not.toContain('tapestry')
    expect(cleaned.toLowerCase()).not.toContain('it is important to note')
  })

  it('builds the exact jialinyyzz/humanizer completion prompt format', () => {
    const draft = 'Hello world.'
    const prompt = buildHumanizerPrompt(`  ${draft}  `)
    expect(prompt).toBe(`${HUMANIZER_PROMPT_INSTR}\n\n${draft}${HUMANIZER_PROMPT_SEP}`)
  })

  it('reports needsDownload when Hugging Face model is not yet downloaded', async () => {
    const status = getHumanizerModelStatus()
    expect(status.downloaded).toBe(false)
    expect(status.modelPath).toBeNull()

    const res = await humanizeText({} as never, 'Some AI text to rewrite.')
    expect(res.ok).toBe(false)
    expect(res.needsDownload).toBe(true)
  })
})
