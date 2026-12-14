// On time comes first (spec §1.1): one cook with mise en place used to be planned 3–9 min late, with a START_EARLIER
// diagnostic that only "reduced" the lateness. Three things anchored the tail:
//  - the take-out after a bake was not pinned to the timer when it also depended on the mise en place set-up, so the
//    oven was handed to the next round while the first sheets were still inside (taken out only after round two);
//  - the oven slots were released when the timer fired, not when the food was taken out;
//  - release times of fresh intermediates (r = LS − hold) come from resource-free latest starts, so starting the session
//    earlier could not pull the raised dough, the warm milk or the cake batter forward.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { staleness } from '../src/planner/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const operationsXml = read('operations')
const SERVE = Date.UTC(2026, 9, 12, 18)

function run(ids, { cooks = 1, scale } = {}) {
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000, ...(scale ? { scale } : {}) })),
    participants: ['Ada', 'Bea'].slice(0, cooks).map((name) => ({ id: name, name })),
    policy: { miseEnPlace: true },
  }
  return planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml, session, DOMParser })
}

const items = (plan) => plan.lanes.flatMap((l) => l.items)
const item = (plan, uuid) => items(plan).find((it) => it.uuid === uuid)
const codes = (plan) => plan.diagnostics.map((d) => d.code)
const sound = (plan) => !codes(plan).some((c) => c === 'INVARIANT' || c === 'DEADLOCK' || c === 'INCOMPLETE')

// staleness of the old late plans (s past the holds): being on time must not come from leaving food waiting longer
// (bday-cake +68 s: the one cook now also puts the cold ingredients back right after measuring them, which delays the
// filling, whose yoghurt has been out since the opening walk, a little more)
// A hold now runs to the serve while the food stays the same (decision B), so the measure also counts what cannot be
// helped: sheets 1 and 2 leave the oven a whole bake before sheets 3 and 4, and the negroni is stirred before it is
// strained and garnished. These are the old plans measured that way (buns 729 and buns + negroni 627 by the old
// measure, which restarted the clock at every step).
const OLD_STALENESS = { buns: 1608, 'bday-cake': 1280, 'buns+negroni': 3344 }

for (const ids of [['buns'], ['bday-cake'], ['buns', 'negroni']]) {
  test(`one cook with mise en place: ${ids.join(' + ')} is on time from a derived start`, () => {
    const { plan, graph } = run(ids)
    assert.ok(sound(plan), codes(plan).join(','))
    for (const d of plan.dishes) assert.equal(d.late, 0, `${d.dishId} is ${d.late} s late`)
    assert.ok(!codes(plan).some((c) => c === 'LATE' || c === 'REPAIR_DELAY' || c === 'NEEDS_HELPER'), codes(plan).join(','))
    // on time: the plan simply shows its (earlier) start, with no START_EARLIER note
    assert.ok(!codes(plan).includes('START_EARLIER'), codes(plan).join(','))
    const stale = staleness(plan, graph)
    assert.ok(stale <= OLD_STALENESS[ids.join('+')], `food waits ${stale} s past its holds`)
  })
}

// at every moment, how many sheets are in the oven (put in, not yet taken out)
function maxInOven(plan) {
  const sheets = items(plan).filter((it) => /^buns:bake-buns\.in#b\d+$/.test(it.uuid)).map((it) => ({ in: it.start, out: item(plan, it.uuid.replace('.in#', '.out#')).end }))
  return Math.max(...sheets.map((s) => sheets.filter((x) => x.in <= s.in && s.in < x.out).length))
}

test('buns, one cook: each sheet is taken out when its timer fires; the 2-slot oven never holds more than two', () => {
  const { plan } = run(['buns'])
  for (const b of [1, 2, 3, 4]) {
    const bake = item(plan, `buns:bake-buns.in#b${b}`)
    const out = item(plan, `buns:bake-buns.out#b${b}`)
    assert.ok(bake && out)
    assert.equal(out.kind, 'appointment', 'the take-out is the timer appointment')
    assert.equal(out.start, bake.passiveUntil, `sheet ${b} is taken out at its timer`)
  }
  assert.ok(maxInOven(plan) <= 2)
  // sheet 1 goes in first, and sheet 3 only once a slot is free again
  const at = (id) => item(plan, id).start
  assert.ok(at('buns:bake-buns.in#b1') <= at('buns:bake-buns.in#b2'))
  assert.ok(at('buns:bake-buns.in#b3') >= Math.min(item(plan, 'buns:bake-buns.out#b1').end, item(plan, 'buns:bake-buns.out#b2').end))
})

test('buns ×3, one cook: food left in the oven until its take-out does not deadlock the later sheets', () => {
  const { plan } = run(['buns'], { scale: 3 })
  assert.ok(sound(plan), codes(plan).join(','))
  assert.equal(plan.dishes[0].late, 0)
  const sheets = items(plan).filter((it) => /^buns:bake-buns\.in#b\d+$/.test(it.uuid))
  assert.equal(sheets.length, 12)
  for (const r of sheets) {
    const out = item(plan, r.uuid.replace('.in#', '.out#'))
    assert.equal(out.start, r.passiveUntil, `${r.uuid} is taken out at its timer`)
  }
  assert.ok(maxInOven(plan) <= 2, 'the oven holds two sheets at a time')
})

test('the start-earlier retry keeps plans deterministic for a seed', () => {
  const strip = (p) => JSON.stringify({ ...p, computedAt: 0, report: { ...p.report, planningMs: 0, search: { ...p.report.search, ms: 0 } } })
  assert.equal(strip(run(['buns', 'negroni']).plan), strip(run(['buns', 'negroni']).plan))
})
