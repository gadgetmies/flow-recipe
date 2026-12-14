// Review findings on the per-batch production line (docs/handoff-batching.md): idle time inside a stretched
// streaming step, chunked producers, per-batch completion online, freshness by servings served fresh.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { plan, normaliseSession, computeWindows, dispatch } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'
import { frozenFromPlan } from '../src/online/replan.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const SERVE = Date.UTC(2026, 9, 12, 18)

function run(ids, { cooks = 2, policy = {}, dish = {} } = {}) {
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000, ...dish })),
    participants: ['Ada', 'Bea', 'Cal'].slice(0, cooks).map((name) => ({ id: name, name })),
    policy: { miseEnPlace: true, searchBudgetMs: 0, ...policy },
  }
  return planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml: read('operations'), session, DOMParser })
}
const items = (plan) => plan.lanes.flatMap((l) => l.items)
const work = (plan, taskId) => items(plan).find((it) => it.taskId === taskId && it.kind !== 'blocked')

// A two-sheet line: Ada rolls 32 buns (30 s each); placing a sheet takes 80 s, brushing it 80 s with the brush.
// Placing sheet 2 needs buns 9–32, so it is ready while sheet 1 is still being placed and then waits for the rolling.
function lineGraph() {
  const base = (id, extra) => ({ id, dishId: 'd', recipeTaskId: id.split('#')[0].slice(2), operation: 'x', title: id, instructions: id, units: 16, unitStream: 'bun', batch: null, active: 80, passive: 0, timeModel: 'per-unit', perUnit: 5, attention: 'attended', divisible: 'none', preemptible: 'never', resumeCost: 10, completion: null, context: { dish: 'd', station: 'counter', tool: null }, tedium: 1, requires: [], tools: [], appliance: null, returnsTools: [], hold: Infinity, outputs: [{ id: `${id.split('#')[0].slice(2)}-out` }], inputs: [], kind: 'work', ...extra })
  const brush = { dish: 'd', station: 'counter', tool: 'pastry-brush' }
  const tasks = {
    'd:roll': base('d:roll', { units: 32, active: 960, perUnit: 30 }),
    'd:place#b1': base('d:place#b1', { batch: { index: 1, of: 2 }, inputs: [{ ref: 'roll-out' }] }),
    'd:place#b2': base('d:place#b2', { batch: { index: 2, of: 2 }, inputs: [{ ref: 'roll-out' }] }),
    'd:brush#b1': base('d:brush#b1', { batch: { index: 1, of: 2 }, inputs: [{ ref: 'place-out' }], context: brush }),
    'd:brush#b2': base('d:brush#b2', { batch: { index: 2, of: 2 }, inputs: [{ ref: 'place-out' }], context: brush }),
  }
  const st = (from, to, a, b, of, pu) => ({ from, to, kind: 'stream', lag: pu * (a + 1) + 10, ffLag: 5 - pu * (of - b), hold: null, unitStream: 'bun', units: { from: a, to: b, of }, handoff: 10 })
  const edges = [st('d:roll', 'd:place#b1', 0, 16, 32, 30), st('d:roll', 'd:place#b2', 8, 32, 32, 30), st('d:place#b1', 'd:brush#b1', 0, 16, 16, 5), st('d:place#b2', 'd:brush#b2', 0, 16, 16, 5)]
  const w = (LS) => ({ ES: 0, LS, LF: LS + 80, r: -Infinity, anchored: false, duration: 80, slack: LS })
  const windows = { 'd:roll': w(0), 'd:place#b1': w(600), 'd:place#b2': w(600), 'd:brush#b1': w(900), 'd:brush#b2': w(900) }
  return { graph: { tasks, edges, order: Object.keys(tasks), buffers: [], dishes: [], sequences: [] }, windows }
}
function runLine(policy = {}) {
  const { graph, windows } = lineGraph()
  const s = normaliseSession({ id: 's', dishes: [], participants: [{ id: 'Ada', name: 'Ada' }, { id: 'Bea', name: 'Bea' }], inventory: defaultInventory(), policy: { miseEnPlace: true, ...policy } })
  s.t0 = 0
  for (const p of s.participants) p.availabilityRel = null
  const d = dispatch(graph, s, windows, { now: 0 })
  return (id) => d.items.find((it) => it.taskId === id)
}

test('a streaming consumer starts when the first unit it needs is made, not when its producer ends', () => {
  const at = runLine()
  assert.ok(at('d:place#b1').start < 120, `placing sheet 1 starts at ${at('d:place#b1').start}`)
})

