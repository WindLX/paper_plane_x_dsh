/**
 * tsdown build for the Paper Plane X DSH plugin. Replicates the DSH client
 * bundle contract (see packages/client/tsdown.client.ts in the harness): the
 * node half is an ordinary ESM library, the browser half is a CJS factory
 * bundle handed to `window.__ModuleLoader__.load({ id, factory })`. Platform
 * modules (react, cordis, dsh-client-ui-*) stay external because the web shell
 * shares them through its frozen module table; everything else is inlined.
 */
import { defineConfig } from 'tsdown'

const ID = 'paper-plane-x-dsh'

/** The specifiers the web shell shares into the module table (must match the harness `PLATFORM_MODULES`). */
const PLATFORM_MODULES: readonly string[] = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-web-react',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-attachment',
  '@deepseek-ai/dsh-client-schema-form',
]

/** External specifiers the loader module table can answer at runtime. */
const CLIENT_EXTERNALS: readonly string[] = [...PLATFORM_MODULES, '@deepseek-ai/dsh-client-runtime/client']

export default defineConfig([
  {
    // Node half: empty apply so the row appears in the host Loader.
    name: ID,
    entry: ['src/index.ts'],
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'es2024',
    fixedExtension: false,
    dts: false,
    clean: false,
  },
  {
    // Browser half: closure-factory bundle registered with window.__ModuleLoader__.
    name: `${ID}/client`,
    entry: { client: 'src/client/index.ts' },
    outDir: 'lib',
    format: 'cjs',
    platform: 'browser',
    dts: false,
    sourcemap: true,
    clean: false,
    deps: {
      // Platform modules stay external (the shell module table answers them at
      // runtime); everything else is bundled inline.
      neverBundle: [...CLIENT_EXTERNALS],
      alwaysBundle: (id: string) => !CLIENT_EXTERNALS.includes(id),
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'production'),
      'import.meta.env.MODE': JSON.stringify(process.env.NODE_ENV ?? 'production'),
      'import.meta.env': JSON.stringify({ MODE: process.env.NODE_ENV ?? 'production' }),
    },
    outputOptions: {
      entryFileNames: 'client.js',
      banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(ID)}, factory: (require) => {`,
      footer: 'return module.exports; } });',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
    },
  },
])
