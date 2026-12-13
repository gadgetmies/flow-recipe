// Per-batch production line and oven timing (docs/handoff-batching.md, spec §3.3, §5.2–§5.5): sheet-sized batches
// unlock the next steps, rolling is split per sheet, each sheet bakes in its own oven slot, sheet 1 goes in first and
// the oven is hot when it does — in the draft and in a simulated run, for the kitchen view's default session (buns +
// Rum Negroni, 2 cooks) and with 3 cooks.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'

import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe } from '../src/recipe/index.js'
import { buildGraph } from '../src/graph/index.js'
import { plan, ovenWait } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'
import { createSimulation } from '../src/sim/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const read = (id) => fs.readFileSync(path.resolve(here, '../../server/src/recipes', `${id}.xml`), 'utf8')
const catalogue = loadCatalogue(read('operations'), { DOMParser })
const SERVE = Date.UTC(2026, 9, 11, 18)
const OVEN_LATE_TOLERANCE = 300

function kitchen(cooks, seed = 1) {
  const dishes = ['buns', 'negroni'].map((id, i) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: SERVE + i * 600_000, earlyTolerance: 0, lateTolerance: 300_000 }))
  const session = {
    id: 'kitchen', startTime: null, now: null, dishes,
    participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, speed: 1, role: 'cook' })),
    inventory: defaultInventory(),
    // the kitchen view's budgets: the iteration caps end the searches, so plans are deterministic per seed
    policy: { seed, cleaning: 'shared', miseEnPlace: true, searchBudgetMs: 60000, replanBudgetMs: 60000 },
  }
  return { session, graph: buildGraph(session, catalogue) }
}

const items = (p) => p.lanes.flatMap((l) => l.items)
const startOf = (p, id) => { const it = items(p).find((x) => x.taskId === id && (x.kind === 'work' || x.kind === 'appointment')); return it ? it.actualStart || it.start : null }
const sheetsIn = (p) => [1, 2, 3, 4].map((b) => startOf(p, `buns:bake-buns.in#b${b}`))

test('graph: rolling is split per sheet; a sheet needs only its own units of an unsplit producer', () => {
  const { graph } = kitchen(2)
  const rolls = Object.values(graph.tasks).filter((t) => t.recipeTaskId === 'roll-buns')
  assert.deepEqual(rolls.map((t) => [t.id, t.units]), [1, 2, 3, 4].map((b) => [`buns:roll-buns#b${b}`, 16]))
  // the dough split hands the bowl back, so it stays one task; sheet 2's rolling needs dough pieces 17–32 of it
  const e = graph.edges.find((x) => x.kind === 'stream' && x.from === 'buns:split-dough' && x.to === 'buns:roll-buns#b2')
  assert.ok(e)
  assert.deepEqual(e.units, { from: 16, to: 32, of: 64 })
  const pu = graph.tasks['buns:split-dough'].perUnit
  assert.equal(e.lag, pu * 17 + e.handoff)
  assert.equal(e.ffLag, graph.tasks['buns:roll-buns#b2'].perUnit - pu * 32)
})

for (const cooks of [2, 3]) {
  test(`${cooks} cooks, draft: sheets go in in order, sheet 1 first, the oven hot at most ${OVEN_LATE_TOLERANCE} s before it`, () => {
    const { session, graph } = kitchen(cooks)
    const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
    assert.ok(!draft.diagnostics.some((d) => ['INVARIANT', 'DEADLOCK', 'INCOMPLETE', 'LATE', 'NO_APPOINTMENT_HOLDER'].includes(d.code)), draft.diagnostics.map((d) => d.code).join(','))
    const ins = sheetsIn(draft)
    for (let i = 1; i < ins.length; i++) assert.ok(ins[i - 1] <= ins[i], `sheet ${i} goes in before sheet ${i + 1}`)
    // sheet-first, not stage by stage: sheets 1–2 are sprinkled before sheets 3–4 are (with three cooks a free cook may
    // place sheet 3 while another sprinkles sheet 1: that is the line working, not stage by stage)
    const endOf = (p, id) => Math.max(...p.lanes.flatMap((l) => l.items).filter((it) => it.taskId === id && it.kind === 'work').map((it) => it.end))
    for (const a of [1, 2]) for (const b of [3, 4]) assert.ok(endOf(draft, `buns:sprinkle-pearl-sugar#b${a}`) <= startOf(draft, `buns:sprinkle-pearl-sugar#b${b}`), `sheet ${a} sprinkled before sheet ${b}`)
    const w = ovenWait(draft, graph).list[0]
    assert.ok(w.wait >= 0 && w.wait <= OVEN_LATE_TOLERANCE, `oven waits ${w.wait} s`)
    for (const d of draft.dishes) assert.equal(d.late, 0, d.dishId)
  })

  test(`${cooks} cooks, simulated (seed 1): sheet 1 goes in first and the oven waits no longer than ${OVEN_LATE_TOLERANCE} s`, () => {
    const { session, graph } = kitchen(cooks)
    const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
    const sim = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed: 1, speedNoise: 0.25, lateStartProbability: 0.1 })
    while (!sim.done) sim.step(60_000)
    const p = sim.state.plan
    const ins = sheetsIn(p)
    // sheet 1 goes in with the first round: when the draft has two cooks put sheets 1 and 2 in at the same moment, the
    // simulated noise decides which door-opening comes first
    const planned = sheetsIn(draft)
    if (planned[0] < planned[1]) assert.equal(Math.min(...ins), ins[0], 'sheet 1 goes in first')
    else assert.ok(ins[0] - Math.min(...ins) <= 60_000, 'sheet 1 goes in with the first round')
    assert.ok(Math.max(ins[0], ins[1]) < Math.min(ins[2], ins[3]), 'sheets 1–2 go in before sheets 3–4')
    const w = ovenWait(p, graph).list[0]
    assert.ok(w.wait <= OVEN_LATE_TOLERANCE, `oven waits ${w.wait} s`)
    for (const [dish, late] of Object.entries(sim.metrics.lateness)) assert.ok(late <= 300, `${dish} is ${late} s late`)
  })
}
