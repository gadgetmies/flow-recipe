import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { switchSeconds, sameContext } from '../src/planner/cost.js'
import { mergePolicy } from '../src/planner/policy.js'
import { ingredientStorage } from '../src/graph/mise.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const operationsXml = read('operations')
const SERVE = Date.UTC(2026, 9, 12, 18, 0, 0)

function run(ids, n, policy = {}) {
  const recipes = Object.fromEntries(ids.map((id) => [id, read(id)]))
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal', 'Dee'].slice(0, n).map((name) => ({ id: name, name })),
    policy: { searchIterations: 0, searchBudgetMs: 600000, replanBudgetMs: 600000, ...policy }, // the caps end the searches, not the clock
  }
  return planSession({ recipes, operationsXml, session, DOMParser })
}

const items = (plan) => plan.lanes.flatMap((l) => l.items.map((it) => ({ ...it, lane: l.participantId })))
const opOf = (graph, it) => graph.tasks[it.taskId]?.operation
const measuringItems = (plan, graph) =>
  items(plan).filter((it) => ['measure', 'gather'].includes(opOf(graph, it)) && it.kind !== 'blocked').sort((a, b) => a.start - b.start)

test('measuring for different dishes is one activity; same dish, station and tool costs only the instruction read', () => {
  const m = mergePolicy({}).switchMatrix
  const buns = { dish: 'buns', station: 'counter', tool: 'kitchen-scale', task: 'a', activity: 'measure' }
  const soup = { dish: 'soup', station: 'counter', tool: null, task: 'b', activity: 'measure' }
  assert.equal(switchSeconds(buns, soup, m), m.measuring)
  assert.ok(sameContext(buns, soup))
  const mix = { dish: 'buns', station: 'counter', tool: 'bowl', task: 'c' }
  const mix2 = { dish: 'buns', station: 'counter', tool: 'bowl', task: 'd' }
  assert.equal(switchSeconds(mix, mix2, m), m.any)
  assert.ok(switchSeconds(mix, { ...soup, activity: null }, m) > m.any)
})

test('ingredient storage: fridge and freezer defaults, recipe override, shelf-stable places', () => {
  assert.deepEqual(ingredientStorage({ properties: {} }), { storage: 'pantry', hold: Infinity })
  assert.deepEqual(ingredientStorage({ properties: { storage: { value: 'spice-rack' } } }), { storage: 'spice-rack', hold: Infinity })
  assert.equal(ingredientStorage({ properties: { storage: { value: 'fridge' } } }).hold, 3600)
  assert.equal(ingredientStorage({ properties: { storage: { value: 'freezer' } } }).hold, 600)
  assert.equal(ingredientStorage({ properties: { storage: { value: 'fridge' }, 'out-of-storage': { number: 30, unit: 'minutes' } } }).hold, 1800)
  assert.equal(ingredientStorage({ properties: { storage: { value: 'fridge' } } }, { storageHoldSeconds: { fridge: 900 } }).hold, 900)
})

test('perishable measuring carries an out-of-storage hold; no gathering steps without mise en place', () => {
  const { graph } = run(['buns', 'negroni'], 2)
  assert.equal(Object.values(graph.tasks).filter((t) => t.operation === 'gather').length, 0)
  const milk = Object.values(graph.tasks).find((t) => t.operation === 'measure' && t.inputs.some((i) => i.ref === 'milk'))
  assert.equal(milk.hold, 3600)
  assert.ok(graph.edges.some((e) => e.from === milk.id && e.kind === 'maxlag' && e.hold === 3600))
  const flour = Object.values(graph.tasks).find((t) => t.operation === 'measure' && t.inputs.some((i) => i.ref === 'flour'))
  assert.equal(flour.hold, Infinity)
})

const gathers = (graph, storage) => Object.values(graph.tasks).filter((t) => t.operation === 'gather' && (!storage || t.storage === storage))

