// Planner entry: Phases C–H (spec §5). plan(graph, session, options) → Plan (README §6).

import { mergePolicy, normaliseParticipant } from './policy.js'
import { computeWindows, takesAgeingFood } from './windows.js'
import { dispatch } from './dispatch.js'
import { laneReports, fairnessIndex, shoppingList } from './report.js'
import { checkPlan } from './check.js'
import { objectiveOf, objective } from './objective.js'
import { detectChains, balanceChain, applyChainHints, sinkRate } from './pipeline.js'
import { improve, initialState } from './search.js'
import { repair, lateness as latenessOf, SPREAD_TOLERANCE, wholeMinutes } from './repair.js'
import { withFreshChoice, freshVariants, fixFreshChoices } from '../graph/fresh.js'

export { mergePolicy, normaliseParticipant, computeWindows, dispatch, checkPlan, shoppingList, objective, objectiveOf, detectChains, balanceChain, applyChainHints, sinkRate, improve, repair }

const INF = Number.POSITIVE_INFINITY
/** A hold is reported as not kept from this many seconds over it. */
const HOLD_TOLERANCE = 60

/** Normalise a Session (README §4): policy defaults, participant defaults, origin. */
export function normaliseSession(session) {
  const policy = mergePolicy(session.policy)
  const participants = (session.participants || []).map(normaliseParticipant)
  const inventory = session.inventory || { tools: [], appliances: [], stations: [], holding: [], cleaning: {} }
  return { ...session, policy, participants, inventory }
}

function slackSeconds(graph, policy) {
  const total = Object.values(graph.tasks).reduce((s, t) => s + (t.active || 0), 0)
  return Math.max(policy.slackBufferMinSeconds, policy.slackBufferFraction * total / Math.max(1, Object.keys(graph.tasks).length))
}

/**
 * @param {object} graph Graph from buildGraph
 * @param {object} session Session
 * @param {object} options { previousPlan, frozen, now, mode, status, budgetMs, maxIterations, preferAssignments }
 *   budgetMs: Phase F wall-clock budget (default policy.searchBudgetMs offline / replanBudgetMs online; 0 skips the search)
 *   maxIterations: Phase F move cap (default policy.searchIterations / replanIterations)
 *   frozen: { done: [{ taskId, participantId, start, end }], running: [{ taskId, participantId, start, remainingActive }],
 *     appointments?: [{ uuid, participantId, start, end }] }
 *     (epoch ms; `end` of a done task = after its passive phase; remainingActive in seconds; `appointments` are due
 *     take-outs of done tasks that stay in the plan outside the planner: their holder's time is blocked)
 *   preferAssignments: { [uuid|taskId]: participantId } the previous plan had within the stability horizon
 *   searchState: the search state of the plan this one replaces (its `report.search.state`): where the search starts
 */
export function plan(graph, session, options = {}) {
  // servings served fresh (spec §3.8): when a dish may finish its other batches after the serve, plan both ways of
  // timing its fresh batches (the last ones before the serve, or the first ones with the rest after it) and keep the
  // better plan by the objective (spec §4.2); a re-plan keeps the choice the plan was made with (`freshChoice`)
  const given = options.freshChoice && Object.keys(options.freshChoice).length ? [options.freshChoice] : null
  const variants = given ? given.filter(() => graph.dishes.some((d) => d.fresh && !d.fresh.fixed)) : freshVariants(graph)
  if (!variants.length) return planOne(graph, session, options)
  let best = null
  for (const choices of variants) {
    const g = fixFreshChoices(withFreshChoice(graph, choices))
    const p = planOne(g, session, options)
    p.report.freshChoice = { ...choices }
    if (!best || p.report.objective.total < best.report.objective.total - 1e-9) best = p
  }
  return best
}

