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
//   - every station that has tools gets a set-up step that gets them out before their first use;
//   - an ingredient the recipe counts in single units (`<property name="counted" value="single"/>`: eggs, an orange,
//     ice cubes, a pack that is used up) comes out in the amount called for: the trip says how many, nothing goes back;
//   - every trip that took out something kept in a pack (flour, a bottle, a block of butter) has a put-back step after
//     the last step that uses it. A cold one goes
//     right after that use, with the mise steps (`backWithin`, policy.putBackSeconds, default 1 min, orders it among
//     them; the dispatcher sets its latest start when it becomes ready). A shelf-stable one has no deadline: it waits
//     for a cook with nothing more urgent, at the latest for the end of the session.

import { toSeconds, isCount } from '../units.js'
import { plural } from '../catalogue/instructions.js'
import { defaultInventory } from '../inventory.js'

export const DEFAULT_STORAGE_HOLD_SECONDS = Object.freeze({ fridge: 3600, freezer: 600 })
export const MEASURING_OPERATIONS = new Set(['measure'])
export const MISE_CONTEXT_DISH = 'mise-en-place'

/** Where an ingredient is kept and how long it may stay out (seconds; Infinity for the pantry). */
export function ingredientStorage(ingredient, policy = {}) {
  const props = ingredient?.properties ?? {}
  // dry goods default to the pantry, not the cupboard where the bowls and plates are kept: gathering ingredients and
  // getting out tools are separate places and do not queue for each other
  const raw = String(props.storage?.value ?? props.storage?.text ?? 'pantry').trim().toLowerCase()
  if (raw !== 'fridge' && raw !== 'freezer') return { storage: raw || 'pantry', hold: Infinity }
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

/** Counted in single units: only the amount called for is taken out, so there is nothing to put back. */
export function countedSingly(ingredient) {
  const p = ingredient?.properties?.counted
  return String(p?.value ?? p?.text ?? '').trim().toLowerCase() === 'single'
}

/**
 * What a trip takes out, by name: a single-unit ingredient with the number called for when the recipe gives one
 * ("2 eggs"; from the amounts of the steps that count it out, else the ingredient's own quantity), the rest by name.
 */
function taken(uses) {
  const out = new Map() // name → pieces (null when not counted or not known)
  const stepsSeen = new Set()
  for (const u of uses) {
    const name = u.ingredient.name || u.ingredient.id
    if (!out.has(name)) out.set(name, countedSingly(u.ingredient) ? 0 : null)
    if (out.get(name) === null) continue
    const step = `${u.dish.id}|${u.task.recipeTaskId}`
    if (stepsSeen.has(`${step}|${u.ingredient.id}`)) continue // the batches of one step count it once
    stepsSeen.add(`${step}|${u.ingredient.id}`)
    const amount = (u.dish.recipe?.tasks ?? []).find((t) => t.id === u.task.recipeTaskId)?.options?.amount ?? u.ingredient.properties?.quantity
    const n = amount && isCount(amount.unit) ? Number(amount.number) * (u.dish.scale ?? 1) : NaN
    out.set(name, Number.isFinite(n) ? out.get(name) + n : null)
  }
  return [...out].map(([name, n]) => (n ? `${Math.ceil(n)} ${plural(name, Math.ceil(n))}` : name))
}
/** "the flour, 2 eggs and the butter": counted items carry their number instead of the article. */
function theNames(list) {
  if (!list.some((x) => /^\d/.test(x))) return `the ${names(list)}`
  return names([...new Set(list)].map((x) => (/^\d/.test(x) ? x : `the ${x}`)))
}

function names(list) {
  const uniq = [...new Set(list)]
  if (uniq.length <= 1) return uniq.join('')
  return `${uniq.slice(0, -1).join(', ')} and ${uniq[uniq.length - 1]}`
}

/** "it" or "them", for the things in a list. */
function them(list) {
  return new Set(list).size === 1 ? 'it' : 'them'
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
  const dishes = (session.dishes ?? []).map((d) => ({ id: d.id ?? d.recipe?.id, recipe: d.recipe, title: d.recipe?.title ?? d.id, scale: d.scale ?? 1 }))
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
  // how many of the things a trip takes out are packs that go back afterwards
  const packs = (list) => new Set(list.filter((u) => !countedSingly(u.ingredient)).map((u) => u.ingredient.id)).size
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

  // out-of-storage time runs from taking an item out until it is used: through a measuring step to its users
  const targetsOf = (u) => (u.task.operation === 'measure' ? usersOf(u.task.id) : [u.task.id])
  const freshnessEdges = (g, u) => {
    for (const to of targetsOf(u)) addEdge({ from: g.id, to, kind: 'maxlag', hold: u.info.hold })
  }

  // 2a. shelf-stable ingredients, at the start. With more than one cook, one step per storage place (cupboards,
  // spice rack, drinks cabinet...) so that the trips can run in parallel. With one cook, one walk through the kitchen
  // that visits each place once: shelf-stable places first, then the fridge and the freezer last, so cold items are
  // out for the shortest time. Cold items join the walk only when they will be used well within their out-of-storage
  // time (half of it, by the estimated latest starts: one cook gets to things later than they estimate), and later uses
  // of an item the walk takes out anyway within that time less a quarter of an hour; the rest come out just in time
  // (2b).
  // (what is kept on the counter is where it is used already: no trip for it and nothing to put back)
  const shelf = uses.filter((u) => !Number.isFinite(u.info.hold) && u.info.storage !== 'counter')
  const people = (session.participants ?? []).length
  const split = policy?.gatherSplit === 'place' || (policy?.gatherSplit !== 'single' && people > 1)
  const places = [...new Set(shelf.map((u) => u.info.storage))].sort((a, b) => placeOrder(a) - placeOrder(b))
  const inWalk = new Set()
  const trips = [] // { g: gathering step, place, uses, suffix }: what each trip took out, for the put-back steps (4)
  if (split) {
    for (const place of places) {
      const group = shelf.filter((u) => u.info.storage === place)
      const list = taken(group)
      const from = placeName(place)
      const g = make({ id: `mise:gather-${place}`, units: list.length, title: `Gather from ${from}`, text: `Gather ${theNames(list)} from ${from} and set ${them(list)} out on the counter.`, hold: Infinity, extra: { gather: true, packs: packs(group), storage: place, access: [{ place, name: from, items: list.length }] } })
      for (const u of group) addEdge({ from: g.id, to: u.task.id, kind: 'fs' })
      trips.push({ g, place, uses: group, suffix: place })
    }
  } else if (shelf.length) {
    const workStarts = Object.values(graph.tasks).filter((t) => t.kind === 'work' && !t.gather).map((t) => latest(t.id))
    const start = workStarts.length ? Math.min(...workStarts) : 0
    const cold = uses.filter((u) => Number.isFinite(u.info.hold) && u.info.hold >= lead)
    const useAt = (u) => Math.max(...targetsOf(u).map(latest))
    for (const u of cold) if (useAt(u) - start <= u.info.hold / 2) inWalk.add(u)
    // a later use of something the walk takes out anyway comes along when it is due within the out-of-storage time
    // (less a quarter of an hour): the egg for brushing with the eggs for the dough, not a second trip for it
    const walked = new Set([...inWalk].map((u) => u.ingredient.id))
    for (const u of cold) if (!inWalk.has(u) && walked.has(u.ingredient.id) && useAt(u) - start <= Math.max(lead, u.info.hold - lead)) inWalk.add(u)
    const stops = [...places, ...['fridge', 'freezer'].filter((c) => [...inWalk].some((u) => u.info.storage === c))]
    const steps = stops.map((place) => {
      const list = taken([...shelf, ...inWalk].filter((u) => u.info.storage === place))
      return { place, list }
    })
    const text = steps.length === 1
      ? `Gather ${theNames(steps[0].list)} from ${placeName(steps[0].place)} and set ${them(steps[0].list)} out on the counter.`
      : `Gather in one walk and set out on the counter: ${steps.map((x) => `${theNames(x.list).replace(/^the /, '')} from ${placeName(x.place)}`).join('; ')}.`
    const units = steps.reduce((n, x) => n + x.list.length, 0)
    const g = make({ id: 'mise:gather-shelf', units, title: 'Gather the ingredients', text, hold: Infinity, extra: { gather: true, packs: packs([...shelf, ...inWalk]), storage: null, stops, access: steps.map((x) => ({ place: x.place, name: placeName(x.place), items: x.list.length })) } })
    for (const u of [...shelf, ...inWalk]) addEdge({ from: g.id, to: u.task.id, kind: 'fs' })
    for (const u of inWalk) freshnessEdges(g, u)
    for (const place of stops) trips.push({ g, place, uses: [...shelf, ...inWalk].filter((u) => u.info.storage === place), suffix: `shelf:${place}` })
  }

  // 2b. fridge and freezer, taken out just in time. Uses are grouped by when they are needed, whatever the dish: one
  // trip takes out everything whose real use (through a measuring step, its users) falls within the out-of-storage time
  // of the first, less a quarter of an hour of margin (the eggs for the dough and the egg for brushing come out once
  // when the brushing is within the hour; a use later than that gets a trip, and a put-back, of its own). Items that
  // keep only briefly, such as ice, go item by item within half their out-of-storage time.
  for (const storage of ['fridge', 'freezer']) {
    const group = uses.filter((u) => u.info.storage === storage && !inWalk.has(u)).sort((a, b) => latest(a.task.id) - latest(b.task.id) || a.task.id.localeCompare(b.task.id))
    if (!group.length) continue
    const shortLived = (u) => u.info.hold < lead
    const rounds = []
    const useAt = (u) => Math.max(latest(u.task.id), ...targetsOf(u).map(latest))
    const cluster = (list, span, key) => {
      for (const u of list) {
        const last = rounds.findLast((r) => r.key === key)
        const within = typeof span === 'function' ? span(last, u) : span
        if (last && useAt(u) - last.first <= within) last.uses.push(u)
        else rounds.push({ key, first: latest(u.task.id), uses: [u] })
      }
    }
    cluster(group.filter((u) => !shortLived(u)), (round, u) => Math.max(lead, Math.min(u.info.hold, ...(round?.uses ?? []).map((x) => x.info.hold)) - lead), '')
    for (const ing of [...new Set(group.filter(shortLived).map((u) => u.ingredient.id))]) {
      const list = group.filter((u) => u.ingredient.id === ing)
      cluster(list, Math.min(...list.map((u) => u.info.hold)) / 2, ing)
    }
    rounds.sort((a, b) => a.first - b.first || a.key.localeCompare(b.key))
    rounds.forEach((r, i) => {
      const hold = Math.min(...r.uses.map((u) => u.info.hold))
      const list = taken(r.uses)
      const text = `Take ${theNames(list)} out of the ${storage}.`
      const g = make({ id: `mise:gather-${storage}:${i + 1}`, units: list.length, title: `Take out of the ${storage}`, text, hold, releaseLead: releaseLeadFor(hold, lead), extra: { gather: true, packs: packs(r.uses), storage, access: [{ place: storage, name: placeName(storage), items: list.length }] } })
      for (const u of r.uses) {
        addEdge({ from: g.id, to: u.task.id, kind: 'fs' })
        // each ingredient keeps its own limit (butter may stay out longer than milk)
        freshnessEdges(g, u)
      }
      trips.push({ g, place: storage, uses: r.uses, suffix: `${storage}:${i + 1}` })
    })
  }

  // 3. getting the tools out (spec §3.10). Each tool type is brought to the stations where a task first takes it up
  // (a bowl that then travels with the dough to the hob is brought to the counter only), as many as the kitchen has
  // and the tasks need, earliest use first. `policy.setUpBy` groups the steps: 'tool' (one trip per place the tools are
  // kept, the drawer, the bakeware cupboard..., delivering to every station, so that two people never queue at the
  // same drawer), 'station' (set up each station in turn), 'type' (one step per tool type), or 'auto' (default: by
  // tool with more than one cook, by station for one cook, who cannot queue and walks less that way).
  // Every generated step lists the storage places it opens (`access: [{ place, items }]`, in walking order); only one
  // person can be at a place at a time, which the dispatcher enforces.
  const inventory = new Map((session.inventory?.tools ?? defaultInventory().tools).map((t) => [t.type, t]))
  const predsOf = new Map()
  for (const e of graph.edges) if (e.kind === 'fs' || e.kind === 'stream') {
    if (!predsOf.has(e.to)) predsOf.set(e.to, [])
    predsOf.get(e.to).push(e.from)
  }
  // tool types a task's food arrives in: reserved by an ancestor and not returned (emptied) on the way
  const carriedMemo = new Map()
  const carried = (id) => {
    if (carriedMemo.has(id)) return carriedMemo.get(id)
    carriedMemo.set(id, new Set())
    const out = new Set()
    for (const p of predsOf.get(id) ?? []) {
      const pt = graph.tasks[p]
      const kept = new Set([...carried(p), ...(pt?.tools ?? []).filter((x) => x.mode === 'reserved').map((x) => x.type)])
      for (const ty of pt?.returnsTools ?? []) kept.delete(ty)
      for (const ty of kept) out.add(ty)
    }
    carriedMemo.set(id, out)
    return out
  }
  const demand = new Map() // type → Map(station → { qty, first, tasks })
  const usersOfType = new Map()
  for (const t of Object.values(graph.tasks)) {
    if (t.kind !== 'work' || t.gather || t.setUp || !t.tools?.length) continue
    for (const tool of t.tools) {
      if (!usersOfType.has(tool.type)) usersOfType.set(tool.type, new Set())
      usersOfType.get(tool.type).add(t.id)
      // carried in from a predecessor that held it: not a new one
      if (carried(t.id).has(tool.type)) continue
      const station = t.context?.station ?? 'counter'
      if (!demand.has(tool.type)) demand.set(tool.type, new Map())
      const at = demand.get(tool.type)
      const cur = at.get(station) ?? { qty: 0, first: Infinity, shared: new Set() }
      // measured amounts that share one container (graph/measuring.js) need it once
      const more = tool.shared && cur.shared.has(tool.shared) ? 0 : (tool.qty ?? 1)
      if (tool.shared) cur.shared.add(tool.shared)
      at.set(station, { qty: cur.qty + more, first: Math.min(cur.first, latest(t.id)), shared: cur.shared })
    }
  }
  // carriers: one per batch (four sheets of buns need four sheets, even though they are lined in one step)
  for (const [type, at] of demand) {
    const batches = new Set([...(usersOfType.get(type) ?? [])].map((id) => graph.tasks[id]).filter((t) => t?.batch).map((t) => `${t.dishId}|${t.recipeTaskId.split('#')[0]}|${t.batch.index}`))
    const perStep = new Map()
    for (const k of batches) { const step = k.split('|').slice(0, 2).join('|'); perStep.set(step, (perStep.get(step) ?? 0) + 1) }
    const need = Math.max(0, ...perStep.values())
    const first = [...at].sort((x, y) => x[1].first - y[1].first)[0]
    if (first && need > first[1].qty) first[1].qty = need
  }
  const deliveries = [] // { type, station, n, first, kept }
  for (const [type, at] of demand) {
    const inv = inventory.get(type)
    let left = inv?.consumable ? Infinity : Math.max(1, inv?.count ?? 1)
    for (const [station, d] of [...at].sort((x, y) => x[1].first - y[1].first || x[0].localeCompare(y[0]))) {
      if (left <= 0) break
      const n = inv?.consumable ? 1 : Math.min(left, d.qty)
      left -= n
      deliveries.push({ type, station, n, first: d.first, kept: inv?.kept ?? 'cupboard', consumable: !!inv?.consumable })
    }
  }
  const label = (type) => inventory.get(type)?.name ?? type
  const item = (x) => (x.consumable || x.n <= 1 ? `the ${toolName(label(x.type), 1)}` : `${x.n} ${toolName(label(x.type), x.n)}`)
  const by = !policy?.setUpBy || policy.setUpBy === 'auto' ? (people > 1 ? 'tool' : 'station') : policy.setUpBy
  const keyOf = (x) => (by === 'tool' ? x.kept : by === 'type' ? x.type : x.station)
  const groups = new Map()
  for (const x of deliveries) {
    if (!groups.has(keyOf(x))) groups.set(keyOf(x), [])
    groups.get(keyOf(x)).push(x)
  }
  const ordered = [...groups].sort((a, b) => Math.min(...a[1].map((x) => x.first)) - Math.min(...b[1].map((x) => x.first)) || a[0].localeCompare(b[0]))
  for (const [key, list] of ordered) {
    list.sort((a, b) => a.first - b.first || a.type.localeCompare(b.type))
    const stationsHere = [...new Set(list.map((x) => x.station))]
    const placesHere = [...new Set(list.map((x) => x.kept))]
    let id, title, text, station
    if (by === 'station') {
      id = `mise:set-up:${key}`
      title = `Set up the ${key}`
      text = `Get out and set up at the ${key}: ${names(list.map(item))}.`
      station = key
    } else {
      // deliver to each station in turn
      const parts = stationsHere.map((s) => `${names(list.filter((x) => x.station === s).map(item))} to the ${s}`)
      id = `mise:get-out:${key}`
      title = by === 'tool' ? `Get out from ${toolPlaceName(key)}` : `Get out the ${toolName(key, 2)}`
      text = `${by === 'tool' ? `From ${toolPlaceName(key)}, bring` : 'Bring'} ${parts.join('; ')}.`
      station = stationsHere[0]
    }
    // one unit per piece carried (a roll of paper counts once), plus a walk for every extra place visited or station
    // delivered to: four baking sheets take longer to get out than one
    const units = list.reduce((n, x) => n + (x.consumable ? 1 : x.n), 0) + 2 * (stationsHere.length - 1) + 2 * (placesHere.length - 1)
    const access = placesHere.map((place) => ({ place, name: toolPlaceName(place), items: list.filter((x) => x.kept === place).length }))
    const g = make({ id, operation: 'set-up', units, title, text, hold: Infinity, station, extra: { setUp: true, access, delivers: list.map((x) => ({ type: x.type, station: x.station, count: x.n })) } })
    for (const to of new Set(list.flatMap((x) => [...(usersOfType.get(x.type) ?? [])]))) addEdge({ from: g.id, to, kind: 'fs' })
  }

  // 4. putting the ingredients back (last: the put-back steps feed nothing, so they must not take part in the latest
  // starts above). One step per trip and place, after every step that used what the trip took out. Cold ingredients
  // go back soon after their last use; shelf-stable ones whenever a cook has nothing more urgent, at the latest at the
  // end of the session. (Not a maxlag edge: the uses themselves are bounded by the out-of-storage time already, and a
  // late use must not count twice as food waiting.)
  const backWithin = policy?.putBackSeconds ?? 60
  for (const trip of trips) {
    // what is counted in single units came out in the amount called for: only the packs go back
    const back = trip.uses.filter((u) => !countedSingly(u.ingredient))
    const list = [...new Set(back.map((u) => u.ingredient.name || u.ingredient.id))]
    if (!list.length) continue
    const from = placeName(trip.place)
    const hold = Math.min(...back.map((u) => u.info.hold))
    const pb = make({
      id: `mise:put-back:${trip.suffix}`, operation: 'put-back', units: list.length, title: `Put back ${placePrep(trip.place)} ${from}`,
      text: `Put the ${names(list)} back ${placePrep(trip.place)} ${from}.`, hold: Infinity,
      extra: { putBack: true, backWithin: Number.isFinite(hold) ? backWithin : null, storage: trip.place, takenOutBy: trip.g.id, access: [{ place: trip.place, name: from, items: list.length }] },
    })
    addEdge({ from: trip.g.id, to: pb.id, kind: 'fs' })
    for (const id of new Set(back.map((u) => u.task.id))) addEdge({ from: id, to: pb.id, kind: 'fs' })
  }

  // 5. by-products that are put away (`leftover="<place>"` on an output: the peeled orange, a zested lime) go with
  // the put-back step for that place, after the step that leaves them; a place nothing else goes back to gets a step
  // of its own. A discarded one needs no step.
  const stored = new Map() // place → [{ name, from }]
  for (const t of Object.values(graph.tasks)) for (const o of t.outputs ?? []) {
    if (!o.leftover || o.leftover === 'discard') continue
    if (!stored.has(o.leftover)) stored.set(o.leftover, [])
    stored.get(o.leftover).push({ name: o.name, from: t.id })
  }
  for (const [place, list] of stored) {
    const what = names([...new Set(list.map((x) => x.name))])
    const backs = Object.values(graph.tasks).filter((t) => t.putBack && t.storage === place)
    let pb = backs[backs.length - 1]
    if (pb) {
      pb.instructions = `${pb.instructions.replace(/\.$/, '')}, and put the ${what} there too.`
      pb.units += list.length
      pb.active += (opFor('put-back').time?.perUnit ?? 8) * list.length
    } else {
      pb = make({ id: `mise:put-back:leftover:${place}`, operation: 'put-back', units: list.length, title: `Put away ${placePrep(place)} ${placeName(place)}`, text: `Put the ${what} ${placePrep(place)} ${placeName(place)}.`, hold: Infinity, extra: { putBack: true, backWithin: null, storage: place, takenOutBy: null, access: [{ place, name: placeName(place), items: list.length }] } })
    }
    for (const x of list) addEdge({ from: x.from, to: pb.id, kind: 'fs' })
  }
}

function placePrep(place) {
  return place === 'spice-rack' || place === 'counter' || /shelf$/.test(place) ? 'on' : 'in'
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
const PLACES = ['cupboard', 'pantry', 'spice-rack', 'counter', 'fruit-bowl', 'bread-box', 'bar', 'cellar']
const PLACE_NAMES = { cupboard: 'the cupboards', pantry: 'the pantry', 'spice-rack': 'the spice rack', counter: 'the counter', 'fruit-bowl': 'the fruit bowl', 'bread-box': 'the bread box', bar: 'the drinks cabinet', cellar: 'the cellar' }
function placeOrder(p) {
  const i = PLACES.indexOf(p)
  return i < 0 ? PLACES.length : i
}
const COLD_NAMES = { fridge: 'the fridge', freezer: 'the freezer' }
function placeName(p) {
  return COLD_NAMES[p] ?? PLACE_NAMES[p] ?? `the ${p.replace(/-/g, ' ')}`
}

const TOOL_PLACE_NAMES = { drawer: 'the utensil drawer', cupboard: 'the cupboards', bakeware: 'the bakeware cupboard', pots: 'the pot cupboard', glassware: 'the glass cabinet', 'knife-block': 'the knife block', appliances: 'the appliance shelf', linen: 'the towel drawer', 'wrap-drawer': 'the foil and film drawer', 'bar-drawer': 'the bar drawer' }
function toolPlaceName(p) {
  return TOOL_PLACE_NAMES[p] ?? `the ${p.replace(/-/g, ' ')}`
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
  const serveAt = (t) => t?.serveWindow?.target ?? t?.serveWindow?.latest
  const serves = Object.values(graph.tasks).map(serveAt).filter(Number.isFinite)
  const ref = serves.length ? Math.min(...serves) : 0
  const visit = (id) => {
    if (memo.has(id)) return memo.get(id)
    memo.set(id, 0) // cycle guard
    const t = graph.tasks[id]
    const dur = (t?.active ?? 0) + (t?.passive ?? 0)
    let lf = Number.isFinite(serveAt(t)) ? (serveAt(t) - ref) / 1000 : Infinity
    for (const e of succ.get(id) ?? []) if (e.kind !== 'maxlag') lf = Math.min(lf, visit(e.to))
    const ls = (Number.isFinite(lf) ? lf : 0) - dur
    memo.set(id, ls)
    return ls
  }
  return visit
}
