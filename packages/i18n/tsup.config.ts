import { defineConfig } from 'tsup'

// The JSX runtimes import the app's React (`react/jsx-runtime`), never a bundled copy.
export default defineConfig({
  entry: ['src/index.ts', 'src/jsx-runtime.ts', 'src/jsx-dev-runtime.ts', 'src/collect.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  external: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'typescript']
})
