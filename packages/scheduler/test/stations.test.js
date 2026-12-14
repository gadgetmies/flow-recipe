// One cook per work place (spec §3.4): the kitchen has two counter places, one sink, one bar, one hob and one oven door
// place (for the hands-on part only: putting a sheet in, not the bake). Others
// may drop things off there (gathering, getting tools out, putting back), but do not work there at the same time.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { simulate } from '../src/sim/index.js'
import { defaultInventory } from '../src/inventory.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const SERVE = Date.UTC(2026, 9, 12, 18, 0, 0)
const PLACES = Object.fromEntries(defaultInventory().stations.map((s) => [s.type, s.count]))

function run(ids, cooks) {
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal', 'Dee'].slice(0, cooks).map((name) => ({ id: name, name })),
    policy: { miseEnPlace: true, searchIterations: 0, replanBudgetMs: 600000 }, // the iteration cap ends a re-plan's search, never the clock
  }
  return { session, ...planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml: read('operations'), session, DOMParser }) }
}

/** The most cooks working at each station at once (actual times when the plan has them); `slack` ms of overlap allowed. */
function crowding(plan, graph, slack = 1000) {
  const ev = []
  for (const lane of plan.lanes) for (const it of lane.items) {
    if (!['work', 'resume', 'cleaning', 'appointment'].includes(it.kind)) continue
    if (String(it.uuid).endsWith('@done')) continue // "the time is up": a note for whoever starts the next step, not work at the place
    const t = graph.tasks[it.taskId]
    if (t && (t.gather || t.setUp || t.putBack)) continue
    const st = it.context?.station
    if (!PLACES[st]) continue
    const s = (it.actualStart || it.start) + slack, e = (it.actualEnd || it.end) - slack
    if (e <= s) continue
    ev.push([s, 1, st, it.uuid], [e, -1, st, it.uuid])
  }
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cur = {}, most = {}, at = {}
  for (const [t, d, st, uuid] of ev) {
    cur[st] = (cur[st] || 0) + d
    if (cur[st] > (most[st] || 0)) { most[st] = cur[st]; at[st] = `${new Date(t).toISOString().slice(11, 19)} ${uuid}` }
  }
  return { most, at }
}

test('a plan never has more cooks working at a station than it has places', () => {
  for (const [ids, cooks] of [[['buns', 'negroni'], 3], [['buns', 'tiramisu', 'negroni'], 3], [['cheese-cake', 'tiramisu'], 4]]) {
    const { plan, graph } = run(ids, cooks)
    const { most, at } = crowding(plan, graph)
    for (const [st, n] of Object.entries(most)) assert.ok(n <= PLACES[st], `${ids.join('+')}, ${cooks} cooks: ${n} at the ${st} (${at[st]})`)
    for (const d of plan.dishes) assert.equal(d.late, 0, `${d.dishId} late`)
  }
})

test('the simulated cooks wait for a free place too', () => {
  const { session, plan, graph, catalogue } = run(['buns', 'negroni'], 3)
  const res = simulate({ session: { ...session, startTime: plan.startTime }, catalogue, graph, draft: plan, seed: 1 })
  // the simulation runs in 5 s ticks: a cook may start in the tick another one finishes
  const { most, at } = crowding(res.finalPlan, graph, 5000)
  for (const [st, n] of Object.entries(most)) assert.ok(n <= PLACES[st], `${n} at the ${st} (${at[st]})`)
})

test('one sink: two simulated cooks never wash up at the same time', () => {
  // washing-up steps are made by the planner, not by the recipe: the simulator gave them no place, so a cook whose
  // wash was pushed back by a late step stood at the sink with the one already there
  const { session, plan, graph, catalogue } = run(['tomato-soup', 'sandwich'], 3)
  for (const seed of [2, 3, 6]) {
    const res = simulate({ session: { ...session, startTime: plan.startTime }, catalogue, graph, draft: plan, seed })
    const { most, at } = crowding(res.finalPlan, graph, 5000)
    assert.ok((most.sink || 0) <= PLACES.sink, `seed ${seed}: ${most.sink} at the sink (${at.sink})`)
  }
})