test('a ready batch fills the wait inside a stretched streaming step and delays nothing', () => {
  const off = runLine({ fillStretchedSteps: false })
  const on = runLine()
  // without the rule Bea is booked for placing sheet 2 while the buns come (470 s for 80 s of work) and sheet 1 is
  // brushed only once someone is free again
  assert.ok(off('d:place#b2').end - off('d:place#b2').start > 400)
  assert.ok(off('d:brush#b1').start >= off('d:place#b2').end)
  // with it, she brushes sheet 1 first and comes back to sheet 2, which still ends when its last bun is rolled
  assert.equal(on('d:brush#b1').participantId, on('d:place#b2').participantId)
  assert.ok(on('d:brush#b1').end <= on('d:place#b2').start)
  assert.ok(on('d:brush#b1').start < off('d:brush#b1').start - 300)
  assert.equal(on('d:place#b2').end, off('d:place#b2').end)
  assert.ok(on('d:brush#b2').end <= off('d:brush#b2').end)
})

test('the bowl a batched step takes from goes back with the last batch, not the first', () => {
  // the cake batter is poured into two moulds (two batches); both pour from the same bowl and only the second returns it
  for (const cooks of [1, 2]) {
    const plan = run(['bday-cake'], { cooks }).plan
    const pours = ['bday-cake:pour-into-mould#b1', 'bday-cake:pour-into-mould#b2'].map((id) => work(plan, id))
    const bowls = pours.map((it) => it.tools.filter((t) => t.type === 'bowl').map((t) => t.instanceId))
    assert.equal(bowls[0].length, 1, `${cooks} cook(s): the first pour has the batter bowl`)
    assert.deepEqual(bowls[1], bowls[0], `${cooks} cook(s): the second pour takes from the same bowl`)
    const first = Math.min(...pours.map((it) => it.start)), last = Math.max(...pours.map((it) => it.end))
    const others = items(plan).filter((it) => !pours.includes(it) && it.kind !== 'blocked' && (it.tools || []).some((t) => t.instanceId === bowls[0][0]) && it.start < last && it.end > first)
    assert.deepEqual(others.map((it) => it.uuid), [], 'nobody else uses the bowl while the batter is in it')
  }
})

// A chunk goes to its owner only when they are free as the dough is ready. This bare dispatch (no search) would switch
// the oven on at that very minute, so the preheat is released at the start here: the test is about the chunks.
const freeBothForTheDough = (win) => { win.windows['buns:bake-buns.preheat'] = { ...win.windows['buns:bake-buns.preheat'], r: 0 } }

test('a chunked split names the pieces each cook splits and returns the bowl after the last chunk', () => {
  const { graph, session } = run(['buns'], { cooks: 2 })
  const s = normaliseSession(session)
  s.t0 = session.startTime ?? SERVE - 4 * 3600_000
  for (const p of s.participants) p.availabilityRel = null
  const win = computeWindows(graph, s.t0, { slackBuffer: 120 })
  freeBothForTheDough(win)
  const d = dispatch(graph, s, win.windows, { now: 0, chunkPlan: { 'buns:split-dough': [{ from: 1, to: 16, participantId: 'Ada' }, { from: 17, to: 64, participantId: 'Bea' }] } })
  const chunks = d.items.filter((it) => it.taskId === 'buns:split-dough').sort((a, b) => a.units.from - b.units.from)
  assert.deepEqual(chunks.map((it) => [it.participantId, it.units.from, it.units.to]), [['Ada', 1, 16], ['Bea', 17, 64]])
  assert.match(chunks[0].instructions, /\(buns 1–16 of 64\)$/)
  assert.match(chunks[1].instructions, /\(buns 17–64 of 64\)$/)
  const bowl = chunks[0].tools.find((t) => t.type === 'large-bowl')
  assert.ok(bowl, 'the first chunk takes the dough bowl')
  const end = Math.max(...chunks.map((it) => it.end))
  // the bowl and the towel go back only once the last chunk is done
  for (const b of d.runtime.get('buns:split-dough').boundTools.filter((x) => x.returned)) {
    assert.ok(b.instance.busyUntil >= end - 1e-9, `${b.instance.id} is free at ${b.instance.busyUntil}, before the last chunk ends at ${end}`)
  }
  const reuse = d.items.filter((it) => it.taskId !== 'buns:split-dough' && (it.tools || []).some((t) => t.instanceId === bowl.instanceId) && it.start >= chunks[0].start)
  for (const it of reuse) assert.ok(it.start >= end - 1e-9, `${it.uuid} takes the bowl at ${it.start}, before the last chunk ends at ${end}`)
})