function planOne(graph, session, options = {}) {
  const t0wall = Date.now()
  const s = normaliseSession(session)
  const policy = s.policy
  const mode = options.mode || (s.startTime && options.frozen ? 'online' : 'offline')

  // origin: online = now; offline = startTime, else derived from the windows
  let t0 = options.now ?? s.now ?? s.startTime ?? null
  const derivedStart = t0 === null
  const slack = slackSeconds(graph, policy)
  let win
  const windowOpts = { targetLead: options._targetLead, notBefore: options._notBefore }
  if (t0 === null) {
    const earliestServe = Math.min(...graph.dishes.map((d) => d.serveTime))
    const probe = earliestServe - 6 * 3600 * 1000
    win = computeWindows(graph, probe, { slackBuffer: slack, ...windowOpts })
    const suggested = probe + (win.suggestedStart - slack) * 1000
    t0 = Math.floor(suggested / 1000) * 1000
  }
  const frozen = options.frozen ? relFrozen(options.frozen, t0) : undefined
  win = computeWindows(graph, t0, { slackBuffer: slack, frozen: frozen ? frozenWindows(frozen, graph) : undefined, ...windowOpts })
  s.t0 = t0

  // availability relative seconds
  for (const p of s.participants) {
    p.availabilityRel = p.availability ? p.availability.map(([a, b]) => [a === null ? -INF : (a - t0) / 1000, b === null ? INF : (b - t0) / 1000]) : null
  }

  // ---- Phase E: first forward dispatch -------------------------------------------------------------------
  const dispatchOpts0 = { frozen, now: 0, preferAssignments: options.preferAssignments }
  const evaluate = (res, g = graph, extra = {}) => objectiveOf(res, g, s, policy, { previousPlan: options.previousPlan, now: 0, ...extra })
  let d = dispatch(graph, s, win.windows, dispatchOpts0)
  let obj = evaluate(d)
  let dispatchOpts = dispatchOpts0
  let planGraph = graph

  // ---- Phase D: pipeline construction → hints for a second dispatch (kept when the objective improves) ------
  const cooks = s.participants.filter((p) => p.role !== 'spectator')
  const participantIds = cooks.map((p) => p.id).sort((a, b) => (d.loads[a] || 0) - (d.loads[b] || 0) || (a < b ? -1 : a > b ? 1 : 0))
  const balances = []
  let useHints = false
  if (cooks.length) {
    for (const chain of detectChains(graph)) {
      const started = chain.firstIds.map((id) => d.runtime.get(id)).filter((r) => r && r.start !== null && r.start !== undefined)
      const start = started.length ? Math.min(...started.map((r) => r.start)) : undefined
      balances.push(balanceChain(chain, cooks.length, graph, s, policy, { windows: win.windows, start }))
    }
    if (balances.length) {
      const hints = applyChainHints(graph, balances, participantIds)
      const optsD = { ...dispatchOpts0, preferAssignments: { ...(options.preferAssignments || {}), ...hints.preferAssignments }, chunkPlan: hints.chunkPlan }
      const dD = dispatch(graph, s, win.windows, optsD)
      const objD = evaluate(dD)
      if (objD.total < obj.total - 1e-9) { d = dD; obj = objD; dispatchOpts = optsD; useHints = true }
    }
  }

  // ---- Phase F: bounded improvement search (budgetMs 0 skips it) --------------------------------------------
  // The plan body stays deterministic for a seed: `report.search` carries the iteration count (deterministic when
  // the iteration cap is reached before the wall-clock budget); the elapsed time is part of report.planningMs.
  const budgetMs = options.budgetMs ?? (mode === 'online' ? policy.replanBudgetMs : policy.searchBudgetMs) ?? 0
  const maxIterations = options.maxIterations ?? (mode === 'online' ? policy.replanIterations : policy.searchIterations) ?? Infinity
  let search = { iterations: 0, improved: false, budgetMs, ms: 0 }
  let searchState = null
  if (budgetMs > 0 && maxIterations > 0 && cooks.length) {
    // a re-plan starts from what the search found for the plan it replaces (`searchState`), not from scratch: the
    // order the cooks are following is the first candidate, and the search only has to mend what the event changed
    const r = improve(graph, s, win.windows, { dispatchOpts: dispatchOpts0, balances, participantIds, state: options.searchState || initialState(useHints) }, policy, { budgetMs, maxIterations, seed: policy.seed, previousPlan: options.previousPlan, now: 0 })
    search = { iterations: r.iterations, improved: r.objective.total < obj.total - 1e-9, budgetMs }
    if (search.improved) { d = r.result; obj = r.objective; dispatchOpts = r.opts; searchState = r.state }
  }

  // ---- Phase G: repair ladder, only when a dish is still late or the critical path does not fit -------------
  const repairs = []
  if (cooks.length && (latenessOf(d, graph, t0) > 0 || win.criticalPathInfeasible)) {
    const rep = repair({ graph, session: s, windows: win.windows, dispatchOpts, result: d, policy, slack, frozenWindows: frozen ? frozenWindows(frozen, graph) : undefined, balances, participantIds, windowOpts, criticalPathInfeasible: win.criticalPathInfeasible, criticalShortfall: win.criticalShortfall })
    d = rep.result
    planGraph = rep.graph || graph
    repairs.push(...rep.diagnostics)
    obj = evaluate(d, planGraph)
  }

  const diagnostics = [...(graph.diagnostics || []), ...d.diagnostics, ...repairs]
  if (win.criticalPathInfeasible) {
    diagnostics.push({ code: 'CRITICAL_PATH', message: 'Even with unlimited people the dishes cannot all finish on time from this start. Start earlier or move a serve time.' })
  }

  // lanes
  const ms = (sec) => t0 + Math.round(sec * 1000)
  const lanes = s.participants.filter((p) => p.role !== 'spectator').map((p) => ({ participantId: p.id, items: [], report: null }))
  const laneById = new Map(lanes.map((l) => [l.participantId, l]))
  const itemsMs = d.items.map((it) => ({
    ...it,
    start: ms(it.start), end: ms(it.end),
    passiveUntil: it.passiveUntil !== null && it.passiveUntil !== undefined ? ms(it.passiveUntil) : null,
    window: it.window ? { earliest: ms(it.window.earliest), latest: ms(it.window.latest) } : null,
    timer: it.timer ? { ...it.timer, firesAt: ms(it.timer.firesAt) } : null,
    ...(it.after ? { after: { ...it.after, until: ms(it.after.until) } } : {}),
    ...(it.notBefore !== undefined ? { notBefore: ms(it.notBefore) } : {}),
    inputsFrom: it.inputsFrom.map((x) => ({ ...x, byTime: ms(x.byTime) })),
    outputsTo: it.outputsTo.map((x) => ({ ...x, byTime: ms(x.byTime) })),
  }))
  // timers for passive work items whose appointment follow-up exists
  for (const it of itemsMs) {
    if (it.kind === 'work' && it.passiveUntil) {
      const r = d.runtime.get(it.taskId)
      if (r && r.appointment) {
        it.timer = { title: it.title, durationSeconds: r.task.passive, firesAt: ms(r.end), holder: r.appointment.holder, appointmentUuid: r.appointment.uuid }
      }
    }
  }
  for (const it of itemsMs) {
    const lane = laneById.get(it.participantId)
    if (lane) lane.items.push(it)
  }
  for (const lane of lanes) lane.items.sort((a, b) => a.start - b.start || (a.kind === 'blocked' ? -1 : 1))

  const reports = laneReports(d.items, d.participants, d.loads, d.expected, policy)
  for (const lane of lanes) lane.report = reports[lane.participantId] || { load: 0, expectedLoad: 0, switches: 0, longestLopsidedIdle: 0, timersHeld: 0 }

  // dishes
  const dishes = graph.dishes.map((gd) => {
    const dd = d.dishes.find((x) => x.dishId === gd.id) || {}
    const plannedServe = dd.plannedServeRel !== null && dd.plannedServeRel !== undefined ? ms(dd.plannedServeRel) : null
    const late = plannedServe !== null ? Math.max(0, (plannedServe - (gd.serveTime + (gd.lateTolerance || 0))) / 1000) : null
    const hold = Number.isFinite(gd.hold) ? gd.hold : null
    if (plannedServe !== null && late > 0) diagnostics.push({ code: 'LATE', message: `${gd.title} is planned ${wholeMinutes(late)} min after its serve window.`, dish: gd.id, delta: late })
    if (hold !== null && dd.spread - hold >= SPREAD_TOLERANCE) diagnostics.push({ code: 'SPREAD', message: `${gd.title}: portions finish ${Math.round(dd.spread / 60)} min apart, more than the ${Math.round(hold / 60)} min hold.`, dish: gd.id, delta: dd.spread - hold })
    // `behind`: how long after the serve time itself the dish is ready (the planner aims at 0); `late` counts only what
    // is past the late tolerance and is what gets reported
    const behind = plannedServe !== null ? Math.max(0, Math.round((plannedServe - gd.serveTime) / 1000)) : null
    const out = { dishId: gd.id, title: gd.title, serveTarget: gd.serveTime, plannedServe, spread: Math.round(dd.spread || 0), holdUsed: hold, late: late === null ? null : Math.round(late), behind }
    // servings served fresh (spec §3.8): which batches are timed to the serve, and which steps must be ready by it
    if (gd.fresh) {
      out.fresh = { servings: gd.fresh.servings, choice: gd.fresh.choice, tasks: gd.fresh.freshTasks || [], afterServing: gd.fresh.afterServing }
      out.readyBy = [...new Set(graph.edges.filter((e) => e.to === gd.sinkId && e.kind === 'fs').map((e) => e.from))]
    }
    return out
  })
  if (!d.done && !diagnostics.some((x) => x.code === 'NO_PARTICIPANTS')) diagnostics.push({ code: 'INCOMPLETE', message: 'Some tasks could not be scheduled.' })

  const allEnds = itemsMs.map((it) => it.passiveUntil || it.end)
  const endTime = allEnds.length ? Math.max(...allEnds) : t0
  const result = {
    mode, status: options.status || (mode === 'online' ? 'running' : 'draft'),
    seed: policy.seed, computedAt: Date.now(), now: options.now ?? s.now ?? t0, startTime: t0, endTime,
    diagnostics, diff: null, lanes, dishes,
    report: {
      toolShortages: toolShortages(lanes, s.inventory),
      // the internal targets this plan was made with (spec §5.7): a re-plan during cooking starts from them, so the
      // dishes that needed an earlier target keep it rather than slipping back to their plain latest starts
      targets: { lead: { ...(options._targetLead || {}) }, notBefore: { ...(options._notBefore || {}) } },
      fairness: fairnessIndex(d.loads, d.expected),
      loads: Object.fromEntries(Object.keys(d.expected).map((id) => [id, { load: Math.round(d.loads[id] || 0), expected: Math.round(d.expected[id] || 0) }])),
      switches: Object.values(reports).reduce((a, r) => a + r.switches, 0),
      interruptsRisk: diagnostics.filter((x) => x.code === 'NO_APPOINTMENT_HOLDER').length,
      makespan: Math.round((endTime - t0) / 1000),
      planningMs: Date.now() - t0wall,
      objective: { total: obj.total, terms: obj.terms, weighted: obj.weighted },
      search: { ...search, hintsApplied: useHints, ...(searchState ? { state: searchState } : {}) },
      chains: balances.map((b) => ({ chainId: b.chainId, dishId: b.dishId, stream: b.stream, units: b.units, organisation: b.organisation, groups: b.groups, replicas: b.replicas, workforce: b.workforce, cycle: b.cycle, sink: { binding: b.sink.binding, rate: Number.isFinite(b.sink.rate) ? b.sink.rate : null, bufferUnits: Number.isFinite(b.sink.bufferUnits) ? b.sink.bufferUnits : null, bindsChain: b.sink.bindsChain }, perBurst: b.perBurst.map((x) => ({ units: x.units, workforce: x.workforce, organisation: x.organisation, slack: Math.round(x.slack) })) })),
    },
    shoppingList: shoppingList(s),
  }
  // every hold the plan does not keep is said (decision B): what waits, how long, how long it keeps. For a hold that
  // runs to the serve also why, and what would help: the steps after it take longer than it keeps (nothing would), the
  // dish is ready early because the cooks are needed elsewhere later, or its last steps wait for a free cook.
  const overHolds = freshness(result, planGraph).filter((x) => x.gap - x.hold >= HOLD_TOLERANCE)
  const shortest = overHolds.length ? computeWindows(planGraph, t0, { slackBuffer: 0 }).windows : {}
  const flows = (a, b, seen = new Set()) => planGraph.edges.some((e) => e.from === a && e.kind !== 'maxlag' && !seen.has(e.to) && (e.to === b || (seen.add(e.to), flows(e.to, b, seen))))
  for (const x of overHolds) {
    const from = planGraph.tasks[x.from], to = planGraph.tasks[x.to]
    const base = { code: 'HOLD', task: x.from, to: x.to, dish: from?.dishId ?? to?.dishId ?? null, delta: Math.round(x.gap - x.hold) }
    const what = `'${from?.title ?? x.from}' is over ${wholeMinutes(x.gap)} min before`
    if (to?.kind !== 'sink') { diagnostics.push({ ...base, message: `${what} '${to?.title ?? x.to}' starts; it keeps ${wholeMinutes(x.hold)} min.` }); continue }
    // one clock, said once, for the state of the food that keeps shortest (seared, not patted dry); of two that keep
    // the same, the earlier step
    if (overHolds.some((y) => y !== x && y.to === x.to && (y.hold < x.hold ? flows(x.from, y.from) || flows(y.from, x.from) : y.hold === x.hold && flows(y.from, x.from)))) continue
    const dish = dishes.find((d) => d.dishId === to.dishId)
    const least = Number.isFinite(shortest[x.to]?.LS) && Number.isFinite(shortest[x.from]?.LF) ? shortest[x.to].LS - shortest[x.from].LF : 0
    const early = dish && dish.plannedServe !== null ? (dish.plannedServe - Math.max(...itemsMs.filter((it) => it.dishId === to.dishId).map((it) => it.passiveUntil || it.end))) / 1000 : 0
    const reason = least - x.hold >= HOLD_TOLERANCE ? 'steps' : early >= HOLD_TOLERANCE && early >= x.gap - x.hold - HOLD_TOLERANCE ? 'early' : 'cooks'
    const why = reason === 'steps' ? `what follows before the serve takes ${wholeMinutes(least)} min, so it cannot be served fresher`
      : reason === 'early' ? `the dish is ready ${wholeMinutes(early)} min early because the cooks are needed elsewhere before the serve. Serving it ${wholeMinutes(early)} min earlier, or one more cook, would keep it fresh`
        : 'its last steps wait for a free cook. One more cook would help'
    diagnostics.push({ ...base, reason, message: `${dish?.title ?? to.dishId}: ${what} it is served and keeps ${wholeMinutes(x.hold)} min; ${why}.` })
  }
  const violations = diagnostics.some((x) => x.code === 'NO_PARTICIPANTS') ? [] : checkPlan(result, planGraph, { minPassive: policy.minAppointmentPassiveSeconds })
  if (violations.length) {
    result.diagnostics.push({ code: 'INVARIANT', message: violations.slice(0, 5).join('; '), count: violations.length })
    const o = evaluate(d, planGraph, { extraViolations: violations.length })
    result.report.objective = { total: o.total, terms: o.terms, weighted: o.weighted }
  }
  result.report.planningMs = Date.now() - t0wall
  // On time comes first (spec §1.1). Latest starts come from a resource-free backward pass, and the release times of
  // fresh intermediates (r = LS − hold: raised dough, warm milk, sprinkled buns) follow from them, so with few people a
  // dish's whole tail is anchored too late and starting the session earlier alone cannot pull it forward. The retry
  // therefore plans each late dish against an earlier internal target (`targetLead`: its latest starts and release
  // times move together, the freshness holds between steps stay as they are) and, when nobody fixed the start, starts
  // the session earlier by as much. A candidate wins on lateness, then on how long food waits past its holds, then on
  // the later start; when no candidate is on time, the plan says why (spec §5.7 rung 6). Then, late or not, fresh
  // producers whose output waits past its hold in the chosen plan are released just in time for their real use.
  // During cooking (a frozen prefix) the start is fixed, so only the internal targets move: work that is at risk
  // moves earlier.
  if (!options._startRetry) {
    // aim at the serve time, not at the end of the tolerance: a dish ready within a minute of it is on target
    const ON_TARGET = 60
    const behindOf = (x) => Math.max(x.late || 0, (x.behind ?? 0) > ON_TARGET ? x.behind : 0)
    const worst = (p) => Math.max(0, ...p.dishes.map(behindOf))
    const wasLate = worst(result) > 0
    // A re-plan during cooking runs on every event, so it only tries to catch up (fewer tries, no freshness tuning);
    // the just-in-time releases it inherits through `_notBefore` stay in force.
    const online = !!options.frozen
    if (wasLate || (!online && staleness(result, graph) > 0)) {
      const lateOf = (p) => Math.max(0, ...p.dishes.map((x) => x.late || 0))
      const score = (p) => [lateOf(p), worst(p), p.dishes.reduce((a, x) => a + behindOf(x), 0), staleness(p, graph), -p.startTime]
      const better = (a, b) => { const x = score(a), y = score(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false }
      let best = result
      let bestArgs = { sess: session, lead: { ...(options._targetLead || {}) }, notBefore: options._notBefore }
      let last = result
      const lead = { ...(options._targetLead || {}) }
      let shift = 0
      for (let i = 0; i < (online ? 3 : 6) && wasLate && worst(best) > 0; i++) {
        // step by the lateness that is left: lateness does not fall steadily (the dispatch is greedy), so a try that
        // did not help steps on from the last try rather than starting over
        // (an earlier target moves the work before the last steps of a dish; those stay timed to the real serve, so
        // the food is not made early with it. Where the dish is behind all the same, the food itself is made earlier,
        // by just as much: on time comes first, and the plan then says how old the food is at the serve.)
        for (const x of last.dishes) {
          if (!(behindOf(x) > 0)) continue
          if (lead[x.dishId]) lead[`${x.dishId}@food`] = (lead[`${x.dishId}@food`] || 0) + Math.ceil(behindOf(x))
          lead[x.dishId] = (lead[x.dishId] || 0) + Math.ceil(behindOf(x) / 60) * 60 + 60
        }
        if (!Object.keys(lead).length) break
        shift = Math.max(shift + (worst(last) > 0 ? 0 : 300), ...Object.values(lead))
        const sess = derivedStart ? { ...session, startTime: t0 - shift * 1000 } : session
        // during cooking the tries skip the search; the chosen targets are searched once below
        last = plan(graph, sess, { ...options, ...(online ? { budgetMs: 0, maxIterations: 0 } : {}), _startRetry: true, _targetLead: { ...lead } })
        if (worst(last) === 0 && staleness(last, graph) > staleness(best, graph) + 60) {
          // on time only by leaving food waiting: aim a little later again for the dishes that are on time
          for (const x of last.dishes) if (lead[x.dishId]) lead[x.dishId] = Math.max(0, lead[x.dishId] - 120)
        }
        if (better(last, best)) { best = last; bestArgs = { sess, lead: { ...lead } } }
      }
      // where the work before was what made a dish late, its food need not be earlier after all; where both tries
      // together overshot, it need not be as early (ready early is food waiting)
      const foodKeys = Object.keys(bestArgs.lead).filter((k) => k.endsWith('@food') && bestArgs.lead[k] > 0)
      if (best !== result && foodKeys.length) {
        const earlyOf = (p, dishId) => {
          const ends = p.lanes.flatMap((l) => l.items).filter((it) => it.dishId === dishId && it.kind !== 'blocked' && it.kind !== 'idle').map((it) => it.passiveUntil || it.end)
          return ends.length ? Math.floor((p.dishes.find((x) => x.dishId === dishId).serveTarget - Math.max(...ends)) / 1000) : 0
        }
        const without = Object.fromEntries(Object.entries(bestArgs.lead).filter(([k]) => !k.endsWith('@food')))
        const trimmed = { ...bestArgs.lead }
        for (const k of foodKeys) trimmed[k] = Math.max(0, trimmed[k] - Math.max(0, earlyOf(best, k.slice(0, -5))))
        for (const tryLead of [without, trimmed]) {
          if (foodKeys.every((k) => (tryLead[k] || 0) === bestArgs.lead[k])) continue
          const tried = plan(graph, bestArgs.sess, { ...options, ...(online ? { budgetMs: 0, maxIterations: 0 } : {}), _startRetry: true, _targetLead: tryLead })
          if (better(tried, best)) { best = tried; bestArgs = { ...bestArgs, lead: tryLead }; break }
        }
      }
      // then let fresh producers (a preheated oven, warm milk) go just in time for their real use in that plan: all
      // at once, else one at a time (moving one can make another's move pointless), kept only when nothing gets later
      for (let i = 0; i < (online ? 0 : 3); i++) {
        const all = justInTimeReleases(best, graph, bestArgs.notBefore, 1)
        if (!all) break
        const half = justInTimeReleases(best, graph, bestArgs.notBefore, 0.5) || {}
        const moved = Object.keys(all).filter((id) => all[id] !== bestArgs.notBefore?.[id]).sort().slice(0, 3)
        const one = (from, id) => (from[id] !== undefined ? [{ ...bestArgs.notBefore, [id]: from[id] }] : [])
        const tries = [all, ...(moved.length > 1 ? moved.flatMap((id) => one(all, id)) : []), ...moved.flatMap((id) => one(half, id))]
        let won = null
        for (const notBefore of tries) {
          const tight = plan(graph, bestArgs.sess, { ...options, _startRetry: true, _targetLead: bestArgs.lead, _notBefore: notBefore })
          if (better(tight, best)) { won = { tight, notBefore }; break }
        }
        if (!won) break
        best = won.tight
        bestArgs = { ...bestArgs, notBefore: won.notBefore }
      }
      if (online && best !== result) {
        const searched = plan(graph, bestArgs.sess, { ...options, _startRetry: true, _targetLead: bestArgs.lead, _notBefore: bestArgs.notBefore })
        if (!better(best, searched)) best = searched
      }
      if (best !== result) {
        if (wasLate && derivedStart) best.diagnostics = best.diagnostics.filter((x) => x.code !== 'REPAIR_START')
        best.status = result.status
      }
      if (!wasLate) return timePreheats(best, bestArgs)
      const left = lateOf(best)
      const cooks = s.participants.filter((p) => p.role !== 'spectator').length
      const hhmm = (ms) => new Date(ms).toISOString().slice(11, 16)
      // (when every dish is on time there is nothing to say: the plan simply shows its start)
      if (derivedStart && best.startTime < t0 && left > 0) {
        best.diagnostics.push({ code: 'START_EARLIER', message: `Start at ${hhmm(best.startTime)} UTC, ${Math.round((t0 - best.startTime) / 60000)} min earlier than the minimum, so lateness is reduced.`, delta: Math.round((t0 - best.startTime) / 1000) })
      }
      if (left > 0 && derivedStart) {
        // the real reason: starting earlier is free here, so what is left is the people. The steps that must follow
        // each other closely (fresh holds, oven rounds, timers) do not fit before the serve time with this many hands.
        // (With a fixed start, repair's REPAIR_START already proposes an earlier start or another participant.)
        best.diagnostics.push({ code: 'NEEDS_HELPER', message: `${cooks === 1 ? 'One cook cannot' : `${cooks} cooks cannot`} get every dish ready on time, however early they start: the steps that must follow each other closely do not fit. Add a helper, or serve ${Math.ceil(left / 60)} min later.`, delta: left, participants: cooks })
      }
      return timePreheats(best, bestArgs)
    }
    return timePreheats(result, { sess: session, lead: options._targetLead, notBefore: options._notBefore })
  }
  return result

  /**
   * Preheat timing (spec §5.5): the forward dispatch starts a preheat as soon as its release (LS − hold) allows and
   * someone is free, so the oven can wait long for the first sheet. Move each preheat so the appliance is hot
   * `preheatMarginSeconds` before its first use in this plan; where every cook is busy at that moment, try starting it
   * just before the task that keeps them busy instead. A try is kept when nothing gets later or staler and the oven
   * waits less. During cooking this runs on every re-plan, so a preheat that has not started yet follows slipping
   * prep; once started it is frozen and the oven just stays hot.
   */
  function timePreheats(chosen, args) {
    const margin = policy.preheatMarginSeconds ?? 120
    const online = !!options.frozen
    const lateOf = (p) => Math.max(0, ...p.dishes.map((x) => x.late || 0))
    const behindOf = (p) => p.dishes.reduce((a, x) => a + (x.behind || 0), 0)
    // a hot oven waiting is waste like food waiting past its hold: the two count together after lateness
    const score = (p) => [lateOf(p), behindOf(p), staleness(p, graph) + ovenWait(p, graph, margin).over]
    const better = (a, b) => { const x = score(a), y = score(b); for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 1e-6) return x[i] < y[i]; return false }
    let best = chosen
    let notBefore = { ...(args.notBefore || {}) }
    for (let round = 0; round < (online ? 1 : 2); round++) {
      const waits = ovenWait(best, graph, margin).list.filter((w) => w.over > 30 && !w.frozen)
      if (!waits.length) break
      let improved = false
      for (const w of waits) {
        const target = w.start + w.over * 1000
        // cooks busy at the target with work that outlasts the heating: start before that work instead
        const before = best.lanes.flatMap((l) => l.items).filter((it) => (it.kind === 'work' || it.kind === 'resume') && it.taskId !== w.taskId && it.start < target && it.end > target && it.start > w.start).map((it) => it.start - 1000)
        const tries = [...new Set([target, ...before.sort((a, b) => b - a).slice(0, online ? 1 : 3)])].filter((x) => x > w.start)
        for (const at of tries) {
          const nb = { ...notBefore, [w.taskId]: Math.floor(at / 1000) * 1000 }
          const tried = plan(graph, args.sess, { ...options, ...(online ? { budgetMs: 0, maxIterations: 0 } : {}), _startRetry: true, _targetLead: args.lead, _notBefore: nb })
          if (better(tried, best)) { best = tried; notBefore = nb; improved = true; break }
        }
      }
      if (!improved) break
    }
    if (best !== chosen) {
      best.status = chosen.status
      best.diagnostics = [...best.diagnostics.filter((x) => x.code !== 'START_EARLIER' && x.code !== 'NEEDS_HELPER'), ...chosen.diagnostics.filter((x) => x.code === 'START_EARLIER' || x.code === 'NEEDS_HELPER')]
    }
    return best
  }
}

