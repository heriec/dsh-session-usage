import type { ComponentType, PropsWithChildren } from 'react'
import type { UsageSummary } from '../shared/usage.ts'
import type { channel, UsageResponse } from '../shared/protocol.ts'
import type { dict } from './locale.ts'

export type Messages = typeof dict.en
export type UsageView = UsageSummary & { failed?: boolean }
export type DockProps = {
  sessionId: string
  useDocumentPortal: () => ComponentType<PropsWithChildren>
}

export interface UsageRpc {
  call(
    path: typeof channel,
    method: 'read',
    request: { sessionId: string; revision?: number },
    signal: AbortSignal,
  ): Promise<UsageResponse>
}

// Only the DSH client services consumed by this plugin. DSH owns their runtime.
export interface ClientContext {
  connection: { isLoopback: boolean; rpc: UsageRpc }
  locale: {
    subscribe(listener: () => void): () => void
    getSnapshot(): { active: string }
  }
  slots: {
    inject(name: string, setup: () => () => void): () => void
    register(
      options: { name: string; id: string; order: number; priority: number },
      component: ComponentType<DockProps>,
    ): () => void
  }
}
