import path from 'node:path';
import { defineConfig } from 'tsup';

const shim = path.resolve(process.cwd(), 'src/documents/langchain-shim.ts');

export default defineConfig({
  entry: ['src/index.ts', 'src/documents/index.ts', 'src/records/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  // The splitter is bundled, so hosts need no LangChain dependency at runtime (Metro resolves no
  // `exports` maps, and Electron packages one file). Its @langchain/core imports resolve to a shim.
  noExternal: ['@langchain/textsplitters'],
  esbuildPlugins: [
    {
      name: 'langchain-core-shim',
      setup(build) {
        build.onResolve({ filter: /^@langchain\/core\// }, () => ({ path: shim }));
      },
    },
  ],
});