test('mise en place: a gathering step per storage place, just-in-time fridge and freezer trips, tool set-up', () => {
  const { graph } = run(['buns', 'negroni'], 2, { miseEnPlace: true })
  // shelf-stable: one step per place with more than one cook, none tied to a dish
  const cupboard = graph.tasks['mise:gather-pantry']
  assert.ok(cupboard, 'pantry gathering step')
  assert.equal(cupboard.hold, Infinity)
  assert.equal(cupboard.dishId, null)
  assert.match(cupboard.instructions, /flour/)
  assert.match(graph.tasks['mise:gather-spice-rack'].instructions, /cardamom/)
  assert.match(graph.tasks['mise:gather-bar'].instructions, /Campari/)
  const flourMeasure = Object.values(graph.tasks).find((t) => t.operation === 'measure' && t.inputs.some((i) => i.ref === 'flour'))
  assert.ok(graph.edges.some((e) => e.from === cupboard.id && e.to === flourMeasure.id && e.kind === 'fs'))
  // fridge: grouped by when the items are needed, not by dish
  const milkTrip = gathers(graph, 'fridge').find((t) => /milk/.test(t.instructions))
  assert.equal(milkTrip.hold, 3600)
  assert.equal(milkTrip.dishId, null)
  // ice keeps only 5 min: a trip of its own, right before each use
  const ice = gathers(graph, 'freezer')
  assert.ok(ice.length >= 2)
  for (const t of ice) assert.equal(t.hold, 300, 'ice override: 5 min')
  // the out-of-storage time runs through the measuring step to its users
  const milkMeasure = Object.values(graph.tasks).find((t) => t.operation === 'measure' && t.inputs.some((i) => i.ref === 'milk'))
  // (its users, not the step that puts the milk back afterwards)
  const milkUsers = graph.edges.filter((e) => e.from === milkMeasure.id && e.kind === 'fs' && !graph.tasks[e.to].putBack).map((e) => e.to)
  assert.ok(milkUsers.length > 0)
  for (const u of milkUsers) assert.ok(graph.edges.some((e) => e.from === milkTrip.id && e.to === u && e.kind === 'maxlag' && e.hold === 3600))
  // every tool-using task waits for the trip that gets its tools out (one per place the tools are kept)
  const setUps = Object.values(graph.tasks).filter((t) => t.operation === 'set-up')
  assert.ok(setUps.some((t) => t.id === 'mise:get-out:glassware' && /mixing glass.* to the bar/.test(t.instructions)))
  for (const t of Object.values(graph.tasks).filter((x) => x.kind === 'work' && x.tools?.length)) {
    assert.ok(graph.edges.some((e) => e.to === t.id && e.kind === 'fs' && e.from.startsWith('mise:get-out:')), `${t.id} has no set-up`)
  }
})

test('tool set-up: one trip per place the tools are kept by default, delivering to each station, or by station', () => {
  const byStation = run(['buns', 'negroni'], 2, { miseEnPlace: true, setUpBy: 'station' }).graph
  const counter = byStation.tasks['mise:set-up:counter']
  // four sheets of buns need four sheets, though they are lined in one step; the oven gets none (they travel)
  assert.match(counter.instructions, /4 baking sheets/)
  assert.ok(!byStation.tasks['mise:set-up:oven'])
  const byPlace = run(['buns', 'negroni'], 2, { miseEnPlace: true }).graph
  // the bar tools are kept apart from the kitchen utensils: one trip to the bar drawer delivers to the counter (the
  // jigger, for measuring by volume) and to the bar
  assert.doesNotMatch(byPlace.tasks['mise:get-out:drawer'].instructions, /bar spoon|strainer|jigger/)
  const metric = run(['buns', 'negroni'], 2, { miseEnPlace: true, units: 'metric' }).graph
  assert.match(metric.tasks['mise:get-out:bar-drawer'].instructions, /jigger to the counter; .*bar spoon.* to the bar/)
  // every tool-using task still waits for the step that brings its tools
  for (const t of Object.values(byPlace.tasks).filter((x) => x.kind === 'work' && x.tools?.length && !x.setUp)) {
    assert.ok(byPlace.edges.some((e) => e.to === t.id && e.kind === 'fs' && byPlace.tasks[e.from]?.setUp), `${t.id} has no set-up`)
  }
})

