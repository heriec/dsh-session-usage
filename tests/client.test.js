import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

// Exercise the emitted loader boundary only. No DOM, renderer or React implementation.
test('the built client loads lazily and only replaces the local usage slot', async () => {
  const code = await readFile(new URL('../dist/client.js', import.meta.url), 'utf8')
  let entry
  const loader = {
    load(module) {
      entry = module
    },
  }
  runInNewContext(code, { window: { __ModuleLoader__: loader } }, { timeout: 1000 })
  assert.equal(entry.id, 'dsh-session-usage')
  const imports = new Set()
  const client = entry.factory((name) => {
    imports.add(name)
    return {}
  })
  assert.deepEqual([...imports], ['react'])
  assert.deepEqual([...client.inject], ['slots', 'locale', 'connection'])
  const calls = []
  const slots = {
    inject(name, setup) {
      assert.equal(name, 'conversation.composer.dock')
      setup()
    },
    register(options, component) {
      assert.equal(typeof component, 'function')
      calls.push({ ...options })
      return () => {}
    },
  }
  client.apply({ slots, connection: { isLoopback: false } })
  assert.equal(calls.length, 0)
  client.apply({ slots, connection: { isLoopback: true } })
  assert.deepEqual(calls, [
    { name: 'conversation.composer.dock', id: 'usage', order: 1, priority: -10 },
  ])
})
