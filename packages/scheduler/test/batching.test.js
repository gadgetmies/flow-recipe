// Per-batch production line (docs/handoff-batching.md, review findings): idle time inside a stretched streaming step,
// chunked producers, per-batch completion online, freshness by servings served fresh.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { normaliseSession, computeWindows, dispatch } from '../src/planner/index.js'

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

test('a ready batch fills the wait inside a stretched streaming step and delays nothing', () => {
  // with no hand-washing after the egg wash, brushing sheet 1 (80 s + switches) fits in the ~2 min that placing
  // sheet 2 waits for its buns to be rolled
  const policy = { switchMatrix: { afterCleaning: 0 } }
  const off = run(['buns'], { policy: { ...policy, fillStretchedSteps: false } }).plan
  const on = run(['buns'], { policy }).plan
  const place2Off = work(off, 'buns:place-on-sheet#b2')
  const place2On = work(on, 'buns:place-on-sheet#b2')
  const brush1Off = work(off, 'buns:brush-buns#b1')
  const brush1On = work(on, 'buns:brush-buns#b1')
  // without the rule the placer is booked for sheet 2 while the buns come, and brushes sheet 1 afterwards
  assert.ok(brush1Off.start >= place2Off.end, 'baseline: brush sheet 1 after placing sheet 2')
  assert.ok(place2Off.end - place2Off.start > 150_000, 'baseline: placing sheet 2 is stretched')
  // with it, the same person brushes sheet 1 first and comes back to sheet 2 in time
  assert.equal(brush1On.participantId, place2On.participantId)
  assert.ok(brush1On.end <= place2On.start, 'brush sheet 1 inside the wait')
  assert.ok(brush1On.start < brush1Off.start - 60_000, 'sheet 1 is brushed earlier')
  assert.ok(place2On.end <= place2Off.end + 15_000, 'placing sheet 2 ends (about) when its buns are there, as before')
  assert.ok(place2On.end - place2On.start < place2Off.end - place2Off.start, 'less waiting inside the step')
  for (const d of on.dishes) assert.ok((d.late || 0) <= ((off.dishes.find((x) => x.dishId === d.dishId) || {}).late || 0))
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

test('a chunked split names the pieces each cook splits and returns the bowl after the last chunk', () => {
  const { graph, session } = run(['buns'], { cooks: 2 })
  const s = normaliseSession(session)
  s.t0 = session.startTime ?? SERVE - 4 * 3600_000
  for (const p of s.participants) p.availabilityRel = null
  const win = computeWindows(graph, s.t0, { slackBuffer: 120 })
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
