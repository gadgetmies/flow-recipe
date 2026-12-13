// Run a whole simulated session for the kitchen visualisation and turn it into a Scene. Deterministic for a given
// config (fixed demo day, seeded planner and simulation). Runs in Node (pass @xmldom's DOMParser) and in the browser.

import { loadCatalogue } from '../catalogue/index.js'
import { parseRecipe } from '../recipe/index.js'
import { buildGraph } from '../graph/index.js'
import { plan as planGraph } from '../planner/index.js'
import { defaultInventory, mergeInventory } from '../inventory.js'
import { createSimulation } from '../sim/index.js'
import { buildScene } from './scene.js'
import { taskMaterials } from './materials.js'

export const DEMO_DAY_UTC = Date.UTC(2026, 9, 11) // serve times are shown in UTC, so the page reads the same anywhere
export const COOK_NAMES = ['Ada', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay']
const STALL_MS = 30 * 60 * 1000

/**
 * @param {object} args
 *   recipes       { [recipeId]: xmlString }
 *   operationsXml catalogue XML
 *   DOMParser     DOMParser constructor
 *   config        { recipes: [id], cooks: n, mise: bool, seed: n, tools?: { [type]: count }, cleaning?: 'shared', noise?: 0.25, late?: 0.1,
 *                   serve?: ['18:00', …] (UTC; default 18:00 then +10 min per dish) }
 * @returns {{ config, scene, metrics, status: 'ok'|'stalled'|'error', error: string|null }}
 */
export function runSession({ recipes, operationsXml, DOMParser, config }) {
  const cfg = { cleaning: 'shared', noise: 0.25, late: 0.1, ...config }
  const catalogue = loadCatalogue(operationsXml, { DOMParser })
  const serveAt = (i) => {
    const s = cfg.serve && (cfg.serve[i] || cfg.serve[cfg.serve.length - 1])
    if (s) {
      const [h, m] = s.split(':').map(Number)
      return DEMO_DAY_UTC + (h * 60 + (m || 0)) * 60000
    }
    return DEMO_DAY_UTC + 18 * 3600000 + i * 10 * 60000
  }
  const dishes = cfg.recipes.map((id, i) => {
    if (!recipes[id]) throw new Error(`Unknown recipe '${id}'`)
    return { id, recipeId: id, recipe: parseRecipe(recipes[id], { DOMParser, id }), scale: 1, serveTime: serveAt(i), earlyTolerance: 0, lateTolerance: 300000 }
  })
  const participants = Array.from({ length: cfg.cooks }, (_, i) => ({ id: `p${i + 1}`, name: COOK_NAMES[i] || `Cook ${i + 1}`, speed: 1, role: 'cook' }))
  // tool counts chosen for the session ({ type: count }; 0 = the kitchen has none) on top of the default kitchen
  const toolOverrides = Object.entries(cfg.tools || {}).map(([type, count]) => ({ type, count: Math.max(0, Math.floor(Number(count) || 0)) }))
  const inventory = toolOverrides.length ? mergeInventory(defaultInventory(), { tools: toolOverrides }) : defaultInventory()
  // generous wall-clock budgets: the iteration caps end the searches, so the result depends only on the seed
  const policy = { seed: cfg.seed, cleaning: cfg.cleaning, miseEnPlace: !!cfg.mise, searchBudgetMs: 60_000, replanBudgetMs: 60_000 }
  const session = { id: 'kitchen', startTime: null, now: null, dishes, participants, inventory, policy }
  const graph = buildGraph(session, catalogue)
  const draft = planGraph(graph, session, { mode: 'offline', status: 'draft' })

  // the plan's estimate of each dish's serve time, every time the plan changes
  const history = []
  let lastPlan = null
  const onTick = (now, state) => {
    if (state.plan === lastPlan) return
    lastPlan = state.plan
    const dishesEta = {}
    for (const d of state.plan.dishes || []) dishesEta[d.dishId] = d.plannedServe
    history.push({ at: now, dishes: dishesEta })
  }
  const sim = createSimulation({ session: { ...session, startTime: draft.startTime }, catalogue, graph, draft, seed: cfg.seed, speedNoise: cfg.noise, lateStartProbability: cfg.late, onTick })

  let status = 'ok'
  let error = null
  let lastEvents = -1
  let lastChange = sim.now
  try {
    while (!sim.done) {
      sim.step(60_000)
      const ev = sim.counters.events
      if (ev !== lastEvents) { lastEvents = ev; lastChange = sim.now; continue }
      // stalled: nothing happens for a long time although work that should have started is pending
      const pending = sim.state.plan.lanes.flatMap((l) => l.items).filter((it) => it.status !== 'done' && it.kind !== 'blocked' && it.kind !== 'idle')
      const overdue = pending.some((it) => it.start < sim.now - STALL_MS)
      if (sim.now - lastChange > STALL_MS && overdue) { status = 'stalled'; break }
    }
  } catch (e) {
    status = 'error'
    error = e.message
  }
  const finalPlan = sim.state.plan
  const truncatedAt = status === 'ok' ? null : status === 'stalled' ? lastChange : sim.now
  const materials = taskMaterials(graph, dishes)
  const graphTasks = {}
  for (const [id, t] of Object.entries(graph.tasks)) {
    // the parts of the duration estimate (seconds at speed 1), so the view can break an item's estimate down
    const opTime = (catalogue[t.operation] || {}).time || null
    const timing = { active: t.active || 0, passive: t.passive || 0, perUnit: t.perUnit || 0, timeModel: t.timeModel || 'fixed', units: t.units || 1, unitStream: t.unitStream || null, opActive: opTime ? Number(opTime.active) || 0 : null, opPerUnit: opTime ? Number(opTime.perUnit) || 0 : null, join: t.operation === 'join' }
    graphTasks[id] = { operation: t.operation, storage: t.storage || null, delivers: t.delivers || null, appliance: t.appliance || null, access: t.access || null, materials: materials[id], timing }
  }
  const scene = buildScene({
    plan: finalPlan,
    graphTasks,
    participants,
    inventory,
    history,
    entries: sim.entries.map((e) => ({ at: e.at, text: e.text })),
    truncatedAt,
    reason: status === 'ok' ? null : status === 'stalled' ? 'The simulation stalled here (nothing could start).' : `The simulation stopped with an error: ${error}`,
  })
  return { config: cfg, scene, metrics: sim.metrics, status, error }
}
