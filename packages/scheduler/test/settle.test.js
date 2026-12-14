// Times follow from the order (docs/scheduler-review.md proposal S2, docs/sim-findings.md N4): after an event that
// needs no re-plan, what waits for a late step moves with it, in its lane, on its tools and along its dependencies.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { settle } from '../src/online/plan-utils.js'
import { applyEvent } from '../src/online/index.js'

const T = Date.UTC(2026, 9, 11, 17)
const min = (n) => T + n * 60_000
const item = (uuid, participantId, from, to, extra = {}) => ({ uuid, taskId: uuid, kind: 'work', status: 'planned', participantId, start: min(from), end: min(to), title: uuid, dependencies: [], tools: [], ...extra })
const planOf = (...items) => ({ lanes: [...new Set(items.map((it) => it.participantId))].map((id) => ({ participantId: id, items: items.filter((it) => it.participantId === id) })), diagnostics: [], dishes: [] })
const byId = (plan) => Object.fromEntries(plan.lanes.flatMap((l) => l.items).map((it) => [it.uuid, it]))
const graph = { tasks: {}, edges: [] }

test('a step never stands ahead of the step it waits for: a take-out moved behind the rack step pulls the rack step after it', () => {
  // the take-out was shifted 65 s with its timer; "to the rack" needs it and was planned 5 s after its old end
  const plan = planOf(
    item('bake', 'p1', 0, 1, { status: 'done', passiveUntil: min(16) + 65_000 }),
    item('to-rack', 'p1', 16.6, 18, { dependencies: ['take-out'] }),
    item('take-out', 'p1', 16, 16.5, { kind: 'appointment', dependencies: ['bake'], start: min(16) + 65_000, end: min(16.5) + 65_000, window: { earliest: min(16) + 65_000, latest: min(17) + 65_000 } }),
  )
  const out = byId(settle(plan, graph).plan)
  assert.equal(out['take-out'].start, min(16) + 65_000)
  assert.equal(out['to-rack'].start, out['take-out'].end)
  assert.equal(out['to-rack'].end - out['to-rack'].start, min(18) - min(16.6))
  assert.equal(out['to-rack'].plannedStart, min(16.6), 'the time the planner gave is kept for the drift')
})

test('the next step of a lane waits for the one before it; a delay travels along the dependencies, and work that does not wait for it keeps its time', () => {
  const plan = planOf(
    item('chop', 'p1', 0, 5, { status: 'started', start: min(2), end: min(7) }),
    item('fry', 'p1', 5, 8, { dependencies: ['chop'] }),
    item('plate', 'p2', 8, 9, { dependencies: ['fry'] }),
    item('wash', 'p2', 9, 10),
    item('dry', 'p2', 10, 11),
  )
  const out = byId(settle(plan, graph).plan)
  // plating waits for the frying in the other lane; the washing-up planned after it goes first, the drying follows
  assert.deepEqual([out.fry.start, out.plate.start, out.wash.start, out.dry.start], [min(7), min(10), min(9), min(11)])
})

test('one cook per tool: a step waits for the scale another cook still has, but not for a tool its own stage shares', () => {
  const scale = [{ type: 'kitchen-scale', instanceId: 'kitchen-scale#1' }]
  const sheet = [{ type: 'baking-sheet', instanceId: 'baking-sheet#1' }]
  const plan = planOf(
    item('measure-a', 'p1', 0, 2, { status: 'started', start: min(1), end: min(3), tools: scale }),
    item('measure-b', 'p2', 2, 3, { tools: scale }),
    item('roll#b1', 'p1', 4, 9, { tools: sheet }),
    item('place#b1', 'p2', 5, 10, { tools: sheet }),
  )
  const out = byId(settle(plan, { tasks: {}, edges: [{ from: 'roll#b1', to: 'place#b1', kind: 'stream' }] }).plan)
  assert.equal(out['measure-b'].start, min(3))
  assert.equal(out['place#b1'].start, min(5))
})

test('a timed follow-up pushed past its window is reported, so the event asks for a re-plan', () => {
  const plan = planOf(
    item('knead', 'p1', 0, 10, { status: 'started', start: min(3), end: min(13) }),
    item('bake', 'p2', 0, 1, { status: 'done', passiveUntil: min(11) }),
    item('take-out', 'p1', 11, 11.5, { kind: 'appointment', dependencies: ['bake'], window: { earliest: min(11), latest: min(12) } }),
  )
  const res = settle(plan, graph)
  assert.deepEqual(res.lateAppointments.map((it) => it.uuid), ['take-out'])
})

test('an event without a re-plan settles the plan; the drift against the planner\'s time triggers the re-plan', () => {
  const session = { participants: [{ id: 'p1' }], dishes: [], policy: { replanThresholdSeconds: 90 } }
  const plan = planOf(item('a', 'p1', 0, 5), item('b', 'p1', 5, 8, { dependencies: ['a'] }), item('c', 'p1', 8, 9, { dependencies: ['b'] }))
  let state = { session, graph: { tasks: { a: { id: 'a' }, b: { id: 'b' }, c: { id: 'c' } }, edges: [] }, plan, events: [] }
  let res = applyEvent(state, { type: 'taskStarted', at: min(1), participantId: 'p1', uuid: 'a' })
  assert.equal(res.replanNeeded, false)
  assert.deepEqual([byId(res.state.plan).b.start, byId(res.state.plan).c.start], [min(6), min(9)])
  res = applyEvent(res.state, { type: 'taskDone', at: min(7), participantId: 'p1', uuid: 'a' })
  assert.equal(res.replanNeeded, false, 'a minute over is under the threshold')
  assert.equal(byId(res.state.plan).b.start, min(7))
  // b starts when it can, exactly at its settled time, but two minutes after the time the planner gave it
  res = applyEvent(res.state, { type: 'taskStarted', at: min(7), participantId: 'p1', uuid: 'b' })
  assert.equal(res.replanNeeded, true)
  assert.match(res.reason, /120 s late/)
})

test('settle: a step pushed past a later user of its pot still has the pot first', () => {
  const pot = [{ type: 'pot', instanceId: 'pot#1' }]
  const plan = { diagnostics: [], dishes: [], lanes: [
    { participantId: 'p1', items: [item('whisk', 'p1', 0, 2, { status: 'started', start: min(1.5), end: min(3.5), tools: pot }), item('season', 'p1', 2.2, 2.3, { dependencies: ['whisk'], tools: pot })] },
    { participantId: 'p2', items: [item('dish-up', 'p2', 3, 4, { dependencies: ['season'], tools: pot })] },
  ] }
  const out = byId(settle(plan, graph).plan)
  assert.equal(out.season.start, min(3.5))
  assert.equal(out['dish-up'].start, out.season.end, 'dishing up follows the seasoning; the two do not wait for each other')
})
