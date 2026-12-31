import { routeKey } from '../shared/usage.ts'
import type {
  UsageRow,
  UsageState,
  UsageTokens,
  UsageDefinition,
  UsageSummary,
} from '../shared/usage.ts'

/**
 * Usage accounting for DSH sessions and their subagent descendants.
 *
 * Counts follow DSH semantics: `inputTokens` is uncached input, cache reads and
 * writes are charged as input, and reasoning is already part of output. Only
 * `assistant/message` events at or after a session's fork cut contribute.
 */

/** Token counts must be non-negative safe integers. */
function valid(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

/** Merge only identical provider/model pairs. */
function add(rows: Map<string, UsageRow>, row: UsageRow): void {
  const key = routeKey(row)
  const prev = rows.get(key)
  rows.set(
    key,
    prev
      ? {
          ...row,
          input: prev.input + row.input,
          output: prev.output + row.output,
          total: prev.total + row.total,
        }
      : row,
  )
}

function markMissing(state: UsageState): UsageState {
  return state.missing ? state : { ...state, missing: true }
}

export const definition: UsageDefinition = {
  // Old per-model snapshots cannot be split; rebuild from original events.
  key: 'dsh-session-usage-v2',

  init: (_context, cut) => ({ cut, rows: [], missing: false }),

  apply(state, event) {
    // A fork replays its parent's history; events before its cut are the parent's.
    if (event.seq < state.cut || event.type !== 'assistant/message') return state

    const usage: UsageTokens = event.data?.usage ?? {}
    const {
      inputTokens: i,
      outputTokens: o,
      cacheReadTokens: r = 0,
      cacheWriteTokens: w = 0,
      totalTokens: t,
    } = usage

    if (!valid(i) || !valid(o) || !valid(r) || !valid(w)) return markMissing(state)

    // DSH input is uncached; reasoning is already represented in output.
    const input = i + r + w
    const total = t ?? input + o
    if (!valid(input) || !valid(total) || total !== input + o) return markMissing(state)

    const source = event.data?.message?.source
    const model = typeof source?.model === 'string' ? source.model.trim() : ''
    const provider = typeof source?.provider === 'string' ? source.provider.trim() : ''
    const rows = new Map(state.rows.map(row => [routeKey(row), row] as const))
    add(rows, { provider, model, input, output: o, total })
    return { ...state, rows: [...rows.values()] }
  },
}

/**
 * Roll up the states of one session tree.
 *
 * `main` is the root session's usage, `children` is every other session's
 * usage, and `total` is their sum (null when no usage row exists). `incomplete`
 * starts from the caller's flag and becomes true when any state is missing.
 * Rows merge by provider/model across sessions and sort by total, descending.
 */
export function aggregate(
  root: string,
  states: ReadonlyMap<string, UsageState | undefined>,
  incomplete: boolean,
): UsageSummary {
  const rows = new Map<string, UsageRow>()
  let main: number | null = null
  // A lone, complete root session has no children to account for; once the
  // tree is known to be partial, or another member exists, children is only
  // reported when it actually has usage.
  let children: number | null = states.size === 1 && !incomplete ? 0 : null
  let isIncomplete = incomplete

  for (const [id, state] of states) {
    if (!state || state.missing) isIncomplete = true
    for (const row of state?.rows ?? []) {
      add(rows, row)
      if (id === root) main = (main ?? 0) + row.total
      else children = (children ?? 0) + row.total
    }
  }

  const total = rows.size ? (main ?? 0) + (children ?? 0) : null
  return {
    main,
    children,
    total,
    incomplete: isIncomplete,
    rows: [...rows.values()].sort((a, b) => b.total - a.total),
  }
}
