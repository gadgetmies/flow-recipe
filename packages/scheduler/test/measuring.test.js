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

test('grams (default): everything with a known density is weighed, small amounts on the precision scale', () => {
  const { graph } = run(['buns', 'negroni'], 2)
  const t = graph.tasks
  // 0.5 l of milk is weighed straight into the large bowl the recipe names: no measuring jug to wash
  assert.deepEqual(types(t['buns:measure-milk']), ['large-bowl:reserved', 'kitchen-scale:active'])
  assert.equal(t['buns:measure-milk'].instructions, 'Weigh 515 g milk into the large bowl on the kitchen scale.')
  // the next step's large bowl already holds the milk: the yeast waits in a cup
  assert.deepEqual(types(t['buns:measure-yeast']), ['kitchen-scale:active', 'cup:reserved'])
  assert.equal(t['buns:measure-yeast'].instructions, 'Weigh 50 g yeast into a cup on the kitchen scale.')
  // 10 g is too little for the kitchen scale: the recipe's kitchen scale gives way to the precision scale
  assert.deepEqual(types(t['buns:measure-cardamom']), ['precision-scale:active', 'cup:reserved'])
  // 900 g of flour does not fit a cup
  assert.ok(types(t['buns:measure-flour']).includes('bowl:reserved'))
  for (const task of Object.values(t)) assert.doesNotMatch(task.instructions || '', /into (the )?kitchen scale/)
  // pieces are counted, dashes stay dashes, the rum is weighed (1 fl oz × 0.94 g/ml)
  assert.equal(t['buns:measure-eggs-for-dough'].instructions, 'Count out 2 eggs.')
  assert.match(t['negroni-2:measure-rum'].instructions, /^Weigh 28 g white or dark rum into a cup on the kitchen scale\.$/)
  assert.match(t['negroni-2:measure-bitters'].instructions, /^Measure 2 dashes of orange bitters/)
})

test('metric measures volumes with volume measures; imperial shows oz, cups and °F', () => {
  const metric = run(['buns', 'negroni'], 2, { units: 'metric' }).graph.tasks
  assert.equal(metric['buns:measure-milk'].instructions, 'Measure 0.5 l milk in the measuring jug and pour it into the large bowl.')
  assert.ok(types(metric['negroni-2:measure-rum']).includes('jigger:active'))
  assert.match(metric['negroni-2:measure-rum'].instructions, /^Measure 1 oz white or dark rum with the jigger and pour it into a cup\.$/)
  const imperial = run(['buns', 'negroni'], 2, { units: 'imperial' }).graph.tasks
  assert.equal(imperial['buns:measure-milk'].instructions, 'Measure 2 cups milk in the measuring jug and pour it into the large bowl.')
  assert.equal(imperial['buns:measure-flour'].instructions, 'Weigh 2 lb white bread flour into a bowl on the kitchen scale.')
  assert.equal(imperial['buns:measure-sugar'].instructions, 'Weigh 3 1/2 oz sugar into a cup on the kitchen scale.')
  assert.match(imperial['negroni-2:measure-rum'].instructions, /1 fl oz/)
  // every template converts, not only measuring: the oven
  assert.match(imperial['buns:bake-buns.preheat'].instructions, /435 °F/)
})

test('amounts for the same next step share one container, in recipe order; a step names only what is in it already', () => {
  const { graph, plan } = run(['buns', 'negroni'], 2)
  const t = graph.tasks
  assert.equal(t['buns:measure-sugar'].instructions, 'Weigh 100 g sugar into a cup on the kitchen scale.')
  assert.equal(t['buns:measure-cardamom'].instructions, 'Weigh 10 g cardamom into the cup with the sugar on the precision scale.')
  assert.ok(graph.edges.some((e) => e.from === 'buns:measure-sugar' && e.to === 'buns:measure-cardamom' && e.kind === 'fs'))
  assert.equal(t['negroni-2:measure-vermouth'].instructions, 'Weigh 30 g sweet Vermouth into the cup with the white or dark rum and Campari on the kitchen scale.')
  // the dispatcher puts them in the same cup instance, and so for the three spirits of the drink
  const inst = (taskId, type) => items(plan).find((it) => it.taskId === taskId && it.kind === 'work').tools.find((x) => x.type === type).instanceId
  assert.equal(inst('buns:measure-sugar', 'cup'), inst('buns:measure-cardamom', 'cup'))
  assert.equal(new Set(['rum', 'campari', 'vermouth'].map((x) => inst(`negroni-2:measure-${x}`, 'cup'))).size, 1)
  // a step that takes its inputs in an empty bowl of its own gets them weighed straight into it: no extra container
  const cake = run(['layer-cake'], 2).graph.tasks
  assert.equal(cake['layer-cake:measure-flour'].instructions, 'Weigh 220 g flour into the bowl for the dry ingredients on the kitchen scale.')
  assert.equal(cake['layer-cake:measure-baking-powder'].instructions, 'Weigh 4 g baking powder into the bowl with the flour on the precision scale.')
})

