// A cook who is free goes on (docs/sim-findings.md N17). A planned start is an estimate: the next step may begin as
// soon as its cook is free and what it needs is there. Only a step the planner held back on purpose waits for its
// time, and the plan says which (`notBefore`): food kept fresh, a just-in-time trip, a timer, a busy oven or tool.
// Before, simulated cooks waited for the planned minute, so every late start stayed in the run to its end.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate, simulateFrom } from '../scripts/plan-audit.mjs'

const items = (plan) => plan.lanes.flatMap((l) => l.items)

test('the plan marks the steps it held back, and only those', () => {
  const built = buildSession({ dishes: [['negroni', '18:00']], cooks: 1, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  const by = Object.fromEntries(items(draft).map((it) => [it.uuid, it]))
  const ice = items(draft).find((it) => /^mise:gather-freezer/.test(it.uuid))
  assert.ok(ice.notBefore <= ice.start && ice.notBefore > draft.startTime, 'the ice comes out just in time')
  assert.equal(by['mise:gather-shelf'].notBefore, undefined, 'gathering at the start waits for nothing')
  // washing-up takes the tool it washes, from the moment the tool is free
  for (const w of items(draft).filter((it) => it.kind === 'cleaning')) {
    assert.deepEqual(w.tools.map((t) => t.instanceId), [w.uuid.split(':')[1]])
    assert.ok(w.notBefore <= w.start)
  }
})

test('one cook, layer cake: late starts no longer add up to a late cake, and no held step starts before its time', () => {
  const built = buildSession({ dishes: [['layer-cake', '18:00']], cooks: 1, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  for (const simSeed of [1, 2, 3]) {
    const run = simulateFrom(built, draft, { simSeed })
    assert.ok(run.simFinished)
    assert.ok(run.simMetrics.lateness['layer-cake'] <= 300, `seed ${simSeed}: ${run.simMetrics.lateness['layer-cake']} s late (was 692, 887 and 1062 s)`)
    for (const it of items(run.final)) if (it.notBefore && it.actualStart) assert.ok(it.actualStart >= it.notBefore - 5000, `${it.uuid} started before the time it was held to`)
  }
})

test('a step does not wait for a glance at the pot that was planned after its timer', () => {
  // the leeks went into the water early, the last "check on the leeks" then lay 3 s after the timer: the draining
  // waited for it, and it stood behind the draining in the cook's lane: the run never finished
  const built = buildSession({ dishes: [['leeks-vinaigrette', '18:00']], cooks: 2, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  assert.ok(simulateFrom(built, draft, { simSeed: 6 }).simFinished)
})
