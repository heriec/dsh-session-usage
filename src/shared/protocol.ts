import type { UsageSummary } from './usage.ts'

export const channel = '/dsh-session-usage'

export type UsageResponse =
  | { ok: true; value: UsageSummary & { revision: number } }
  | { ok: false }
