// Diagnostics agree with the plan they come with (docs/sim-findings.md N12).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeWindows } from '../src/planner/windows.js'
import { repairSpread, repairDelay } from '../src/planner/repair.js'

const T0 = Date.UTC(2026, 9, 11, 17)

function tinyGraph(serveInSeconds) {
  const serve = T0 + serveInSeconds * 1000
  const tasks = {
    cook: { id: 'cook', dishId: 'd', kind: 'work', active: 600, passive: 0 },
    'serve:d': { id: 'serve:d', dishId: 'd', kind: 'sink', active: 0, passive: 0, serveWindow: { earliest: serve, target: serve, latest: serve + 60_000 } },
  }
  return { tasks, order: ['cook', 'serve:d'], edges: [{ from: 'cook', to: 'serve:d', kind: 'fs' }], dishes: [{ id: 'd', sinkId: 'serve:d', serveTime: serve }], buffers: [], sequences: [] }
}

test('"cannot finish on time even with unlimited people" is said only when the earliest finish is past the serve window', () => {
  // 10 min of work, served in 11 min: it fits, although the 5 min slack before the deadline puts the latest start
  // before now (the old test, ES > LS, called this infeasible on plans that were on time)
  const fits = computeWindows(tinyGraph(660), T0, { slackBuffer: 300 })
  assert.ok(fits.windows.cook.LS < fits.windows.cook.ES, 'the latest start with slack is already past')
  assert.equal(fits.criticalPathInfeasible, false)
  assert.equal(fits.criticalShortfall, 0)
  // served in 8 min: one minute short of the end of the serve window even with nobody waiting for anything
  const short = computeWindows(tinyGraph(480), T0, { slackBuffer: 300 })
  assert.equal(short.criticalPathInfeasible, true)
  assert.equal(short.criticalShortfall, 60)
})

test('the spread of batches is reported from half a minute over the hold, a delay in whole minutes rounded up', () => {
  const graph = { dishes: [{ id: 'd', title: 'Buns', hold: 600, serveTime: T0, lateTolerance: 0, sinkId: 'serve:d' }] }
  const spread = (s) => repairSpread({ graph, result: { dishes: [{ dishId: 'd', spread: s }] } })
  assert.deepEqual(spread(600.4), [], '"10 min apart, 0 min more than the 10 min hold" is not a finding')
  assert.equal(spread(660).length, 1)
  const delay = repairDelay({ graph, session: { t0: T0 }, result: { dishes: [{ dishId: 'd', plannedServeRel: 20 }] } })
  assert.match(delay[0].message, /serve 1 min later/)
})

test('a dish whose steps are all done was served when they were over: a later re-plan does not call it late', async () => {
  const { cakeGraph } = await import('./fixtures/cake.graph.js')
  const { plan } = await import('../src/planner/index.js')
  const { defaultInventory } = await import('../src/inventory.js')
  const serve = T0 + 3600_000
  const graph = cakeGraph(serve)
  const session = { id: 'c', startTime: T0, dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: serve }], participants: [{ id: '0', name: 'Host' }], inventory: defaultInventory(), policy: { seed: 1 } }
  // every step done, the last one five minutes before the serve; the re-plan runs half an hour after it (washing-up)
  const steps = graph.order.filter((id) => graph.tasks[id].kind !== 'sink')
  const done = steps.map((taskId, i) => ({ taskId, participantId: '0', start: T0 + i * 60_000, end: i === steps.length - 1 ? serve - 300_000 : T0 + (i + 1) * 60_000 }))
  const p = plan(graph, session, { frozen: { done, running: [] }, now: serve + 1800_000, mode: 'online', budgetMs: 0 })
  assert.equal(p.dishes[0].late, 0)
  assert.equal(p.dishes[0].plannedServe, serve)
  assert.deepEqual(p.diagnostics.filter((d) => /^(LATE|REPAIR_|CRITICAL_PATH)/.test(d.code)).map((d) => d.code), [])
})