/**
 * How long each preheated appliance waits hot before its first use in an emitted plan, past `margin` seconds:
 * { list: [{ taskId, start, hotAt, firstUse, over, frozen }], over: total seconds past the margin }.
 */
export function ovenWait(planResult, graph, margin = 0) {
  const items = planResult.lanes.flatMap((l) => l.items)
  const list = []
  for (const t of Object.values(graph.tasks)) {
    if (t.operation !== 'preheat-oven') continue
    const it = items.find((x) => x.taskId === t.id && x.kind === 'work')
    if (!it || !it.passiveUntil) continue
    const users = new Set(graph.edges.filter((e) => e.from === t.id && e.kind === 'fs').map((e) => e.to))
    const starts = items.filter((x) => users.has(x.taskId) && (x.kind === 'work' || x.kind === 'appointment')).map((x) => x.actualStart || x.start)
    if (!starts.length) continue
    const firstUse = Math.min(...starts)
    const wait = (firstUse - it.passiveUntil) / 1000
    list.push({ taskId: t.id, start: it.start, hotAt: it.passiveUntil, firstUse, wait, over: Math.max(0, wait - margin), frozen: it.status === 'started' || it.status === 'done' })
  }
  return { list, over: list.reduce((a, x) => a + x.over, 0) }
}

