// The renderer's Content-Security-Policy has no font-src, so a font Vite inlines as a data: URL is
// blocked. Fonts must stay files; everything else keeps Vite's own size rule.
import { describe, expect, it } from 'vitest'
import { keepFontsAsFiles } from '../../../scripts/config/renderer-asset-inline'

describe('keepFontsAsFiles', () => {
  it.each([
    'node_modules/katex/dist/fonts/KaTeX_Size3-Regular.woff2',
    'C:\\app\\fonts\\Inter.WOFF',
    '/fonts/mono.ttf'
  ])('never inlines the font %s', (filePath) => {
    expect(keepFontsAsFiles(filePath)).toBe(false)
  })

  it.each(['/icons/logo.svg', '/images/dot.png', '/fonts/readme.txt'])(
    'leaves %s to the default rule',
    (filePath) => {
      expect(keepFontsAsFiles(filePath)).toBeUndefined()
    }
  )
})
