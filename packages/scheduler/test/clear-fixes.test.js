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

// ---- L1: finished food keeps its container until the serve -------------------------------------------------------
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const recipes = path.resolve(here, '../../server/src/recipes')
const readRecipe = (id) => fs.readFileSync(path.join(recipes, `${id}.xml`), 'utf8')
const SERVE = Date.UTC(2026, 9, 12, 18)

function planOf(ids, { cooks = 2, seed = 1 } = {}) {
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal'].slice(0, cooks).map((name) => ({ id: name, name })),
    policy: { miseEnPlace: true, searchBudgetMs: 0, seed },
  }
  return planSession({ recipes: Object.fromEntries(ids.map((id) => [id, readRecipe(id)])), operationsXml: readRecipe('operations'), session, DOMParser })
}

/** For every dish: the containers that hold its finished food (reserved tools of the last steps and of their
 *  producers, not given back by the last step) must not be cleaned or used by other work before the serve. */
function containerViolations(res) {
  const { graph, plan } = res
  const items = plan.lanes.flatMap((l) => l.items).filter((it) => it.kind !== 'blocked')
  const out = []
  for (const gd of graph.dishes) {
    const serve = plan.dishes.find((d) => d.dishId === gd.id).plannedServe
    const finals = graph.edges.filter((e) => e.to === gd.sinkId).map((e) => graph.tasks[e.from])
    for (const f of finals) {
      const chain = new Set([f.id, ...graph.edges.filter((e) => e.to === f.id).map((e) => e.from)])
      const returned = new Set(f.returnsTools || [])
      const held = new Map() // instance → first time the chain uses it
      for (const it of items.filter((x) => chain.has(x.taskId.replace(/#b\d+$/, '')) || chain.has(x.taskId))) {
        for (const ref of it.tools || []) {
          const tool = [...chain].map((id) => graph.tasks[id]).flatMap((t) => t.tools || []).find((x) => x.type === ref.type)
          if (tool && tool.mode === 'reserved' && !returned.has(ref.type) && !held.has(ref.instanceId)) held.set(ref.instanceId, it.start)
        }
      }
      for (const [inst, from] of held) {
        for (const it of items) {
          if (it.start < from || it.start >= serve) continue
          const mine = chain.has(it.taskId)
          const cleaning = it.kind === 'cleaning' && it.taskId.startsWith(`clean:${inst}:`)
          const uses = (it.tools || []).some((r) => r.instanceId === inst)
          if (cleaning || (uses && !mine)) out.push(`${inst} held for ${f.id} but ${it.taskId} at ${new Date(it.start).toISOString().slice(11, 19)}`)
        }
      }
    }
  }
  return out
}

for (const ids of [['buns', 'negroni'], ['tomato-soup', 'sandwich'], ['cheese-cake', 'tiramisu']]) {
  test(`finished food keeps its container until the serve: ${ids.join(' + ')} (review L1)`, () => {
    assert.deepEqual(containerViolations(planOf(ids)), [])
  })
}

test('the two transfer-to-rack batches of the buns use two different racks (review L1)', () => {
  const res = planOf(['buns', 'negroni'])
  const racks = res.plan.lanes.flatMap((l) => l.items).filter((it) => /^buns:transfer-to-rack#b\d+$/.test(it.taskId))
    .map((it) => (it.tools || []).find((r) => r.type === 'cooling-rack')?.instanceId)
  assert.equal(racks.length, 2)
  assert.notEqual(racks[0], racks[1])
})

// ---- finding 15 / L3: the float window under mise en place -------------------------------------------------------
// (rule changed at the user's request: a start is pushed back only when its result would spoil or when starting early
// ties something up, a container of its own, an appliance or a timer; the float window applies to those only)
test('with mise en place, floating work that ties something up starts at most the float window before its latest start; other work when it can (review L3)', () => {
  const res = planOf(['buns', 'negroni'])
  const items = res.plan.lanes.flatMap((l) => l.items)
  // peeling the orange takes no container and the peel keeps: it is not held back, it goes with the opening prep
  const peel = items.find((it) => it.taskId === 'negroni-2:peel-orange' && it.kind === 'work')
  const express = items.find((it) => it.taskId === 'negroni-2:express-peel' && it.kind === 'work')
  assert.ok(peel && express)
  assert.ok(peel.start <= res.plan.startTime + 30 * 60_000, `peel-orange starts ${Math.round((peel.start - res.plan.startTime) / 60000)} min into the session`)
  // the preheat (an appliance) is still not started more than the float window before the oven is used
  const pre = items.find((it) => it.taskId === 'buns:bake-buns.preheat' && it.kind === 'work')
  const firstIn = Math.min(...items.filter((it) => /^buns:bake-buns\.in#/.test(it.taskId) && it.kind === 'work').map((it) => it.start))
  assert.ok(firstIn - pre.start <= 3600_000, `the preheat starts ${Math.round((firstIn - pre.start) / 60000)} min before the first sheet goes in`)
})
