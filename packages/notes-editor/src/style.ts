// The Page view's look, from the Off Grid tokens (--og-*), and its Phosphor-style icons. Injected
// once per document.

const CSS = `
.npage { position: relative; height: 100%; overflow: auto; color: var(--og-text); }
.npage[hidden] { display: none; }
.npg-in { max-width: 760px; margin: 0 auto; padding: var(--og-space-xxl) calc(var(--og-space-xxl) * 2) 40vh; }
.npg-doc { outline: none; font-size: 15px; line-height: 1.65; caret-color: var(--og-primary); }
.npg-doc > * + * { margin-top: 0.35em; }
.npg-doc h1, .npg-doc h2, .npg-doc h3, .npg-doc h4 { font-weight: 500; letter-spacing: -0.01em; line-height: 1.25; margin-top: 1.1em; }
.npg-doc h1 { font-size: 1.9em; } .npg-doc h2 { font-size: 1.45em; } .npg-doc h3 { font-size: 1.2em; } .npg-doc h4 { font-size: 1.05em; }
.npg-doc p.is-empty::before, .npg-doc h1.is-empty::before, .npg-doc h2.is-empty::before, .npg-doc h3.is-empty::before {
  content: attr(data-placeholder); float: left; height: 0; pointer-events: none; color: var(--og-text-muted); }
.npg-doc a { color: var(--og-primary); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--og-primary) 40%, transparent); text-underline-offset: 2px; cursor: pointer; }
.npg-doc code { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.88em; padding: 0 var(--og-space-xs); border-radius: 5px; background: var(--og-surface-light); }
.npg-doc pre { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 13px; line-height: 1.55; padding: var(--og-space-md) var(--og-space-md); border-radius: 9px; background: var(--og-surface); border: 1px solid var(--og-border); overflow-x: auto; white-space: pre; }
.npg-doc pre code { padding: 0; background: none; font-size: inherit; }
.npg-doc blockquote { border-left: 2px solid var(--og-border-light); padding-left: 14px; color: var(--og-text-secondary); }
.npg-doc ul, .npg-doc ol { padding-left: 1.5em; } .npg-doc ul { list-style: disc; } .npg-doc ol { list-style: decimal; }
.npg-doc li > p { margin: 0; }
.npg-doc ul[data-type="taskList"] { list-style: none; padding-left: 0.2em; }
.npg-doc ul[data-type="taskList"] li { display: flex; gap: 8px; align-items: flex-start; }
.npg-doc ul[data-type="taskList"] li > label { margin-top: 0.3em; user-select: none; }
.npg-doc ul[data-type="taskList"] li > div { flex: 1; min-width: 0; }
.npg-doc ul[data-type="taskList"] li[data-checked="true"] > div { color: var(--og-text-muted); text-decoration: line-through; }
/* Drawn from the tokens, not the OS: a native box is a white square on the dark page. */
.npg-doc input[type="checkbox"] { appearance: none; -webkit-appearance: none; margin: 0; width: 15px; height: 15px; border: 1.5px solid var(--og-text-muted); border-radius: 4px; background: transparent; cursor: pointer; display: inline-grid; place-content: center; transition: background-color 120ms ease-out, border-color 120ms ease-out; }
.npg-doc input[type="checkbox"]::after { content: ""; width: 8px; height: 4px; margin-top: -2px; border-left: 2px solid var(--og-background, #fff); border-bottom: 2px solid var(--og-background, #fff); transform: rotate(-45deg) scale(0); transition: transform 120ms ease-out; }
.npg-doc input[type="checkbox"]:checked { background: var(--og-primary); border-color: var(--og-primary); }
.npg-doc input[type="checkbox"]:checked::after { transform: rotate(-45deg) scale(1); }
/* The one accent: selected text shows emerald, not the OS blue. */
.npg-doc ::selection { background: color-mix(in srgb, var(--og-primary) 28%, transparent); }
.npg-doc hr { border: none; border-top: 1px solid var(--og-border); margin: var(--og-space-lg) 0; }
.npg-doc table { border-collapse: collapse; width: 100%; margin: var(--og-space-sm) 0; font-size: 14px; }
.npg-doc th, .npg-doc td { border: 1px solid var(--og-border); padding: calc(var(--og-space-xs) * 1.5) calc(var(--og-space-sm) * 1.25); vertical-align: top; min-width: 60px; }
.npg-doc th { font-weight: 500; background: var(--og-surface); text-align: left; }
.npg-doc .selectedCell { background: color-mix(in srgb, var(--og-primary) 12%, transparent); }
.npg-doc .ProseMirror-selectednode { outline: 2px solid color-mix(in srgb, var(--og-primary) 55%, transparent); outline-offset: 2px; border-radius: 6px; }
.npg-doc .ProseMirror-gapcursor:after { border-top-color: var(--og-text); }
/* ProseMirror's caret helper after an inline atom (a [[link]] ending a line) stays inline; the base CSS makes every img a block, which added an empty line. */
.npg-doc img.ProseMirror-separator { display: inline !important; border: none !important; margin: 0 !important; }
.npg-wl { color: var(--og-primary); cursor: pointer; border-radius: 4px; }
.npg-wl:hover { background: color-mix(in srgb, var(--og-primary) 12%, transparent); }
.npg-tag { color: var(--og-primary); background: color-mix(in srgb, var(--og-primary) 10%, transparent); padding: 0 6px; border-radius: 999px; font-size: 0.9em; }
.npg-bref { color: var(--og-text-muted); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.78em; margin-left: 4px; }
.npg-fn { color: var(--og-primary); font-size: 0.75em; vertical-align: super; }
.npg-fn::before { content: '['; } .npg-fn::after { content: ']'; }
.npg-math { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.9em; color: var(--og-text-secondary); }
.npg-embed { display: inline-block; max-width: 100%; vertical-align: top; }
.npg-embed-media { display: block; }
.npg-embed img, .npg-embed video, .npg-media img, .npg-media video { display: block; max-width: 100%; max-height: 70vh; border-radius: 9px; }
.npg-chip { display: inline-flex; gap: 6px; align-items: center; padding: calc(var(--og-space-xs) / 2) calc(var(--og-space-sm) * 1.25); border-radius: 999px; border: 1px solid var(--og-border); background: var(--og-surface); color: var(--og-text-secondary); cursor: pointer; font-size: 0.92em; }
.npg-chip:hover { border-color: var(--og-border-light); color: var(--og-text); }
.npg-media { display: inline-block; max-width: 100%; margin: var(--og-space-xs) 0; }
.npg-card { display: inline-flex; gap: 10px; align-items: center; padding: calc(var(--og-space-sm) * 1.25) var(--og-space-md); border-radius: 9px; border: 1px solid var(--og-border); background: var(--og-surface); color: var(--og-text-secondary); font-size: 13px; }
.npg-card b { font-weight: 500; color: var(--og-text); }
.npg-card span { color: var(--og-text-muted); }
.npg-card.bad { border-color: color-mix(in srgb, var(--og-error) 50%, transparent); }
.npg-card button, .npg-fm button, .npg-raw button { font: inherit; font-size: 12px; padding: calc(var(--og-space-xs) / 2) calc(var(--og-space-sm) * 1.25); height: 24px; border-radius: 999px; border: 1px solid var(--og-border-light); color: var(--og-text-secondary); background: transparent; cursor: pointer; }
.npg-card button:hover, .npg-fm button:hover, .npg-raw button:hover { border-color: var(--og-primary); color: var(--og-primary); }
.npg-fm, .npg-raw { border: 1px solid var(--og-border); border-radius: 8px; background: color-mix(in srgb, var(--og-surface) 60%, transparent); padding: var(--og-space-sm) var(--og-space-md); margin: var(--og-space-xs) 0 var(--og-space-md); }
.npg-fm-h, .npg-raw-h { display: flex; align-items: center; gap: 8px; font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-fm-h em { font-style: normal; } .npg-sp { flex: 1; }
.npg-fm button.npg-fold, .npg-co-h .npg-fold { border: none; padding: 0 4px; height: 20px; transition: transform 160ms var(--og-ease-out, ease-out); }
.npg-fold.on { transform: rotate(90deg); }
.npg-fm dl { display: grid; grid-template-columns: minmax(90px, max-content) 1fr; gap: 4px 16px; margin: var(--og-space-sm) 0 calc(var(--og-space-xs) / 2); font-size: 13px; }
.npg-fm dt { color: var(--og-text-muted); } .npg-fm dd { margin: 0; color: var(--og-text); overflow-wrap: anywhere; }
.npg-pill { display: inline-block; padding: 0 8px; border-radius: 999px; background: var(--og-surface-light); font-size: 12px; }
.npg-fm pre, .npg-raw pre { margin: calc(var(--og-space-xs) * 1.5) 0 0; padding: 0; border: none; background: none; font-size: 12.5px; white-space: pre-wrap; color: var(--og-text-secondary); }
.npg-fm textarea, .npg-raw textarea { display: block; width: 100%; margin-top: 8px; resize: vertical; font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 12.5px; line-height: 1.5; color: var(--og-text); background: var(--og-background); border: 1px solid var(--og-border); border-radius: 9px; padding: var(--og-space-sm) calc(var(--og-space-sm) * 1.25); outline: none; }
.npg-fm textarea:focus, .npg-raw textarea:focus { border-color: var(--og-primary); }
.npg-co { border: 1px solid var(--og-border); border-left: 2px solid var(--og-primary); border-radius: 9px; padding: var(--og-space-sm) var(--og-space-md); background: color-mix(in srgb, var(--og-surface) 60%, transparent); }
.npg-co-h { display: flex; align-items: center; gap: 8px; }
.npg-co-type { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-primary); }
.npg-co-title { flex: 1; font: inherit; font-weight: 500; background: none; border: none; outline: none; color: var(--og-text); padding: 0; }
.npg-co-body > :first-child { margin-top: 2px; }
.npg-issue { text-decoration: underline dotted var(--ogs-underline, 1.5px) var(--og-text-muted); text-underline-offset: var(--ogs-underline-offset, 3px); cursor: pointer; }
.npg-issue[data-cat="spelling"], .npg-issue[data-cat="grammar"], .npg-issue[data-cat="punctuation"] { text-decoration-style: solid; }
.npg-issue:hover { text-decoration-color: var(--og-text-secondary); }
/* Drawn as a background so it reaches 2px past each side without moving the text. */
.npg-issue[data-short] { text-decoration: none; padding: 0 2px; margin: 0 -2px; background: linear-gradient(var(--og-text-secondary), var(--og-text-secondary)) 0 calc(100% - 2px) / 100% var(--ogs-underline, 1.5px) no-repeat; }
.npg-h { position: absolute; display: flex; gap: 2px; z-index: 5; transition: top 120ms var(--og-ease-out, ease-out); }
.npg-h[hidden] { display: none; }
.npg-h button { width: 24px; height: 24px; display: grid; place-items: center; border: none; border-radius: 6px; background: transparent; color: var(--og-text-muted); cursor: pointer; }
.npg-h button:hover { background: var(--og-surface-light); color: var(--og-text); }
.npg-grip { cursor: grab; } .npg-grip:active { cursor: grabbing; }
.npg-pop { position: absolute; z-index: 20; border: 1px solid var(--og-border); border-radius: 8px; background: var(--og-background); padding: var(--og-space-xs); font-size: 13px; animation: npg-in 160ms var(--og-ease-out, ease-out); }
.npg-pop[hidden] { display: none; }
@keyframes npg-in { from { opacity: 0; transform: scale(0.96); } }
@media (prefers-reduced-motion: reduce) { .npg-pop, .npg-h, .npg-fold { animation: none; transition: none; } }
.npg-bub, .npg-tbl, .npg-lnk { display: flex; align-items: center; gap: 2px; }
.npg-pop button { font: inherit; height: 28px; min-width: 28px; padding: 0 8px; border: none; border-radius: 7px; background: transparent; color: var(--og-text-secondary); cursor: pointer; white-space: nowrap; }
.npg-pop button:hover, .npg-pop button.on { background: var(--og-surface-light); color: var(--og-text); }
.npg-pop button.bad { color: var(--og-error); }
.npg-bub i { width: 1px; height: 18px; background: var(--og-border); margin: 0 3px; }
.npg-menu, .npg-cmp, .npg-fix { flex-direction: column; width: 280px; max-height: 340px; overflow-y: auto; }
.npg-menu button, .npg-cmp button { display: flex; width: 100%; height: auto; padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm); gap: 10px; align-items: center; text-align: left; }
.npg-menu .ic { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border: 1px solid var(--og-border); border-radius: 8px; font-size: 12px; color: var(--og-text-secondary); background: var(--og-surface); }
.npg-menu b { display: block; font-weight: 400; color: var(--og-text); }
.npg-menu em { display: block; font-style: normal; font-size: 11.5px; color: var(--og-text-muted); }
.npg-mh { padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm) var(--og-space-xs); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-lnk input { width: 300px; height: 28px; font: inherit; color: var(--og-text); background: var(--og-surface); border: 1px solid var(--og-border); border-radius: 7px; padding: 0 8px; outline: none; }
.npg-lnk input:focus { border-color: var(--og-primary); }
.npg-lnk.npg-pick { flex-direction: column; align-items: stretch; width: 320px; gap: 0; }
.npg-pick input { width: 100%; }
.npg-pick [role="listbox"] { display: flex; flex-direction: column; max-height: 280px; overflow-y: auto; margin-top: var(--og-space-xs); }
.npg-pick [role="listbox"]:empty { display: none; }
.npg-pick [role="option"], .npg-cmp [role="option"] { display: flex; width: 100%; height: auto; padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm); gap: var(--og-space-sm); align-items: center; text-align: left; }
.npg-oi { flex: none; display: grid; place-items: center; color: var(--og-text-muted); }
.npg-oi svg { width: 16px; height: 16px; }
.npg-ot { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.npg-pick .npg-rm { align-self: flex-start; margin-top: var(--og-space-xs); color: var(--og-text-muted); }
.npg-toc { margin: var(--og-space-sm) 0 var(--og-space-md); padding: var(--og-space-xs) 0 var(--og-space-xs) var(--og-space-sm); border-left: 1px solid var(--og-border); }
.npg-toc-h { padding: 0 var(--og-space-sm) var(--og-space-xs); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: var(--og-type-label-size); text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-toc button { display: block; width: fit-content; max-width: 100%; font: inherit; font-size: var(--og-type-body-size); line-height: 1.5; text-align: left; color: var(--og-text-secondary); background: transparent; border: none; border-radius: var(--og-space-xs); padding-top: calc(var(--og-space-xs) / 2); padding-bottom: calc(var(--og-space-xs) / 2); padding-right: var(--og-space-sm); cursor: pointer; transition: color var(--og-dur, 160ms) var(--og-ease-out, ease-out), background-color var(--og-dur, 160ms) var(--og-ease-out, ease-out); }
.npg-toc button[data-depth="0"] { padding-left: var(--og-space-sm); }
.npg-toc button[data-depth="1"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md)); }
.npg-toc button[data-depth="2"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 2); }
.npg-toc button[data-depth="3"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 3); }
.npg-toc button[data-depth="4"], .npg-toc button[data-depth="5"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 4); }
.npg-toc button:hover { color: var(--og-text); background: var(--og-surface-light); }
.npg-toc p { margin: 0; padding: 0 var(--og-space-sm); font-size: var(--og-type-body-size); color: var(--og-text-muted); }
.npg-url { max-width: 280px; padding: 0 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--og-text-muted); }
.npg-fix { padding: var(--og-space-sm); width: 300px; }
.npg-fix p { margin: 0 4px 6px; color: var(--og-text-secondary); line-height: 1.45; }
.npg-fix div { display: flex; flex-wrap: wrap; gap: 4px; }
.npg-fix button { border: 1px solid var(--og-border); }
.npg-fix button:hover { border-color: var(--og-primary); color: var(--og-primary); }
.npg-fix .npg-fix-more { margin-top: 6px; }
.npg-fix .npg-fix-more button { border-color: transparent; color: var(--og-text-muted); }
`

