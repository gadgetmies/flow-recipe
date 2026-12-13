// Ingredient handling (spec §3.10): storage freshness and mise en place gathering steps.
//
// Recipes state where an ingredient is kept (`<property name="storage" value="fridge|freezer"/>`) and, when it
// differs from the policy default, how long it may stay out (`<property name="out-of-storage">` with a duration).
// That is a fact about the food, so it lives in the recipe; the planner turns it into constraints:
//
// - A measuring step whose input is a fridge or freezer ingredient carries a freshness hold: the measured amount
//   must be used within the out-of-storage time, so the measuring is anchored close to its use instead of floating
//   to the start of the session.
// - With `policy.miseEnPlace`, preparation steps are added, none of them tied to a dish (spec §3.10):
//   - shelf-stable ingredients are gathered at the start: with more than one cook, one step per storage place
//     (cupboards, spice rack, drinks cabinet, ...) so that different people can make the trips in parallel;
//   - fridge and freezer ingredients are taken out just in time, one trip per storage place for everything needed
//     at about the same time, with a freshness edge to every task that uses them;
//   - every station that has tools gets a set-up step that gets them out before their first use.

import { toSeconds } from '../units.js'
import { defaultInventory } from '../inventory.js'

export const DEFAULT_STORAGE_HOLD_SECONDS = Object.freeze({ fridge: 3600, freezer: 600 })
export const MEASURING_OPERATIONS = new Set(['measure'])
export const MISE_CONTEXT_DISH = 'mise-en-place'

/** Where an ingredient is kept and how long it may stay out (seconds; Infinity for the pantry). */
export function ingredientStorage(ingredient, policy = {}) {
  const props = ingredient?.properties ?? {}
  const raw = String(props.storage?.value ?? props.storage?.text ?? 'cupboard').trim().toLowerCase()
  if (raw !== 'fridge' && raw !== 'freezer') return { storage: raw || 'cupboard', hold: Infinity }
  let hold = policy?.storageHoldSeconds?.[raw] ?? DEFAULT_STORAGE_HOLD_SECONDS[raw]
  const out = props['out-of-storage']
  if (out && Number.isFinite(Number(out.number))) {
    try {
      hold = toSeconds({ number: Number(out.number), unit: out.unit || 'minutes' })
    } catch {
      // unknown unit: keep the default
    }
  }
  return { storage: raw, hold }
}

function names(list) {
  const uniq = [...new Set(list)]
  if (uniq.length <= 1) return uniq.join('')
  return `${uniq.slice(0, -1).join(', ')} and ${uniq[uniq.length - 1]}`
}

function minutes(seconds) {
  const m = Math.round(seconds / 60)
  return m >= 60 && m % 60 === 0 ? `${m / 60} h` : `${m} min`
}

/**
 * Add freshness holds for perishable measuring and, with mise en place, the gathering steps.
 * Mutates the graph (tasks and edges); the caller recomputes the topological order afterwards.
 * @param {object} graph Graph under construction (README §5)
 * @param {object} session Session (dishes carry their RecipeModel)
 * @param {object} policy raw session policy (miseEnPlace, storageHoldSeconds)
 * @param {function} opFor (name) → operation with catalogue defaults
 */
