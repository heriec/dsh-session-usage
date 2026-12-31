import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aggregate, definition } from '../src/host/usage.ts'
import { ambiguousModels } from '../src/client/format.ts'
import type { UsageEvent, UsageRow, UsageState, UsageTokens } from '../src/shared/usage.ts'

function assistant(seq: number, usage: UsageTokens | null | undefined, model: unknown = 'model-a', provider?: string): UsageEvent {
  return {
    type: 'assistant/message',
    seq,
    data: { usage, message: { source: { model, provider } } },
  }
}

function applyAll(events: readonly UsageEvent[], cut = 0): UsageState {
  return events.reduce((state, event) => definition.apply(state, event), definition.init(undefined, cut))
}

function row(model: string, input: number, output: number, total = input + output): UsageRow {
  return { provider: '', model, input, output, total }
}

test('separate providers, merge matching child usage, label only ambiguous models', () => {
  const u = { inputTokens: 8, outputTokens: 2 }
  const root = applyAll([assistant(0, u, 'flash', 'a'), assistant(1, u, 'flash', 'b')])
  const child = applyAll([assistant(0, u, 'flash', ' a '), assistant(1, u, 'other', 'b')])
  assert.equal(ambiguousModels(child.rows).size, 0)
  const s = aggregate('root', new Map([['root', root], ['child', child]]), false)
  assert.deepEqual([s.main, s.children, s.total], [20, 20, 40])
  assert.deepEqual(s.rows.map(r => [r.provider, r.model, r.total]), [
    ['a', 'flash', 20], ['b', 'flash', 10], ['b', 'other', 10],
  ])
  assert.deepEqual([...ambiguousModels(s.rows)], ['flash'])
})

test('missing providers and delimiters cannot cause route collisions', () => {
  const u = { inputTokens: 1, outputTokens: 0 }
  const s = applyAll([assistant(0, u, 'b/c', 'a'), assistant(1, u, 'c', 'a/b'), assistant(2, u, 'c')])
  assert.equal(s.rows.length, 3)
  assert.deepEqual([...ambiguousModels(s.rows)], ['c'])
})

test('definition: standalone key and fresh initial state', () => {
  assert.equal(definition.key, 'dsh-session-usage-v2')

  assert.deepEqual(definition.init(undefined, 7), { cut: 7, rows: [], missing: false })
  assert.deepEqual(definition.init({ session: 'ignored' }, 7), { cut: 7, rows: [], missing: false })

  const first = definition.init({}, 0)
  const second = definition.init({}, 0)
  assert.notEqual(first, second)
  assert.notEqual(first.rows, second.rows)
})

test('definition: ignores pre-cut and non-assistant events without side effects', () => {
  const initial = definition.init(undefined, 10)

  // Before the fork cut: ignored, including invalid usage that must not mark missing.
  assert.equal(definition.apply(initial, assistant(9, { inputTokens: 999, outputTokens: 1 })), initial)
  assert.equal(definition.apply(initial, assistant(9, { inputTokens: -1, outputTokens: 0 })), initial)

  const nonAssistant: UsageEvent = {
    type: 'user/message',
    seq: 10,
    data: { usage: { inputTokens: 5, outputTokens: 5, totalTokens: 5 } },
  }
  assert.equal(definition.apply(initial, nonAssistant), initial)

  // The cut itself is inclusive.
  const atCut = definition.apply(initial, assistant(10, { inputTokens: 10, outputTokens: 5 }))
  assert.deepEqual(atCut, { cut: 10, rows: [row('model-a', 10, 5, 15)], missing: false })
  assert.deepEqual(initial, { cut: 10, rows: [], missing: false })
})

test('definition: charges cache reads and writes as input and defaults totals', () => {
  const cached = applyAll([
    assistant(1, { inputTokens: 100, outputTokens: 40, cacheReadTokens: 20, cacheWriteTokens: 5 }),
  ])
  assert.equal(cached.missing, false)
  assert.deepEqual(cached.rows, [row('model-a', 125, 40, 165)])

  const explicitTotal = applyAll([
    assistant(1, { inputTokens: 100, outputTokens: 40, cacheReadTokens: 20, cacheWriteTokens: 5, totalTokens: 165 }),
  ])
  assert.deepEqual(explicitTotal.rows, [row('model-a', 125, 40, 165)])

  const noCache = applyAll([assistant(1, { inputTokens: 100, outputTokens: 40 })])
  assert.deepEqual(noCache.rows, [row('model-a', 100, 40, 140)])

  // Only totalTokens treats null as absent; cache nulls are rejected below.
  const nullTotal = applyAll([assistant(1, { inputTokens: 10, outputTokens: 5, totalTokens: null })])
  assert.deepEqual(nullTotal.rows, [row('model-a', 10, 5, 15)])

  const zero = applyAll([assistant(1, { inputTokens: 0, outputTokens: 0 })])
  assert.deepEqual(zero.rows, [row('model-a', 0, 0, 0)])
})

