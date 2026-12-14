// Servings served fresh (spec §3.8): a dish whose last step runs in batches (sheets, oven rounds) may have only part
// of it served fresh (`dish.freshServings`, in the units of its final output). Only the batches that carry those
// servings keep the hold into the serve; the others may wait. Which batches those are is a choice the planner
// leaves to the objective (spec §4.2): with everything done before the serve, the freshest batches are the last ones;
// when the rest may be finished after the serve (`dish.finishAfterServing`), the first ones can be timed to the serve
// and the others follow.

const CHOICES = ['last', 'first']

/**
 * Freshness to the serve (decision B). A hold says how long a result keeps. While no later step on the way to the
 * serve makes the food keep longer, it is the same food getting older: the hold then runs through those steps, from
 * the end of its step to the serve (seared scallops, plated, sauced: one clock, started at the pan). Where a later
 * step's result keeps longer than the one before it, or has no hold at all, something new was made (risen dough is
 * baked): a hold before that only says when its next step starts. A hold is a maximum-lag edge either way: to the
 * next step always, and to the serve as well while the food stays the same. Mutates the graph.
 */
export function holdsToServe(graph, dishId, sinkId) {
  const flow = graph.edges.filter((e) => e.kind !== 'maxlag' && graph.tasks[e.from]?.dishId === dishId)
  // only the steps the food passes on its way to the serve count
  const reach = new Set([sinkId])
  for (let grew = true; grew;) { grew = false; for (const e of flow) if (reach.has(e.to) && !reach.has(e.from)) { reach.add(e.from); grew = true } }
  const next = new Map()
  for (const e of flow) { if (!reach.has(e.to)) continue; if (!next.has(e.from)) next.set(e.from, []); next.get(e.from).push(e.to) }
  const finalHold = new Map(graph.edges.filter((e) => e.kind === 'maxlag' && e.to === sinkId).map((e) => [e.from, e.hold]))
  // same food all the way: from here to the serve no step's result keeps longer than the one before it
  const memo = new Map()
  const holdOf = (id) => (finalHold.has(id) ? finalHold.get(id) : Number.isFinite(graph.tasks[id]?.hold) ? graph.tasks[id].hold : Infinity)
  const ages = (id, hold) => {
    const key = `${id}|${hold}`
    if (!memo.has(key)) {
      memo.set(key, false)
      memo.set(key, reach.has(id) && (next.get(id) || []).every((c) => c === sinkId || (holdOf(c) <= hold && ages(c, holdOf(c)))))
    }
    return memo.get(key)
  }
  const toServe = new Map()
  for (const e of graph.edges) {
    if (e.kind === 'maxlag' && e.to !== sinkId && graph.tasks[e.from]?.dishId === dishId && ages(e.from, e.hold)) toServe.set(e.from, Math.min(toServe.get(e.from) ?? Infinity, e.hold))
  }
  for (const [from, hold] of toServe) graph.edges.push({ from, to: sinkId, kind: 'maxlag', lag: 0, ffLag: 0, hold, unitStream: null })
  return graph
}

/**
 * The batches of the dish's last steps that carry its fresh servings under `choice`: as few as cover
 * `fresh.servings`, from the end ('last') or from the start ('first') of each final step.
 * @param {object} fresh the dish's `fresh` record (see buildDish)
 * @param {'last'|'first'} choice
 * @returns {Set<string>} task ids
 */
export function freshFinals(fresh, choice) {
  const out = new Set()
  const bySteps = new Map()
  for (const f of fresh.finals) { if (!bySteps.has(f.step)) bySteps.set(f.step, []); bySteps.get(f.step).push(f) }
  for (const list of bySteps.values()) {
    const ordered = list.slice().sort((a, b) => a.index - b.index)
    if (choice === 'last') ordered.reverse()
    let covered = 0
    for (const f of ordered) {
      if (covered >= fresh.servings) break
      out.add(f.id)
      covered += f.units
    }
  }
  return out
}

