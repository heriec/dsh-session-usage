import { channel } from '../shared/protocol.ts'
import type { UsageRpc, UsageView } from './types.ts'

const empty: UsageView = { main: null, children: null, total: null, incomplete: false, rows: [] }

export function watch(rpc: UsageRpc, sessionId: string, notify: (value: UsageView) => void) {
  let revision: number | undefined
  let last: UsageView = empty
  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController

  async function read() {
    request = new AbortController()
    const { signal } = request
    let delay = 150
    try {
      const response = await rpc.call(channel, 'read', { sessionId, revision }, signal)
      if (signal.aborted) return
      if (!response.ok) throw new Error('Usage unavailable')
      if (response.value.revision !== revision) {
        revision = response.value.revision
        last = response.value
        notify(last)
      }
    } catch {
      if (signal.aborted) return
      // Clear the cursor so recovery also repaints an unchanged snapshot.
      revision = undefined
      delay = 5000
      notify({ ...last, failed: true })
    }
    if (!signal.aborted) timer = setTimeout(read, delay)
  }

  void read()
  return () => {
    clearTimeout(timer)
    request.abort()
  }
}
