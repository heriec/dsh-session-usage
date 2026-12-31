import { build } from 'esbuild'
import manifest from '../package.json' with { type: 'json' }

const common = { bundle: true, outdir: 'dist', logLevel: 'info' }
await Promise.all([
  build({
    ...common,
    entryPoints: { index: 'src/host/index.js' },
    platform: 'node',
    format: 'esm',
    target: 'node22',
  }),
  build({
    ...common,
    entryPoints: { client: 'src/client/index.tsx' },
    platform: 'browser',
    // Resolve React inside DSH's lazy module factory, never against window.require.
    format: 'iife',
    globalName: 'sessionUsage',
    external: ['react'],
    jsx: 'transform',
    banner: {
      js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(manifest.name)}, factory(require) {`,
    },
    footer: { js: 'return sessionUsage; } });' },
    target: 'es2022',
    loader: { '.css': 'text' },
  }),
])
