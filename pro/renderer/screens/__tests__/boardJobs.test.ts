/** What every ready-made job must provide, whichever tools its agent is given. */
import { describe, expect, it } from 'vitest'
import { JOBS } from '../../board/jobs'

const AGENT_TOOLS = ['calculator', 'get_datetime', 'search_memory', 'web_search', 'read_url']
const SENDS_TEXT_OUT = ['web_search', 'read_url']

describe('ready-made jobs', () => {
  it.each(JOBS)('$title says what to do and what to leave for the others', (job) => {
    expect(job.instructions.split(/(?<=\.)\s+/).length).toBeGreaterThanOrEqual(3)
    // Said last on every turn, so it has to stay short.
    expect(job.instructions.length).toBeLessThanOrEqual(400)
  })

  it.each(JOBS)('$title does not deny tools the user may give it', (job) => {
    expect(job.instructions).not.toMatch(/you cannot (browse|run|search|calculate)/i)
  })

  it.each(JOBS)('$title suggests only tools agents can be given, safely', (job) => {
    expect(AGENT_TOOLS).toEqual(expect.arrayContaining([...job.suggestedTools]))
    // Private memory beside a web tool would let a web page steer data out.
    if (job.suggestedTools.includes('search_memory')) {
      expect(job.suggestedTools.filter((tool) => SENDS_TEXT_OUT.includes(tool))).toEqual([])
    }
  })
})
