// Diagnostics agree with the plan they come with (docs/sim-findings.md N12).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeWindows } from '../src/planner/windows.js'
import { repairSpread, repairDelay } from '../src/planner/repair.js'

const T0 = Date.UTC(2026, 9, 11, 17)

function tinyGraph(serveInSeconds) {
  const serve = T0 + serveInSeconds * 1000
  const tasks = {
    cook: { id: 'cook', dishId: 'd', kind: 'work', active: 600, passive: 0 },
    'serve:d': { id: 'serve:d', dishId: 'd', kind: 'sink', active: 0, passive: 0, serveWindow: { earliest: serve, target: serve, latest: serve + 60_000 } },
  }
  return { tasks, order: ['cook', 'serve:d'], edges: [{ from: 'cook', to: 'serve:d', kind: 'fs' }], dishes: [{ id: 'd', sinkId: 'serve:d', serveTime: serve }], buffers: [], sequences: [] }
}

test('"cannot finish on time even with unlimited people" is said only when the earliest finish is past the serve window', () => {
  // 10 min of work, served in 11 min: it fits, although the 5 min slack before the deadline puts the latest start
  // before now (the old test, ES > LS, called this infeasible on plans that were on time)
  const fits = computeWindows(tinyGraph(660), T0, { slackBuffer: 300 })
  assert.ok(fits.windows.cook.LS < fits.windows.cook.ES, 'the latest start with slack is already past')
  assert.equal(fits.criticalPathInfeasible, false)
  assert.equal(fits.criticalShortfall, 0)
  // served in 8 min: one minute short of the end of the serve window even with nobody waiting for anything
  const short = computeWindows(tinyGraph(480), T0, { slackBuffer: 300 })
  assert.equal(short.criticalPathInfeasible, true)
  assert.equal(short.criticalShortfall, 60)
})

test('the spread of batches is reported from half a minute over the hold, a delay in whole minutes rounded up', () => {
  const graph = { dishes: [{ id: 'd', title: 'Buns', hold: 600, serveTime: T0, lateTolerance: 0, sinkId: 'serve:d' }] }
  const spread = (s) => repairSpread({ graph, result: { dishes: [{ dishId: 'd', spread: s }] } })
  assert.deepEqual(spread(600.4), [], '"10 min apart, 0 min more than the 10 min hold" is not a finding')
  assert.equal(spread(660).length, 1)
  const delay = repairDelay({ graph, session: { t0: T0 }, result: { dishes: [{ dishId: 'd', plannedServeRel: 20 }] } })
  assert.match(delay[0].message, /serve 1 min later/)
})

test('a dish whose steps are all done was served when they were over: a later re-plan does not call it late', async () => {
  const { cakeGraph } = await import('./fixtures/cake.graph.js')
  const { plan } = await import('../src/planner/index.js')
  const { defaultInventory } = await import('../src/inventory.js')
  const serve = T0 + 3600_000
  const graph = cakeGraph(serve)
  const session = { id: 'c', startTime: T0, dishes: [{ id: 'cake', recipeId: 'cake', recipe: null, scale: 1, serveTime: serve }], participants: [{ id: '0', name: 'Host' }], inventory: defaultInventory(), policy: { seed: 1 } }
  // every step done, the last one five minutes before the serve; the re-plan runs half an hour after it (washing-up)
  const steps = graph.order.filter((id) => graph.tasks[id].kind !== 'sink')
  const done = steps.map((taskId, i) => ({ taskId, participantId: '0', start: T0 + i * 60_000, end: i === steps.length - 1 ? serve - 300_000 : T0 + (i + 1) * 60_000 }))
  const p = plan(graph, session, { frozen: { done, running: [] }, now: serve + 1800_000, mode: 'online', budgetMs: 0 })
  assert.equal(p.dishes[0].late, 0)
  assert.equal(p.dishes[0].plannedServe, serve)
  assert.deepEqual(p.diagnostics.filter((d) => /^(LATE|REPAIR_|CRITICAL_PATH)/.test(d.code)).map((d) => d.code), [])
})