test('eggs for the dough and for brushing come out of the fridge in one trip; a much later use gets a trip of its own', () => {
  for (const cooks of [1, 2, 3]) {
    const { graph } = run(['buns', 'negroni'], cooks, { miseEnPlace: true })
    const eggTrips = Object.values(graph.tasks).filter((x) => x.gather && /\beggs?\b/.test(x.instructions))
    assert.equal(eggTrips.length, 1, `${cooks} cook(s): ${eggTrips.map((x) => x.instructions).join(' | ')}`)
    // eggs are counted in single units: the trip says how many (2 for the dough, 1 for brushing)
    assert.match(eggTrips[0].instructions, /\b3 eggs\b/)
    // the vermouth is used about an hour after the milk: out and back in on its own
    const vermouth = Object.values(graph.tasks).filter((x) => x.gather && /Vermouth/.test(x.instructions))
    assert.equal(vermouth.length, 1)
    assert.doesNotMatch(vermouth[0].instructions, /milk/)
    assert.ok(Object.values(graph.tasks).some((x) => x.putBack && x.takenOutBy === vermouth[0].id))
  }
})

test('one cook puts cold ingredients back right after the last use', () => {
  const { graph, plan } = run(['buns', 'negroni'], 1, { miseEnPlace: true })
  const all = items(plan).filter((it) => it.kind !== 'blocked')
  for (const b of Object.values(graph.tasks).filter((x) => x.putBack && x.backWithin)) {
    const it = all.find((x) => x.taskId === b.id)
    const last = Math.max(...graph.edges.filter((e) => e.to === b.id).map((e) => Math.max(...all.filter((x) => x.taskId === e.from).map((x) => x.end))))
    // a step that cannot be interrupted may come first (two and a half minutes at most here)
    assert.ok(it.start - last <= 150_000, `${b.id} ${Math.round((it.start - last) / 1000)} s after the last use`)
  }
})

test('with mise en place every take-out of a pack has a put-back after the last use, and the take-out says nothing about it', () => {
  const { graph, plan } = run(['buns', 'negroni'], 2, { miseEnPlace: true })
  // what is counted in single units (the orange, the ice, the eggs) comes out in the amount called for: a trip for
  // such things only has nothing to put back (decision E, docs/sim-findings.md N6)
  const single = Object.values(graph.tasks).filter((x) => x.gather && x.packs === 0)
  assert.deepEqual(single.map((x) => x.instructions).sort(), ['Gather the orange from the fruit bowl and set it out on the counter.', 'Take the ice cubes out of the freezer.', 'Take the large ice cube out of the freezer.'])
  const trips = Object.values(graph.tasks).filter((x) => x.gather && x.packs > 0)
  const backs = Object.values(graph.tasks).filter((x) => x.putBack && x.takenOutBy) // (not the put-away of the peeled orange)
  assert.equal(backs.length, trips.length)
  for (const g of trips) {
    assert.doesNotMatch(g.instructions, /put back|use within/i)
    const back = backs.find((b) => b.takenOutBy === g.id)
    assert.ok(back, `${g.id} has a put-back`)
    assert.equal(back.storage, g.storage)
    // after every step that takes from a pack the trip took out (the uses), and it feeds nothing itself
    const countsEggs = (id) => /measure-egg/.test(id)
    for (const e of graph.edges.filter((x) => x.from === g.id && x.kind === 'fs' && x.to !== back.id && !countsEggs(x.to))) {
      assert.ok(graph.edges.some((x) => x.from === e.to && x.to === back.id && x.kind === 'fs'), `${back.id} after ${e.to}`)
    }
    assert.ok(!graph.edges.some((e) => e.from === back.id))
  }
  assert.equal(graph.tasks['mise:gather-fridge:1'].instructions, 'Take the milk, the yeast, 3 eggs and the butter out of the fridge.')
  assert.equal(graph.tasks['mise:put-back:fridge:1'].instructions, 'Put the milk, yeast and butter back in the fridge.')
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
  assert.equal(graph.tasks['mise:gather-fruit-bowl'].instructions, 'Gather the orange from the fruit bowl and set it out on the counter.')
  assert.equal(graph.tasks['mise:gather-pantry'].instructions, 'Gather the sugar and white bread flour from the pantry and set them out on the counter.')
  // 4 baking sheets and 2 cooling racks: six pieces, not two tool types
  const bake = graph.tasks['mise:get-out:bakeware']
  assert.match(bake.instructions, /4 baking sheets and 2 cooling racks/)
  assert.equal(bake.units, 6)
  // the cups for amounts that share one are got out once
  assert.match(graph.tasks['mise:get-out:cupboard'].instructions, /4 cups/)
})