/** `nonce`: for a host whose CSP admits a <style> only with the page nonce (the desktop renderer). */
export function injectStyle(nonce?: string): void {
  if (document.getElementById('npg-style')) return
  const style = document.createElement('style')
  style.id = 'npg-style'
  if (nonce) style.nonce = nonce
  style.textContent = CSS
  document.head.appendChild(style)
}

const svg = (d: string, s = 16): string =>
  `<svg width="${s}" height="${s}" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`

export const ICON = {
  grip: svg(
    '<circle cx="96" cy="64" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="64" r="10" fill="currentColor" stroke="none"/><circle cx="96" cy="128" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="128" r="10" fill="currentColor" stroke="none"/><circle cx="96" cy="192" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="192" r="10" fill="currentColor" stroke="none"/>'
  ),
  plus: svg('<path d="M40 128h176M128 40v176"/>'),
  image: svg(
    '<rect x="32" y="48" width="192" height="160" rx="8"/><circle cx="100" cy="100" r="14"/><path d="M32 172l50-50a8 8 0 0 1 11 0l45 45 21-21a8 8 0 0 1 11 0l54 54"/>'
  ),
  link: svg(
    '<path d="M136 72l14-14a40 40 0 0 1 56 56l-30 30a40 40 0 0 1-56 0"/><path d="M120 184l-14 14a40 40 0 0 1-56-56l30-30a40 40 0 0 1 56 0"/>'
  ),
  file: svg(
    '<path d="M200 224H56a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h96l56 56v128a8 8 0 0 1-8 8Z"/><path d="M152 32v56h56"/>',
    18
  ),
  web: svg(
    '<circle cx="128" cy="128" r="96"/><path d="M32 128h192M128 32c-24 26-36 58-36 96s12 70 36 96c24-26 36-58 36-96s-12-70-36-96Z"/>',
    18
  )
}
