#!/usr/bin/env node
// Oven timeline of a session: when the oven is hot against when the first sheet goes in, with every per-sheet step
// of the oven dish, for the planned draft and (with --sim) a simulated run. Used to study the "oven waits for the
// first sheet" issue (docs/handoff-batching.md).
//
//   node scripts/oven-timeline.mjs [--recipes buns,negroni] [--cooks 2] [--no-mise] [--seed 1] [--sim]
//
// Same set-up as the kitchen view's default session (src/viz/session.js): serve 18:00 UTC (+10 min per further
// dish), lateTolerance 5 min, default inventory, search budgets of 60 s (the iteration caps end the searches).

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
const cooks = Number(opt('cooks', 2))
const seed = Number(opt('seed', 1))
const mise = !args.includes('--no-mise')

const recipesDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'server', 'src', 'recipes')
const read = (id) => readFileSync(join(recipesDir, `${id}.xml`), 'utf8')
const catalogue = loadCatalogue(read('operations'), { DOMParser })
const clock = (ms) => new Date(ms).toISOString().slice(11, 19)
const dishes = ids.map((id, i) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: Date.UTC(2026, 9, 11, 18) + i * 600000, earlyTolerance: 0, lateTolerance: 300000 }))
const names = ['Ada', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay']
const session = {
  id: 'kitchen', startTime: null, now: null, dishes,
  participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: names[i], speed: 1, role: 'cook' })),
  inventory: defaultInventory(),
  policy: { seed, cleaning: 'shared', miseEnPlace: mise, searchBudgetMs: 60000, replanBudgetMs: 60000 },
}
const graph = buildGraph(session, catalogue)
const ovenDishes = new Set(Object.values(graph.tasks).filter((t) => t.appliance && t.appliance.type === 'oven').map((t) => t.dishId))
const nameOf = Object.fromEntries(session.participants.map((p) => [p.id, p.name]))

function show(p, label) {
  console.log(`== ${label}`)
  const items = p.lanes.flatMap((l) => l.items.map((it) => ({ ...it, who: nameOf[l.participantId] || l.participantId })))
    .filter((it) => ovenDishes.has(it.dishId) && it.kind !== 'blocked' && it.kind !== 'idle')
    .sort((a, b) => a.start - b.start)
  for (const it of items) {
    const passive = it.passiveUntil ? ` (passive until ${clock(it.passiveUntil)})` : ''
    console.log(`${clock(it.start)}–${clock(it.end)} ${it.who.padEnd(4)} ${it.taskId}${it.kind === 'appointment' ? ' [appointment]' : ''}${passive}`)
  }
  for (const d of ovenDishes) {
    const pre = items.find((it) => it.dishId === d && /preheat/.test(it.taskId) && it.kind !== 'appointment')
    const firstIn = items.find((it) => it.dishId === d && /\.in(#|$)/.test(it.taskId))
    if (pre && firstIn) console.log(`-- ${d}: oven hot ${clock(pre.passiveUntil)}, first in ${clock(firstIn.start)}, oven waits ${Math.round((firstIn.start - pre.passiveUntil) / 1000)} s`)
  }
}

const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
show(draft, `draft (${ids.join('+')}, ${cooks} cooks, mise ${mise}, seed ${seed})`)
if (args.includes('--sim')) {
  const sim = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed, speedNoise: 0.25, lateStartProbability: 0.1 })
  while (!sim.done) sim.step(60000)
  show(sim.state.plan, 'simulated (noise 0.25, late starts 0.1)')
}
