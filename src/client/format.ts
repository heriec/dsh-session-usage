import type { UsageRow } from '../shared/usage.ts'

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
})
export const number = (n: number | null | undefined) => (n == null ? '—' : compact.format(n))
export const pct = (n: number) => (n > 0 && n < 0.001 ? '<0.1%' : `${+(100 * n).toFixed(1)}%`)

// The host emits one row per provider/model pair, not one row per agent.
export function ambiguousModels(rows: readonly UsageRow[]): Set<string> {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const { model } of rows) {
    if (seen.has(model)) repeated.add(model)
    seen.add(model)
  }
  return repeated
}
