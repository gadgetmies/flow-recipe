// Phase C (spec §5.3): latest finish / latest start from the serve windows (backward), earliest start (forward),
// release times from freshness holds, and the anchored / floating classification.
//
// All times here are SECONDS relative to an origin `t0` (epoch ms) chosen by the caller; durations come from the
// graph (seconds). Serve windows in the graph are epoch ms and are converted with the same origin.

const INF = Number.POSITIVE_INFINITY

/** A follow-up this short is handled as the completion appointment of the passive task before it (spec §6.2). */
export const APPOINTMENT_MAX_ACTIVE = 180

/**
 * Completion couplings: a passive task (bake) and the short follow-up the dispatcher pins to the moment its timer
 * fires (take out). The follow-up cannot start on its own: it happens exactly `duration` after the passive task starts.
 * @returns {Map<string, string>} passive task id → follow-up task id
 */
export function completionFollowUps(graph) {
  const tasks = graph.tasks
  const out = new Map()
  for (const e of graph.edges) {
    if (e.kind !== 'fs') continue
    const t = tasks[e.from], f = tasks[e.to]
    // (putting the ingredients back after a step is not taking care of its result)
    if (!t || !f || !(t.passive > 0) || !t.completion || f.kind === 'sink' || f.putBack || (f.active || 0) > APPOINTMENT_MAX_ACTIVE) continue
    const cur = out.get(e.from)
    if (!cur || e.to < cur) out.set(e.from, e.to)
  }
  return out
}

/** The steps that take food whose hold already runs to the serve (graph/fresh.js): they continue its clock. */
export function takesAgeingFood(graph) {
  const ageing = new Set(graph.edges.filter((e) => e.kind === 'maxlag' && graph.tasks[e.to]?.kind === 'sink').map((e) => e.from))
  return new Set(graph.edges.filter((e) => e.kind !== 'maxlag' && ageing.has(e.from)).map((e) => e.to))
}

/** Topological order over the edges plus the appliance sequences (Kahn; ties keep the graph's order). */
function orderWith(graph, sequences) {
  const ids = graph.order
  const pos = new Map(ids.map((id, i) => [id, i]))
  const indeg = new Map(ids.map((id) => [id, 0]))
  const out = new Map(ids.map((id) => [id, []]))
  for (const e of [...graph.edges, ...sequences]) {
    if (!indeg.has(e.from) || !indeg.has(e.to)) continue
    indeg.set(e.to, indeg.get(e.to) + 1)
    out.get(e.from).push(e.to)
  }
  const ready = ids.filter((id) => indeg.get(id) === 0)
  const order = []
  while (ready.length) {
    ready.sort((a, b) => pos.get(a) - pos.get(b))
    const id = ready.shift()
    order.push(id)
    for (const n of out.get(id)) { indeg.set(n, indeg.get(n) - 1); if (indeg.get(n) === 0) ready.push(n) }
  }
  return order.length === ids.length ? order : ids
}

function toRel(ms, t0) {
  return (ms - t0) / 1000
}

/**
 * Compute windows for every task.
 * @param {object} graph Graph (README §5)
 * @param {number} t0 origin in epoch ms (session.now or startTime)
 * @param {object} opts { slackBuffer: seconds subtracted from every latest finish (robustness),
 *   frozen: { [taskId]: { start, end } } relative seconds of done / in-progress tasks (online mode): their forward
 *   pass uses the actual start and end instead of the catalogue estimate and they never count as infeasible,
 *   targetLead: { [dishId]: seconds } aim to have the dish ready this much before its serve window closes: used when
 *   the resource-free latest starts (and the release times r = LS − hold that follow from them) turn out too late for
 *   the people there are,
 *   notBefore: { [taskId]: epoch ms } release a fresh producer no earlier than this (its output was ready too long
 *   before it was actually used in an earlier try) }
 * @returns {{ windows: Object<string, Window>, criticalPathInfeasible: boolean, criticalShortfall: number, suggestedStart: number }}
 *  criticalPathInfeasible: a dish cannot be ready by the end of its serve window even with unlimited people, by
 *  criticalShortfall seconds
 *  Window = { ES, LF, LS, r, anchored, duration, slack }
 */
