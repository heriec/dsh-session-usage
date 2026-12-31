import test from 'node:test'
import assert from 'node:assert/strict'
import { number, pct } from '../src/client/format.ts'

test('compact counts preserve missing values and K/M boundaries', () => {
  assert.deepEqual([null, 0, 999, 1000, 531235, 10422229].map(number), [
    '—',
    '0',
    '999',
    '1K',
    '531.24K',
    '10.42M',
  ])
})

test('small nonzero shares remain visible', () => {
  assert.deepEqual([0, 0.0001, 0.001, 0.5, 1].map(pct), ['0%', '<0.1%', '0.1%', '50%', '100%'])
})
