// The plan audit (scripts/plan-audit.mjs, docs/sim-findings.md) as tests: every mechanical check on a few sessions.
// A check that is clean today is a real test; a check that finds something today is a `todo` named after the finding
// in docs/sim-findings.md, so the suite stays green and turns the todo into a pass when the finding is fixed.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSession, planAndSimulate, simulateFrom, FIVE_COURSE } from '../scripts/plan-audit.mjs'
import { audit, CHECK_IDS, STATIC_CHECKS } from '../scripts/plan-audit-checks.mjs'

// check id → finding id, per session, for the checks that fail today (draft; `sim` for the simulated run)
const SESSIONS = [
  {
    name: 'tomato soup + sandwich, 2 cooks',
    dishes: [['tomato-soup', '18:00'], ['sandwich', '18:10']], cooks: 2, mise: true,
    draft: { TEXT_MULTI: 'N13', TEXT_UNTIL: 'N13', TEXT_ODD: 'N13', NO_SWITCH_OFF: 'N11', NO_PUT_AWAY: 'N14', FETCH_MISMATCH: 'N14', TOOL_NOT_LISTED: 'N14', DURATION: 'N15', CONTAINER: 'N2', TOOL_COUNT: 'N14', AGE_AT_SERVE: 'N3' },
  },
  {
    name: 'buns + negroni, 2 cooks',
    dishes: [['buns', '18:00'], ['negroni', '18:10']], cooks: 2, mise: true, simSeed: 1,
    draft: { TEXT_MULTI: 'N13', TEXT_UNTIL: 'N13', NO_SWITCH_OFF: 'N11', NO_PUT_AWAY: 'N14', TOOL_NOT_LISTED: 'N14', STATION_TEXT: 'N15', DURATION: 'N15', TOOL_COUNT: 'N14', AGE_AT_SERVE: 'N3', LONG_WAIT: 'N16', OVEN: 'N11', HOB: 'N15', PING_PONG: 'N18', IDLE_WAIT: 'N3' },
    // (TRIPS: the vermouth comes out, is measured and goes back within a minute; SIM_DIAG: an early re-plan forecasts
    // the sheets 11 min apart, hold 10, and a later one mends it. Both come and go with the run.)
    // (IDLE_WAIT: the buns' last step, onto the rack, is held to the serve by the dish's hold while the sheets are out
    // of the oven: the open half of decision B)
    sim: { TOOL_COUNT: 'N14', AGE_AT_SERVE: 'N3', LONG_WAIT: 'N16', OVEN: 'N11', HOB: 'N15', TRIPS: 'N9', SIM_DIAG: 'N3', IDLE_WAIT: 'N3' },
  },
  {
    name: 'five-course menu, 3 cooks, no mise en place',
    dishes: FIVE_COURSE, cooks: 3, mise: false,
    draft: { TEXT_MULTI: 'N13', TEXT_UNTIL: 'N13', TEXT_ODD: 'N13', NO_SWITCH_OFF: 'N11', TOOL_NOT_LISTED: 'N14', STATION_TEXT: 'N15', DURATION: 'N15', CONTAINER: 'N2', TOOL_COUNT: 'N14', AGE_AT_SERVE: 'N3', READY_EARLY: 'N3', HOLD_EXCEEDED: 'N3', LONG_WAIT: 'N16', OVEN: 'N11', TIMER: 'N5', DIAG_OTHER: 'N16' },
  },
]

for (const s of SESSIONS) {
  let cache = null
  const run = () => {
    if (cache) return cache
    const built = buildSession({ dishes: s.dishes, cooks: s.cooks, seed: 1, mise: s.mise })
    const { draft } = planAndSimulate(built)
    cache = { draft: audit({ ...built, plan: draft, phase: 'draft' }) }
    if (s.simSeed) {
      const sim = simulateFrom(built, draft, { simSeed: s.simSeed })
      cache.sim = audit({ ...built, plan: sim.final, phase: 'sim', run: sim })
      cache.final = sim.final
    }
    return cache
  }
  s.run = run
  for (const phase of ['draft', 'sim']) {
    if (!s[phase]) continue
    for (const id of CHECK_IDS) {
      if (phase === 'sim' && STATIC_CHECKS.has(id)) continue
      const finding = s[phase][id]
      const label = `${s.name}${phase === 'sim' ? `, simulated (seed ${s.simSeed})` : ''}: ${id}`
      test(label, finding ? { todo: `${finding} in docs/sim-findings.md` } : {}, () => {
        const found = run()[phase].filter((v) => v.check === id).map((v) => v.detail)
        assert.deepEqual(found, [])
      })
    }
  }
}

