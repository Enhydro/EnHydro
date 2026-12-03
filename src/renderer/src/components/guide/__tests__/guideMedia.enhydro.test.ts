import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { GUIDE_MEDIA } from '../guideMedia'

describe('guideMedia EnHydro assets', () => {
  it('provides dark and light screenshots for every guide topic and backs them with local files', () => {
    const guideDir = path.resolve(__dirname, '../../../assets/guide')
    const entries = Object.entries(GUIDE_MEDIA)
    expect(entries.length).toBeGreaterThanOrEqual(25)

    for (const [topic, media] of entries) {
      expect(media.kind, `${topic} should use a still image`).toBe('still')
      if (media.kind === 'still') {
        expect(media.dark, `${topic} dark asset missing`).toBeTruthy()
        expect(media.light, `${topic} light asset missing`).toBeTruthy()
      }
    }

    for (const required of [
      'notifications-dark.webp',
      'notifications-light.webp',
      'scribe-dark.webp',
      'scribe-light.webp',
      'notes-dark.webp',
      'notes-light.webp',
      'devices-dark.webp',
      'devices-light.webp'
    ]) {
      expect(fs.existsSync(path.join(guideDir, required)), `${required} should exist`).toBe(true)
    }
  })
})
