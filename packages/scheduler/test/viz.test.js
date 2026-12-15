import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { defaultInventory } from '../src/inventory.js'
import { buildScene, cookAt, kitchenLayout, kitchenNeeds, progressAt, runSession, sharesAt, slotsAt, stationItemsAt, toolsAt, WALK_SECONDS_PER_TILE } from '../src/viz/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const T0 = Date.UTC(2026, 9, 11, 17, 0, 0)
const min = (n) => T0 + n * 60_000

const item = (over) => ({
  kind: 'work',
  status: 'done',
  dishId: 'soup',
  tools: [],
  dependencies: [],
  inputsFrom: [],
  outputsTo: [],
  passiveUntil: null,
  waitedFor: null,
  ...over,
  taskId: over.taskId || over.uuid,
  context: { station: over.station || 'counter' },
})

function tinyPlan() {
  return {
    startTime: min(0),
    dishes: [{ dishId: 'soup', title: 'Soup', serveTarget: min(30) }],
    lanes: [
      {
        participantId: 'a',
        items: [
          item({ uuid: 'chop', title: 'Chop', start: min(1), end: min(5), tools: [{ type: 'knife', instanceId: 'knife#1' }, { type: 'pot', instanceId: 'pot#1' }] }),
          item({ uuid: 'boil', title: 'Boil', station: 'hob', start: min(6), end: min(7), passiveUntil: min(20), tools: [{ type: 'pot', instanceId: 'pot#1' }] }),
          item({ uuid: 'clean:knife#1:1', kind: 'cleaning', dishId: null, title: 'Wash knife', station: 'sink', start: min(8), end: min(9) }),
          item({ uuid: 'serve', title: 'Serve', station: 'hob', start: min(21), end: min(22), dependencies: ['boil'], tools: [{ type: 'pot', instanceId: 'pot#1' }] }),
        ],
      },
      { participantId: 'b', items: [item({ uuid: 'stir', title: 'Stir', station: 'hob', start: min(8), end: min(10), dependencies: ['chop'], tools: [{ type: 'spoon', instanceId: 'spoon#1' }] })] },
    ],
  }
}

test('layout: every station and storage place the session uses gets a fixture, nothing overlaps', () => {
  const needs = kitchenNeeds({
    inventory: defaultInventory(),
    items: [{ context: { station: 'bar' }, tools: [], taskId: 'x' }, { context: { station: 'oven' }, tools: [], taskId: 'mise:gather-spice-rack' }],
    graphTasks: { 'mise:gather-spice-rack': { storage: 'spice-rack' } },
  })
  const layout = kitchenLayout(needs)
  const kinds = new Set(layout.fixtures.map((f) => f.kind))
  for (const k of ['counter', 'hob', 'oven', 'sink', 'fridge', 'freezer', 'cupboard', 'spice-rack', 'bar', 'fruit-bowl', 'microwave']) assert.ok(kinds.has(k), k)
  assert.equal(layout.fixtures.filter((f) => f.kind === 'counter').length, 2) // inventory: counter × 2
  const tiles = new Set()
  for (const f of layout.fixtures.filter((x) => !x.on)) {
    for (let x = f.x; x < f.x + f.w; x++) for (let y = f.y; y < f.y + f.d; y++) {
      assert.ok(!tiles.has(`${x},${y}`), `${f.id} overlaps at ${x},${y}`)
      tiles.add(`${x},${y}`)
    }
  }
  for (const f of layout.fixtures) for (const s of f.spots) {
    assert.ok(!tiles.has(`${Math.floor(s.x)},${Math.floor(s.y)}`), `${f.id} spot is inside a fixture`)
    assert.ok(s.x > 0 && s.x < layout.width && s.y > 0 && s.y < layout.depth)
  }
  // no bar without drinks
  const plain = kitchenLayout(kitchenNeeds({ inventory: defaultInventory(), items: [{ context: { station: 'counter' }, tools: [], taskId: 'y' }] }))
  assert.ok(!plain.fixtures.some((f) => f.kind === 'bar'))
})

