#!/usr/bin/env node
// Plan audit: build a session, plan it (and optionally simulate it), print the plan the way a cook reads it, and run
// mechanical checks for the kinds of problem a cook would notice (docs/sim-findings.md).
//
//   node scripts/plan-audit.mjs --recipes buns,negroni [--cooks 2] [--seed 1] [--no-mise] [--serve 18:00,18:10]
//                               [--menu five [--drop <recipe>]] [--sim] [--sim-seeds 1,2,3] [--noise 0.25] [--late 0.1]
//                               [--print] [--json] [--only CHECK1,CHECK2] [--quiet]
//
// --menu five    the five-course menu with the serve times of docs/five-course-menu.md (--drop <recipe> removes a course)
// --sim          also simulate the session and audit the final plan (actual times); --sim-seeds runs several from one draft
// --print        the cook's-eye listing: every item of every lane in time order
// --json         one JSON object per violation instead of text
//
// One line per violation: `<CHECK_ID> <session label> | <detail>`.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { loadCatalogue } from '../src/catalogue/index.js'
import { parseRecipe } from '../src/recipe/index.js'
import { buildGraph } from '../src/graph/index.js'
import { plan as runPlan } from '../src/planner/index.js'
import { defaultInventory } from '../src/inventory.js'
import { createSimulation } from '../src/sim/index.js'
import { audit } from './plan-audit-checks.mjs'

const recipesDir = new URL('../../server/src/recipes/', import.meta.url)
const read = (id) => readFileSync(new URL(`${id}.xml`, recipesDir), 'utf8')
const DAY = Date.UTC(2026, 9, 11)
const at = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return DAY + (h * 60 + m) * 60_000 }
export const clock = (ms) => new Date(ms).toISOString().slice(11, 19)
export const FIVE_COURSE = [['gougeres', '18:00'], ['leeks-vinaigrette', '18:20'], ['scallops-beurre-blanc', '18:45'], ['coq-au-vin', '19:10'], ['pommes-puree', '19:10'], ['chocolate-fondant', '19:35']]
const NAMES = ['Ada', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay']

/** Build a session and its graph. `dishes` is [[recipeId, 'HH:MM'], ...]. */
export function buildSession({ dishes, cooks = 2, seed = 1, mise = true }) {
  const catalogue = loadCatalogue(read('operations'), { DOMParser })
  const session = {
    id: 'audit', startTime: null, now: null,
    dishes: dishes.map(([id, time]) => ({ id, recipeId: id, recipe: parseRecipe(read(id), { DOMParser, id }), scale: 1, serveTime: at(time), earlyTolerance: 0, lateTolerance: 300000 })),
    participants: Array.from({ length: cooks }, (_, i) => ({ id: `p${i + 1}`, name: NAMES[i], speed: 1, role: 'cook' })),
    inventory: defaultInventory(),
    // generous wall-clock budgets: the iteration caps end the searches, so a plan depends only on the seed
    policy: { seed, cleaning: 'shared', miseEnPlace: mise, searchBudgetMs: 600000, replanBudgetMs: 600000 },
  }
  const graph = buildGraph(session, catalogue)
  return { session, graph, catalogue }
}

/** Plan the draft. */
export function planAndSimulate({ session, graph }) {
  const t0 = Date.now()
  const draft = runPlan(graph, session, { mode: 'offline', status: 'draft' })
  return { draft, planningMs: Date.now() - t0 }
}

/** Run a simulated session from a draft to the end, or to the simulator's time limit. */
export function simulateFrom({ session, graph, catalogue }, draft, { simSeed = 1, noise = 0.25, late = 0.1, maxSimHours = 8 } = {}) {
  const s = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed: simSeed, speedNoise: noise, lateStartProbability: late, maxSimHours })
  const seenDiag = new Set()
  const diagLog = [] // diagnostics as they first appear during the run: the final plan only keeps the last re-plan's
  let guard = 0
  while (!s.done && guard++ < maxSimHours * 60 + 5) {
    s.step(60000)
    for (const d of s.state.plan.diagnostics || []) {
      const key = `${d.code}|${d.message}`
      if (!seenDiag.has(key)) { seenDiag.add(key); diagLog.push({ at: s.now, code: d.code, message: d.message }) }
    }
  }
  const finished = s.state.plan.lanes.every((l) => l.items.filter((it) => ['work', 'cleaning', 'resume', 'appointment', 'check'].includes(it.kind)).every((it) => it.status === 'done'))
  return { final: s.state.plan, simLog: s.log, simDiagnostics: diagLog, simFinished: finished, simEnd: s.now, simMetrics: s.metrics, simStart: s.startTime }
}