// N1: a re-plan replays the tools of the steps already done or under way, so the food stays in the bowl it is in
test('buns + negroni, simulated: after the re-plans every step takes the container its food is in, and no tool is in two steps at once', () => {
  const found = SESSIONS[1].run().sim
  assert.deepEqual(found.filter((v) => v.check === 'CONTAINER' && v.kind === 'wrong-instance').map((v) => v.detail), [])
  assert.deepEqual(found.filter((v) => v.check === 'TOOL_DOUBLE').map((v) => v.detail), [])
})

// N4: the re-plans of a simulated run keep the plan's own rules
test('buns + negroni, simulated: no re-plan breaks an invariant or leaves a step unscheduled', () => {
  const found = SESSIONS[1].run().sim
  assert.deepEqual(found.filter((v) => v.check === 'SIM_DIAG' && ['INVARIANT', 'DEADLOCK', 'INCOMPLETE'].includes(v.code)).map((v) => v.detail), [])
})

// N12: the last re-plans of a run happen during the washing-up; a dish whose steps are all done was served when they
// were over, not "now" (which made the final plan call it an hour late)
test('buns + negroni, simulated: after the meal the plan still says when each dish was served', () => {
  const { final } = SESSIONS[1].run()
  const cooking = (dishId) => final.lanes.flatMap((l) => l.items).filter((it) => it.dishId === dishId && ['work', 'resume', 'appointment'].includes(it.kind))
  for (const d of final.dishes) {
    const last = Math.max(...cooking(d.dishId).map((it) => it.passiveUntil || it.actualEnd || it.end))
    // (the last re-plan may have seen the last step still running: up to the re-plan threshold of 90 s apart)
    assert.ok(d.plannedServe <= Math.max(d.serveTarget, last) + 90_000, `${d.dishId}: served ${new Date(d.plannedServe).toISOString().slice(11, 19)}, last step over ${new Date(last).toISOString().slice(11, 19)}`)
  }
})

// N10: the cooks who share a divided step all work from the container the food is in, and a step is divided among
// no more cooks than there are sets of the tools each of them holds
test('tomato soup + sandwich, 3 cooks: every part of a divided step lists its tools', () => {
  const built = buildSession({ dishes: [['tomato-soup', '18:00'], ['sandwich', '18:10']], cooks: 3, seed: 3, mise: true })
  const { draft } = planAndSimulate(built)
  assert.deepEqual(audit({ ...built, plan: draft, phase: 'draft' }).filter((v) => v.check === 'CHUNKS').map((v) => v.detail), [])
  for (const d of draft.diagnostics) assert.notEqual(d.code, 'INVARIANT', d.message)
})

// N8: "waiting for a free kitchen scale" was the reason a step once had, shown for a gap in which the cook stood by
// the microwave; a wait is named after what holds the step back when it is given out, and ends there
test('buns + negroni, 1 cook: nobody is told to wait for a tool that is free', () => {
  const built = buildSession({ dishes: [['buns', '18:00'], ['negroni', '18:10']], cooks: 1, seed: 2, mise: true })
  const { draft } = planAndSimulate(built)
  assert.deepEqual(audit({ ...built, plan: draft, phase: 'draft' }).filter((v) => v.check === 'BLOCKED_FREE').map((v) => v.detail), [])
  const waits = draft.lanes.flatMap((l) => l.items).filter((it) => it.kind === 'blocked')
  for (const b of waits) assert.ok(b.end - b.start >= 60_000 && b.waitedFor?.type, `${b.uuid} is a real wait`)
})