/**
 * How long food waits past its freshness holds in an emitted plan, in seconds summed over the maxlag edges (spec §3.9):
 * a producer's output used later than `hold` after it was ready, the dish's last steps measured to its planned serve.
 */
export function staleness(planResult, graph) {
  return Math.round(freshness(planResult, graph).reduce((a, x) => a + Math.max(0, x.gap - x.hold), 0))
}

/** Every maxlag edge of the plan with the producer's ready time and the gap (seconds) until its consumer starts. */
function freshness(planResult, graph) {
  const span = new Map()
  for (const lane of planResult.lanes) for (const it of lane.items) {
    if (!(it.kind === 'work' || it.kind === 'resume' || (it.kind === 'appointment' && !String(it.uuid).endsWith('@done')))) continue
    const end = it.passiveUntil || it.end
    const cur = span.get(it.taskId)
    if (!cur) span.set(it.taskId, { start: it.start, end })
    else { cur.start = Math.min(cur.start, it.start); cur.end = Math.max(cur.end, end) }
  }
  for (const d of planResult.dishes) {
    const gd = graph.dishes.find((x) => x.id === d.dishId)
    if (gd && d.plannedServe !== null) span.set(gd.sinkId, { start: d.plannedServe, end: d.plannedServe })
  }
  const out = []
  for (const e of graph.edges) {
    if (e.kind !== 'maxlag' || !Number.isFinite(e.hold)) continue
    const a = span.get(e.from), b = span.get(e.to)
    if (a && b) out.push({ from: e.from, to: e.to, hold: e.hold, start: a.start, gap: (b.start - a.end) / 1000 })
  }
  return out
}