/** The cook's-eye listing: every item of every lane, in time order, with the text, the tools and the timer. */
export function printPlan(plan, session, graph, label, { actual = false } = {}) {
  const nameOf = Object.fromEntries(session.participants.map((p) => [p.id, p.name]))
  const st = (it) => (actual && it.actualStart) || it.start
  const en = (it) => (actual && it.actualEnd) || it.end
  const items = plan.lanes.flatMap((l) => l.items.map((it) => ({ ...it, who: nameOf[l.participantId] || l.participantId }))).filter((it) => it.kind !== 'idle').sort((a, b) => st(a) - st(b) || a.who.localeCompare(b.who))
  console.log(`\n== ${label}: ${clock(plan.startTime)}–${clock(plan.endTime)}`)
  for (const d of plan.dishes) console.log(`   serve ${d.title} ${clock(d.serveTarget)} (planned ${clock(d.plannedServe)}, late ${d.late}, behind ${d.behind})`)
  for (const d of plan.diagnostics) console.log(`   ! ${d.code}: ${d.message}`)
  for (const it of items) {
    const t = graph.tasks[it.taskId]
    const tools = (it.tools || []).map((x) => x.instanceId).join(', ')
    const units = it.units ? ` [units ${it.units.from}-${it.units.to}]` : ''
    const timer = it.passiveUntil ? ` ⏲ until ${clock(it.passiveUntil + (en(it) - it.end))}` : ''
    const kind = it.kind === 'work' ? (t?.operation || 'work') : it.kind
    const stn = it.context?.station ? ` @${it.context.station}` : ''
    console.log(`${clock(st(it))}–${clock(en(it))} ${it.who.padEnd(3)} ${kind.padEnd(11)} ${it.taskId}${it.uuid !== it.taskId ? ` (${it.uuid.slice(it.taskId.length)})` : ''}${units}${stn}${timer}${actual && it.status !== 'done' ? ` [${it.status}]` : ''}`)
    console.log(`${' '.repeat(22)}“${it.title}” ${it.instructions || ''}${tools ? `  {${tools}}` : ''}`)
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const args = process.argv.slice(2)
  const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt }
  const has = (name) => args.includes(`--${name}`)
  let dishes
  if (opt('menu') === 'five') {
    const drop = (opt('drop', '') || '').split(',')
    dishes = FIVE_COURSE.filter(([id]) => !drop.includes(id))
  } else {
    const ids = opt('recipes', 'buns,negroni').split(',')
    const serve = opt('serve', null)?.split(',')
    dishes = ids.map((id, i) => [id, serve?.[i] ?? clock(at('18:00') + i * 600000).slice(0, 5)])
  }
  const cooks = Number(opt('cooks', 2)), seed = Number(opt('seed', 1)), mise = !has('no-mise')
  const simSeed = Number(opt('sim-seed', seed)), noise = Number(opt('noise', 0.25)), late = Number(opt('late', 0.1))
  const label = `${opt('menu') === 'five' ? `five${opt('drop') ? `-${opt('drop')}` : ''}` : dishes.map((d) => d[0]).join('+')} c${cooks} ${mise ? 'mise' : 'nomise'} s${seed}`
  const built = buildSession({ dishes, cooks, seed, mise })
  // one draft, any number of simulated runs from it (--sim-seeds 1,2,3)
  const simSeeds = has('sim') || opt('sim-seeds') ? String(opt('sim-seeds', simSeed)).split(',').map(Number) : []
  const first = planAndSimulate(built, {})
  if (has('print')) printPlan(first.draft, built.session, built.graph, `draft ${label}`)
  const out = []
  for (const v of audit({ ...built, plan: first.draft, phase: 'draft' })) out.push({ ...v, session: label, phase: 'draft' })
  const runs = []
  for (const s of simSeeds) {
    const t0 = Date.now()
    const run = simulateFrom(built, first.draft, { simSeed: s, noise, late })
    const phase = `sim${s}${noise !== 0.25 ? `n${noise}` : ''}`
    runs.push({ phase, finished: run.simFinished, end: clock(run.simEnd), lateness: run.simMetrics.lateness, replans: run.simMetrics.replans, interrupts: run.simMetrics.interrupts, ms: Date.now() - t0 })
    if (has('print')) {
      printPlan(run.final, built.session, built.graph, `simulated ${label} sim-seed ${s} noise ${noise} late ${late}`, { actual: true })
      if (has('log')) console.log(run.simLog.join('\n'))
    }
    for (const v of audit({ ...built, plan: run.final, phase: 'sim', run })) out.push({ ...v, session: label, phase })
  }
  const run = first
  const only = opt('only', null)?.split(',')
  const shown = out.filter((v) => !only || only.includes(v.check))
  if (has('json')) {
    for (const v of shown) console.log(JSON.stringify(v))
    console.log(JSON.stringify({ check: '_RUN', session: label, phase: 'meta', planningMs: run.planningMs, start: clock(run.draft.startTime), end: clock(run.draft.endTime), tasks: Object.keys(built.graph.tasks).length, dishes: run.draft.dishes.map((d) => ({ id: d.dishId, late: d.late, behind: d.behind })), runs }))
  }
  else if (!has('quiet')) for (const v of shown) console.log(`${v.check.padEnd(16)} ${v.session} ${v.phase} | ${v.detail}`)
  const counts = {}
  for (const v of shown) counts[`${v.phase.startsWith('sim') ? 'sim' : 'draft'}:${v.check}`] = (counts[`${v.phase.startsWith('sim') ? 'sim' : 'draft'}:${v.check}`] || 0) + 1
  if (!has('json')) {
    for (const r of runs) console.log(`-- ${r.phase}: ${r.finished ? 'finished' : 'NOT FINISHED'} at ${r.end}, lateness ${JSON.stringify(r.lateness)}, ${r.replans} re-plans, ${r.interrupts} interrupts (${r.ms} ms)`)
    console.log(`-- ${label}: planned in ${run.planningMs} ms; ${shown.length} violation(s) ${JSON.stringify(counts)}`)
  }
}
