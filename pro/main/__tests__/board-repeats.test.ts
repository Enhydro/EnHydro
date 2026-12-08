/** Posts that copy the board back, taken from replies small local models gave on a live run. */
import { describe, expect, it } from 'vitest'
import { echoesPost, tidyPost } from '../board/board-repeats'

const FIRST =
  "Plan to back up a photo's photo on the board to make it easy to send back it to their relatives"

describe('echoesPost', () => {
  it.each([`"${FIRST}"`, `${FIRST} as soon as possible.`, `Sure. ${FIRST.toUpperCase()}`])(
    'catches the near-copy "%s"',
    (reply) => {
      expect(echoesPost(reply, [FIRST])).toBe(true)
    }
  )

  it('lets a post that adds something new through, even on the same subject', () => {
    const reply =
      'Keep a second copy of the photos on a drive stored at a relative’s house, and check it yearly.'
    expect(echoesPost(reply, [FIRST])).toBe(false)
  })

  it('lets a post that quotes one point and then moves on through', () => {
    const reply = `You said "back up a photo's photo". I disagree: start by choosing which photos matter, then pick two places to keep them, and test that you can open both of them each spring.`
    expect(echoesPost(reply, [FIRST])).toBe(false)
  })

  it('leaves short agreement alone; an exact repeat is the run loop’s to stop', () => {
    expect(echoesPost('I agree with that.', ['I agree with that.'])).toBe(false)
  })
})

describe('tidyPost', () => {
  it('drops the board’s own notes about posts it left out', () => {
    expect(tidyPost('(1 later posts left out)\n\nCheck the copies.')).toBe('Check the copies.')
    expect(tidyPost('(3 earlier posts left out)\nCheck the copies.')).toBe('Check the copies.')
  })

  it('takes off the quote marks copied from the thread', () => {
    expect(tidyPost('"Check the copies."')).toBe('Check the copies.')
    expect(tidyPost('"Check the copies.')).toBe('Check the copies.')
    expect(tidyPost('"Yes" is what I would say.')).toBe('"Yes" is what I would say.')
  })

  it('says each sentence of a looping reply once', () => {
    const loop = 'Plan to send a photo back. Plan to send a photo back. Plan to send a photo back.'
    expect(tidyPost(loop)).toBe('Plan to send a photo back.')
  })

  it('takes off only the speaker’s own name label', () => {
    expect(tidyPost('Planner: Check the copies.', 'Planner')).toBe('Check the copies.')
    expect(tidyPost('planner:\nCheck the copies.', 'Planner')).toBe('Check the copies.')
    expect(tidyPost('Planner wrote: Check the copies.', 'Planner')).toBe('Check the copies.')
    expect(tidyPost('Reviewer: check the copies.', 'Planner')).toBe('Reviewer: check the copies.')
  })

  it('keeps lines and code as they were written', () => {
    const list = 'Two steps:\n- Copy the photos.\n- Check the copy.\nMEMORY: Keep two copies.'
    expect(tidyPost(list)).toBe(list)
    const code = '```\nrun the copy now. run the copy now.\n```'
    expect(tidyPost(code)).toBe(code)
  })
})
