import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../dist/index.js'

test('owner-only, incremental tree updates and disposal', async (t) => {
  let read,
    event,
    cleanup,
    scans = 0
  const calls = [],
    members = ['child', 'nested', 'nested']
  const values = { root: 10, child: 20, nested: 30 }
  await apply({
    sessionData: {
      register: async (definition) => ({
        stateOf(id) {
          return definition.apply(definition.init(null, 0), {
            seq: 1,
            type: 'assistant/message',
            data: {
              message: { source: { model: id === 'root' ? 'A' : 'B' } },
              usage: { inputTokens: values[id], outputTokens: 1 },
            },
          })
        },
      }),
    },
    sessionQuery: {
      observeSession: async (id) => {
        calls.push(id)
        return { data: id, [Symbol.dispose]() {} }
      },
    },
    subagents: {
      listDescendants: async () => {
        scans++
        return members.map((id) => ({ kind: 'child', id, mode: 'continuable' }))
      },
    },
    connection: {
      rpc: {
        handle(_, handler) {
          read = handler
        },
      },
    },
    on(_, fn) {
      event = fn
    },
    effect(fn) {
      cleanup = fn()
    },
  })
  t.after(cleanup)
  const get = (revision, kind = 'owner') =>
    read('read', { sessionId: 'root', revision }, AbortSignal.timeout(2000), {
      principal: { kind },
    })
  assert.equal((await get(undefined, 'guest')).ok, false)
  assert.equal(scans, 0)
  const { value } = await get()
  assert.equal(value.total, 63)
  assert.equal(value.children, 52)
  const pending = get(value.revision)
  values.nested += 5
  event({ id: 'nested' }, { type: 'assistant/message' })
  assert.equal((await pending).value.total, 68)
  assert.equal(scans, 1)
  assert.deepEqual(calls, ['root', 'child', 'nested', 'nested'])
  members.push('extra')
  values.extra = 4
  event({ id: 'child' }, { type: 'subagent/catalog' })
  assert.equal((await get()).value.total, 73)
})