test('the audit ran every check without an internal error', () => {
  const built = buildSession({ dishes: [['tomato-soup', '18:00'], ['sandwich', '18:10']], cooks: 2, seed: 1, mise: true })
  const { draft } = planAndSimulate(built)
  assert.deepEqual(audit({ ...built, plan: draft, phase: 'draft' }).filter((v) => v.check === 'AUDIT_ERROR'), [])
})

// N6 (decision E): an ingredient the recipe counts in single units comes out in the amount called for, and nothing of
// it goes back; packs (flour, a bottle, a block of butter) do
test('single units: the negroni has no put-back for the orange or the ice; the five-course menu puts back no leeks, eggs, lemon or chicken', () => {
  for (const dishes of [[['negroni', '18:00']], FIVE_COURSE]) {
    const built = buildSession({ dishes, cooks: 2, seed: 1, mise: true })
    const backs = Object.values(built.graph.tasks).filter((t) => t.putBack && t.takenOutBy).map((t) => t.instructions) // (not the put-away of a leftover)
    for (const text of backs) assert.doesNotMatch(text, /\b(orange(?! bitters)|ice cubes?|leeks|eggs?|lemon|chicken thighs|scallops|shallot)\b/, text)
    assert.ok(backs.length > 0, 'the packs still go back')
    assert.deepEqual(audit({ ...built, plan: planAndSimulate(built).draft, phase: 'draft' }).filter((v) => v.check === 'PUT_BACK_USED' || v.check === 'NO_PUT_BACK').map((v) => v.detail), [])
  }
})

// N7: only something that can hold food is a container (the inventory says which), and the glogg is boiled in a saucepan
test('a measured amount is never weighed into a hand tool', () => {
  const built = buildSession({ dishes: FIVE_COURSE, cooks: 3, seed: 1, mise: true })
  const t = built.graph.tasks['gougeres:measure-flour']
  assert.doesNotMatch(t.instructions, /spatula/)
  assert.ok(t.tools.some((k) => built.session.inventory.tools.find((x) => x.type === k.type)?.food), t.instructions)
})

// Decision E, by-products: an output nobody uses is served unless the recipe says what happens to it (`leftover`)
test('leftovers: the peeled orange is put away in the fruit bowl and not served; the chicken skin is discarded with no step', () => {
  const negroni = buildSession({ dishes: [['negroni', '18:00']], cooks: 1, seed: 1, mise: true })
  const sink = Object.values(negroni.graph.tasks).find((t) => t.kind === 'sink')
  assert.ok(!sink.inputs.some((i) => i.ref === 'peeled-orange'), 'the peeled orange is not part of the drink')
  const away = Object.values(negroni.graph.tasks).find((t) => t.putBack && t.storage === 'fruit-bowl')
  assert.equal(away.instructions, 'Put the peeled orange in the fruit bowl.')
  assert.ok(negroni.graph.edges.some((e) => e.from === 'negroni:peel-orange' && e.to === away.id), 'after the peeling')
  const coq = buildSession({ dishes: [['coq-au-vin', '19:10']], cooks: 2, seed: 1, mise: true })
  assert.ok(!Object.values(coq.graph.tasks).some((t) => /chicken skin/.test(t.instructions || '')))
  assert.ok(!Object.values(coq.graph.tasks).find((t) => t.kind === 'sink').inputs.some((i) => i.ref === 'chicken-skin'))
})

// N2 (decision A): a step that takes from a container it does not name empties it only when its result already has a
// container; otherwise the food stays where it is (butter cubed from its cup stays in the cup until the sauce)
test('five courses: no cup, plate or bowl with food in it is washed or taken for something else', () => {
  const built = buildSession({ dishes: FIVE_COURSE, cooks: 3, seed: 1, mise: false })
  const found = audit({ ...built, plan: planAndSimulate(built).draft, phase: 'draft' }).filter((v) => v.check === 'CONTAINER' && (v.kind === 'washed' || v.kind === 'reused'))
  assert.deepEqual(found.map((v) => v.detail), [])
})
