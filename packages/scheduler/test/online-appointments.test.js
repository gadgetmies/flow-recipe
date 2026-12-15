// Regression: a re-plan must not drop an appointment that is already due or acknowledged. The planner re-places a
// timed task's take-out only while its passive phase runs; once that has ended, the synthetic `…@done` appointment
// used to vanish from the plan, and the participant acknowledging or starting it (the simulator, or a phone racing
// the host's re-plan) hit "applyEvent(appointmentAcknowledged): unknown item 'cake:bake@done'".
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { createState, applyEvent, replan, dueInterrupts } from '../src/online/index.js'
import { defaultInventory } from '../src/inventory.js'
import { cakeGraph } from './fixtures/cake.graph.js'

const SERVE = Date.UTC(2026, 9, 11, 18, 0, 0)
const items = (plan) => plan.lanes.flatMap((l) => l.items)
const find = (state, uuid) => items(state.plan).find((it) => it.uuid === uuid)

/** The cake fixture with a take-out too long to be the bake's appointment: the bake gets a synthetic `@done` one. */
function syntheticCakeGraph() {
  const graph = cakeGraph(SERVE)
  graph.tasks['cake:take-out'] = { ...graph.tasks['cake:take-out'], title: 'Unmould and cool cake', active: 240 }
  return graph
}

/** Run the cake (zero search budgets: deterministic) on plan until the bake is done; its passive phase then runs. */
function bakedCake() {
  const session = {
    id: 's', startTime: null, now: null,
    dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: SERVE }],
    participants: [{ id: '0', name: 'Host' }, { id: 'p2', name: 'Bea' }],
    inventory: defaultInventory(), policy: { searchBudgetMs: 0, replanBudgetMs: 0 },
  }
  let state = createState(session, null, { graph: syntheticCakeGraph() })
  const t0 = state.plan.startTime
  state = replan(applyEvent(state, { type: 'sessionStarted', at: t0 }).state, t0).state
  const apply = (ev) => {
    const r = applyEvent(state, ev)
    assert.ok(!r.ignored, r.reason)
    state = r.replanNeeded ? replan(r.state, ev.at).state : r.state
  }
  for (const uuid of ['cake:measure-flour', 'cake:measure-sugar', 'cake:preheat', 'cake:mix', 'cake:bake']) {
    const it = find(state, uuid)
    apply({ type: 'taskStarted', at: it.start, participantId: it.participantId, uuid })
    apply({ type: 'taskDone', at: it.end, participantId: it.participantId, uuid })
  }
  return state
}

test('the cake variant has a synthetic take-out appointment for the bake', () => {
  const state = bakedCake()
  const appt = find(state, 'cake:bake@done')
  assert.ok(appt, 'cake:bake@done in the plan')
  assert.equal(appt.kind, 'appointment')
  assert.equal(appt.status, 'planned')
  assert.equal(find(state, 'cake:bake').status, 'done')
})

test('a re-plan after the passive phase has ended keeps the due appointment under its uuid', () => {
  const state = bakedCake()
  const appt = find(state, 'cake:bake@done')
  const now = find(state, 'cake:bake').passiveUntil + 20_000 // the oven timer has gone off; nobody has acted yet
  const rp = replan(state, now)
  const kept = find(rp.state, 'cake:bake@done')
  assert.ok(kept, 'the due take-out survives the re-plan')
  assert.equal(kept.status, 'planned')
  assert.equal(kept.participantId, appt.participantId)
  assert.ok(kept.start >= now, 'an overdue appointment is pulled up to now')
  assert.equal(kept.end - kept.start, appt.end - appt.start)
  assert.equal(items(rp.plan).filter((it) => it.uuid === 'cake:bake@done').length, 1)
  // the holder's lane has no other work on top of it
  const holderLane = rp.plan.lanes.find((l) => l.participantId === kept.participantId)
  for (const it of holderLane.items) {
    if (it === kept || it.status === 'done' || it.kind === 'blocked') continue
    assert.ok(it.end <= kept.start || it.start >= kept.end, `${it.uuid} overlaps the take-out`)
  }
  // a phone acknowledging and starting it after the re-plan finds it
  const ack = applyEvent(rp.state, { type: 'appointmentAcknowledged', at: now + 1000, participantId: kept.participantId, uuid: 'cake:bake@done' })
  assert.ok(!ack.ignored, ack.reason)
  const started = applyEvent(ack.state, { type: 'taskStarted', at: now + 2000, participantId: kept.participantId, uuid: 'cake:bake@done' })
  assert.ok(!started.ignored, started.reason)
  assert.equal(find(started.state, 'cake:bake@done').status, 'started')
})

test('an acknowledged appointment survives a re-plan triggered by somebody else, acknowledgement included', () => {
  const state = bakedCake()
  const appt = find(state, 'cake:bake@done')
  const now = find(state, 'cake:bake').passiveUntil + 5_000
  const other = state.plan.lanes.map((l) => l.participantId).find((id) => id !== appt.participantId)
  // the other participant takes the appointment over (this re-plans), then starts it
  const ack = applyEvent(state, { type: 'appointmentAcknowledged', at: now, participantId: other, uuid: 'cake:bake@done' })
  assert.equal(ack.replanNeeded, true)
  const rp = replan(ack.state, now)
  const kept = find(rp.state, 'cake:bake@done')
  assert.ok(kept, 'the acknowledged take-out survives the re-plan')
  assert.equal(kept.participantId, other)
  assert.equal(kept.acknowledgedAt, now)
  assert.ok(!dueInterrupts(rp.state, now).some((d) => d.uuid === 'cake:bake@done'), 'an acknowledged appointment does not interrupt again')
  const started = applyEvent(rp.state, { type: 'taskStarted', at: now + 1000, participantId: other, uuid: 'cake:bake@done' })
  assert.ok(!started.ignored, started.reason)
  assert.equal(find(started.state, 'cake:bake@done').status, 'started')
})

test('applyEvent ignores events about items the plan no longer has instead of throwing', () => {
  const state = bakedCake()
  const at = find(state, 'cake:bake').passiveUntil
  for (const type of ['taskStarted', 'taskDone', 'taskPaused', 'taskProgress', 'appointmentAcknowledged']) {
    const r = applyEvent(state, { type, at, participantId: '0', uuid: 'cake:gone@done', units: 1 })
    assert.equal(r.ignored, true, type)
    assert.equal(r.replanNeeded, false, type)
    assert.equal(r.state, state, `${type}: state unchanged`)
    assert.match(r.reason, /unknown item 'cake:gone@done'/)
  }
  assert.throws(() => applyEvent(state, { type: 'taskStarted', at, participantId: '0' }), /uuid required/)
})
