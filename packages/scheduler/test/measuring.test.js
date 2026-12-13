// Measuring steps get an instrument and a container from the kitchen (graph/measuring.js), and with mise en place every
// trip that takes ingredients out has a step that puts them back (graph/mise.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { completionFollowUps } from '../src/planner/windows.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const operationsXml = read('operations')
const SERVE = Date.UTC(2026, 9, 12, 18, 0, 0)

function run(ids, n, policy = {}) {
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal'].slice(0, n).map((name) => ({ id: name, name })),
    policy: { searchIterations: 0, ...policy },
  }
  return planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml, session, DOMParser })
}
const items = (plan) => plan.lanes.flatMap((l) => l.items.map((it) => ({ ...it, lane: l.participantId })))
const types = (task) => task.tools.map((t) => `${t.type}:${t.mode}`)

test('a measuring step names a real instrument and container: never "into the kitchen scale"', () => {
  const { graph } = run(['buns', 'negroni'], 2)
  const t = graph.tasks
  // volume without an instrument in the recipe: the measuring jug, poured into the bowl the recipe names
  assert.ok(types(t['buns:measure-milk']).includes('jug:active'))
  assert.equal(t['buns:measure-milk'].instructions, 'Measure 0.5 l milk in the measuring jug and pour it into the large bowl.')
  // mass on the recipe's scale, into a cup the kitchen offers (the next step's large bowl already holds the milk)
  assert.deepEqual(types(t['buns:measure-yeast']), ['kitchen-scale:active', 'cup:reserved'])
  assert.equal(t['buns:measure-yeast'].instructions, 'Weigh 50 g yeast into a cup on the kitchen scale.')
  // 900 g of flour does not fit a cup
  assert.ok(types(t['buns:measure-flour']).includes('bowl:reserved'))
  for (const task of Object.values(t)) assert.doesNotMatch(task.instructions || '', /into (the )?kitchen scale/)
  // pieces are counted, ounces measured with the jigger, dashes as they are
  assert.equal(t['buns:measure-eggs-for-dough'].instructions, 'Count out 2 eggs.')
  assert.ok(types(t['negroni-2:measure-rum']).includes('jigger:active'))
  assert.match(t['negroni-2:measure-bitters'].instructions, /^Measure 2 dashes of orange bitters/)
})

test('amounts for the same next step share one container; the next step\'s own empty bowl is used directly', () => {
  const { graph, plan } = run(['buns', 'negroni'], 2)
  const t = graph.tasks
  const sugarCup = t['buns:measure-sugar'].tools.find((x) => x.type === 'cup')
  const cardamomCup = t['buns:measure-cardamom'].tools.find((x) => x.type === 'cup')
  assert.ok(sugarCup.shared && sugarCup.shared === cardamomCup.shared)
  assert.match(t['buns:measure-sugar'].instructions, /the cardamom goes in the same cup/)
  // the dispatcher puts them in the same cup instance, and so for the three spirits of the drink
  const inst = (taskId, type) => items(plan).find((it) => it.taskId === taskId && it.kind === 'work').tools.find((x) => x.type === type).instanceId
  assert.equal(inst('buns:measure-sugar', 'cup'), inst('buns:measure-cardamom', 'cup'))
  assert.equal(new Set(['rum', 'campari', 'vermouth'].map((x) => inst(`negroni-2:measure-${x}`, 'cup'))).size, 1)
  // a step that takes its inputs in an empty bowl of its own gets them weighed straight into it: no extra container
  const cake = run(['layer-cake'], 2).graph.tasks
  assert.match(cake['layer-cake:measure-flour'].instructions, /^Weigh 220 g flour into the bowl for the dry ingredients on the kitchen scale; the baking powder/)
})

test('with mise en place every take-out has a put-back after the last use, and the take-out says nothing about it', () => {
  const { graph, plan } = run(['buns', 'negroni'], 2, { miseEnPlace: true })
  const trips = Object.values(graph.tasks).filter((x) => x.gather)
  const backs = Object.values(graph.tasks).filter((x) => x.putBack)
  assert.equal(backs.length, trips.length)
  for (const g of trips) {
    assert.doesNotMatch(g.instructions, /put back|use within/i)
    const back = backs.find((b) => b.takenOutBy === g.id)
    assert.ok(back, `${g.id} has a put-back`)
    assert.equal(back.storage, g.storage)
    // after every step the trip feeds (the uses), and it feeds nothing itself
    for (const e of graph.edges.filter((x) => x.from === g.id && x.kind === 'fs' && x.to !== back.id)) {
      assert.ok(graph.edges.some((x) => x.from === e.to && x.to === back.id && x.kind === 'fs'), `${back.id} after ${e.to}`)
    }
    assert.ok(!graph.edges.some((e) => e.from === back.id))
  }
  assert.equal(graph.tasks['mise:put-back:fridge:1'].instructions, 'Put the milk, yeast, egg and butter back in the fridge.')
  assert.equal(graph.tasks['mise:put-back:spice-rack'].instructions, 'Put the cardamom back on the spice rack.')
  // cold ingredients go back soon after their last use; every put-back is in the plan
  const all = items(plan).filter((it) => it.kind !== 'blocked')
  for (const b of backs) {
    const it = all.find((x) => x.taskId === b.id)
    assert.ok(it, `${b.id} is planned`)
    if (!b.backWithin) continue
    const last = Math.max(...graph.edges.filter((e) => e.to === b.id).map((e) => Math.max(...all.filter((x) => x.taskId === e.from).map((x) => x.end))))
    assert.ok(it.start - last <= b.backWithin * 1000, `${b.id} ${Math.round((it.start - last) / 1000)} s after the last use`)
  }
  // the dishes are still on time
  for (const d of plan.dishes) assert.equal(d.late, 0, `${d.dishId} late`)
  // a put-back is never taken for the take-out appointment of a timed step before it
  for (const f of completionFollowUps(graph).values()) assert.ok(!graph.tasks[f].putBack, f)
})

test('without mise en place there are no take-out trips and so no put-backs', () => {
  const { graph } = run(['buns', 'negroni'], 2)
  assert.ok(!Object.values(graph.tasks).some((x) => x.putBack || x.gather))
})

test('gathering reads naturally and getting out tools takes longer for more pieces', () => {
  const { graph } = run(['buns', 'negroni'], 2, { miseEnPlace: true })
  assert.equal(graph.tasks['mise:gather-fruit-bowl'].instructions, 'Gather orange from the fruit bowl and set it out on the counter.')
  assert.equal(graph.tasks['mise:gather-pantry'].instructions, 'Gather sugar and white bread flour from the pantry and set them out on the counter.')
  // 4 baking sheets and 2 cooling racks: six pieces, not two tool types
  const bake = graph.tasks['mise:get-out:bakeware']
  assert.match(bake.instructions, /4 baking sheets and 2 cooling racks/)
  assert.equal(bake.units, 6)
  // the cups for amounts that share one are got out once
  assert.match(graph.tasks['mise:get-out:cupboard'].instructions, /4 cups/)
})