test('a chunk plan that gives one cook two parts is kept: each cook does their parts one after the other', () => {
  // Phase D's hybrid for three cooks: the two who roll split the dough for their own sheets (1 and 3, 2 and 4)
  const { graph, session } = run(['buns'], { cooks: 2 })
  const s = normaliseSession(session)
  s.t0 = session.startTime ?? SERVE - 4 * 3600_000
  for (const p of s.participants) p.availabilityRel = null
  const win = computeWindows(graph, s.t0, { slackBuffer: 120 })
  freeBothForTheDough(win)
  const plan = [[1, 16, 'Ada'], [17, 32, 'Bea'], [33, 48, 'Ada'], [49, 64, 'Bea']]
  const d = dispatch(graph, s, win.windows, { now: 0, chunkPlan: { 'buns:split-dough': plan.map(([from, to, participantId]) => ({ from, to, participantId })) } })
  const chunks = d.items.filter((it) => it.taskId === 'buns:split-dough').sort((a, b) => a.units.from - b.units.from)
  assert.deepEqual(chunks.map((it) => [it.units.from, it.units.to, it.participantId]), plan, 'the plan is honoured, not dropped')
  for (const who of ['Ada', 'Bea']) {
    const [a, b] = chunks.filter((it) => it.participantId === who)
    assert.ok(b.start >= a.end - 1e-9, `${who} splits their second part after the first`)
  }
  // together they finish in about half the time one cook would need (64 × 3 s)
  const span = Math.max(...chunks.map((it) => it.end)) - Math.min(...chunks.map((it) => it.start))
  assert.ok(span < 64 * 3 * 0.75, `two cooks split in ${span} s`)
  const r = d.runtime.get('buns:split-dough')
  assert.deepEqual(r.chunks.map((c) => c.participant), ['Ada', 'Bea', 'Ada', 'Bea'])
})

test('online: each chunk of a task keeps its cook and its units; a done chunk unlocks its batch', () => {
  const { graph, windows } = lineGraph()
  const session = { participants: [{ id: 'Ada', name: 'Ada', speed: 1 }, { id: 'Bea', name: 'Bea', speed: 1 }] }
  const T = (sec) => sec * 1000
  const roll = { taskId: 'd:roll', kind: 'work', title: 'roll', dependencies: [] }
  const chunk = (pid, k, from, to, extra) => ({ ...roll, uuid: `d:roll/c${k}`, participantId: pid, units: { from, to, of: 32 }, start: T(0), actualStart: T(0), ...extra })
  const replanAt = (now, ada, bea) => {
    const plan = { lanes: [{ participantId: 'Ada', items: [ada] }, { participantId: 'Bea', items: [bea] }] }
    const { frozen } = frozenFromPlan({ plan, graph, session }, T(now))
    const s = normaliseSession({ id: 's', dishes: [], participants: session.participants, inventory: defaultInventory(), policy: { miseEnPlace: true } })
    s.t0 = 0
    for (const p of s.participants) p.availabilityRel = null
    const rel = { done: [], running: frozen.running.map((d) => ({ ...d, start: d.start / 1000, chunks: d.chunks && d.chunks.map((c) => ({ ...c, start: c.start / 1000, activeEnd: c.activeEnd / 1000 })) })) }
    const d = dispatch(graph, s, windows, { now, frozen: rel })
    return { frozen, at: (id) => d.items.find((it) => it.taskId === id), items: d.items }
  }

  // Ada was quick: buns 1–16 rolled by 200 s; Bea is still rolling 17–32 (until 480 s) when the plan is redone at 210 s
  const a = replanAt(210, chunk('Ada', 1, 1, 16, { status: 'done', end: T(200), actualEnd: T(200) }), chunk('Bea', 2, 17, 32, { status: 'started', end: T(480) }))
  assert.deepEqual(a.frozen.running[0].chunks.map((c) => [c.participantId, c.from, c.to, c.start, c.activeEnd]), [['Ada', 1, 16, T(0), T(200)], ['Bea', 17, 32, T(0), T(480)]])
  // sheet 1's buns are all there: Ada places them now, not when the rolling as a whole would have made 16 buns
  assert.equal(a.at('d:place#b1').participantId, 'Ada')
  assert.ok(a.at('d:place#b1').start < 240, `placing sheet 1 starts at ${a.at('d:place#b1').start}`)

  // both still rolling at 100 s; Ada is the one the task is frozen on, Bea rolls until 480 s
  const b = replanAt(100, chunk('Ada', 1, 1, 16, { status: 'started', end: T(240) }), chunk('Bea', 2, 17, 32, { status: 'started', end: T(480) }))
  for (const it of b.items.filter((x) => x.participantId === 'Bea')) assert.ok(it.start >= 480 - 1e-9, `${it.uuid} for Bea at ${it.start}, while she is still rolling`)
  assert.ok(b.at('d:place#b1').start < 300, 'sheet 1 is placed once its buns are rolled')
})

