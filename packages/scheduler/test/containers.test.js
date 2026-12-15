// Reserved containers (bowls, the jug, the cake mould) stay with their food until a consumer takes it. These tests
// cover the ways that bookkeeping used to deadlock the planner when several dishes are planned together.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { plan } from '../src/planner/index.js'
import { defaultInventory, mergeInventory } from '../src/inventory.js'
import { cakeGraph } from './fixtures/cake.graph.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const SERVE = Date.UTC(2026, 9, 12, 18, 0, 0)
const BROKEN = ['DEADLOCK', 'INCOMPLETE', 'INVARIANT']

const items = (p) => p.lanes.flatMap((l) => l.items)

/** Two copies of the small cake graph. Output ids ('flour', 'batter', ...) are only unique within a recipe, so both
 * dishes use the same ones, as two real recipes do. The weighing is plain prep work here (not measuring, which one
 * person does in turn), so with four cooks both dishes fill their bowls at the same time. */
function twoCakes(serve) {
  const tasks = {}
  const edges = []
  const dishes = []
  for (const dish of ['cake', 'cake-2']) {
    const g = cakeGraph(serve)
    const rename = (id) => id.replace(/^cake:/, `${dish}:`)
    for (const t of Object.values(g.tasks)) {
      const operation = t.operation === 'measure' ? 'prep' : t.operation
      tasks[rename(t.id)] = { ...t, id: rename(t.id), dishId: dish, operation, context: { ...t.context, dish } }
    }
    for (const e of g.edges) edges.push({ ...e, from: rename(e.from), to: rename(e.to) })
    dishes.push({ ...g.dishes[0], id: dish, sinkId: rename(g.dishes[0].sinkId) })
  }
  return { tasks, order: Object.keys(tasks), edges, buffers: [], dishes, diagnostics: [] }
}

test('dishes that share output ids never take over each other\'s containers', () => {
  const graph = twoCakes(SERVE)
  const session = {
    id: 's', dishes: graph.dishes.map((d) => ({ id: d.id, recipeId: 'cake', recipe: null, scale: 1, serveTime: SERVE })),
    participants: ['Ada', 'Bea', 'Cal', 'Dee'].map((name) => ({ id: name, name })),
    inventory: mergeInventory(defaultInventory(), { tools: [{ type: 'bowl', count: 6 }] }),
    policy: { searchIterations: 0 },
  }
  const p = plan(graph, session)
  assert.ok(!p.diagnostics.some((d) => BROKEN.includes(d.code)), JSON.stringify(p.diagnostics))
  // a bowl holds a dish's ingredients from the first weighing into it until that dish's mix is done; two dishes'
  // ingredients never share a bowl at the same time
  const all = items(p).filter((it) => it.kind === 'work')
  const held = [] // { dish, bowl, from, to }
  for (const dish of ['cake', 'cake-2']) {
    const mix = all.find((it) => it.taskId === `${dish}:mix`)
    assert.ok(mix, `${dish}:mix placed`)
    for (const it of all.filter((x) => [`${dish}:measure-flour`, `${dish}:measure-sugar`, `${dish}:mix`].includes(x.taskId))) {
      for (const tool of it.tools.filter((x) => x.type === 'bowl')) held.push({ dish, bowl: tool.instanceId, from: it.start, to: mix.end })
    }
  }
  for (const a of held) for (const b of held) {
    if (a.dish === 'cake' && b.dish === 'cake-2' && a.bowl === b.bowl) {
      assert.ok(a.to <= b.from || b.to <= a.from, `${a.bowl} holds both dishes' ingredients at once`)
    }
  }
})

test('two cakes with staggered serve times plan without a container deadlock', () => {
  const ids = ['bday-cake', 'layer-cake']
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal'].map((name) => ({ id: name, name })),
    policy: { searchIterations: 0 },
  }
  const { plan: p, graph } = planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml: read('operations'), session, DOMParser })
  assert.ok(!p.diagnostics.some((d) => BROKEN.includes(d.code)), p.diagnostics.map((d) => `${d.code} ${d.message}`).join('\n'))
  const placed = new Set(items(p).map((it) => it.taskId))
  for (const t of Object.values(graph.tasks)) if (t.kind !== 'sink') assert.ok(placed.has(t.id), `item for ${t.id}`)
})

test('a kitchen with too few containers gets a shortage report, not just a deadlock', () => {
  // the birthday cake keeps the creamed margarine in one bowl while the dry ingredients are mixed in another
  const session = {
    id: 't',
    dishes: [{ recipeId: 'bday-cake', serveTime: SERVE }],
    participants: ['Ada', 'Bea'].map((name) => ({ id: name, name })),
    inventory: mergeInventory(defaultInventory(), { tools: [{ type: 'bowl', count: 1 }] }),
    policy: { searchIterations: 0 },
  }
  const { plan: p } = planSession({ recipes: { 'bday-cake': read('bday-cake') }, operationsXml: read('operations'), session, DOMParser })
  const shortage = p.diagnostics.find((d) => d.code === 'TOOL_SHORTAGE' && d.tool === 'bowl')
  assert.ok(shortage, p.diagnostics.map((d) => `${d.code} ${d.message}`).join('\n'))
  assert.equal(shortage.count, 1)
  assert.match(shortage.message, /Not enough bowl: the kitchen has 1/)
  assert.ok(shortage.tasks.length > 0)
})