test('definition: aggregates several models in one session without mutating earlier states', () => {
  const initial = definition.init(undefined, 0)
  const first = definition.apply(initial, assistant(1, { inputTokens: 10, outputTokens: 5 }, 'model-a'))
  assert.deepEqual(initial.rows, [])

  const second = definition.apply(first, assistant(2, { inputTokens: 20, outputTokens: 10 }, 'model-b'))
  const third = definition.apply(
    second,
    assistant(3, { inputTokens: 5, outputTokens: 7, cacheReadTokens: 3, cacheWriteTokens: 2 }, 'model-a'),
  )

  assert.deepEqual(first.rows, [row('model-a', 10, 5, 15)])
  assert.deepEqual(second.rows, [row('model-a', 10, 5, 15), row('model-b', 20, 10, 30)])
  // model-a: input 10 + (5 + 3 + 2) = 20, output 5 + 7 = 12, total 15 + 17 = 32.
  assert.deepEqual(third.rows, [row('model-a', 20, 12, 32), row('model-b', 20, 10, 30)])

  const fourth = definition.apply(third, assistant(4, { inputTokens: 1, outputTokens: 1 }, 'model-a'))
  assert.equal(fourth.rows.find((entry) => entry.model === 'model-a')?.total, 34)
  assert.equal(third.rows.find((entry) => entry.model === 'model-a')?.total, 32)
})

test('definition: trims model names and buckets unnamed or non-string models under ""', () => {
  const state = applyAll([
    assistant(1, { inputTokens: 1, outputTokens: 1 }, '  model-a  '),
    assistant(2, { inputTokens: 2, outputTokens: 2 }, 'model-a'),
    {
      type: 'assistant/message',
      seq: 3,
      data: { usage: { inputTokens: 3, outputTokens: 3 }, message: { source: {} } },
    },
    assistant(4, { inputTokens: 4, outputTokens: 4 }, 42),
    assistant(5, { inputTokens: 5, outputTokens: 5 }, '   '),
  ])

  assert.equal(state.missing, false)
  assert.deepEqual(state.rows, [row('model-a', 3, 3, 6), row('', 12, 12, 24)])
})

test('fork cut: skips copied parent history and aggregates child usage separately', () => {
  const root = 'session-root'
  const child = 'session-child'

  const main = applyAll([
    assistant(1, { inputTokens: 100, outputTokens: 50 }, 'model-a'),
    assistant(2, { inputTokens: 10, outputTokens: 5 }, 'model-a'),
    assistant(3, { inputTokens: 40, outputTokens: 10 }, 'model-b'),
  ])
  assert.deepEqual(main.rows, [row('model-a', 110, 55, 165), row('model-b', 40, 10, 50)])

  // The child forks at seq 3; its parent's earlier events are skipped.
  const fork = definition.init(undefined, 3)
  assert.equal(definition.apply(fork, assistant(2, { inputTokens: 999, outputTokens: 999 }, 'model-a')), fork)
  assert.equal(definition.apply(fork, assistant(2, { inputTokens: -1, outputTokens: 0 }, 'model-a')), fork)

  let childState = definition.apply(fork, assistant(3, { inputTokens: 7, outputTokens: 3 }, 'model-a'))
  childState = definition.apply(childState, assistant(4, { inputTokens: 1, outputTokens: 1 }, 'model-c'))
  assert.deepEqual(childState, {
    cut: 3,
    rows: [row('model-a', 7, 3, 10), row('model-c', 1, 1, 2)],
    missing: false,
  })

  const summary = aggregate(
    root,
    new Map<string, UsageState | undefined>([
      [root, main],
      [child, childState],
    ]),
    false,
  )
  assert.deepEqual(summary, {
    main: 215,
    children: 12,
    total: 227,
    incomplete: false,
    rows: [row('model-a', 117, 58, 175), row('model-b', 40, 10, 50), row('model-c', 1, 1, 2)],
  })
})

