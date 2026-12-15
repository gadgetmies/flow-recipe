#!/usr/bin/env node
// Before/after numbers for the per-batch line and oven timing (docs/handoff-batching.md): for each session and seed,
// the draft and a simulated run: buns ready vs serve (s), session end, oven wait (s), first sheet in.
//
//   node scripts/batching-sweep.mjs [--cooks 2,3] [--seeds 1,2,3] [--recipes buns,negroni] [--no-sim]

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe } from '../src/recipe/index.js'
import { buildGraph } from '../src/graph/index.js'
import { plan } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'
import { createSimulation } from '../src/sim/index.js'

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt }
const ids = opt('recipes', 'buns,negroni').split(',')
const cooksList = opt('cooks', '2,3').split(',').map(Number)
const seeds = opt('seeds', '1,2,3').split(',').map(Number)
const recipesDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'server', 'src', 'recipes')
const read = (id) => readFileSync(join(recipesDir, `${id}.xml`), 'utf8')
const catalogue = loadCatalogue(read('operations'), { DOMParser })
const clock = (ms) => new Date(ms).toISOString().slice(11, 16)

function oven(p, graph) {
  const items = p.lanes.flatMap((l) => l.items)
  const pre = items.find((it) => /preheat$/.test(it.taskId) && it.kind === 'work')
  const ins = items.filter((it) => /\.in(#b\d+)?$/.test(it.taskId) && (it.kind === 'work' || it.kind === 'appointment')).sort((a, b) => (a.actualStart || a.start) - (b.actualStart || b.start) || (a.taskId < b.taskId ? -1 : 1))
  if (!pre || !ins.length) return { wait: null, first: null }
  const first = ins[0]
  return { wait: Math.round(((first.actualStart || first.start) - pre.passiveUntil) / 1000), first: first.taskId.split('#')[1] || '-' }
}
const bunsReady = (p) => {
  const it = p.lanes.flatMap((l) => l.items).filter((x) => x.dishId === 'buns' && x.kind !== 'cleaning' && x.kind !== 'blocked' && x.kind !== 'idle')
  const d = p.dishes.find((x) => x.dishId === 'buns')
  return Math.round((Math.max(...it.map((x) => x.actualEnd || x.passiveUntil || x.end)) - d.serveTarget) / 1000)
}
const end = (p) => Math.max(...p.lanes.flatMap((l) => l.items).filter((x) => x.kind !== 'idle' && x.kind !== 'blocked').map((x) => x.actualEnd || x.passiveUntil || x.end))

console.log('cooks seed | draft: buns vs serve, end, oven wait, first in | sim: buns vs serve, end, oven wait, first in')
for (const cooks of cooksList) for (const seed of seeds) {
  const dishes = ids.map((id, i) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: Date.UTC(2026, 9, 11, 18) + i * 600000, earlyTolerance: 0, lateTolerance: 300000 }))
  const session = { id: 'kitchen', startTime: null, now: null, dishes, participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: `P${i + 1}`, speed: 1, role: 'cook' })), inventory: defaultInventory(), policy: { seed, cleaning: 'shared', miseEnPlace: true, searchBudgetMs: 60000, replanBudgetMs: 60000 } }
  const graph = buildGraph(session, catalogue)
  const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
  const od = oven(draft, graph)
  let row = `${cooks} ${seed} | ${bunsReady(draft)} ${clock(end(draft))} ${od.wait} ${od.first}`
  if (!args.includes('--no-sim')) {
    const sim = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed, speedNoise: 0.25, lateStartProbability: 0.1 })
    while (!sim.done) sim.step(60000)
    const p = sim.state.plan
    const os = oven(p, graph)
    row += ` | ${bunsReady(p)} ${clock(end(p))} ${os.wait} ${os.first}`
  }
  console.log(row)
}
