import * as React from 'react'
import { messages } from './locale.ts'
import type { ClientContext, DockProps, UsageView } from './types.ts'
import { UsageMeter } from './UsageMeter.tsx'
import { watch } from './watch.ts'
import css from './usage.css'

export const inject = ['slots', 'locale', 'connection']

export function apply(ctx: ClientContext) {
  if (!ctx.connection.isLoopback) return
  const subscribe = (listener: () => void) => ctx.locale.subscribe(listener)
  const snapshot = () => messages(ctx.locale.getSnapshot().active)

  function SessionUsage({ sessionId, useDocumentPortal }: DockProps) {
    const Portal = useDocumentPortal()
    const t = React.useSyncExternalStore(subscribe, snapshot)
    const [value, setValue] = React.useState<UsageView>()
    React.useEffect(() => watch(ctx.connection.rpc, sessionId, setValue), [sessionId])
    return (
      <>
        <style>{css}</style>
        <UsageMeter t={t} value={value} Portal={Portal} />
      </>
    )
  }

  // Never carry an open dialog or the last good reading across sessions.
  function Dock(props: DockProps) {
    return <SessionUsage key={props.sessionId} {...props} />
  }

  const name = 'conversation.composer.dock'
  ctx.slots.inject(name, () =>
    ctx.slots.register({ name, id: 'usage', order: 1, priority: -10 }, Dock),
  )
}
