import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { watch } from '../src/client/watch.ts'
import type { UsageView } from '../src/client/types.ts'
import type { UsageResponse } from '../src/shared/protocol.ts'

const reading = { revision: 12, total: 100, main: 80, children: 20, rows: [], incomplete: false }

test('subscribe once, retain totals across a failure and recover even at the same revision', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const cursors: (number | undefined)[] = []
  const results: UsageView[] = []
  const stop = watch(
    {
      async call(_channel, _method, payload) {
        cursors.push(payload.revision)
        return cursors.length === 3 ? { ok: false } : { ok: true, value: reading }
      },
    },
    'root',
    (value) => results.push(value),
  )
  await setImmediate()
  for (const delay of [150, 150, 5000]) {
    t.mock.timers.tick(delay)
    await setImmediate()
  }
  stop()
  t.mock.timers.tick(5000)
  assert.deepEqual(cursors, [undefined, 12, 12, undefined])
  assert.deepEqual(results, [reading, { ...reading, failed: true }, reading])
})

test('cancel in-flight requests and ignore a late reply on session switch', async () => {
  let resolve!: (response: UsageResponse) => void
  const reply = new Promise<UsageResponse>((done) => {
    resolve = done
  })
  let aborted = false
  const results: UsageView[] = []
  const stop = watch(
    {
      call(_channel, _method, _payload, signal) {
        signal.addEventListener('abort', () => {
          aborted = true
        })
        return reply
      },
    },
    'old',
    (value) => results.push(value),
  )
  stop()
  resolve({ ok: true, value: reading })
  await setImmediate()
  assert.equal(aborted, true)
  assert.deepEqual(results, [])
})