/**
 * Rewire the serve edges of one dish for a choice (mutates the graph): the fresh batches keep the finish-to-serve
 * edge and the hold; the other batches lose the hold (their food may wait) and, when the rest may be finished after
 * the serve and the fresh batches are the first ones, the serve no longer waits for them.
 */
export function applyFreshChoice(graph, dishId, choice) {
  const dish = graph.dishes.find((d) => d.id === dishId)
  if (!dish || !dish.fresh) return graph
  const fresh = dish.fresh
  const ids = new Set(fresh.finals.map((f) => f.id))
  graph.edges = graph.edges.filter((e) => !(e.to === dish.sinkId && ids.has(e.from)))
  const keep = freshFinals(fresh, choice)
  for (const f of fresh.finals) {
    const isFresh = keep.has(f.id)
    graph.tasks[f.id] = { ...graph.tasks[f.id], hold: isFresh ? f.taskHold : Infinity }
    if (isFresh || choice !== 'first' || !fresh.afterServing) graph.edges.push({ from: f.id, to: dish.sinkId, kind: 'fs', lag: 0, ffLag: 0, hold: null, unitStream: null })
    if (isFresh && Number.isFinite(f.outputHold)) graph.edges.push({ from: f.id, to: dish.sinkId, kind: 'maxlag', lag: 0, ffLag: 0, hold: f.outputHold, unitStream: null })
  }
  // a hold that runs into the serve from an earlier step (the bake before the rack) follows the batches it feeds
  const upstream = fresh.upstream || graph.edges.filter((e) => e.to === dish.sinkId && e.kind === 'maxlag' && !ids.has(e.from)).map((e) => ({ id: e.from, hold: e.hold, taskHold: graph.tasks[e.from].hold }))
  const feeds = (id, seen = new Set()) => keep.has(id) || graph.edges.some((e) => e.from === id && e.kind !== 'maxlag' && !seen.has(e.to) && (seen.add(e.to), feeds(e.to, seen)))
  graph.edges = graph.edges.filter((e) => !(e.to === dish.sinkId && e.kind === 'maxlag' && upstream.some((u) => u.id === e.from)))
  for (const u of upstream) {
    const isFresh = feeds(u.id)
    graph.tasks[u.id] = { ...graph.tasks[u.id], hold: isFresh ? u.taskHold : Infinity }
    if (isFresh) graph.edges.push({ from: u.id, to: dish.sinkId, kind: 'maxlag', lag: 0, ffLag: 0, hold: u.hold, unitStream: null })
  }
  dish.fresh = { ...fresh, upstream, choice, freshTasks: [...keep] }
  return graph
}

/** A copy of the graph with these choices ({ [dishId]: 'last'|'first' }); the original is not changed. */
export function withFreshChoice(graph, choices) {
  const g = { ...graph, tasks: { ...graph.tasks }, edges: graph.edges.slice(), dishes: graph.dishes.map((d) => ({ ...d })) }
  for (const [dishId, choice] of Object.entries(choices)) applyFreshChoice(g, dishId, choice)
  return g
}

/**
 * The choice sets worth planning: one per combination of the dishes that may finish the rest after the serve
 * (the others have only 'last'). Empty when there is nothing to choose.
 * @returns {Array<object>} [{ [dishId]: choice }]
 */
export function freshVariants(graph) {
  const open = graph.dishes.filter((d) => d.fresh && d.fresh.afterServing && !d.fresh.fixed)
  if (!open.length) return []
  let out = [{}]
  for (const d of open) out = out.flatMap((c) => CHOICES.map((ch) => ({ ...c, [d.id]: ch })))
  return out.slice(0, 8)
}

/** Mark the choices as made, so planning the chosen graph again does not branch again. */
export function fixFreshChoices(graph) {
  for (const d of graph.dishes) if (d.fresh) d.fresh = { ...d.fresh, fixed: true }
  return graph
}
