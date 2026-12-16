// Wash-ups and early prep (spec §5.3, §5.5): whoever washes up washes everything waiting by the sink then, one item per
// tool back to back; a tool needed sooner is added to a wash-up under way and the item says so; a wash-up under way
// carries on through re-plans. Work whose result keeps, in a container the kitchen has enough of, is done when it can.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'

import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe } from '../src/recipe/index.js'
import { buildGraph } from '../src/graph/index.js'
import { plan } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'
import { createSimulation } from '../src/sim/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const read = (id) => fs.readFileSync(path.resolve(here, '../../server/src/recipes', `${id}.xml`), 'utf8')
const catalogue = loadCatalogue(read('operations'), { DOMParser })
const SERVE = Date.UTC(2026, 9, 11, 18)

function session(ids, cooks, policy = {}, serveTimes = null) {
  const dishes = ids.map((id, i) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: serveTimes ? serveTimes[i] : SERVE + i * 600_000, earlyTolerance: 0, lateTolerance: 300_000 }))
  const s = {
    id: 'wash', startTime: null, now: null, dishes,
    participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, speed: 1, role: 'cook' })),
    inventory: defaultInventory(),
    policy: { seed: 1, cleaning: 'shared', miseEnPlace: true, searchBudgetMs: 60000, replanBudgetMs: 60000, ...policy },
  }
  return { session: s, graph: buildGraph(s, catalogue) }
}
const items = (p) => p.lanes.flatMap((l) => l.items)
const S = (it) => it.actualStart || it.start
const runsOf = (p) => {
  const runs = new Map()
  for (const it of items(p).filter((x) => x.kind === 'cleaning').sort((a, b) => S(a) - S(b))) {
    assert.ok(it.washUp, `${it.uuid} belongs to a wash-up`)
    if (!runs.has(it.washUp.id)) runs.set(it.washUp.id, [])
    runs.get(it.washUp.id).push(it)
  }
  return [...runs.values()]
}

let kitchen = null
const kitchenDraft = () => {
  if (kitchen) return kitchen
  const { session: s, graph } = session(['buns', 'negroni'], 2)
  kitchen = { session: s, graph, draft: plan(graph, s, { mode: 'offline', status: 'draft' }) }
  return kitchen
}

test('a wash-up washes what is waiting by the sink, one tool after another, and names them all', () => {
  const runs = runsOf(kitchenDraft().draft)
  const several = runs.filter((r) => r.length > 1)
  assert.ok(several.length > 0, 'some wash-up has several tools')
  for (const run of runs) {
    // one washer, in order, back to back (or with work in between when the washer stepped away for something due)
    assert.equal(new Set(run.map((it) => it.participantId)).size, 1, `${run[0].washUp.id} is one washer's`)
    run.forEach((it, i) => assert.equal(it.washUp.index, i + 1))
    if (run.length > 1 && !run.some((it) => it.addedToWashUp)) {
      // the first item lists every tool of the wash-up
      const m = /^Wash up what is waiting by the sink: (.*)\. First: /.exec(run[0].instructions)
      assert.ok(m, run[0].instructions)
      const listed = m[1].split(/, | and /).reduce((n, part) => n + (Number(/^(\d+) /.exec(part)?.[1]) || 1), 0)
      assert.equal(listed, run.length, run[0].instructions)
    }
  }
})

test('nobody else washes while a wash-up is under way: what gets dirty then waits for the next one', () => {
  const p = kitchenDraft().draft
  const runs = runsOf(p)
  for (const a of runs) for (const b of runs) {
    if (a === b || a[0].participantId === b[0].participantId) continue
    const aStart = S(a[0]), aEnd = Math.max(...a.map((it) => it.end))
    for (const it of b) assert.ok(it.end <= aStart || S(it) >= aEnd, `${it.uuid} (${b[0].washUp.id}) washed during ${a[0].washUp.id}`)
  }
})

test('a tool needed during a wash-up is added to it, and the washer is told', () => {
  // the five-course menu (docs/five-course-menu.md) needs a knife again while a wash-up is under way
  const ids = ['gougeres', 'leeks-vinaigrette', 'scallops-beurre-blanc', 'coq-au-vin', 'pommes-puree', 'chocolate-fondant']
  const at = (m) => SERVE + m * 60_000
  const { session: s, graph } = session(ids, 3, {}, [at(0), at(20), at(45), at(70), at(70), at(95)])
  const p = plan(graph, s, { mode: 'offline', status: 'draft' })
  const added = items(p).filter((it) => it.addedToWashUp)
  assert.ok(added.length > 0, 'some tool is added to a wash-up under way')
  for (const it of added) {
    assert.match(it.instructions, /^Added to your wash-up: the [\w ]+ is needed for .+, wash it next\./)
    assert.ok(it.washUp.index > 1)
  }
  // one tool per step that waits for it
  const perStep = new Map()
  for (const it of added) { const k = `${it.washUp.id}|${it.instructions.split('. ')[0]}`; perStep.set(k, (perStep.get(k) || 0) + 1) }
  for (const [k, n] of perStep) assert.equal(n, 1, k)
})

test('a wash-up under way carries on through the re-plans of a simulated run', () => {
  const { session: s, graph, draft } = kitchenDraft()
  const sim = createSimulation({ session: { ...s, startTime: draft.startTime }, catalogue, graph, draft, seed: 1, speedNoise: 0.25, lateStartProbability: 0.1 })
  while (!sim.done) sim.step(60000)
  const runs = runsOf(sim.state.plan)
  assert.ok(runs.some((r) => r.length > 1))
  for (const run of runs) {
    assert.equal(new Set(run.map((it) => it.participantId)).size, 1, `${run[0].washUp.id} is one washer's`)
    for (let i = 1; i < run.length; i++) assert.ok(S(run[i]) >= S(run[i - 1]), `${run[i].uuid} after ${run[i - 1].uuid}`)
  }
})

test('prep whose result keeps is done when a cook is free, not held back to just before it is used', () => {
  // the onion and garlic for the soup keep and sit in a bowl the kitchen has enough of: they are sliced with the
  // opening prep, not hours later (before: 3.5 h after they could have been)
  // (with the cheesecake, the session starts five hours before the soup)
  const { session: s, graph } = session(['tomato-soup', 'sandwich', 'cheese-cake'], 2, {}, [SERVE, SERVE, SERVE + 1800_000])
  const p = plan(graph, s, { mode: 'offline', status: 'draft' })
  for (const id of ['tomato-soup:slice-onion', 'tomato-soup:slice-garlic']) {
    const it = items(p).find((x) => x.taskId === id && x.kind === 'work')
    assert.ok(it, id)
    assert.ok(it.start - p.startTime <= 45 * 60_000, `${id} starts ${Math.round((it.start - p.startTime) / 60000)} min into the session`)
  }
})

test('wash-ups can be switched off (policy.washUps false): each tool is washed on its own', () => {
  const { session: s, graph } = session(['buns', 'negroni'], 2, { washUps: false })
  const p = plan(graph, s, { mode: 'offline', status: 'draft' })
  const cleaning = items(p).filter((it) => it.kind === 'cleaning')
  assert.ok(cleaning.length > 0)
  assert.ok(cleaning.every((it) => !it.washUp))
})