test('fresh servings: only the batches that carry them keep the hold into the serve; the default keeps every batch', () => {
  const sinkEdges = (graph) => graph.edges.filter((e) => e.to === 'buns:sink')
  const finals = (graph) => [...new Set(sinkEdges(graph).filter((e) => e.kind === 'fs').map((e) => e.from))].sort()
  // (of the last steps: the take-outs before them carry the same hold into the serve and follow their batch)
  const held = (graph) => sinkEdges(graph).filter((e) => e.kind === 'maxlag' && finals(graph).includes(e.from)).map((e) => e.from).sort()
  const heldBakes = (graph) => sinkEdges(graph).filter((e) => e.kind === 'maxlag' && !finals(graph).includes(e.from)).map((e) => e.from).sort()
  const all = run(['buns'], { cooks: 1 }).graph
  assert.ok(finals(all).length >= 2, 'the buns finish in batches')
  assert.deepEqual(held(all), finals(all), 'default: every batch is served fresh, as before')
  assert.equal(all.dishes[0].fresh, undefined)

  // fewer than one batch served fresh: only the last batch is timed to the serve, the others may wait
  const some = run(['buns'], { cooks: 1, dish: { freshServings: 10 } })
  const g = some.graph
  assert.deepEqual(finals(g), finals(all), 'every batch is still ready by the serve')
  assert.deepEqual(held(g), [finals(all)[finals(all).length - 1]])
  assert.deepEqual(heldBakes(all), [1, 2, 3, 4].map((i) => `buns:bake-buns.out#b${i}`), 'default: every sheet is timed to the serve from the oven on')
  assert.deepEqual(heldBakes(g), ['buns:bake-buns.out#b3', 'buns:bake-buns.out#b4'], 'only the sheets of the fresh batch stay timed to the serve')
  for (const id of ['buns:bake-buns.out#b1', 'buns:bake-buns.out#b2']) assert.equal(g.tasks[id].hold, Infinity, `${id} may wait`)
  for (const id of finals(g).slice(0, -1)) assert.equal(g.tasks[id].hold, Infinity, `${id} may wait`)
  const d = some.plan.dishes[0]
  assert.equal(d.late, 0)
  assert.deepEqual(d.fresh.tasks, held(g))
  assert.ok(!some.plan.diagnostics.some((x) => x.code === 'SPREAD'), 'the spread of batches nobody eats fresh is not reported')
})

test('fresh servings with the rest finished after the serve: the objective chooses which batch is timed to it', () => {
  // one cook, guests eat while the cook bakes on: the first batch can be timed to the serve and the rest follow
  const { graph, plan: chosen, session } = run(['buns'], { cooks: 1, dish: { freshServings: 10, finishAfterServing: true } })
  const both = ['last', 'first'].map((choice) => plan(graph, session, { freshChoice: { buns: choice } }))
  const best = both.reduce((a, b) => (b.report.objective.total < a.report.objective.total ? b : a))
  assert.deepEqual(chosen.report.freshChoice, best.report.freshChoice, 'the plan with the lower objective wins')
  assert.equal(chosen.report.objective.total, best.report.objective.total)
  for (const p of both) assert.equal(p.dishes[0].late, 0, `${p.report.freshChoice.buns}: on time`)
  const first = both.find((p) => p.report.freshChoice.buns === 'first')
  const fd = first.dishes[0]
  assert.deepEqual(fd.readyBy, fd.fresh.tasks, "'first': the serve waits only for the fresh batch")
  const ends = (p, ids) => p.lanes.flatMap((l) => l.items).filter((it) => ids.includes(it.taskId)).map((it) => it.end)
  const others = graph.dishes[0].fresh.finals.map((f) => f.id).filter((id) => !fd.fresh.tasks.includes(id))
  assert.ok(Math.max(...ends(first, others)) > fd.plannedServe, "'first': the other batches are finished after the serve")
  // a re-plan keeps the choice the plan was made with
  const again = plan(graph, session, { freshChoice: chosen.report.freshChoice })
  assert.deepEqual(again.report.freshChoice, chosen.report.freshChoice)
})
