# Architecture

## Layout

| Path | Responsibility |
| --- | --- |
| `src/host/` | Registers the session projection, discovers the subagent tree, aggregates usage by provider and model, and handles owner-only read requests. |
| `src/client/` | `index.tsx` registers the dock entry and isolates sessions; `watch.ts` subscribes to aggregates; `UsageMeter.tsx` and `UsagePanel.tsx` render the reading and breakdown; `useStatDialog.ts` owns dialog behaviour. |
| `src/shared/` | Shared usage types, route key and RPC channel name. No React or host dependencies. |
| `tests/` | Unit, integration and loader-boundary tests. |
| `scripts/` | esbuild script producing the host ESM and browser plugin bundles. |
| `dist/` | Built `index.js` and `client.js`, committed so DSH can install directly from GitHub. |

DSH reads the plugin manifest, icon and `locale/` metadata from the repository root. `package.json` points runtime exports at `dist/`. The client chooses UI text from the active DSH locale.

The browser build compiles TSX to classic `React.createElement` calls and resolves `react` inside DSH's lazy module factory; no second copy of React is bundled. The client declares only the DSH services it uses in `src/client/types.ts`; components do not call RPC directly.

## Data flow

1. `src/host/index.js` registers the `dsh-session-usage-v2` session projection from `src/host/usage.ts`.
2. The projection folds each `assistant/message` event after the session's inheritance boundary into a per-route table. Input is uncached input plus cache reads and writes; output is recorded as reported, with reasoning already included. Rows are keyed by a collision-safe `(provider, model)` pair.
3. On a read, the host lists descendant subagents recursively, loads the cached session state for each local child, deduplicates by session id and rolls the rows up into main/subagent subtotals and one table.
4. `src/client/watch.ts` polls the local RPC endpoint for changes and keeps the last good snapshot across transient failures.
5. `UsagePanel.tsx` shows the provider only when a model name occurs in multiple routes. Missing or inconsistent data marks the snapshot incomplete; the interface shows an asterisk and a note.

## Verification

`pnpm check` runs `tsc --noEmit`, builds both entry points, runs the tests and checks generated JavaScript syntax. `npm pack --dry-run` verifies the published file list. `git diff --exit-code -- dist` verifies the committed bundles match the source. When testing locally, reload the plugin and confirm that the composer dock has one active usage entry and that disabling the plugin restores the native pill.
