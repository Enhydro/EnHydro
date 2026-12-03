// The phone's editor page: src/webview/host.ts and everything it uses (TipTap, marked,
// @offgrid/notes) bundled into one self-contained HTML string, so the app ships no web toolchain.
// Written to dist/webview-html.js (+ .d.ts) for `@offgrid/notes-editor/webview-html`.
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// The page on a phone: the brand's reading face (Geist, from the app's --og-font-sans token, else
// the same stack @offgrid/design ships) at reading size, the note edge to edge inside the safe
// area, no tap flash. Hover-only block handles do nothing on a touch screen: `/` and the app's
// formatting bar add and change blocks there.
const PHONE_CSS = `
html, body { margin: 0; padding: 0; background: var(--og-background); color: var(--og-text); }
body {
  font: 17px/1.55 var(--og-font-sans, 'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif);
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
  padding: 8px max(16px, env(safe-area-inset-right)) 120px max(16px, env(safe-area-inset-left));
}
#root { min-height: 100vh; }
/* The desktop renderer resets browser margins app-wide (Tailwind's preflight); the page's own CSS
   spaces blocks on top of that, so the WebView needs the same reset. */
*, ::before, ::after { box-sizing: border-box; }
blockquote, dl, dd, h1, h2, h3, h4, h5, h6, hr, figure, p, pre { margin: 0; }
/* The desktop's page is a pane that scrolls itself; on a phone the page scrolls, so the editor grows
   with its text. Clipped to its own height it hid the / menu, which opens below the last line. */
#root .npage { height: auto; overflow: visible; }
/* The desktop's side gutter holds the hover handles; a phone has none, so the text gets the width. */
.npage .npg-in { padding: 8px 0 0; max-width: none; }
@media (hover: none) { .npg-h { display: none !important; } }
`

const result = await build({
  entryPoints: [join(root, 'src/webview/host.ts')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['safari15', 'chrome100'],
  minify: true,
  legalComments: 'none',
  write: false
})
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html =
  '<!doctype html><html><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">' +
  `<style>${PHONE_CSS}</style></head><body><div id="root"></div><script>${js}</script></body></html>`

mkdirSync(join(root, 'dist'), { recursive: true })
writeFileSync(
  join(root, 'dist/webview-html.js'),
  `export const notesEditorHtml = ${JSON.stringify(html)};\n`
)
writeFileSync(
  join(root, 'dist/webview-html.d.ts'),
  "/** The Notes editor as one self-contained HTML page, for the phone's WebView. */\nexport declare const notesEditorHtml: string;\n"
)
console.log(`webview-html: ${(html.length / 1024).toFixed(0)} KB`)
