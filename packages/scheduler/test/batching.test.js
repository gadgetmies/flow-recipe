// Per-batch production line (docs/handoff-batching.md, review findings): idle time inside a stretched streaming step,
// chunked producers, per-batch completion online, freshness by servings served fresh.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'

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
