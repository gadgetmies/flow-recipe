// Simulated runs keep the plan's own rules (docs/sim-findings.md N4, N1): each of these runs showed INVARIANT at some
// re-plan. One test per cause.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate, simulateFrom } from '../scripts/plan-audit.mjs'

const CASES = [
  // [recipe, cooks, simulation seed, what went wrong]
  ['layer-cake', 1, 4, 'two overdue "time is up" items were both moved to now, on top of each other and of the step under way'],
  ['bday-cake', 2, 5, 'two cooks took from the sieve at once (the juice and the grated cucumber of one step)'],
  ['cheese-cake', 1, 1, 'a timer that had ended before the re-plan was reported as having no appointment'],
  ['scallops-beurre-blanc', 2, 5, 'the simulated cook seasoned scallops still being patted dry (an output with a hold is handed over whole)'],
  ['buns', 2, 4, 'a bowl was washed ahead of the late step that still took from it'],
  ['layer-cake', 2, 2, 'a timed follow-up took the spatula another cook was washing'],
]

for (const [recipe, cooks, simSeed, what] of CASES) {
  test(`${recipe}, ${cooks} cook(s), seed ${simSeed}: no re-plan breaks a rule (${what})`, () => {
    const built = buildSession({ dishes: [[recipe, '18:00']], cooks, seed: 1, mise: true })
    const { draft } = planAndSimulate(built)
    const run = simulateFrom(built, draft, { simSeed })
    assert.ok(run.simFinished)
    assert.deepEqual(run.simDiagnostics.filter((d) => ['INVARIANT', 'DEADLOCK', 'INCOMPLETE'].includes(d.code)).map((d) => d.message), [])
  })
}

// Decision E, by-products: the results of one step are each in a container of their own (`in` on the output)
test('birthday cake: the juice is taken from the bowl, the grated cucumber from the sieve, and the filling is mixed in a bowl of its own', () => {
  const built = buildSession({ dishes: [['bday-cake', '18:00']], cooks: 2, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  const tools = (taskId, type) => draft.lanes.flatMap((l) => l.items).find((it) => it.taskId === taskId && it.kind !== 'blocked').tools.filter((t) => t.type === type).map((t) => t.instanceId)
  const juiceBowl = tools('bday-cake:grate-cucumber', 'bowl')
  assert.deepEqual(tools('bday-cake:measure-cucumber-juice', 'bowl'), juiceBowl)
  assert.deepEqual(tools('bday-cake:mix-filling', 'sieve'), tools('bday-cake:grate-cucumber', 'sieve'))
  assert.notDeepEqual(tools('bday-cake:mix-filling', 'bowl'), juiceBowl)
})
