export interface UsageRow {
  provider: string
  model: string
  input: number
  output: number
  total: number
}

export function routeKey({ provider, model }: UsageRow): string {
  return JSON.stringify([provider, model])
}

export interface UsageState {
  /** Events with `seq < cut` belong to the parent session and are ignored. */
  cut: number
  rows: UsageRow[]
  /** Sticky flag: some event in this session carried unusable usage data. */
  missing: boolean
}

/**
 * Token counts as they arrive in an event. Values are validated by
 * `definition.apply`, so they are typed as unknown rather than trusted numbers.
 */
export interface UsageTokens {
  inputTokens?: unknown
  outputTokens?: unknown
  cacheReadTokens?: unknown
  cacheWriteTokens?: unknown
  totalTokens?: unknown
}

export interface UsageEventData {
  usage?: UsageTokens | null
  message?: {
    source?: {
      provider?: unknown
      model?: unknown
    } | null
  } | null
}

export interface UsageEvent {
  type: string
  seq: number
  data?: UsageEventData | null
}

export interface UsageDefinition {
  key: string
  init(context: unknown, cut: number): UsageState
  apply(state: UsageState, event: UsageEvent): UsageState
}

export interface UsageSummary {
  main: number | null
  children: number | null
  total: number | null
  incomplete: boolean
  rows: UsageRow[]
}
