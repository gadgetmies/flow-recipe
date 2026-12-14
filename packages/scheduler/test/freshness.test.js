// Decision B (N3 in docs/sim-findings.md): a hold is how long a result keeps. While no later step makes the food keep
// longer it is the same food getting older, so the hold runs from the end of its step to the serve, through the steps
// in between. The planner times the step that starts the clock to the serve and says when it cannot.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate } from '../scripts/plan-audit.mjs'
import { audit } from '../scripts/plan-audit-checks.mjs'
import { computeWindows } from '../src/planner/index.js'

const toServe = (graph, dish) => Object.fromEntries(graph.edges.filter((e) => e.kind === 'maxlag' && e.to === `${dish}:sink`).map((e) => [e.from.slice(dish.length + 1), e.hold / 60]))
const clock = (ms) => new Date(ms).toISOString().slice(11, 19)
const ends = (plan, taskId) => Math.max(...plan.lanes.flatMap((l) => l.items).filter((it) => it.taskId === taskId && it.kind !== 'blocked').map((it) => it.passiveUntil || it.end))

test('a hold runs to the serve while the food stays the same, and only to the next step where a later step makes something that keeps longer', () => {
  const { graph } = buildSession({ dishes: [['scallops-beurre-blanc', '18:00'], ['buns', '18:00'], ['chocolate-fondant', '18:00'], ['pommes-puree', '18:00']], cooks: 2 })
  const scallops = toServe(graph, 'scallops-beurre-blanc')
  // seared, plated, sauced, garnished: one clock, started at the pan
  for (const step of ['sear-scallops#b1', 'sear-scallops#b2', 'plate-scallops', 'sauce-scallops', 'garnish-scallops']) assert.equal(scallops[step], 3, step)
  // every sheet of buns from the oven on; the risen dough (15 min) only until it is split: baking makes something new
  const buns = toServe(graph, 'buns')
  for (const i of [1, 2, 3, 4]) assert.equal(buns[`bake-buns.out#b${i}`], 10)
  assert.equal(buns['raise-dough'], undefined)
  assert.ok(graph.edges.some((e) => e.kind === 'maxlag' && e.from === 'buns:raise-dough' && e.to === 'buns:split-dough' && e.hold === 900))
  // the hold to the next step stays as well: buns off the sheet within their 10 min
  assert.ok(graph.edges.some((e) => e.kind === 'maxlag' && e.from === 'buns:bake-buns.out#b1' && e.to === 'buns:transfer-to-rack#b1' && e.hold === 600))
  // the fondant keeps 10 min from the oven, 8 after its rest, 5 on the plate, 3 with the ice cream beside it
  assert.deepEqual(toServe(graph, 'chocolate-fondant'), { 'bake-fondants.out': 10, 'rest-fondants': 8, 'turn-out-fondants': 5, 'add-ice-cream': 3 })
  // milled potatoes keep 3 min, the purée whisked from them 5: the mill's hold ends at the whisk
  assert.equal(toServe(graph, 'pommes-puree')['mill-potatoes'], undefined)
})