test('definition: rejects invalid or inconsistent usage and marks the state missing', () => {
  const invalid: Array<[string, UsageTokens | null | undefined]> = [
    ['absent usage', undefined],
    ['empty usage', {}],
    ['missing input', { outputTokens: 5 }],
    ['missing output', { inputTokens: 5 }],
    ['negative input', { inputTokens: -1, outputTokens: 5 }],
    ['fractional input', { inputTokens: 1.5, outputTokens: 5 }],
    ['unsafe input', { inputTokens: Number.MAX_SAFE_INTEGER + 1, outputTokens: 5 }],
    ['string input', { inputTokens: '10', outputTokens: 5 }],
    ['null cache read', { inputTokens: 10, outputTokens: 5, cacheReadTokens: null }],
    ['negative cache write', { inputTokens: 10, outputTokens: 5, cacheWriteTokens: -1 }],
    ['overflowing cache input', { inputTokens: Number.MAX_SAFE_INTEGER, outputTokens: 0, cacheReadTokens: 1 }],
    ['total mismatch', { inputTokens: 10, outputTokens: 5, totalTokens: 99 }],
    ['invalid total', { inputTokens: 10, outputTokens: 5, totalTokens: '15' }],
  ]

  for (const [label, usage] of invalid) {
    const state = definition.apply(definition.init(undefined, 0), assistant(1, usage))
    assert.equal(state.missing, true, label)
    assert.deepEqual(state.rows, [], label)
  }

  // A message with no data at all is unusable usage, not a crash.
  const withoutData = definition.apply(definition.init(undefined, 0), { type: 'assistant/message', seq: 1 })
  assert.equal(withoutData.missing, true)
  assert.deepEqual(withoutData.rows, [])
})

test('missing is sticky and still exposes valid rows to aggregation', () => {
  const root = 'root'
  const initial = definition.init(undefined, 0)
  const first = definition.apply(
    initial,
    assistant(1, { inputTokens: 10, outputTokens: 5, totalTokens: 99 }, 'model-a'),
  )
  assert.equal(first.missing, true)

  // Another bad event while missing returns the same state object.
  const stillMissing = definition.apply(first, assistant(2, { inputTokens: -5, outputTokens: 1 }, 'model-a'))
  assert.equal(stillMissing, first)

  // A later valid event adds its row but does not clear missing.
  const recovered = definition.apply(first, assistant(2, { inputTokens: 3, outputTokens: 1 }, 'model-b'))
  assert.equal(recovered.missing, true)
  assert.deepEqual(recovered.rows, [row('model-b', 3, 1, 4)])
  assert.deepEqual(first.rows, [])

  const summary = aggregate(root, new Map<string, UsageState | undefined>([[root, recovered]]), false)
  assert.deepEqual(summary, {
    main: 4,
    children: 0,
    total: 4,
    incomplete: true,
    rows: [row('model-b', 3, 1, 4)],
  })
})

test('aggregate: totals main and children, merges models, sorts rows descending', () => {
  const root = 'root'
  const childA = 'child-a'
  const childB = 'child-b'

  const main = applyAll([
    assistant(1, { inputTokens: 100, outputTokens: 50 }, 'model-a'),
    assistant(2, { inputTokens: 20, outputTokens: 10 }, 'model-b'),
    assistant(3, { inputTokens: 5, outputTokens: 5 }, 'model-c'),
  ])
  const childStateA = applyAll([
    assistant(1, { inputTokens: 40, outputTokens: 20 }, 'model-b'),
    assistant(2, { inputTokens: 1, outputTokens: 1 }, 'model-d'),
  ])
  const childStateB = applyAll([assistant(1, { inputTokens: 3, outputTokens: 2 }, 'model-a')])

  const summary = aggregate(
    root,
    new Map<string, UsageState | undefined>([
      [root, main],
      [childA, childStateA],
      [childB, childStateB],
    ]),
    false,
  )
  assert.deepEqual(summary, {
    main: 190, // 150 + 30 + 10
    children: 67, // (60 + 2) + 5
    total: 257,
    incomplete: false,
    rows: [
      row('model-a', 103, 52, 155), // 150 + 5
      row('model-b', 60, 30, 90), // 30 + 60
      row('model-c', 5, 5, 10),
      row('model-d', 1, 1, 2),
    ],
  })
})

