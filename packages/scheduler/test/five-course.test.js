// The five-course menu (docs/five-course-menu.md): six recipes written to exercise the scheduler together. Each one
// must build a graph and plan for two cooks, and the whole menu must plan for three, without the planner giving up
// (DEADLOCK, INCOMPLETE) or breaking its own rules (INVARIANT).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe, validateRecipe } from '../src/recipe/index.js'
import { defaultInventory } from '../src/inventory.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const operationsXml = read('operations')
const catalogue = loadCatalogue(operationsXml, { DOMParser })
const DAY = Date.UTC(2026, 9, 12)
const at = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return DAY + (h * 60 + m) * 60_000 }

// course by course, 20–25 minutes apart; the main and its side go out together
const MENU = [
  ['gougeres', '18:00'],
  ['leeks-vinaigrette', '18:20'],
  ['scallops-beurre-blanc', '18:45'],
  ['coq-au-vin', '19:10'],
  ['pommes-puree', '19:10'],
  ['chocolate-fondant', '19:35'],
]
const NEW_OPERATIONS = ['rinse', 'drain', 'trim', 'pat-dry', 'sear', 'brown', 'saute', 'deglaze', 'reduce', 'simmer', 'cook-stirring',
  'melt-over-water', 'mount-butter', 'whisk-emulsion', 'whisk', 'beat-in', 'mill', 'pipe', 'rest', 'unmould', 'plate']
const BROKEN = new Set(['DEADLOCK', 'INCOMPLETE', 'INVARIANT'])

function run(dishes, { cooks, mise }) {
  const session = {
    id: 'five-course',
    dishes: dishes.map(([id, time]) => ({ id, recipeId: id, serveTime: at(time) })),
    participants: ['Ada', 'Bea', 'Cal'].slice(0, cooks).map((name) => ({ id: name, name })),
    // generous wall-clock budgets: the iteration caps end the searches, so the result depends only on the seed
    policy: { seed: 1, miseEnPlace: mise, searchBudgetMs: 600_000, replanBudgetMs: 600_000 },
  }
  return planSession({ recipes: Object.fromEntries(dishes.map(([id]) => [id, read(id)])), operationsXml, session, DOMParser })
}
const broken = ({ graph, plan }) => [...graph.diagnostics, ...plan.diagnostics].filter((d) => BROKEN.has(d.code)).map((d) => `${d.code}: ${d.message}`)
const graphCodes = ({ graph }) => graph.diagnostics.map((d) => d.code)

test('the catalogue has the operations the menu added, each with a title and a station', () => {
  for (const name of NEW_OPERATIONS) {
    assert.ok(catalogue[name], `missing operation ${name}`)
    assert.ok(catalogue[name].title.length > 0)
  }
  // the long simmer is looked at every ten minutes and may run a little over; a reduction may not
  assert.equal(catalogue.simmer.attention, 'monitored')
  assert.equal(catalogue.simmer.checkInterval, 600)
  assert.equal(catalogue.simmer.completion.urgency, 'timed')
  assert.equal(catalogue.reduce.completion.urgency, 'critical')
  assert.equal(catalogue.sear.station, 'hob')
  assert.equal(catalogue.sear.preemptible, 'never')
  assert.equal(catalogue.plate.divisible, 'units')
})

test('the default kitchen has every tool the menu names', () => {
  const have = new Set(defaultInventory().tools.map((t) => t.type))
  for (const [id] of MENU) {
    const recipe = parseRecipe(read(id), { DOMParser, id })
    for (const tool of recipe.tools) assert.ok(have.has(tool.type), `${id}: tool type '${tool.type}' is not in the default inventory`)
  }
})

