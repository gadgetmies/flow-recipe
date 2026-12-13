// Small, clear fixes from docs/scheduler-review.md (objective, dispatcher, preheat timing, search).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { objectiveOf } from '../src/planner/index.js'

test('objective: an incomplete dispatch counts only pending non-cleaning tasks (finding 10)', () => {
  const runtime = new Map([
    ['a', { status: 'done' }], ['b', { status: 'done' }], ['c', { status: 'pending' }], ['d', { status: 'pending', isCleaning: true }],
  ])
  const d = { participants: [], items: [], dishes: [], runtime, done: false }
  const o = objectiveOf(d, { tasks: {}, dishes: [], edges: [] }, { t0: 0 }, {}, { now: 0 })
  assert.equal(o.terms.violations, 1)
  const o2 = objectiveOf({ ...d, runtime: undefined }, { tasks: {}, dishes: [], edges: [] }, { t0: 0 }, {}, { now: 0 })
  assert.equal(o2.terms.violations, 1)
})
