# Local operator-ui compatibility foundation (incomplete)

This isolated package is a from-scratch foundation, not a copy of the private library and not a parity substitute. It lives under `%LOCALAPPDATA%\Temp\opencode\operator-ui-recreation` and is intentionally not wired into the desktop repository.

## Current coverage

Implemented plain React wrappers and minimal baseline CSS for `operator/coss/{button,card,badge,label,input,textarea,skeleton,empty,progress}` and `ogad/skin.css`. Components favor native HTML semantics and accept native props. They intentionally do not recreate Base UI interactions, animation, accessibility refinements, visual tokens, or the production skin.

`required-subpaths.txt` is a broad text-match inventory from source; it includes false positives from comments/string literals, so treat it as a starting point rather than a definitive import graph. The private package is imported from dozens of additional subpaths (menus, dialogs, selects, command palette, editor, prompt input, alive provider, workflows, motion, etc.); those are not implemented. This package alone cannot build the app.

## Use

Install React in the consuming project as usual, then temporarily point its dependency at this directory using a local `file:` dependency and align the lockfile in a disposable checkout. Do not overwrite the repository lockfile or replace its pinned Git dependency in the working tree. The exports map is ready for Vite/package resolution once the local package is intentionally wired into an isolated checkout.

No npm dependencies were installed here. The JavaScript modules were checked with `node --check`; full renderer typecheck/build and runtime behavior are not verified.