test('scene: cooks walk to the station before the item and stand there while working', () => {
  const scene = buildScene({ plan: tinyPlan(), participants: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }], inventory: defaultInventory() })
  const ada = scene.cooks.find((c) => c.id === 'a')
  // contiguous segments
  for (let i = 1; i < ada.segments.length; i++) assert.equal(ada.segments[i].t0, ada.segments[i - 1].t1)
  const hob = scene.layout.fixtures.find((f) => f.kind === 'hob')
  // while boiling Ada stands at a hob spot
  const atBoil = cookAt(ada, min(6.9))
  assert.equal(atBoil.type, 'work')
  assert.equal(atBoil.fixtureId, hob.id)
  assert.ok(hob.spots.some((s) => s.x === atBoil.x && s.y === atBoil.y))
  // she walked there (from the counter) just before, taking visible time proportional to the distance
  const walk = ada.segments.find((s) => s.type === 'walk' && s.itemUuid === 'boil')
  assert.ok(walk)
  assert.ok(walk.t1 <= min(6) + 1)
  const tiles = Math.hypot(walk.to.x - walk.from.x, walk.to.y - walk.from.y)
  assert.ok(walk.t1 - walk.t0 >= tiles * WALK_SECONDS_PER_TILE * 1000 - 1)
  const mid = cookAt(ada, (walk.t0 + walk.t1) / 2)
  assert.equal(mid.type, 'walk')
  assert.ok(Math.abs(mid.x - (walk.from.x + walk.to.x) / 2) < 1e-6) // epoch-ms rounding
  assert.deepEqual(mid.holding, ['pot#1']) // the pot travels with the food
  // the knife and the pot were fetched from where they are kept before chopping
  assert.ok(ada.segments.some((s) => s.type === 'fetch' && s.itemUuid === 'chop'))
  // waiting for the timer before serving
  const wait = cookAt(ada, min(15))
  assert.equal(wait.type, 'wait')
  assert.match(wait.label, /boil/)
})

test('scene: tools, dirty pile, appliance slots and progress over time', () => {
  const scene = buildScene({ plan: tinyPlan(), participants: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }], inventory: defaultInventory() })
  const tool = (t, id) => toolsAt(scene, t).find((x) => x.id === id)
  assert.equal(tool(min(0), 'knife#1').state, 'stored')
  assert.equal(tool(min(3), 'knife#1').state, 'in-use')
  const sink = scene.layout.fixtures.find((f) => f.kind === 'sink')
  assert.deepEqual([tool(min(5.5), 'knife#1').state, tool(min(5.5), 'knife#1').at], ['dirty', sink.id]) // waits by the sink
  assert.equal(tool(min(8.5), 'knife#1').state, 'washing')
  assert.equal(tool(min(12), 'pot#1').state, 'in-appliance')
  const busy = slotsAt(scene, min(12))
  assert.equal(busy.length, 1)
  assert.equal(busy[0].timerEnd, min(20))
  assert.ok(busy[0].tools.includes('pot#1'))
  // Bea uses another burner spot while Ada's pot boils (no two cooks on one spot)
  const bea = scene.cooks.find((c) => c.id === 'b')
  const a = cookAt(scene.cooks[0], min(9.5))
  const b = cookAt(bea, min(9.5))
  assert.ok(a.x !== b.x || a.y !== b.y)
  const p0 = progressAt(scene, min(0))
  const p1 = progressAt(scene, min(23))
  assert.deepEqual([p0.done, p0.total], [0, 5])
  assert.deepEqual([p1.done, p1.remaining], [5, 0])
  assert.equal(p1.dishes[0].ready, true)
  assert.equal(p1.dishes[0].late, (min(22) - min(30)) / 1000)
})

test('scene: each cook\'s share of the hands-on work so far and in the whole session', () => {
  const scene = buildScene({ plan: tinyPlan(), participants: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }], inventory: defaultInventory() })
  const at = (t) => Object.fromEntries(sharesAt(scene, t).cooks.map((c) => [c.name, c]))
  const before = at(min(0))
  assert.deepEqual([before.Ada.share, before.Bea.share, before.Ada.doneMs], [0, 0, 0])
  // by 9 min Ada has chopped (4), started the boil (1) and washed the knife (1); Bea has stirred for 1 of her 2 minutes
  const mid = at(min(9))
  assert.deepEqual([mid.Ada.doneMs, mid.Bea.doneMs], [6 * 60_000, 60_000])
  assert.ok(Math.abs(mid.Ada.share - 6 / 7) < 1e-9)
  // the whole session: Ada 7 minutes of hands-on work (passive boiling not counted), Bea 2
  const end = sharesAt(scene, scene.end)
  assert.equal(end.totalMs, 9 * 60_000)
  assert.equal(end.doneMs, end.totalMs)
  assert.ok(Math.abs(at(scene.end).Bea.share - 2 / 9) < 1e-9)
  assert.ok(Math.abs(mid.Bea.plannedShare - 2 / 9) < 1e-9)
})

