// A re-plan starts from the plan it replaces (docs/sim-findings.md N17): the search of a re-plan is short, so it
// begins with what the draft's search found. Before, the first re-plan of a session (at its start, nothing done yet)
// fell back to the greedy order and could be minutes later than the draft the cooks were shown.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate } from '../scripts/plan-audit.mjs'
import { createState, applyEvent, replan } from '../src/online/index.js'

test('the re-plan at the start of a session is the draft: same order, same times, same serve', () => {
  const built = buildSession({ dishes: [['bday-cake', '18:00']], cooks: 1, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  assert.ok(draft.report.search.improved && draft.report.search.state, 'the draft came out of the search, and says how')
  let state = createState({ ...built.session, startTime: draft.startTime }, built.catalogue, { graph: built.graph, draft })
  state = applyEvent(state, { type: 'sessionStarted', at: draft.startTime }).state
  const next = replan(state, draft.startTime).plan
  const lines = (plan) => plan.lanes.flatMap((l) => l.items).filter((it) => it.kind !== 'idle').sort((a, b) => a.start - b.start || (a.uuid < b.uuid ? -1 : 1)).map((it) => `${new Date(it.start).toISOString().slice(11, 19)} ${it.participantId} ${it.uuid}`)
  assert.deepEqual(lines(next), lines(draft))
  assert.deepEqual(next.dishes.map((d) => d.plannedServe), draft.dishes.map((d) => d.plannedServe))
})