// docs/sim-findings.md N13: generated text reads as a sentence and says what to do
test('generated texts: articles, plurals after a number, what comes out of the oven, what a timer leads to', async () => {
  const { instructionText } = await import('../src/catalogue/index.js')
  const recipe = { ingredients: [{ id: 'egg', name: 'egg' }, { id: 'cucumber', name: 'cucumber' }], tools: [{ id: 'baking-sheet', name: 'baking sheet' }, { id: 'knife', name: 'knife' }], tasks: [] }
  assert.equal(instructionText({ operation: 'slice', inputs: [{ ref: 'cucumber' }], tools: [{ ref: 'knife' }], options: { parts: { number: 6 } } }, recipe, {}), 'Slice the cucumber into 6 parts with a knife')
  assert.equal(instructionText({ operation: 'beat', inputs: [{ ref: 'egg', amount: 2 }] }, recipe, {}), 'Beat 2 eggs')
  assert.equal(instructionText({ operation: 'line', instructions: [{ text: 'Line two of the' }, { tool: 'baking-sheet' }, { text: 'with paper.' }] }, recipe, {}), 'Line two of the baking sheets with paper.')
  assert.equal(instructionText({ operation: 'line', instructions: [{ text: 'Line the' }, { tool: 'baking-sheet' }, { text: 'with paper.' }] }, recipe, {}), 'Line the baking sheet with paper.')
  assert.equal(instructionText({ operation: 'take-out-of-oven', inputs: [{ ref: 'x.baking' }], outputs: [{ id: 'bun', name: 'baked bun', amount: 16 }] }, recipe, {}), 'Take the baked buns out of the oven')
  assert.equal(instructionText({ operation: 'put-into-oven', inputs: [{ ref: 'egg' }] }, recipe, {}), 'Put the egg into the oven')
})

test('a plan says what a step is about in its title, what to look at in a check and what follows a timer', async () => {
  const { buildSession, planAndSimulate } = await import('../scripts/plan-audit.mjs')
  const built = buildSession({ dishes: [['buns', '18:00']], cooks: 2, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  const items = draft.lanes.flatMap((l) => l.items)
  const titles = items.filter((it) => it.kind === 'work' && built.graph.tasks[it.taskId]?.operation === 'measure').map((it) => it.title)
  assert.ok(titles.length > 3 && new Set(titles).size > 3, `measuring steps have titles of their own: ${[...new Set(titles)].join(', ')}`)
  const done = items.find((it) => it.uuid === 'buns:raise-dough@done')
  assert.match(done.instructions, /^The time is up: Raise: dough\. Next: Split the raised dough/)
  for (const it of items) assert.doesNotMatch(it.instructions || '', /take care of it|^Check on [a-z-]+$/)
  const texts = items.filter((it) => /^mise:/.test(it.taskId)).map((it) => it.instructions)
  assert.ok(texts.some((t) => /^Take the .* out of the fridge\.$/.test(t)), texts.join(' | '))
  for (const t of texts) assert.doesNotMatch(t, /\bbring (pot|bowl|towel|fork|knife)\b|in the counter/)
})

// Decision C: pan work over high heat is attended for its whole duration, with no timer to come back to
test('browning and sautéing are hands-on for their whole duration', async () => {
  const { buildSession } = await import('../scripts/plan-audit.mjs')
  const { graph } = buildSession({ dishes: [['coq-au-vin', '19:10']], cooks: 2, seed: 1, mise: true })
  const pan = Object.values(graph.tasks).filter((t) => t.operation === 'brown' || t.operation === 'saute')
  assert.ok(pan.length >= 2)
  for (const t of pan) {
    assert.equal(t.passive, 0, `${t.id} has no unattended part`)
    assert.ok(t.active >= 60, `${t.id} is hands-on for its duration (${t.active} s)`)
    assert.equal(t.attention, 'attended')
    assert.equal(t.completion, null)
  }
})

// Decision B (N3), the reporting half: every hold the plan does not keep is said, with what waits and for how long
test('a hold that is not kept is reported: what is over, how long before its use or the serve, and how long it keeps', async () => {
  const { buildSession, planAndSimulate, FIVE_COURSE } = await import('../scripts/plan-audit.mjs')
  const built = buildSession({ dishes: FIVE_COURSE, cooks: 2, seed: 1, mise: false })
  const { draft } = planAndSimulate(built)
  const holds = draft.diagnostics.filter((d) => d.code === 'HOLD')
  // the seared scallops are older than their 3 min at the serve with two cooks: it used to go unsaid. The hold runs
  // from the pan to the serve, through plating and saucing, and the note says why it is not kept
  const scallops = holds.filter((d) => d.dish === 'scallops-beurre-blanc' && /^Seared scallops[^:]*: 'Sear: seasoned scallop' is over \d+ min before it is served and keeps 3 min; /.test(d.message))
  assert.ok(scallops.length > 0, holds.map((d) => d.message).join(' | '))
  for (const d of scallops) assert.ok(['steps', 'early', 'cooks'].includes(d.reason), d.message)
  for (const d of holds) assert.ok(d.delta >= 60 && d.task && d.to, d.message)
})