test('the step that starts the clock is timed to the serve; the steps after it are never held back, and get no buffer', () => {
  const { graph } = buildSession({ dishes: [['chocolate-fondant', '18:00']], cooks: 2 })
  const serve = graph.dishes[0].serveTime
  const { windows: w } = computeWindows(graph, serve - 4 * 3600_000, { slackBuffer: 120 })
  const at = (s) => clock(serve - 4 * 3600_000 + s * 1000)
  const d = (id) => w[`chocolate-fondant:${id}`]
  for (const id of ['rest-fondants', 'turn-out-fondants', 'add-ice-cream']) assert.equal(d(id).r, -Infinity, `${id} follows at once`)
  // nothing is planned to wait between the steps after the oven; the one buffer is before the serve
  assert.equal(at(d('add-ice-cream').LF), '17:58:00')
  assert.equal(d('turn-out-fondants').LF, d('add-ice-cream').LS)
  assert.equal(d('rest-fondants').LF, d('turn-out-fondants').LS)
  // out of the oven no earlier than what the later steps allow (on its plate at most 3 min before the serve), which
  // here is its latest start; the bake before it is released with it
  const out = d('bake-fondants.out')
  assert.equal(out.r, out.LS, `released ${at(out.r)}`)
  assert.equal(d('bake-fondants.in').r, out.r - d('bake-fondants.in').duration)
  assert.ok(out.r <= out.LS + 1e-6, 'never past its latest start: on time comes first')
  // an earlier internal target moves the work before it, not the food
  const early = computeWindows(graph, serve - 4 * 3600_000, { slackBuffer: 120, targetLead: { 'chocolate-fondant': 600 } }).windows
  assert.equal(early['chocolate-fondant:bake-fondants.out'].r, out.r, 'the take-out stays timed to the real serve')
  assert.equal(early['chocolate-fondant:fill-moulds'].LS, d('fill-moulds').LS - 600, 'the work before it goes earlier')
  // ... unless that was not enough: then the food is made earlier as well
  const food = computeWindows(graph, serve - 4 * 3600_000, { slackBuffer: 120, targetLead: { 'chocolate-fondant': 600, 'chocolate-fondant@food': 300 } }).windows
  assert.equal(food['chocolate-fondant:bake-fondants.out'].r, out.r - 300)
})

for (const [recipe, last, hold] of [['gougeres', /^gougeres:bake-gougeres\.out#b\d$/, 600], ['chocolate-fondant', /^chocolate-fondant:bake-fondants\.out$/, 600], ['scallops-beurre-blanc', /^scallops-beurre-blanc:sear-scallops#b2$/, 180]]) {
  test(`${recipe}, 2 cooks: off the heat within its hold of the serve, and ready no earlier than it keeps`, () => {
    const built = buildSession({ dishes: [[recipe, '18:00']], cooks: 2 })
    const { draft } = planAndSimulate(built)
    const d = draft.dishes[0]
    assert.equal(d.late, 0)
    const steps = Object.keys(built.graph.tasks).filter((id) => last.test(id))
    assert.ok(steps.length > 0)
    for (const id of steps) {
      const age = (d.serveTarget - ends(draft, id)) / 1000
      assert.ok(age <= hold + 60, `${id} is over at ${clock(ends(draft, id))}: ${Math.round(age / 6) / 10} min before the serve, keeps ${hold / 60}`)
    }
    assert.deepEqual(audit({ ...built, plan: draft, phase: 'draft' }).filter((v) => v.check === 'READY_PAST_HOLD').map((v) => v.detail), [])
  })
}

test('buns, 2 cooks: the plan says that sheets 1 and 2 cannot be fresh, and why; the rack follows the oven at once', () => {
  const built = buildSession({ dishes: [['buns', '18:00']], cooks: 2 })
  const { draft } = planAndSimulate(built)
  assert.equal(draft.dishes[0].late, 0)
  const holds = draft.diagnostics.filter((x) => x.code === 'HOLD' && x.to === 'buns:sink')
  assert.deepEqual(holds.map((x) => [x.task, x.reason]), [['buns:bake-buns.out#b1', 'steps'], ['buns:bake-buns.out#b2', 'steps']])
  assert.match(holds[0].message, /^Buns: 'Take out of oven: baked bun' is over \d+ min before it is served and keeps 10 min; what follows before the serve takes \d+ min, so it cannot be served fresher\.$/)
  // sheets 3 and 4 are within their hold
  for (const i of [3, 4]) assert.ok(draft.dishes[0].serveTarget - ends(draft, `buns:bake-buns.out#b${i}`) <= 660_000)
  // the buns of sheets 1 and 2 go onto the rack when they are out, not when the serve is near
  const rack = draft.lanes.flatMap((l) => l.items).find((it) => it.taskId === 'buns:transfer-to-rack#b1')
  assert.ok(rack.start - ends(draft, 'buns:bake-buns.out#b2') <= 180_000, `rack 1 starts ${clock(rack.start)}`)
})