test('only one person at a storage place at a time: station set-ups that share the drawer do not overlap there', () => {
  for (const setUpBy of ['station', 'tool']) {
    const { plan, graph } = run(['buns', 'tiramisu', 'negroni'], 3, { miseEnPlace: true, setUpBy })
    const placed = items(plan).filter((it) => it.kind !== 'blocked' && graph.tasks[it.taskId]?.access)
    // rebuild each step's visits the way the dispatcher does and check no two people are at a place together
    const visits = []
    for (const it of placed) {
      const acc = graph.tasks[it.taskId].access
      const w = acc.map((x) => x.items + 1), W = w.reduce((a, b) => a + b, 0), dur = it.end - it.start
      let off = 0
      acc.forEach((x, i) => {
        const share = (dur * w[i]) / W
        visits.push({ place: x.place, lane: it.lane, id: it.taskId, s: it.start + off, e: it.start + off + Math.min(share, (10 + 6 * x.items) * 1000) })
        off += share
      })
    }
    for (const a of visits) for (const b of visits) {
      if (a === b || a.place !== b.place || a.id === b.id) continue
      assert.ok(!(a.s < b.e - 1 && b.s < a.e - 1), `${setUpBy}: ${a.id} and ${b.id} both at ${a.place}`)
    }
  }
  // by station, the counter (the jigger, measuring by volume) and the bar (bar spoon, strainer) both need the bar
  // drawer; by tool there is one bar-drawer trip
  const station = run(['buns', 'negroni'], 2, { miseEnPlace: true, setUpBy: 'station', units: 'metric' }).graph
  const drawerUsers = Object.values(station.tasks).filter((t) => t.access?.some((x) => x.place === 'bar-drawer'))
  assert.ok(drawerUsers.length >= 2, drawerUsers.map((t) => t.id).join())
  const tool = run(['buns', 'negroni'], 2, { miseEnPlace: true }).graph
  assert.deepEqual(Object.values(tool.tasks).filter((t) => t.access?.some((x) => x.place === 'bar-drawer')).map((t) => t.id), ['mise:get-out:bar-drawer'])
})

test('a step that follows someone at a storage place says to go when they have finished there', () => {
  // four cooks: with three, the trips by type happen to be spread out so nobody waits at a place
  const { plan, graph } = run(['cheese-cake', 'tiramisu'], 4, { miseEnPlace: true, setUpBy: 'type' })
  const all = items(plan)
  const follows = all.filter((it) => it.after)
  assert.ok(follows.length > 0, 'tool trips by type make people queue at the drawer and the cupboards')
  for (const it of follows) {
    const who = all.find((x) => x.uuid === it.after.uuid)
    assert.ok(who, `${it.uuid} follows ${it.after.uuid}`)
    assert.equal(who.lane, it.after.participantId)
    assert.notEqual(it.lane, it.after.participantId)
    assert.ok(graph.tasks[it.taskId].access.some((x) => x.place === it.after.place))
    assert.ok(it.after.until <= it.start + (it.end - it.start), 'they leave before this step is over')
    assert.match(it.instructions, new RegExp(`^When ${it.after.participantId} has finished at ${it.after.placeName}, [a-z]`))
  }
})

test('ice comes out right before the drink is made, not when the glass happens to be free', () => {
  const { plan, graph } = run(['buns', 'negroni'], 2, { miseEnPlace: true })
  const at = new Map(items(plan).filter((it) => it.kind !== 'blocked').map((it) => [it.taskId, it]))
  const ice = gathers(graph, 'freezer').find((t) => /ice cubes/.test(t.instructions))
  const build = at.get('negroni-2:build-drink')
  assert.ok(build.start - at.get(ice.id).end <= 15 * 60_000, `ice out ${Math.round((build.start - at.get(ice.id).end) / 60000)} min before the drink`)
})