test('scene: a truncated simulation drops what did not happen', () => {
  const plan = tinyPlan()
  plan.lanes[0].items[3].status = 'planned'
  const scene = buildScene({ plan, participants: [], inventory: defaultInventory(), truncatedAt: min(12), reason: 'stalled' })
  assert.equal(scene.end, min(12))
  assert.ok(!scene.items.some((it) => it.uuid === 'serve'))
  assert.equal(scene.dishes[0].finish, null)
})

test('runSession: a real session is deterministic and every cook is somewhere sensible all the time', () => {
  const recipes = { 'tomato-soup': read('tomato-soup'), sandwich: read('sandwich') }
  const cfg = { recipes: ['tomato-soup', 'sandwich'], cooks: 3, mise: true, seed: 4 }
  const a = runSession({ recipes, operationsXml: read('operations'), DOMParser, config: cfg })
  const b = runSession({ recipes, operationsXml: read('operations'), DOMParser, config: cfg })
  assert.equal(a.status, 'ok')
  assert.deepEqual(JSON.parse(JSON.stringify(a.scene)), JSON.parse(JSON.stringify(b.scene)))
  const { scene } = a
  assert.equal(scene.cooks.length, 3)
  for (const c of scene.cooks) {
    assert.equal(c.segments[0].t0, scene.start)
    assert.equal(c.segments[c.segments.length - 1].t1, scene.end)
    for (let i = 1; i < c.segments.length; i++) assert.ok(Math.abs(c.segments[i].t0 - c.segments[i - 1].t1) < 1, `${c.name} segment ${i}`)
    for (let t = scene.start; t < scene.end; t += 20_000) {
      const p = cookAt(c, t)
      assert.ok(p.x > 0 && p.x < scene.layout.width && p.y > 0 && p.y < scene.layout.depth, `${c.name} at ${p.x},${p.y}`)
    }
  }
  // every item happens at a fixture of its station
  for (const it of scene.items.filter((x) => x.kind !== 'blocked')) {
    const c = scene.cooks.find((x) => x.id === it.participantId)
    const at = cookAt(c, it.end - 1)
    assert.ok(['work', 'clean', 'appointment'].includes(at.type), `${it.title}: ${at.type}`)
  }
  // the view starts with the first action, not at an idle plan start
  const firstAction = Math.min(...scene.cooks.map((c) => c.segments.find((g) => g.type !== 'idle').t0))
  assert.ok(firstAction - scene.start <= 3000)
  // cooks handle named ingredients and products, not only tools
  const segs = scene.cooks.flatMap((c) => c.segments)
  assert.ok(segs.some((g) => g.type === 'work' && g.uses.some((m) => m.kind === 'ingredient')))
  assert.ok(segs.some((g) => g.type === 'work' && g.makes.some((m) => m.kind === 'product')))
  assert.ok(segs.some((g) => g.type === 'fetch' && g.carry.some((m) => m.kind === 'ingredient')), 'gathering trips carry ingredients')
  const done = progressAt(scene, scene.end)
  assert.equal(done.remaining, 0)
  assert.ok(done.dishes.every((d) => d.ready))
})

test('scene: gathered ingredients and made products wait at their station until used', () => {
  const recipes = { 'tomato-soup': read('tomato-soup'), sandwich: read('sandwich') }
  const { scene } = runSession({ recipes, operationsXml: read('operations'), DOMParser, config: { recipes: ['tomato-soup', 'sandwich'], cooks: 2, mise: true, seed: 1 } })
  assert.ok(scene.stationItems.some((s) => s.kind === 'ingredient'))
  assert.ok(scene.stationItems.some((s) => s.kind === 'product'))
  for (const s of scene.stationItems) {
    assert.ok(s.t1 >= s.t0, `${s.name}`)
    assert.ok(scene.layout.fixtures.some((f) => f.id === s.fixtureId))
  }
  const one = scene.stationItems.find((s) => s.kind === 'ingredient' && s.t1 > s.t0)
  assert.ok(stationItemsAt(scene, (one.t0 + one.t1) / 2).some((s) => s.name === one.name && s.fixtureId === one.fixtureId))
  assert.ok(!stationItemsAt(scene, one.t1).some((s) => s === one))
})

