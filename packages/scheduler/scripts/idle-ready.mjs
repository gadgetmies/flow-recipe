#!/usr/bin/env node
// Idle cooks while work waits: for each cook's gap (no work, at least --gap seconds), the steps whose inputs were all
// done before the gap began but that started only after it ended. Also lists the washing-up runs per cook.
//
//   node scripts/idle-ready.mjs [--menu kitchen|five|soup] [--cooks 2] [--seed 1] [--sim] [--gap 60] [--quiet]
//     [--steps: the held-back steps, longest wait first] [--wash: the wash-ups] [--iters N: search iterations]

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
const menu = opt('menu', 'kitchen')
const cooks = Number(opt('cooks', 2))
const seed = Number(opt('seed', 1))
const minGap = Number(opt('gap', 60)) * 1000
const quiet = args.includes('--quiet')
const MENUS = {
  kitchen: [['buns', '18:00'], ['negroni', '18:10']],
  five: [['gougeres', '18:00'], ['leeks-vinaigrette', '18:20'], ['scallops-beurre-blanc', '18:45'], ['coq-au-vin', '19:10'], ['pommes-puree', '19:10'], ['chocolate-fondant', '19:35']],
  soup: [['tomato-soup', '18:00'], ['sandwich', '18:00'], ['cheese-cake', '18:30']],
}

const recipesDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'server', 'src', 'recipes')
const read = (id) => readFileSync(join(recipesDir, `${id}.xml`), 'utf8')
const catalogue = loadCatalogue(read('operations'), { DOMParser })
const clock = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString().slice(11, 19) : "start")
const at = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return Date.UTC(2026, 9, 11) + (h * 60 + m) * 60000 }
const dishes = MENUS[menu].map(([id, time]) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: at(time), earlyTolerance: 0, lateTolerance: 300000 }))
const names = ['Ada', 'Bea', 'Cal', 'Dee']
const session = {
  id: 'idle', startTime: null, now: null, dishes,
  participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: names[i], speed: 1, role: 'cook' })),
  inventory: defaultInventory(),
  policy: { seed, cleaning: 'shared', miseEnPlace: true, searchBudgetMs: 60000, replanBudgetMs: 60000, ...(args.includes('--iters') ? { searchIterations: Number(opt('iters', 0)) } : {}) },
}
const graph = buildGraph(session, catalogue)
const draft = plan(graph, session, { mode: 'offline', status: 'draft' })
let p = draft
if (args.includes('--sim')) {
  const sim = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed, speedNoise: 0.25, lateStartProbability: 0.1 })
  while (!sim.done) sim.step(60000)
  p = sim.state.plan
}

const S = (it) => it.actualStart || it.start
const E = (it) => it.actualEnd || it.end
const WORK = new Set(['work', 'resume', 'appointment', 'cleaning'])
const all = p.lanes.flatMap((l) => l.items.map((it) => ({ ...it, who: l.participantId })))
const byTask = new Map()
for (const it of all) if (WORK.has(it.kind) && !String(it.uuid).endsWith('@done')) { if (!byTask.has(it.taskId)) byTask.set(it.taskId, []); byTask.get(it.taskId).push(it) }
const startOf = (id) => Math.min(...(byTask.get(id) || []).map(S))
const doneOf = (id) => Math.max(...(byTask.get(id) || []).map((it) => (it.passiveUntil ? E(it) + (it.passiveUntil - it.end) : E(it))))
const preds = new Map()
for (const e of graph.edges) { if (!preds.has(e.to)) preds.set(e.to, []); preds.get(e.to).push(e) }
const inputsAt = (id) => Math.max(-Infinity, ...(preds.get(id) || []).filter((e) => e.kind !== 'maxlag').map((e) => (e.kind === 'stream' ? startOf(e.from) + (e.lag || 0) * 1000 : doneOf(e.from))))