export function applyIngredientHandling(graph, session, policy, opFor) {
  const dishes = (session.dishes ?? []).map((d) => ({ id: d.id ?? d.recipe?.id, recipe: d.recipe, title: d.recipe?.title ?? d.id }))
  const succ = new Map()
  for (const e of graph.edges) {
    if (!succ.has(e.from)) succ.set(e.from, [])
    succ.get(e.from).push(e)
  }
  const keys = new Map(graph.edges.map((e) => [`${e.from}|${e.to}|${e.kind}`, e]))
  const addEdge = (edge) => {
    const full = { lag: 0, ffLag: 0, hold: null, unitStream: null, ...edge }
    const key = `${full.from}|${full.to}|${full.kind}`
    const existing = keys.get(key)
    if (existing) {
      if (full.kind === 'maxlag') existing.hold = Math.min(existing.hold ?? Infinity, full.hold)
      return
    }
    keys.set(key, full)
    graph.edges.push(full)
  }
  const usersOf = (taskId) => (succ.get(taskId) ?? []).filter((e) => e.kind === 'fs' || e.kind === 'stream').map((e) => e.to)

  // every use of an ingredient by a task instance
  const uses = []
  for (const d of dishes) {
    const byId = new Map((d.recipe?.ingredients ?? []).map((i) => [i.id, i]))
    for (const t of Object.values(graph.tasks)) {
      if (t.dishId !== d.id || t.kind !== 'work') continue
      for (const inp of t.inputs ?? []) {
        const ing = byId.get(inp.ref)
        if (ing) uses.push({ dish: d, ingredient: ing, info: ingredientStorage(ing, policy), task: t })
      }
    }
  }

  // 1. perishable measuring is anchored by the out-of-storage time
  for (const u of uses) {
    if (!Number.isFinite(u.info.hold) || u.task.operation !== 'measure') continue
    u.task.hold = Math.min(u.task.hold ?? Infinity, u.info.hold)
    for (const to of usersOf(u.task.id)) addEdge({ from: u.task.id, to, kind: 'maxlag', hold: u.info.hold })
  }

  if (!policy?.miseEnPlace) return

  // Estimated latest start of every task (seconds; backward pass to the serve times, ignoring resources). It only
  // orders and groups the generated steps; the planner computes the real windows afterwards.
  const latest = latestStarts(graph, succ)

  // 2. gathering steps
  const lead = policy?.gatherLeadSeconds ?? 900
  const make = ({ id, operation = 'gather', units, title, text, hold, station, releaseLead = null, extra = {} }) => {
    const op = opFor(operation)
    const time = op.time ?? { active: 30, perUnit: 8 }
    const active = (time.active ?? 30) + (time.perUnit ?? 8) * units
    graph.tasks[id] = {
      id,
      // generated steps belong to no dish: who does them and when depends on the kind of work, not on the dish
      dishId: null,
      recipeTaskId: id,
      operation,
      title,
      instructions: text,
      units,
      unitStream: null,
      batch: null,
      active,
      passive: 0,
      timeModel: 'fixed',
      perUnit: 0,
      attention: 'attended',
      checkInterval: null,
      checkDuration: null,
      divisible: 'none',
      minChunk: op.minChunk ?? 180,
      maxPeople: 1,
      speedup: 1,
      preemptible: op.preemptible ?? 'anywhere',
      resumeCost: op.resumeCost ?? 10,
      completion: null,
      context: { dish: MISE_CONTEXT_DISH, station: station ?? op.station ?? 'counter', tool: null },
      tedium: op.tedium ?? 0.8,
      requires: [],
      tools: [],
      appliance: null,
      returnsTools: [],
      hold,
      // taken out just in time: no earlier than this before its latest start (the hold still bounds the use)
      releaseLead,
      outputs: [],
      inputs: [],
      kind: 'work',
      serveWindow: null,
      ...extra,
    }
    return graph.tasks[id]
  }

  // 2a. shelf-stable ingredients, at the start. With more than one cook, one step per storage place (cupboards,
  // spice rack, drinks cabinet...) so that the trips can run in parallel; with one cook, one round.
  const shelf = uses.filter((u) => !Number.isFinite(u.info.hold))
  const people = (session.participants ?? []).length
  const split = policy?.gatherSplit === 'place' || (policy?.gatherSplit !== 'single' && people > 1)
  const places = [...new Set(shelf.map((u) => u.info.storage))].sort((a, b) => placeOrder(a) - placeOrder(b))
  const groups = split ? places.map((place) => ({ place, uses: shelf.filter((u) => u.info.storage === place) })) : shelf.length ? [{ place: null, uses: shelf }] : []
  for (const { place, uses: group } of groups) {
    const list = [...new Set(group.map((u) => u.ingredient.name || u.ingredient.id))]
    const from = place ? placeName(place) : names(places.map(placeName))
    const id = place ? `mise:gather-${place}` : 'mise:gather-shelf'
    const g = make({ id, units: list.length, title: place ? `Gather from ${from}` : 'Gather shelf-stable ingredients', text: `Gather from ${from} and set out on the counter: ${names(list)}.`, hold: Infinity, extra: { gather: true, storage: place } })
    for (const u of group) addEdge({ from: g.id, to: u.task.id, kind: 'fs' })
  }

  // 2b. fridge and freezer, taken out just in time. Uses are grouped by when they are needed, whatever the dish:
  // one trip takes out everything needed within the next quarter of an hour (or, for items that keep only briefly,
  // such as ice, within half their out-of-storage time, item by item).
  for (const storage of ['fridge', 'freezer']) {
    const group = uses.filter((u) => u.info.storage === storage).sort((a, b) => latest(a.task.id) - latest(b.task.id) || a.task.id.localeCompare(b.task.id))
    if (!group.length) continue
    const shortLived = (u) => u.info.hold < lead
    const rounds = []
    const cluster = (list, span, key) => {
      for (const u of list) {
        const last = rounds.findLast((r) => r.key === key)
        if (last && latest(u.task.id) - last.first <= span) last.uses.push(u)
        else rounds.push({ key, first: latest(u.task.id), uses: [u] })
      }
    }
    cluster(group.filter((u) => !shortLived(u)), lead, '')
    for (const ing of [...new Set(group.filter(shortLived).map((u) => u.ingredient.id))]) {
      const list = group.filter((u) => u.ingredient.id === ing)
      cluster(list, Math.min(...list.map((u) => u.info.hold)) / 2, ing)
    }
    rounds.sort((a, b) => a.first - b.first || a.key.localeCompare(b.key))
    rounds.forEach((r, i) => {
      const hold = Math.min(...r.uses.map((u) => u.info.hold))
      const list = [...new Set(r.uses.map((u) => u.ingredient.name || u.ingredient.id))]
      const text = `Take ${names(list)} out of the ${storage}. Use within ${minutes(hold)}; put back what is left.`
      const g = make({ id: `mise:gather-${storage}:${i + 1}`, units: list.length, title: `Take out of the ${storage}`, text, hold, releaseLead: releaseLeadFor(hold, lead), extra: { gather: true, storage } })
      for (const u of r.uses) {
        addEdge({ from: g.id, to: u.task.id, kind: 'fs' })
        // out-of-storage time runs from taking it out until it is used: through a measuring step to its users;
        // each ingredient keeps its own limit (butter may stay out longer than milk)
        const targets = u.task.operation === 'measure' ? usersOf(u.task.id) : [u.task.id]
        for (const to of targets) addEdge({ from: g.id, to, kind: 'maxlag', hold: u.info.hold })
      }
    })
  }

  // 3. setting up the stations: one step per station that gets out the tools first used there and sets them up,
  // before the first task that uses them. Tools stay at their station where they can (knives and boards especially);
  // containers travel with the food afterwards.
  const inventory = new Map((session.inventory?.tools ?? defaultInventory().tools).map((t) => [t.type, t]))
  const toolUse = new Map() // type → { station, first, qty, tasks }
  for (const t of Object.values(graph.tasks)) {
    if (t.kind !== 'work' || t.gather || !t.tools?.length) continue
    for (const tool of t.tools) {
      const at = latest(t.id)
      const cur = toolUse.get(tool.type)
      if (!cur) toolUse.set(tool.type, { station: t.context?.station ?? 'counter', first: at, qty: tool.qty ?? 1, tasks: [t.id] })
      else {
        if (at < cur.first || (at === cur.first && t.id < cur.tasks[0])) Object.assign(cur, { station: t.context?.station ?? 'counter', first: at })
        cur.qty += tool.qty ?? 1
        cur.tasks.push(t.id)
      }
    }
  }
  const stations = new Map()
  for (const [type, use] of toolUse) {
    if (!stations.has(use.station)) stations.set(use.station, [])
    stations.get(use.station).push({ type, ...use })
  }
  for (const [station, list] of [...stations].sort((a, b) => Math.min(...a[1].map((x) => x.first)) - Math.min(...b[1].map((x) => x.first)) || a[0].localeCompare(b[0]))) {
    list.sort((a, b) => a.first - b.first || a.type.localeCompare(b.type))
    const items = list.map((x) => {
      const inv = inventory.get(x.type)
      if (inv?.consumable) return toolName(x.type, 1)
      const n = Math.max(1, Math.min(inv?.count ?? 1, x.qty))
      return n > 1 ? `${n} ${toolName(x.type, n)}` : toolName(x.type, 1)
    })
    const g = make({ id: `mise:set-up:${station}`, operation: 'set-up', units: list.length, title: `Set up the ${station}`, text: `Get out and set up at the ${station}: ${names(items)}.`, hold: Infinity, station, extra: { setUp: true } })
    for (const to of new Set(list.flatMap((x) => x.tasks))) addEdge({ from: g.id, to, kind: 'fs' })
  }
}