test('scene: dry ingredients and tools are fetched from separate places; hand-overs at a place are noted', () => {
  const recipes = { buns: read('buns'), negroni: read('negroni') }
  const { scene } = runSession({ recipes, operationsXml: read('operations'), DOMParser, config: { recipes: ['buns', 'negroni'], cooks: 2, mise: true, seed: 1 } })
  const kinds = new Set(scene.layout.fixtures.map((f) => f.kind))
  for (const k of ['pantry', 'cupboard', 'pots', 'drawers']) assert.ok(kinds.has(k), k)
  const segs = scene.cooks.flatMap((c) => c.segments)
  // flour comes from the pantry; bowls from the dish cupboard
  assert.ok(segs.some((g) => g.type === 'fetch' && g.fixtureId === 'pantry' && g.carry.some((m) => /flour/.test(m.name))))
  assert.ok(segs.some((g) => g.type === 'fetch' && g.fixtureId === 'cupboard'))
  assert.ok(!segs.some((g) => g.type === 'fetch' && g.fixtureId === 'cupboard' && g.carry.some((m) => m.kind === 'ingredient')))
  for (const it of scene.items.filter((x) => x.handover)) {
    for (const h of it.handover) {
      assert.notEqual(h.participantId, it.participantId)
      assert.ok(h.until > it.start - 90_000 && h.label)
    }
  }
})

test('estimateParts breaks an estimate into the parts the dispatcher adds up', async () => {
  const { estimateParts } = await import('../src/viz/scene.js')
  const timing = { active: 30 + 5 * 16, passive: 0, perUnit: 5, timeModel: 'per-unit', units: 16, unitStream: 'bun', opActive: 30, opPerUnit: 5, join: false }
  const item = { uuid: 'x', taskId: 'buns:brush#b1', kind: 'work', start: 0, end: 150_000, plannedStart: 0, plannedEnd: 150_000, setupSeconds: 25, passiveUntil: null }
  const p = estimateParts(item, timing, { speed: 1 })
  assert.deepEqual(p.rows.map((r) => [r.label, r.ms]), [['Getting started', 30_000], ['Per unit', 80_000], ['Waiting for supply', 40_000]])
  assert.equal(p.rows.reduce((a, r) => a + r.ms, 0), p.estimate)
  assert.deepEqual(p.before, [{ label: 'Switching before it', ms: 25_000 }])
  // a chunk of a per-unit task: only its units, no fixed part (as dispatch places chunks)
  const chunk = estimateParts({ ...item, units: { from: 1, to: 8, of: 16 }, end: 40_000, plannedEnd: 40_000 }, timing, { speed: 1 })
  assert.deepEqual(chunk.rows.map((r) => [r.label, r.ms]), [['Hands-on', 40_000]])
  // a slower cook
  const slow = estimateParts({ ...item, end: 220_000, plannedEnd: 220_000 }, timing, { speed: 0.5 })
  assert.equal(slow.rows.find((r) => r.label === 'Cook speed').ms, 110_000)
  assert.equal(estimateParts({ kind: 'idle' }, null), null)
})

