# Local operator-ui

A from-scratch implementation of the parts of `@offgrid/operator-ui` that this app imports. It
contains no code from the private library and does not claim visual or behavioural parity with it.

Components are plain ES modules with hand-written `.d.ts` files, built on Base UI, Radix, Motion,
CodeMirror, TanStack Virtual and pdf.js. Styles are in `src/ogad/skin.css`; component base styles
sit in the `components` cascade layer so a caller's utility classes override them.

- `npm run inventory` fails if the app imports something this package does not export.
- `npm test` runs the package's component tests.

## Not provided

- `VoiceCapture` has no built-in record control; the caller passes `primaryControl`.
- `PromptInputCommand` does not filter; the caller filters and chooses the highlighted value.
- Decorative effects are deliberately simple.