for (const [id] of MENU) {
  test(`${id}: valid, with a source, storage for the cold ingredients and a serving temperature`, () => {
    const xml = read(id)
    assert.match(xml, /Source: https:\/\//)
    const recipe = parseRecipe(xml, { DOMParser, id })
    const result = validateRecipe(recipe, catalogue)
    assert.deepEqual(result.errors, [])
    assert.ok(recipe.serving && recipe.serving.temperature)
    // every step has its own instruction text, one action each
    const leaves = recipe.tasks.flatMap((t) => (t.steps ? t.steps : [t])).filter((t) => t.operation !== 'measure')
    for (const t of leaves) assert.ok(Array.isArray(t.instructions) && t.instructions.length > 0, `${id}:${t.id} has no instructions`)
    for (const t of leaves) {
      const text = t.instructions.map((i) => i.text || '').join(' ').toLowerCase()
      assert.doesNotMatch(text, /\b(then|meanwhile|put back)\b/, `${id}:${t.id} is more than one action`)
    }
  })

  for (const mise of [false, true]) {
    test(`${id}: plans for two cooks${mise ? ' with mise en place' : ''}`, () => {
      const res = run([[id, '18:00']], { cooks: 2, mise })
      assert.ok(Object.keys(res.graph.tasks).length > 10)
      assert.deepEqual(broken(res), [])
      assert.ok(!graphCodes(res).includes('TOOL_NOT_IN_INVENTORY'))
      assert.ok(!graphCodes(res).includes('NO_CAPACITY'))
      assert.ok(!graphCodes(res).includes('UNKNOWN_OPERATION'))
      assert.equal(res.plan.dishes[0].late, 0)
    })
  }
}

test('what the menu is meant to exercise is in the graphs', () => {
  const { graph } = run(MENU, { cooks: 3, mise: false })
  const tasks = Object.values(graph.tasks)
  const of = (dish) => tasks.filter((t) => t.dishId === dish)
  // an oven dish on several sheets, and two dishes that want the oven
  assert.equal(of('gougeres').filter((t) => t.operation === 'put-into-oven').length, 2)
  assert.deepEqual([...new Set(tasks.filter((t) => t.appliance && t.appliance.type === 'oven').map((t) => t.dishId))].sort(), ['chocolate-fondant', 'gougeres'])
  // a long simmer nobody stands over
  const braise = graph.tasks['coq-au-vin:braise-chicken']
  assert.equal(braise.attention, 'monitored')
  assert.ok(braise.passive >= 30 * 60)
  // rounds from what fits the pan and the casserole
  assert.equal(of('scallops-beurre-blanc').filter((t) => t.recipeTaskId === 'sear-scallops').length, 2)
  assert.equal(of('coq-au-vin').filter((t) => t.recipeTaskId === 'brown-chicken').length, 3)
  // an hour in the fridge, twice
  assert.ok(graph.tasks['leeks-vinaigrette:marinate-leeks'].passive >= 3600)
  assert.ok(graph.tasks['chocolate-fondant:chill-fondants'].passive >= 3600)
  // à la minute: served within three minutes of the last step
  for (const dish of ['scallops-beurre-blanc', 'chocolate-fondant']) assert.ok(graph.dishes.find((d) => d.id === dish).hold <= 300)
  assert.equal(graph.dishes.find((d) => d.id === 'leeks-vinaigrette').temperature, 'cold')
  // several dishes share the one whisk
  const whisking = new Set(tasks.filter((t) => t.tools.some((x) => x.type === 'whisk')).map((t) => t.dishId))
  assert.ok(whisking.size >= 4)
})

test('the whole menu plans for three cooks, every course on time', () => {
  const res = run(MENU, { cooks: 3, mise: false })
  assert.deepEqual(broken(res), [])
  for (const d of res.plan.dishes) assert.equal(d.late, 0, `${d.title} is late`)
})

// Scheduler bug, not fixed here (docs/five-course-menu.md, "Scheduler problems"): with mise en place the same session
// is on time but the plan check reports
//   INVARIANT lane Bea: 'coq-au-vin:soften-onions' and 'scallops-beurre-blanc:build-reduction' overlap;
//             lane Bea: 'coq-au-vin:lift-out-chicken' and 'coq-au-vin:fry-mushrooms@check…' overlap
// (an appointment pinned to the end of a passive phase lands on a cook who is already busy).
// (was a todo: a timed follow-up that missed its booked time was placed on top of its holder's other work)
test('the whole menu plans for three cooks with mise en place', () => {
  const res = run(MENU, { cooks: 3, mise: true })
  for (const d of res.plan.dishes) assert.equal(d.late, 0, `${d.title} is late`)
  assert.deepEqual(broken(res), [])
})
