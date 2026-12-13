import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'

import { simulate, createSimulation } from '../src/sim/index.js'
import { defaultInventory } from '../src/inventory.js'
import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe } from '../src/recipe/index.js'
import { buildGraph } from '../src/graph/index.js'
import { plan } from '../src/planner/index.js'
import { cakeGraph } from './fixtures/cake.graph.js'

const SERVE = Date.UTC(2026, 9, 11, 18, 0, 0)

function cakeConfig(seed = 7) {
  const session = {
    id: 's',
    startTime: null,
    now: null,
    dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: SERVE }],
    participants: [
      { id: '0', name: 'Host' },
      { id: 'p2', name: 'Bea' },
    ],
    inventory: defaultInventory(),
    // zero search budgets: the plan is then a deterministic dispatch, independent of machine speed
    policy: { seed, searchBudgetMs: 0, replanBudgetMs: 0 },
  }
  return { session, catalogue: null, graph: cakeGraph(SERVE), seed, speedNoise: 0.25, lateStartProbability: 0.1 }
}

test('createSimulation advanced in small steps agrees with simulate (seed 7, cake fixture)', () => {
  const whole = simulate(cakeConfig())

  const sim = createSimulation(cakeConfig())
  assert.equal(sim.now, sim.startTime)
  assert.equal(sim.done, false)
  assert.equal(sim.tick, 5000)
  let steps = 0
  while (!sim.done) {
    const r = sim.step(1234) // deliberately not a multiple of the tick
    assert.ok(r.state.plan.lanes.length > 0)
    assert.ok(++steps < 100_000, 'the stepwise simulation terminates')
  }
  assert.deepEqual(sim.metrics, whole.metrics)
  assert.deepEqual(sim.log, whole.log)
  // the plan itself: lanes and dishes (plan.report carries wall-clock search statistics, computedAt is Date.now())
  assert.deepEqual(sim.result().finalPlan.lanes, whole.finalPlan.lanes)
  assert.deepEqual(sim.result().finalPlan.dishes, whole.finalPlan.dishes)
  assert.equal(sim.result().events.length, whole.events.length)
  assert.equal(sim.entries.length, sim.log.length)
  assert.ok(sim.entries.every((e, i) => sim.log[i].endsWith(e.text) && Number.isFinite(e.at)))
  assert.ok(sim.metrics.events > 1 && sim.metrics.replans >= 1)

  // once done, further steps are no-ops
  const again = sim.step(60_000)
  assert.equal(again.done, true)
  assert.deepEqual(again.metrics, whole.metrics)

  // the same seed yields the same run; run() equals the stepped run too
  assert.deepEqual(createSimulation(cakeConfig()).run().metrics, whole.metrics)
  assert.notDeepEqual(simulate(cakeConfig(8)).log, whole.log)
})

// Regression: when a take-out's timer had gone off and an interrupt paused somebody for it, the re-plan dropped the
// synthetic `…@done` appointment; the simulator then acknowledged / started an item the plan no longer had and threw
// "applyEvent(appointmentAcknowledged): unknown item 'bday-cake:heat-oat-milk@done'". Seeds 11, 13 and 14 failed
// that way with zero search budgets (deterministic plans).
test('the birthday cake simulates to the end for seeds that used to lose a due take-out appointment', () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../server/src/recipes')
  const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
  const catalogue = loadCatalogue(read('operations'), { DOMParser })
  const session = {
    id: 'c', startTime: null, now: null,
    dishes: [{ id: 'bday-cake', recipe: parseRecipe(read('bday-cake'), { DOMParser, id: 'bday-cake' }), serveTime: Date.UTC(2026, 9, 12, 18) }],
    participants: [{ id: 'Ada', name: 'Ada' }, { id: 'Bea', name: 'Bea' }],
    inventory: defaultInventory(),
    policy: { miseEnPlace: true, searchBudgetMs: 0, replanBudgetMs: 0 },
  }
  const graph = buildGraph(session, catalogue)
  const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
  const work = new Set(['work', 'cleaning', 'resume', 'appointment', 'check'])
  for (const seed of [11, 13, 14]) {
    const res = simulate({ session: { ...session, startTime: draft.startTime }, catalogue, graph, seed, speedNoise: 0.25, lateStartProbability: 0.1 })
    const left = res.finalPlan.lanes.flatMap((l) => l.items).filter((it) => work.has(it.kind) && it.status !== 'done')
    assert.deepEqual(left.map((it) => it.uuid), [], `seed ${seed}: every item done`)
    // every take-out appointment was handled (a synthetic `@done` one or a follow-up step pinned to the timer)
    const appointments = res.finalPlan.lanes.flatMap((l) => l.items).filter((it) => it.kind === 'appointment')
    assert.ok(appointments.length > 0 && appointments.every((it) => it.status === 'done'), `seed ${seed}: every appointment was handled`)
    assert.ok(!res.log.some((line) => / ignored: unknown item /.test(line)), `seed ${seed}: the simulator only reports on items the plan has`)
    assert.ok(Number.isFinite(res.metrics.lateness['bday-cake']))
  }
})

// A run where everybody works exactly as planned must serve on time. It did not: the simulator made a streaming
// consumer (placing buns on the sheet) wait until its producer (rolling) had finished, every re-plan during cooking
// forgot the earlier internal targets the draft needed to be on time, and the plans aimed at the end of the 5 min
// late tolerance rather than at the serve time. A cake for 18:00 was ready at 18:19.
test('a perfect run is ready at the serve time: streaming hand-offs overlap and re-plans keep the earlier targets', () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../server/src/recipes')
  const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
  const catalogue = loadCatalogue(read('operations'), { DOMParser })
  for (const ids of [['bday-cake'], ['buns', 'negroni']]) {
    const session = {
      id: 'c', startTime: null, now: null,
      dishes: ids.map((id, i) => ({ id, recipe: parseRecipe(read(id), { DOMParser, id }), serveTime: Date.UTC(2026, 9, 12, 18) + i * 600_000 })),
      participants: [{ id: 'Ada', name: 'Ada' }, { id: 'Bea', name: 'Bea' }],
      inventory: defaultInventory(),
      policy: { miseEnPlace: true, searchBudgetMs: 0, replanBudgetMs: 0 },
    }
    const graph = buildGraph(session, catalogue)
    const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
    for (const d of draft.dishes) assert.ok(d.behind <= 60, `${d.dishId}: planned ${d.behind} s after its serve time`)
    const res = simulate({ session: { ...session, startTime: draft.startTime }, catalogue, graph, seed: 1, speedNoise: 0, lateStartProbability: 0 })
    // the planner counts a minute past the serve time as on target; the simulator adds its 5 s ticks
    for (const [dish, late] of Object.entries(res.metrics.lateness)) assert.ok(late <= 90, `${ids.join('+')}: ${dish} ready ${late} s after its serve time`)
  }
})