/**
 * Release times (epoch ms) that would make fresh producers finish just in time for their actual use in this plan: a
 * producer whose output waits past its hold starts that much later (or `part` of that), never past its first consumer.
 */
function justInTimeReleases(planResult, graph, prev = {}, part = 1) {
  const by = new Map()
  const aged = takesAgeingFood(graph) // never held back: waiting only makes their food older
  for (const x of freshness(planResult, graph)) {
    if (aged.has(x.from)) continue
    const cur = by.get(x.from) ?? { start: x.start, over: 0, minGap: Infinity }
    cur.over = Math.max(cur.over, x.gap - x.hold)
    cur.minGap = Math.min(cur.minGap, x.gap)
    by.set(x.from, cur)
  }
  const out = { ...prev }
  let any = false
  for (const [id, { start, over, minGap }] of by) {
    const d = Math.floor(Math.min(over * part, minGap - 60) / 60) * 60
    if (d >= 60 && graph.tasks[id]?.kind !== 'sink') { out[id] = start + d * 1000; any = true }
  }
  return any ? out : null
}

/**
 * Tools that people wait for in this plan (spec §6.3.1), most waiting first: what a participant can unblock by finding
 * another unit. `waits` counts the waits, `minutes` their total length, `count` the units the inventory has now.
 */
