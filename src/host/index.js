import { definition, aggregate } from './usage.ts'
import { channel } from '../shared/protocol.ts'
export const inject = ['sessionData', 'sessionQuery', 'subagents']
// Each open session shares one tree. A catalog change re-discovers descendants;
// regular updates only replace the changed session's immutable state.
export async function apply(ctx) {
  const handle = await ctx.sessionData.register(definition)
  const life = new AbortController(),
    trees = new Map()
  // A client can outlive a host reload. Do not accept an earlier host's cursor.
  let version = Date.now() * 1000
  const mark = (tree) => {
    tree.version = ++version
    for (const wake of tree.waiters) wake()
  }
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'assistant/message' && event.type !== 'subagent/catalog') return
    for (const tree of trees.values()) {
      if (!tree.states.has(session.id) && !tree.scanning) continue
      if (event.type === 'subagent/catalog' || !tree.states.has(session.id)) tree.scan = true
      else tree.dirty.add(session.id)
      mark(tree)
    }
  })
  function wait(tree, signal) {
    return new Promise((resolve) => {
      const timer = setTimeout(done, 22000)
      function done() {
        clearTimeout(timer)
        signal.removeEventListener('abort', done)
        tree.waiters.delete(done)
        resolve()
      }
      tree.waiters.add(done)
      signal.addEventListener('abort', done, { once: true })
      if (signal.aborted) done()
    })
  }
  async function refresh(tree, root) {
    const signal = life.signal
    const revision = tree.version
    if (tree.scan) {
      tree.scan = false
      tree.scanning = true
      try {
        const members = await ctx.subagents.listDescendants(root, signal)
        const ids = new Set([root])
        tree.partial = false
        for (const m of members) {
          if (m.kind === 'child' && m.mode !== 'external') ids.add(m.id)
          else tree.partial = true
        }
        tree.states = new Map([...ids].map((id) => [id, tree.states.get(id)]))
      } catch {
        tree.partial = true
      } finally {
        tree.scanning = false
      }
      tree.dirty = new Set(tree.states.keys())
    }
    const dirty = tree.dirty
    tree.dirty = new Set()
    for (const id of dirty) {
      signal.throwIfAborted()
      if (!tree.states.has(id)) continue
      try {
        const observation = await ctx.sessionQuery.observeSession(id, {
          projectionMode: 'none',
          signal,
        })
        try {
          tree.states.set(id, handle.stateOf(observation.data))
        } finally {
          observation[Symbol.dispose]()
        }
      } catch {
        tree.states.set(id, undefined)
      }
    }
    tree.result = { revision, ...aggregate(root, tree.states, tree.partial) }
    tree.retry = tree.partial || [...tree.states.values()].includes(undefined)
    return tree.result
  }
  const failure = {
    ok: false,
    error: { code: 'usage/unavailable', message: 'Unavailable', details: {} },
  }
  const handleUsageRead = async (endpoint, payload, abort, peer) => {
    const root = payload?.sessionId
    if (
      peer?.principal?.kind !== 'owner' ||
      endpoint !== 'read' ||
      typeof root !== 'string' ||
      !/^[A-Za-z0-9_-][A-Za-z0-9._:-]{0,255}$/.test(root)
    )
      return failure
    const signal = AbortSignal.any([life.signal, abort])
    let tree = trees.get(root)
    if (!tree) {
      tree = {
        scan: true,
        states: new Map([[root, undefined]]),
        dirty: new Set(),
        waiters: new Set(),
        version: ++version,
        users: 0,
      }
      trees.set(root, tree)
    }
    tree.users++
    clearTimeout(tree.expire)
    try {
      if (tree.version === payload.revision) await wait(tree, signal)
      signal.throwIfAborted()
      if (!tree.pending && tree.result?.revision === tree.version && tree.retry) {
        tree.scan = true
        mark(tree)
      }
      if (!tree.pending && tree.result?.revision !== tree.version) {
        tree.pending = refresh(tree, root).finally(() => {
          tree.pending = null
        })
      }
      const value = await (tree.pending ?? tree.result)
      return { ok: true, value }
    } catch {
      return failure
    } finally {
      if (!--tree.users && !life.signal.aborted)
        tree.expire = setTimeout(() => trees.delete(root), 30000)
    }
  }
  // RPC channels are mounted by the browser carrier. Wait for both services
  // instead of failing during boot in profiles without a WebServer.
  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(channel, handleUsageRead)
  })
  ctx.effect(() => () => {
    life.abort()
    for (const t of trees.values()) clearTimeout(t.expire)
    trees.clear()
  })
}
