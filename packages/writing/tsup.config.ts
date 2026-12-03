import { defineConfig } from 'tsup'

// Two entries share code: the dictionary data is its own chunk so the checker loads it lazily
// (`import()`), and a content script that never spell-checks never pays for it.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: true,
})