function toolShortages(lanes, inventory) {
  const by = new Map()
  for (const lane of lanes) {
    for (const it of lane.items) {
      if (it.kind !== 'blocked' || it.waitedFor?.resource !== 'tool') continue
      const cur = by.get(it.waitedFor.type) ?? { type: it.waitedFor.type, waits: 0, seconds: 0, items: [] }
      cur.waits += 1
      cur.seconds += (it.end - it.start) / 1000
      cur.items.push(it.uuid)
      by.set(it.waitedFor.type, cur)
    }
  }
  const count = (type) => inventory?.tools?.find((t) => t.type === type)?.count ?? null
  return [...by.values()].sort((a, b) => b.seconds - a.seconds || a.type.localeCompare(b.type)).map((x) => ({ type: x.type, waits: x.waits, minutes: Math.round(x.seconds / 6) / 10, count: count(x.type), items: x.items }))
}

/** Frozen tasks as { [taskId]: { start, end } } (relative seconds) for computeWindows' forward pass. */
function frozenWindows(frozen, graph) {
  const out = {}
  for (const d of frozen.done) if (graph.tasks[d.taskId]) out[d.taskId] = { start: d.start, end: d.end }
  for (const d of frozen.running) {
    const t = graph.tasks[d.taskId]
    if (t) out[d.taskId] = { start: d.start, end: Math.max(0, d.remainingActive || 0) + (t.passive || 0) }
  }
  return out
}

function relFrozen(frozen, t0) {
  const rel = (x) => (x - t0) / 1000
  return {
    done: (frozen.done || []).map((d) => ({ ...d, start: rel(d.start), end: rel(d.end) })),
    running: (frozen.running || []).map((d) => ({ ...d, start: rel(d.start), remainingActive: d.remainingActive, ...(d.chunks ? { chunks: d.chunks.map((c) => ({ ...c, start: rel(c.start), activeEnd: rel(c.activeEnd) })) } : {}) })),
    appointments: (frozen.appointments || []).map((a) => ({ ...a, start: rel(a.start), end: rel(a.end) })),
  }
}