export function computeWindows(graph, t0, opts = {}) {
  const slack = opts.slackBuffer || 0
  const frozen = opts.frozen || {}
  const tasks = graph.tasks
  // appliance sequences (carrier k before carrier k + slots) order the backward pass too
  const sequences = (graph.sequences || []).filter((q) => tasks[q.from] && tasks[q.to])
  const order = sequences.length ? orderWith(graph, sequences) : graph.order
  const succ = new Map()
  const pred = new Map()
  for (const id of order) { succ.set(id, []); pred.set(id, []) }
  for (const e of graph.edges) {
    if (!succ.has(e.from) || !pred.has(e.to)) continue
    succ.get(e.from).push(e)
    pred.get(e.to).push(e)
  }

  const dur = (id) => {
    const t = tasks[id]
    return (t.active || 0) + (t.passive || 0)
  }

  const seqSucc = new Map()
  for (const q of sequences) { if (!seqSucc.has(q.from)) seqSucc.set(q.from, []); seqSucc.get(q.from).push(q) }

  // Food that is getting older on its way to the serve (a hold that runs to the serve, graph/fresh.js). A step that
  // takes it is never held back, since waiting only makes it older: the release time belongs to the step that starts
  // the clock. From that step on there is no buffer between the steps either (a buffer is time the food waits): one
  // sits before the clock starts and one before the serve, as for any dish, so the serve time survives a slow step.
  const agedTasks = takesAgeingFood(graph)
  const sinkHeld = new Set(graph.edges.filter((e) => e.kind === 'maxlag' && tasks[e.to]?.kind === 'sink').map((e) => e.from))
  const servedNext = new Set(graph.edges.filter((e) => e.kind === 'fs' && tasks[e.to]?.kind === 'sink').map((e) => e.from))
  const timedToServe = (id) => agedTasks.has(id) || sinkHeld.has(id)

  // Backward pass. `targetLead` plans a dish as if it had to be ready that much earlier: its latest starts move, so
  // the work goes earlier, while the serve window (and so lateness) stays where it is.
  const followUps = completionFollowUps(graph)
  const backward = (targetLead) => {
    const LF = {}
    const LS = {}
    for (let i = order.length - 1; i >= 0; i--) {
      const id = order[i]
      const t = tasks[id]
      let lf = INF
      // aim at the serve time itself (spec §1.1: ready at the time asked for); the late tolerance only decides when a
      // plan is reported late
      if (t.kind === 'sink' && t.serveWindow) lf = toRel(t.serveWindow.target ?? t.serveWindow.latest, t0) - (targetLead?.[t.dishId] || 0)
      for (const e of succ.get(id)) {
        if (e.kind === 'fs' || e.kind === 'maxlag') lf = Math.min(lf, LS[e.to])
        else if (e.kind === 'stream') lf = Math.min(lf, LF[e.to] - (e.ffLag || 0))
      }
      if (lf !== INF && t.kind !== 'sink' && (!timedToServe(id) || servedNext.has(id))) lf -= slack
      LF[id] = lf
      let ls = lf === INF ? INF : lf - dur(id)
      for (const e of succ.get(id)) {
        if (e.kind === 'stream') ls = Math.min(ls, LS[e.to] - (e.lag || 0))
      }
      for (const q of seqSucc.get(id) || []) ls = Math.min(ls, LS[q.to] - q.lag)
      if (seqSucc.has(id) && Number.isFinite(ls)) lf = Math.min(lf, ls + dur(id))
      LF[id] = lf
      LS[id] = ls
    }
    // A passive task and its completion follow-up are one rigid piece: the follow-up happens when the timer fires, so
    // its latest start is the passive task's latest finish (appliance sequences make that earlier than its own
    // successors do)
    for (const [id, f] of followUps) {
      if (!Number.isFinite(LS[id]) || frozen[f]) continue
      const ls = LS[id] + dur(id)
      if (ls < LS[f]) { LS[f] = ls; LF[f] = Math.min(LF[f], ls + dur(f)) }
    }
    return { LF, LS }
  }
  const { LF, LS } = backward(opts.targetLead)
  // the latest starts against the real serve times: what the release times of the last steps are measured from
  // (`<dish>@food` in targetLead: where moving the work before them was not enough, the food is made earlier too)
  const foodLead = Object.fromEntries(graph.dishes.map((d) => [d.id, opts.targetLead?.[`${d.id}@food`] || 0]))
  const realLS = opts.targetLead && Object.values(opts.targetLead).some((x) => x > 0) ? backward(foodLead).LS : LS

  // Forward pass (resource-free), origin = 0
  const ES = {}
  const fwdDur = (id) => (frozen[id] ? Math.max(0, frozen[id].end - frozen[id].start) : dur(id))
  for (const id of order) {
    if (frozen[id]) { ES[id] = frozen[id].start; continue }
    // work cannot start before now (0); a serve is no work: the dish is served when its last steps are over, which in a
    // re-plan after the meal was before now
    let es = tasks[id].kind === 'sink' && pred.get(id).length ? -INF : 0
    for (const e of pred.get(id)) {
      if (e.kind === 'fs' || e.kind === 'maxlag') es = Math.max(es, ES[e.from] + fwdDur(e.from))
      else if (e.kind === 'stream') es = Math.max(es, ES[e.from] + (e.lag || 0))
    }
    ES[id] = es
  }

  // Release times from freshness. A hold is a maximum lag to the step that ends it (the next step, or the serve): the
  // step is released so that it ends `hold` before that step's latest start, and never after its own latest start (on
  // time comes first: a hold shorter than the work that follows cannot be kept, and is reported). A step that takes
  // food which is already on its way to the serve is never held back (see above). The steps timed to the serve, and
  // what they take (the ice for a drink stirred just before it), are released against the real serve time: an earlier
  // internal target moves the work before them, not the food.
  const windows = {}
  let shortfall = 0 // seconds the worst dish is late with unlimited people
  let minLS = INF
  for (const id of order) {
    const t = tasks[id]
    let r = -INF
    const L = timedToServe(id) || succ.get(id).some((e) => e.kind !== 'maxlag' && timedToServe(e.to)) ? realLS : LS
    if (!agedTasks.has(id) && Number.isFinite(L[id])) {
      // a task can ask to be released even later (`releaseLead`, e.g. taking things out of the fridge just in time)
      const ahead = Number.isFinite(t.releaseLead) ? t.releaseLead : INF
      const held = succ.get(id).filter((e) => e.kind === 'maxlag' && Number.isFinite(e.hold) && Number.isFinite(L[e.to]))
      if (held.length) r = Math.min(L[id], Math.min(...held.map((e) => L[e.to] - Math.min(e.hold, ahead))) - dur(id))
      else if (Number.isFinite(t.hold) || Number.isFinite(ahead)) r = L[id] - Math.min(t.hold ?? INF, ahead)
    }
    if (opts.notBefore && Number.isFinite(opts.notBefore[id])) r = Math.max(r, toRel(opts.notBefore[id], t0))
    const anchored = Number.isFinite(r)
    const w = { ES: ES[id], LF: LF[id], LS: LS[id], r, anchored, duration: dur(id), slack: Number.isFinite(LS[id]) ? LS[id] - ES[id] : INF }
    windows[id] = w
    // "even with unlimited people a dish cannot be ready in time": its earliest finish without any waiting is past its
    // serve window. (Not ES > LS of some step: latest starts carry the slack and the earlier internal targets, which a
    // plan may use up and still be on time.)
    if (t.kind === 'sink' && t.serveWindow) shortfall = Math.max(shortfall, ES[id] - toRel(t.serveWindow.latest, t0))
    if (t.kind !== 'sink' && Number.isFinite(LS[id])) minLS = Math.min(minLS, LS[id])
  }

  // One clock, several holds: a later step of the same food may keep shorter than what is left of the first hold (the
  // fondant keeps 10 min from the oven, 5 min once it is on its plate). Those steps follow at once, so it is the step
  // that starts the clock that waits: it is released so that each of them ends within its own hold of the serve.
  const need = {}
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i]
    if (!timedToServe(id) || frozen[id]) continue
    let n = need[id] ?? -INF
    for (const e of succ.get(id)) if (e.kind === 'maxlag' && tasks[e.to].kind === 'sink' && Number.isFinite(e.hold) && Number.isFinite(realLS[e.to])) n = Math.max(n, realLS[e.to] - e.hold - dur(id))
    if (!Number.isFinite(n)) continue
    if (!agedTasks.has(id)) { if (Number.isFinite(realLS[id])) { windows[id].r = Math.max(windows[id].r, Math.min(realLS[id], n)); windows[id].anchored = true } continue }
    // the food itself comes from the steps before that are on the clock already; a step that only starts one here
    // (chives for the garnish) is the head of the chain only when there is no other
    const before = pred.get(id).filter((e) => e.kind !== 'maxlag' && timedToServe(e.from))
    const food = before.some((e) => agedTasks.has(e.from)) ? before.filter((e) => agedTasks.has(e.from)) : before
    for (const e of food) need[e.from] = Math.max(need[e.from] ?? -INF, n - dur(e.from))
  }

  // ... and so is its release: a follow-up that may not start before r (its output has a hold) means the passive task
  // may not start before r − duration, else the follow-up's release is never honoured (it is pinned to the timer)
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i]
    const f = followUps.get(id)
    if (!f || frozen[id] || !Number.isFinite(windows[f].r)) continue
    const r = windows[f].r - windows[id].duration
    if (r > windows[id].r) { windows[id].r = r; windows[id].anchored = true }
  }

  // batches of one stage go in batch order (sheet 1 occupies the oven first): an earlier batch is never released after a
  // later one, whatever tuned the later one's release (the just-in-time tries move each take-out on its own)
  const byStage = new Map()
  for (const id of order) {
    const t = tasks[id]
    if (!t.batch || frozen[id]) continue
    const key = `${t.dishId}:${t.recipeTaskId || id}`
    if (!byStage.has(key)) byStage.set(key, [])
    byStage.get(key).push(id)
  }
  for (const ids of byStage.values()) {
    ids.sort((a, b) => tasks[a].batch.index - tasks[b].batch.index)
    for (let i = ids.length - 2; i >= 0; i--) {
      const w = windows[ids[i]], next = windows[ids[i + 1]]
      if (Number.isFinite(next.r) && w.r > next.r) w.r = next.r
    }
  }

  return { windows, criticalPathInfeasible: shortfall > 1e-9, criticalShortfall: shortfall, suggestedStart: minLS === INF ? 0 : minLS }
}

/** Tighten a consumer's latest start once its producer is placed (spec §5.5 step 2). */
export function tightenForHold(window, producerEnd, hold) {
  if (!Number.isFinite(hold)) return window
  const ls = Math.min(window.LS, producerEnd + hold)
  if (ls === window.LS) return window
  return { ...window, LS: ls, LF: ls + window.duration }
}
