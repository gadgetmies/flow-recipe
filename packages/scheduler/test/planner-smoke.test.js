import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'

import { cakeGraph as graphFixture } from './fixtures/cake.graph.js'

test('plans a small cake graph for two participants with an oven appointment', () => {
  const serve = Date.UTC(2026, 9, 11, 18, 0, 0)
  const graph = graphFixture(serve)
  const session = {
    id: 's', startTime: null, now: null,
    dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: serve }],
    participants: [{ id: '0', name: 'Host' }, { id: 'p2', name: 'Bea' }],
    inventory: defaultInventory(), policy: {},
  }
  const p = plan(graph, session)
  assert.equal(p.mode, 'offline')
  assert.equal(p.lanes.length, 2)
  const all = p.lanes.flatMap((l) => l.items)
  const bake = all.find((it) => it.taskId === 'cake:bake' && it.kind === 'work')
  const takeOut = all.find((it) => it.taskId === 'cake:take-out')
  assert.ok(bake, 'bake placed')
  assert.ok(takeOut, 'take-out placed')
  assert.equal(takeOut.kind, 'appointment')
  assert.equal(takeOut.start, bake.passiveUntil)
  assert.ok(bake.timer && bake.timer.firesAt === bake.passiveUntil, 'bake carries a timer')
  const cakeDish = p.dishes[0]
  assert.ok(cakeDish.plannedServe <= serve + 300000, `served in window: ${new Date(cakeDish.plannedServe).toISOString()}`)
  assert.ok(!p.diagnostics.some((d) => d.code === 'INVARIANT' || d.code === 'DEADLOCK'), JSON.stringify(p.diagnostics))
  // start time is derived and before serve
  assert.ok(p.startTime < serve)
  // every task present
  for (const id of Object.keys(graph.tasks)) if (graph.tasks[id].kind !== 'sink') assert.ok(all.some((it) => it.taskId === id), `item for ${id}`)
})

// (one bowl used to mean a wash between the flour, the sugar and the batter; the scheduler now follows the food: both
// are measured into the bowl the batter is mixed in, so nothing has to be washed and nothing is stuck)
test('one bowl is enough when the food stays in it', () => {
  const serve = Date.UTC(2026, 9, 11, 18, 0, 0)
  const graph = graphFixture(serve)
  const inv = defaultInventory()
  inv.tools.find((t) => t.type === 'bowl').count = 1
  const session = { id: 's', dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: serve }], participants: [{ id: '0', name: 'Host' }], inventory: inv, policy: {} }
  const p = plan(graph, session)
  const all = p.lanes.flatMap((l) => l.items)
  assert.ok(!p.diagnostics.some((d) => d.code === 'DEADLOCK' || d.code === 'INVARIANT'), JSON.stringify(p.diagnostics))
  const bowls = new Set(all.flatMap((it) => it.tools || []).filter((t) => t.type === 'bowl').map((t) => t.instanceId))
  assert.deepEqual([...bowls], ['bowl#1'])
  for (const d of p.dishes) assert.equal(d.late, 0)
})

test('a session without cooks yields an empty draft with a diagnostic, not an exception', () => {
  const serve = Date.UTC(2026, 9, 11, 18, 0, 0)
  const graph = graphFixture(serve)
  const p = plan(graph, { id: 's', dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: serve }], participants: [], inventory: defaultInventory(), policy: {} })
  assert.equal(p.lanes.length, 0)
  assert.ok(p.diagnostics.some((d) => d.code === 'NO_PARTICIPANTS'))
  assert.equal(p.dishes.length, 1)
})