/**
 * How long before its latest start a trip to the fridge or freezer may happen. The latest start assumes nobody is
 * busy elsewhere, so a fixed 15 min can leave people idle while the trip is not yet allowed; items that keep for an
 * hour may come out up to half their out-of-storage time early (the freshness edge still bounds their use). Items
 * that keep for less than the lead (ice) come out right before use.
 */
function releaseLeadFor(hold, lead) {
  return hold < lead ? hold : Math.min(hold, Math.max(lead, hold / 2))
}

// Shelf-stable storage places in a usual walking order; recipes may name others (`storage` property), which keep
// their name ("the cellar").
const PLACES = ['cupboard', 'pantry', 'spice-rack', 'counter', 'bar', 'cellar']
const PLACE_NAMES = { cupboard: 'the cupboards', pantry: 'the pantry', 'spice-rack': 'the spice rack', counter: 'the fruit bowl and bread box', bar: 'the drinks cabinet', cellar: 'the cellar' }
function placeOrder(p) {
  const i = PLACES.indexOf(p)
  return i < 0 ? PLACES.length : i
}
function placeName(p) {
  return PLACE_NAMES[p] ?? `the ${p.replace(/-/g, ' ')}`
}

function toolName(type, n) {
  const name = type.replace(/-/g, ' ')
  if (n <= 1) return name
  if (/fe$/.test(name)) return name.replace(/fe$/, 'ves')
  if (/(s|sh|ch|x)$/.test(name)) return `${name}es`
  return `${name}s`
}

/** Latest start (seconds relative to the earliest serve time) of every task, by a backward pass without resources. */
function latestStarts(graph, succ) {
  const memo = new Map()
  const serves = Object.values(graph.tasks).map((t) => t.serveWindow?.latest).filter(Number.isFinite)
  const ref = serves.length ? Math.min(...serves) : 0
  const visit = (id) => {
    if (memo.has(id)) return memo.get(id)
    memo.set(id, 0) // cycle guard
    const t = graph.tasks[id]
    const dur = (t?.active ?? 0) + (t?.passive ?? 0)
    let lf = Number.isFinite(t?.serveWindow?.latest) ? (t.serveWindow.latest - ref) / 1000 : Infinity
    for (const e of succ.get(id) ?? []) if (e.kind !== 'maxlag') lf = Math.min(lf, visit(e.to))
    const ls = (Number.isFinite(lf) ? lf : 0) - dur
    memo.set(id, ls)
    return ls
  }
  return visit
}