let totalIdle = 0, totalMissed = 0
const missedTasks = new Map()
for (const lane of p.lanes) {
  const work = lane.items.filter((it) => WORK.has(it.kind)).sort((a, b) => S(a) - S(b))
  let cursor = Math.min(...all.filter((it) => WORK.has(it.kind)).map(S))
  for (const it of [...work, { start: Infinity }]) {
    const s = S(it)
    if (s - cursor >= minGap && Number.isFinite(s)) {
      const missed = [...byTask.keys()].filter((id) => {
        const t = graph.tasks[id]
        if (!t || t.kind === 'sink' || id.startsWith('clean:')) return false
        const its = byTask.get(id)
        if (its.some((x) => x.kind === 'appointment')) return false
        if (!(inputsAt(id) <= cursor + 1e-9 && startOf(id) >= s - 1e-9)) return false
        // only steps whose result would still be good when used if made at the start of the gap (holds count; a timer or
        // an appliance does not run early)
        if ((t.passive || 0) > 0 || t.appliance) return false
        const used = Math.min(...graph.edges.filter((e) => e.from === id && graph.tasks[e.to]?.kind !== 'sink').map((e) => startOf(e.to)))
        const dur = its.reduce((a, x) => a + (E(x) - S(x)), 0)
        return !Number.isFinite(used) || !Number.isFinite(t.hold) || used - (cursor + dur) <= t.hold * 1000
      })
      totalIdle += s - cursor
      if (missed.length) {
        totalMissed += s - cursor
        for (const id of missed) missedTasks.set(id, (missedTasks.get(id) || 0) + 1)
        if (!quiet) console.log(`${lane.participantId} idle ${clock(cursor)}–${clock(s)} (${Math.round((s - cursor) / 1000)} s) while ready: ${missed.map((id) => `${id}[hold ${Number.isFinite(graph.tasks[id].hold) ? graph.tasks[id].hold : '∞'}, starts ${clock(startOf(id))}]`).join(', ')}`)
      }
    }
    if (Number.isFinite(s)) cursor = Math.max(cursor, E(it))
  }
}
// washing-up: runs of consecutive cleaning items per cook, and how many tools were dirty and idle at each run's start
const cleaning = all.filter((it) => it.kind === 'cleaning').sort((a, b) => S(a) - S(b))
const runs = []
for (const it of cleaning) {
  const last = it.washUp ? runs.find((r) => r.id === it.washUp.id) : null
  if (last) { last.end = E(it); last.n++ } else runs.push({ id: it.washUp?.id, who: it.who, start: S(it), end: E(it), n: 1 })
}
console.log(`${menu} ${cooks} cooks seed ${seed}${args.includes('--sim') ? ' sim' : ' draft'}: idle ${Math.round(totalIdle / 1000)} s in gaps ≥ ${minGap / 1000} s, of which ${Math.round(totalMissed / 1000)} s with ready work waiting (${missedTasks.size} steps); washing ${cleaning.length} items in ${runs.length} runs (${runs.filter((r) => r.n > 1).length} with several; longest ${Math.round(Math.max(0, ...runs.map((r) => r.end - r.start)) / 1000)} s)`)
if (args.includes('--steps')) {
  for (const [id] of [...missedTasks].sort((a, b) => (startOf(b[0]) - inputsAt(b[0])) - (startOf(a[0]) - inputsAt(a[0])))) {
    const t = graph.tasks[id]
    console.log(`  ${id.padEnd(48)} ready ${clock(inputsAt(id))} starts ${clock(startOf(id))} (+${Number.isFinite(inputsAt(id)) ? Math.round((startOf(id) - inputsAt(id)) / 60000) : "?"} min) hold ${Number.isFinite(t.hold) ? t.hold : '∞'} passive ${t.passive || 0}${t.appliance ? ' appliance' : ''}`)
  }
}
if (args.includes('--wash')) {
  for (const it of cleaning) if (it.washUp?.index === 1 || it.addedToWashUp) console.log(clock(S(it)), it.who, it.washUp?.id, it.washUp?.index, it.instructions)
}
