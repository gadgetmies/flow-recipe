// Decision C2 (N5 in docs/sim-findings.md): a cook for the end of every timer, planned ahead.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate } from '../scripts/plan-audit.mjs'
import { audit } from '../scripts/plan-audit-checks.mjs'

const items = (plan) => plan.lanes.flatMap((l) => l.items)
const clock = (ms) => new Date(ms).toISOString().slice(11, 19)
/** The first item that takes a timer's result: the note booked at its end, or a step that follows it. */
function takerOf(plan, graph, taskId) {
  const end = Math.max(...items(plan).filter((it) => it.taskId === taskId && it.passiveUntil).map((it) => it.passiveUntil))
  const next = new Set(graph.edges.filter((e) => e.from === taskId && e.kind === 'fs').map((e) => e.to))
  const takers = items(plan).filter((it) => (it.kind === 'appointment' || it.kind === 'work') && (it.uuid === `${taskId}@done` || next.has(it.taskId))).sort((a, b) => a.start - b.start)
  return { end, first: takers[0] }
}

// A step pinned to the end of one timer that starts the next (the ganache comes off the heat and goes into the fridge;
// the cake leaves the oven and cools in its mould) got no cook for its own timer: nobody was told when it was over.
test('layer cake, 1 cook: the timer of a step that itself follows a timer has its cook too', () => {
  const built = buildSession({ dishes: [['layer-cake', '18:00']], cooks: 1 })
  const { draft } = planAndSimulate(built)
  assert.deepEqual(audit({ ...built, plan: draft, phase: 'draft' }).filter((v) => v.check === 'TIMER').map((v) => v.detail), [])
  for (const id of ['layer-cake:chill-ganache', 'layer-cake:cool-in-mould#b1']) {
    const { end, first } = takerOf(draft, built.graph, id)
    assert.ok(first, `${id}: somebody is booked`)
    assert.ok(first.start >= end - 1000 && first.start <= end + 300_000, `${id} ends ${clock(end)}, ${first.uuid} at ${clock(first.start)}`)
  }
})

// One cook, two things on the hob: the glogg was put on to boil at a moment when its end fell into another booked step,
// and the plan said "it will be an interrupt". A timer now starts when someone can be there at its end.
test('cheese cake, 1 cook: a timer starts when someone can be there at its end', () => {
  const built = buildSession({ dishes: [['cheese-cake', '18:00']], cooks: 1 })
  const { draft } = planAndSimulate(built)
  assert.deepEqual(draft.diagnostics.filter((d) => d.code === 'NO_APPOINTMENT_HOLDER').map((d) => d.message), [])
  assert.equal(draft.dishes[0].late, 0)
  for (const id of ['cheese-cake:boil-glogg-for-filling', 'cheese-cake:boil-glogg-for-glaze']) {
    const { end, first } = takerOf(draft, built.graph, id)
    assert.ok(first && first.start >= end - 1000 && first.start <= end + 120_000, `${id} ends ${clock(end)}, taken ${first ? clock(first.start) : 'never'}`)
  }
})

// Heating on the hob (milk, cream with chocolate) is looked at while it heats, like boiling
test('heating on the hob is monitored', () => {
  const { graph } = buildSession({ dishes: [['layer-cake', '18:00']], cooks: 1 })
  const t = graph.tasks['layer-cake:melt-ganache']
  assert.equal(t.attention, 'monitored')
  assert.equal(t.checkInterval, 120)
})