test('one cook gathers in one walk: each place once, cold items last and only when used soon', () => {
  const { graph, plan } = run(['buns', 'negroni'], 1, { miseEnPlace: true })
  const walk = graph.tasks['mise:gather-shelf']
  assert.ok(walk)
  assert.deepEqual(gathers(graph).filter((t) => t.hold === Infinity && !t.stops?.includes('fridge') && t.id !== walk.id), [])
  assert.deepEqual(walk.stops, ['pantry', 'spice-rack', 'fruit-bowl', 'bar', 'fridge'])
  assert.match(walk.instructions, /pantry.*spice rack.*fruit bowl.*drinks cabinet; milk.* from the fridge/)
  // the vermouth is used much later: it is not in the walk but taken out just in time
  assert.doesNotMatch(walk.instructions, /Vermouth/)
  assert.ok(gathers(graph, 'fridge').some((t) => /Vermouth/.test(t.instructions)))
  // milk in the walk keeps its freshness limit to its real use
  const heat = Object.values(graph.tasks).find((t) => t.id === 'buns:heat-milk')
  assert.ok(graph.edges.some((e) => e.from === walk.id && e.to === heat.id && e.kind === 'maxlag' && e.hold === 3600))
  const at = new Map(plan.lanes.flatMap((l) => l.items).filter((it) => it.kind !== 'blocked').map((it) => [it.taskId, it]))
  assert.ok(at.get(heat.id).start - at.get(walk.id).end <= 3600_000)
})

test('one cook measures a dish: no hand-over of the scale and no waiting for it', () => {
  const { plan, graph } = run(['buns'], 3)
  const m = measuringItems(plan, graph)
  assert.ok(m.length >= 8)
  assert.equal(new Set(m.map((it) => it.lane)).size, 1, `measurers: ${[...new Set(m.map((it) => it.lane))]}`)
  assert.ok(!items(plan).some((it) => it.kind === 'blocked' && /kitchen-scale/.test(it.title)))
})

test('with mise en place: shelf-stable gathering and set-up first, shelf-stable measuring up front, perishables within their out-of-storage time', () => {
  const { plan, graph } = run(['buns', 'tiramisu', 'negroni'], 3, { miseEnPlace: true })
  assert.ok(!plan.diagnostics.some((d) => ['INVARIANT', 'DEADLOCK', 'LATE'].includes(d.code)), JSON.stringify(plan.diagnostics))
  const all = items(plan)
  const byTask = new Map()
  for (const it of all) if (it.kind !== 'blocked') byTask.set(it.taskId, it)
  // shelf-stable gathering and station set-up open the session, shared out between the cooks
  const opening = all.filter((it) => /^mise:(gather-(pantry|spice-rack|bar|counter|fruit-bowl)|get-out:)/.test(it.taskId))
  for (const it of opening) assert.ok(it.start <= plan.startTime + 10 * 60_000, `${it.taskId} opens the session`)
  assert.ok(new Set(opening.map((it) => it.lane)).size >= 2, 'the opening trips run in parallel')
  // every measurement of a shelf-stable ingredient happens before any cooking step of its dish other than gathering/measuring
  const shelf = measuringItems(plan, graph).filter((it) => opOf(graph, it) === 'measure' && graph.tasks[it.taskId].hold === Infinity)
  const firstCooking = Math.min(...all.filter((it) => it.kind === 'work' && !['measure', 'gather'].includes(opOf(graph, it))).map((it) => it.start))
  const upFront = shelf.filter((it) => it.end <= firstCooking + 30 * 60_000)
  assert.ok(upFront.length >= shelf.length - 1, `shelf-stable measuring up front: ${upFront.length}/${shelf.length}`)
  // measuring is one activity, not split by dish: it changes hands rarely
  let handovers = 0
  for (let i = 1; i < shelf.length; i++) if (shelf[i].lane !== shelf[i - 1].lane) handovers++
  assert.ok(handovers <= 2, `measuring changed hands ${handovers} times`)
  // freshness: every gather → user maxlag edge holds in the plan
  for (const e of graph.edges.filter((x) => x.kind === 'maxlag' && x.from.startsWith('mise:'))) {
    const g = byTask.get(e.from), u = byTask.get(e.to)
    if (!g || !u) continue
    assert.ok(u.start <= g.end + e.hold * 1000 + 1000, `${e.to} starts ${Math.round((u.start - g.end) / 60000)} min after ${e.from}`)
  }
})

test('a derived start moves earlier rather than serving late', () => {
  const { plan } = run(['bday-cake'], 2, { miseEnPlace: true })
  assert.ok(!plan.diagnostics.some((d) => d.code === 'LATE'), JSON.stringify(plan.diagnostics.map((d) => d.code)))
})