test('aggregate: empty and single-member trees keep the original null/zero rules', () => {
  const root = 'root'
  const rootState = applyAll([assistant(1, { inputTokens: 10, outputTokens: 5 }, 'model-a')])
  const rootRow = [row('model-a', 10, 5, 15)]

  assert.deepEqual(aggregate(root, new Map(), false), {
    main: null,
    children: null,
    total: null,
    incomplete: false,
    rows: [],
  })

  // Lone complete root: children is 0, no descendants to report.
  assert.deepEqual(aggregate(root, new Map<string, UsageState | undefined>([[root, rootState]]), false), {
    main: 15,
    children: 0,
    total: 15,
    incomplete: false,
    rows: rootRow,
  })

  // Lone non-root member: it is counted as child usage, even without the root.
  assert.deepEqual(aggregate(root, new Map<string, UsageState | undefined>([['other', rootState]]), false), {
    main: null,
    children: 15,
    total: 15,
    incomplete: false,
    rows: rootRow,
  })

  // With a single root but a partial tree, children must not claim 0.
  assert.deepEqual(aggregate(root, new Map<string, UsageState | undefined>([[root, rootState]]), true), {
    main: 15,
    children: null,
    total: 15,
    incomplete: true,
    rows: rootRow,
  })

  // A child session with no usage leaves children null once other members exist.
  const emptyChild = definition.init(undefined, 0)
  assert.deepEqual(
    aggregate(
      root,
      new Map<string, UsageState | undefined>([
        [root, rootState],
        ['child', emptyChild],
      ]),
      false,
    ),
    { main: 15, children: null, total: 15, incomplete: false, rows: rootRow },
  )

  // Root without usage plus a child with usage: only children reports a sum.
  const emptyRoot = definition.init(undefined, 0)
  assert.deepEqual(
    aggregate(
      root,
      new Map<string, UsageState | undefined>([
        [root, emptyRoot],
        ['child', rootState],
      ]),
      false,
    ),
    { main: null, children: 15, total: 15, incomplete: false, rows: rootRow },
  )
})

test('aggregate: missing and absent states mark incomplete while available rows still count', () => {
  const root = 'root'
  const main = applyAll([assistant(1, { inputTokens: 10, outputTokens: 5 }, 'model-a')])
  const missingChild = applyAll([
    assistant(1, { inputTokens: 7, outputTokens: 3, totalTokens: 99 }, 'model-b'),
    assistant(2, { inputTokens: 7, outputTokens: 3 }, 'model-b'),
  ])
  assert.equal(missingChild.missing, true)

  const summary = aggregate(
    root,
    new Map<string, UsageState | undefined>([
      [root, main],
      ['missing', missingChild],
      ['absent', undefined],
    ]),
    false,
  )
  assert.deepEqual(summary, {
    main: 15,
    children: 10,
    total: 25,
    incomplete: true,
    rows: [row('model-a', 10, 5, 15), row('model-b', 7, 3, 10)],
  })
})

test('aggregate: ties keep first-seen model order and state rows are not mutated', () => {
  const state = applyAll([
    assistant(1, { inputTokens: 5, outputTokens: 5 }, 'model-a'),
    assistant(2, { inputTokens: 10, outputTokens: 10 }, 'model-b'),
  ])
  const child = applyAll([
    assistant(1, { inputTokens: 5, outputTokens: 5 }, 'model-c'),
    assistant(2, { inputTokens: 10, outputTokens: 10 }, 'model-d'),
  ])

  const before = structuredClone(state)
  const summary = aggregate(
    'root',
    new Map<string, UsageState | undefined>([
      ['root', state],
      ['child', child],
    ]),
    false,
  )

  // Totals: a=10, b=20, c=10, d=20 -> stable descending order b, d, a, c.
  assert.deepEqual(
    summary.rows.map((entry) => entry.model),
    ['model-b', 'model-d', 'model-a', 'model-c'],
  )
  assert.equal(summary.total, 60)
  assert.equal(summary.main, 30)
  assert.equal(summary.children, 30)
  assert.deepEqual(state, before)
  assert.deepEqual(
    state.rows.map((entry) => entry.model),
    ['model-a', 'model-b'],
  )
})
