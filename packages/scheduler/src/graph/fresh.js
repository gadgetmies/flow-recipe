// Servings served fresh (spec §3.8): a dish whose last step runs in batches (sheets, oven rounds) may have only part
// of it served fresh (`dish.freshServings`, in the units of its final output). Only the batches that carry those
// servings keep the hold into the serve; the others may wait. Which batches those are is a choice the planner
// leaves to the objective (spec §4.2): with everything done before the serve, the freshest batches are the last ones;
// when the rest may be finished after the serve (`dish.finishAfterServing`), the first ones can be timed to the serve
// and the others follow.

const CHOICES = ['last', 'first']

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
  dish.fresh = { ...fresh, choice, freshTasks: [...keep] }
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
