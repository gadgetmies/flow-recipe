// A re-plan starts from the kitchen as it is (docs/sim-findings.md N1): the tool instances the done and running steps
// took are replayed into the dispatch, with what they hold and what is dirty.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate } from '../scripts/plan-audit.mjs'
import { createState, applyEvent, replan } from '../src/online/index.js'
import { frozenFromPlan } from '../src/online/replan.js'

const items = (plan) => plan.lanes.flatMap((l) => l.items)
const instance = (it, type) => (it.tools || []).find((t) => t.type === type)?.instanceId

function started() {
  const built = buildSession({ dishes: [['buns', '18:00'], ['negroni', '18:10']], cooks: 2, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  let state = createState({ ...built.session, startTime: draft.startTime }, built.catalogue, { graph: built.graph, draft })
  state = applyEvent(state, { type: 'sessionStarted', at: draft.startTime }).state
  state = replan(state, draft.startTime).state
  return { built, state }
}

test('the frozen set names the instances the done and running steps took', () => {
  const { state } = started()
  const first = items(state.plan).filter((it) => it.kind === 'work' && it.tools.length).sort((a, b) => a.start - b.start)[0]
  const at = first.start
  const s1 = applyEvent(state, { type: 'taskStarted', at, participantId: first.participantId, uuid: first.uuid }).state
  assert.deepEqual(frozenFromPlan(s1, at).frozen.running.find((d) => d.taskId === first.taskId).tools, first.tools)
  const s2 = applyEvent(s1, { type: 'taskDone', at: at + 1000, participantId: first.participantId, uuid: first.uuid }).state
  assert.deepEqual(frozenFromPlan(s2, at + 1000).frozen.done.find((d) => d.taskId === first.taskId).tools, first.tools)
})
