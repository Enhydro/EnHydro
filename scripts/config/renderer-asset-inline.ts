// The renderer's Content-Security-Policy has no font-src, so a font inlined as a data: URL would be
// blocked. Used as the renderer's `build.assetsInlineLimit`: `false` keeps a font as a file, and
// `undefined` leaves every other asset to Vite's size rule.

const FONT_FILE = /\.(?:woff2?|ttf)$/i

export function keepFontsAsFiles(filePath: string): false | undefined {
  return FONT_FILE.test(filePath) ? false : undefined
}