test('stagesAt shows a stage while a cook works on it, heads to it, or a dish timer runs', async () => {
  const { stageOf, stagesAt } = await import('../src/viz/scene.js')
  assert.equal(stageOf({ kind: 'work', taskId: 'mise:set-up:counter' }, { operation: 'set-up' }), 'setup')
  assert.equal(stageOf({ kind: 'work', taskId: 'mise:gather-pantry' }, { operation: 'gather' }), 'mise')
  assert.equal(stageOf({ kind: 'work', taskId: 'buns:measure-flour' }, { operation: 'measure' }, true), 'mise')
  assert.equal(stageOf({ kind: 'work', taskId: 'buns:measure-flour' }, { operation: 'measure' }, false), 'cooking')
  assert.equal(stageOf({ kind: 'cleaning', taskId: 'clean:fork#1:1' }, null), 'cleaning')
  assert.equal(stageOf({ kind: 'work', taskId: 'mise:put-back:fridge' }, { operation: 'put-back' }), 'putaway')
  const scene = {
    cooks: [{ id: 'a', name: 'Ada', color: 'red' }, { id: 'b', name: 'Bea', color: 'blue' }],
    items: [
      { participantId: 'a', kind: 'work', stage: 'setup', title: 'Set up', start: 0, end: 60_000 },
      { participantId: 'a', kind: 'work', stage: 'cooking', title: 'Raise', start: 100_000, end: 160_000, passiveUntil: 1_000_000 },
      { participantId: 'b', kind: 'work', stage: 'mise', title: 'Gather', start: 30_000, end: 90_000 },
    ],
  }
  const at = (t) => stagesAt(scene, t).map((s) => `${s.id}:${s.cooks.map((c) => c.name + (c.heading ? '>' : '')).join(',')}${s.timers.length ? '+timer' : ''}`)
  assert.deepEqual(at(10_000), ['setup:Ada', 'mise:Bea>'])
  assert.deepEqual(at(70_000), ['mise:Bea', 'cooking:Ada>'])
  assert.deepEqual(at(500_000), ['cooking:+timer'])
  assert.deepEqual(at(2_000_000), [])
})

test('an idle cook steps aside to their own spot and walks back in time; short gaps keep them in place', () => {
  const scene = buildScene({ plan: tinyPlan(), participants: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bea' }], inventory: defaultInventory() })
  const ada = scene.cooks.find((c) => c.id === 'a')
  const home = ada.segments[0].from
  const asides = ada.segments.filter((s) => s.resting)
  // the 12 min gap before Serve, and the end of the session; not the 1 min gap between Chop and Boil
  assert.equal(asides.length, 2)
  assert.ok(asides.every((s) => s.to.x === home.x && s.to.y === home.y))
  assert.ok(asides[0].t0 >= min(9) && asides[0].t1 < min(10))
  const mid = cookAt(ada, min(15))
  assert.deepEqual([mid.x, mid.y], [home.x, home.y])
  // back at the hob for Serve
  const serving = cookAt(ada, min(21) + 30_000)
  assert.ok(serving.x !== home.x || serving.y !== home.y)
  assert.ok(!ada.segments.some((s) => s.resting && s.t0 > min(5) && s.t1 < min(6)))
})

test('food is picked up where it was made, with what holds it; check-ins make nothing', () => {
  const ids = ['gougeres', 'leeks-vinaigrette', 'scallops-beurre-blanc', 'coq-au-vin', 'pommes-puree', 'chocolate-fondant']
  const recipes = Object.fromEntries(ids.map((id) => [id, read(id)]))
  const { scene } = runSession({ recipes, operationsXml: read('operations'), DOMParser, config: { recipes: ids, cooks: 3, mise: false, seed: 1, serve: ['18:00', '18:20', '18:45', '19:10', '19:10', '19:35'] } })
  for (const s of scene.stationItems) assert.ok(s.t1 >= s.t0, s.name)
  // the simmer's check-ins do not leave copies of the leeks on the hob
  assert.ok(scene.stationItems.filter((s) => s.name === 'cooked leeks').length <= 1)
  // whoever drains the leeks takes the pot from the hob to the sink with them
  const drain = scene.items.find((x) => /drain-leeks/.test(x.taskId))
  const cook = scene.cooks.find((c) => c.id === drain.participantId)
  const before = cook.segments.filter((g) => g.itemUuid === drain.uuid && g.t1 <= drain.end)
  assert.ok(before.some((g) => g.carry && g.carry.some((m) => m.name === 'cooked leeks')))
  // (the walk to fetch the colander and then the pot may run a few seconds past the planned start when the cook comes
  // straight from somewhere else instead of waiting beside the pot)
  const pot = Object.keys(scene.tools).find((id) => scene.tools[id].track.some((e) => e.state === 'carried' && e.cook === cook.id && e.t >= drain.start - 120_000 && e.t <= drain.start + 15_000) && /^pot#/.test(id))
  assert.ok(pot, 'a pot is carried to the drain')
  const sink = scene.layout.fixtures.find((f) => f.kind === 'sink').id
  assert.ok(scene.tools[pot].track.some((e) => e.at === sink && e.t >= drain.start - 60_000 && e.t <= drain.end))
})
