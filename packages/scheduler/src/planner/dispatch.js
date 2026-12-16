// Phase E (spec §5.5): time-stepped forward dispatch with participants, tool instances and cleaning, appliances
// with modes, stations and holding slots, appointments for critical/timed completions, carrier-bound buffers
// (blocking shows up as waiting for a bound instance), chunking of divisible work, switching and fairness costs,
// end-of-session cleaning fillers.
//
// Internal clock: seconds relative to the plan origin. The caller converts to epoch ms.

import { ToolPool, AppliancePool, StationPool } from './resources.js'
import { switchSeconds, assignmentCost } from './cost.js'
import { tightenForHold, APPOINTMENT_MAX_ACTIVE } from './windows.js'

const INF = Number.POSITIVE_INFINITY
// Gathering (taking ingredients out) and measuring are separate activities: one person can gather while another measures.
function isMeasuringTask(task) { return !!task && task.operation === 'measure' }
function isGatheringTask(task) { return !!task && task.operation === 'gather' }
function isSettingUpTask(task) { return !!task && task.operation === 'set-up' }
const URGENCY_RANK = { critical: 0, timed: 1, relaxed: 2 }

function byId(a, b) { return a < b ? -1 : a > b ? 1 : 0 }

/**
 * @param {object} graph
 * @param {object} session normalised session (participants normalised, policy merged)
 * @param {object} windows from computeWindows (relative seconds)
 * @param {object} opts { frozen?: { done: [...], running: [...], appointments?: [...] }, now: relative seconds (default 0), horizon,
 *   preferAssignments?: { [uuid|taskId]: participantId }   soft preference (stability bonus), see below
 *   stageGroups?: { [participantId]: [taskId] }            Phase D hint: the participant owns these chain tasks;
 *                                                          folded into preferAssignments (same bonus)
 *   chunkPlan?: { [taskId]: [{ from, to, participantId? }] } Phase D / F hint: split a divisible per-unit task into
 *                                                          exactly these unit ranges instead of the greedy rule
 *                                                          (a single range = never split); the chunk goes to its
 *                                                          owner when free, else to the cheapest free candidate
 *   priorityOffsets?: { [taskId]: seconds }                Phase F: added to LS in the ready-sort key }
 */
export function dispatch(graph, session, windows, opts = {}) {
  const policy = session.policy
  const now0 = opts.now || 0
  const diagnostics = []
  const log = []

  // ---- participants --------------------------------------------------------------------------------------
  const participants = session.participants
    .filter((p) => p.role !== 'spectator')
    .map((p) => ({
      id: p.id, name: p.name, speed: p.speed, caps: p.capabilities ? new Set(p.capabilities) : null, role: p.role,
      targetShare: p.targetShare, maxTimers: p.maxConcurrentTimers, placeholder: !!p.placeholder,
      avail: p.availabilityRel || [[-INF, INF]],
      freeAt: now0, lastContext: null, load: 0, timers: [], blocked: [], items: [], lastItemEnd: now0, washQueue: [], washRun: null, washPaused: false,
    }))
  if (participants.length === 0) {
    diagnostics.push({ code: 'NO_PARTICIPANTS', message: 'Nobody is cooking yet: add participants (or expected participants) to get a plan.' })
    return { items: [], participants, loads: {}, expected: {}, diagnostics, dishes: graph.dishes.map((d) => ({ dishId: d.id, plannedServeRel: null, spread: 0, lastFinishRel: null })), done: false, runtime: new Map(), log }
  }
  const pById = new Map(participants.map((p) => [p.id, p]))

  function availableThrough(p, s, e) {
    return p.avail.some(([a, b]) => a <= s && e <= b)
  }
  function nextAvailabilityEdge(p, t) {
    let best = INF
    for (const [a, b] of p.avail) {
      if (a > t) best = Math.min(best, a)
      if (b > t) best = Math.min(best, b)
    }
    return best
  }

  // ---- resources -----------------------------------------------------------------------------------------
  const neededTypes = new Set()
  for (const t of Object.values(graph.tasks)) {
    for (const tool of t.tools || []) neededTypes.add(tool.type)
    for (const r of t.returnsTools || []) neededTypes.add(r)
  }
  const tools = new ToolPool(session.inventory, neededTypes, diagnostics)
  const appliances = new AppliancePool(session.inventory)
  const stations = new StationPool(session.inventory)
  // Storage places (the drawer, the bakeware cupboard, the fridge): one person at a time (spec §3.10). Generated steps
  // list the places they open in walking order (`task.access`); each place is busy for the part of the step spent
  // taking things out of it, so two people are not planned to queue at the same drawer.
  const placeBusy = new Map() // place → [{ start, end, participantId, uuid }]
  const ACCESS_OPEN = 10
  const ACCESS_PER_ITEM = 6
  const accessMargin = Math.max(0, ...Object.values(policy.switchMatrix || {}).filter(Number.isFinite))
  function accessPlan(task, s, dur) {
    const acc = task.access
    if (!acc?.length || !(dur > 0)) return []
    const w = acc.map((x) => (x.items || 0) + 1)
    const W = w.reduce((a, b) => a + b, 0)
    let off = 0
    return acc.map((x, i) => {
      const share = (dur * w[i]) / W
      const seg = { place: x.place, offset: off, start: s + off, end: s + off + Math.min(share, ACCESS_OPEN + ACCESS_PER_ITEM * (x.items || 0)) }
      off += share
      return seg
    })
  }
  // the person this step follows at one of its places: someone else there until at most HANDOVER_WINDOW before it
  // arrives (the latest such visit)
  const HANDOVER_WINDOW = 60
  function handOverFor(task, pid, s, dur) {
    let best = null
    for (const seg of accessPlan(task, s, dur)) {
      for (const v of placeBusy.get(seg.place) || []) {
        if (v.participantId === pid || v.end > seg.start + 1e-6 || v.end < seg.start - HANDOVER_WINDOW) continue
        if (!best || v.end > best.until) best = { place: seg.place, placeName: (task.access.find((x) => x.place === seg.place) || {}).name || seg.place, participantId: v.participantId, uuid: v.uuid, until: v.end }
      }
    }
    return best
  }
  // null when every place is free when this step would reach it; otherwise { place, retry } (the earliest time worth
  // trying again). The margin covers the switch time added once a person is chosen.
  function placeConflict(task, t) {
    for (const seg of accessPlan(task, t, task.active || 0)) {
      for (const { start: a, end: b } of placeBusy.get(seg.place) || []) {
        if (a < seg.end + accessMargin && seg.start < b) return { place: seg.place, retry: Math.max(t + 1, b - seg.offset) }
      }
    }
    return null
  }
  const cleanSeconds = { rinse: session.inventory.cleaning?.rinseSeconds ?? 20, wash: session.inventory.cleaning?.washSeconds ?? 90 }

  // ---- task runtime state --------------------------------------------------------------------------------
  const succ = new Map()
  const pred = new Map()
  for (const id of graph.order) { succ.set(id, []); pred.set(id, []) }
  for (const e of graph.edges) {
    if (succ.has(e.from) && pred.has(e.to)) { succ.get(e.from).push(e); pred.get(e.to).push(e) }
  }

  /** @type {Map<string, Runtime>} */
  const rt = new Map()
  for (const id of graph.order) {
    const t = graph.tasks[id]
    rt.set(id, {
      id, task: t, status: 'pending', start: null, activeEnd: null, end: null, participant: null,
      chunks: null, fixedStart: null, fixedParticipant: null, waitedFor: null, readySince: null,
      window: windows[id] ? { ...windows[id] } : { ES: 0, LS: INF, LF: INF, r: -INF, anchored: false, duration: 0, slack: INF },
      boundTools: [], appointmentFor: null,
    })
  }
  const extra = [] // generated runtime tasks (cleaning, synthetic appointments)
  let seq = 0

  const items = []

  // ---- frozen prefix (online mode) -----------------------------------------------------------------------
  // done: { taskId, participantId, start, end } where `end` is when the task is really over (after its passive
  // phase, if any); running: { taskId, participantId, start, remainingActive }. Frozen tasks keep their holder,
  // occupy their appliance slot until `end`, and when their passive phase is still running at `now` their
  // completion appointment is (re)placed so the follow-up stays pinned (spec §6.2, "near-future appointments").
  const frozen = opts.frozen || { done: [], running: [] }
  const frozenStillEnding = []
  const frozenCleaning = [] // washing-up of the past and the present: not in the graph, see replayFrozenTools
  for (const d of frozen.done || []) {
    const r = rt.get(d.taskId || d.uuid)
    if (!r) { frozenCleaning.push({ ...d, done: true }); continue }
    // (a done step whose timer still runs is over only when the timer ends: the loop finishes it then)
    r.start = d.start; r.activeEnd = d.end - (r.task.passive || 0); r.end = d.end; r.participant = d.participantId
    r.status = r.end > now0 + 1e-9 ? 'placed' : 'done'
    r.frozenItem = d
    if (r.end > now0 + 1e-9) frozenStillEnding.push(r)
    else if (r.task.operation === 'preheat-oven' && r.task.appliance && r.task.appliance.mode) appliances.setMode(r.task.appliance.type, r.task.appliance.mode)
  }
  for (const d of frozen.running || []) {
    const r = rt.get(d.taskId || d.uuid)
    if (!r) { frozenCleaning.push(d); continue }
    const p = pById.get(d.participantId)
    r.status = 'placed'; r.start = d.start; r.participant = d.participantId
    r.activeEnd = now0 + Math.max(0, d.remainingActive || 0)
    r.end = r.activeEnd + (r.task.passive || 0)
    r.frozenItem = d
    const freeBefore = p ? p.freeAt : null
    if (p) { p.freeAt = Math.max(p.freeAt, r.activeEnd); p.lastContext = contextOf(r.task); p.load += (r.task.active || 0) * (r.task.tedium || 1) }
    // a chunked task: every chunk keeps its cook and its units (spec §6.2), so a done chunk's units are made when it
    // was done and a cook still at their chunk is busy until it ends
    if (Array.isArray(d.chunks) && d.chunks.length) {
      r.chunks = d.chunks.map((c) => ({ participant: c.participantId, from: c.from, to: c.to, start: c.start, activeEnd: c.activeEnd, end: c.activeEnd + (r.task.passive || 0), own: Math.max(0, c.activeEnd - c.start) }))
      r.start = Math.min(r.start, ...r.chunks.map((c) => c.start))
      r.activeEnd = Math.max(...r.chunks.map((c) => c.activeEnd))
      r.end = r.activeEnd + (r.task.passive || 0)
      for (const c of r.chunks) {
        const q = pById.get(c.participant)
        if (q && c.activeEnd > now0) { q.freeAt = Math.max(q.freeAt, c.activeEnd); q.lastContext = contextOf(r.task) }
      }
      if (p) p.freeAt = Math.max(freeBefore, ...r.chunks.filter((c) => c.participant === p.id).map((c) => c.activeEnd))
    }
    frozenStillEnding.push(r)
    // somebody already at a storage place keeps it until they are done there
    for (const seg of accessPlan(r.task, r.start, r.activeEnd - r.start)) {
      if (seg.end <= now0) continue
      if (!placeBusy.has(seg.place)) placeBusy.set(seg.place, [])
      placeBusy.get(seg.place).push({ start: seg.start, end: seg.end, participantId: d.participantId, uuid: d.uuid || d.taskId })
    }
  }
  // due take-outs of done tasks the online layer keeps (online/replan.js): their holder is busy then
  for (const a of frozen.appointments || []) {
    const p = pById.get(a.participantId)
    if (p && a.end > now0) p.blocked.push({ start: a.start, end: a.end, uuid: a.uuid })
  }
  // what a done step left in an appliance is still there until the step that takes it out: the slot stays taken and
  // the take-out gets it handed over (heldForUs). Without this a re-plan saw a free slot, put the next sheet in, and
  // the overdue take-out waited for a slot of its own while the buns kept baking.
  for (const r of rt.values()) if (r.frozenItem && r.status === 'done' && keepsAppliance(r, applianceNeed(r.task))) frozenStillEnding.push(r)
  for (const r of frozenStillEnding) {
    const an = applianceNeed(r.task)
    if (!an) continue
    const slot = appliances.freeSlot(an.type, now0, an.mode) || appliances.get(an.type).slots.find((x) => x.busyUntil !== INF) || appliances.get(an.type).slots[0]
    appliances.acquire(an.type, slot, { until: keepsAppliance(r, an) ? INF : r.end, holder: r.id, mode: an.mode })
    if (r.task.operation === 'preheat-oven' && an.mode) r.setsMode = an
  }
  // Stability (spec §4.2 term C, §6.2): uuid/taskId → participantId the previous plan had within the stability
  // horizon. The dispatcher subtracts W_stable × 60 from that participant's assignment cost (and from the
  // appointment-holder cost), so small drifts keep near-future work with the same person.
  const preferAssignments = opts.preferAssignments instanceof Map ? new Map(opts.preferAssignments) : new Map(Object.entries(opts.preferAssignments || {}))
  for (const [pid, taskIds] of Object.entries(opts.stageGroups || {})) for (const id of taskIds || []) if (!preferAssignments.has(id)) preferAssignments.set(id, pid)
  const stableBonus = (policy.weights.stable || 0) * 60
  const chunkPlan = opts.chunkPlan || {}
  const priorityOffsets = opts.priorityOffsets || {}

  function contextOf(task) {
    const c = task.context || {}
    return { dish: c.dish || task.dishId, station: c.station || 'counter', tool: c.tool || null, task: task.id, soil: task.tools?.some((x) => x.soil === 'wash') ? 'wash' : null, activity: isMeasuringTask(task) ? 'measure' : isGatheringTask(task) ? 'gather' : isSettingUpTask(task) ? 'set-up' : null }
  }

  // ---- measuring ownership (spec §3.10): one measurer for all of the session's measuring, whatever the dish ----
  const measuring = { owner: null }
  // fairness is judged against the share of the whole session's work, not of the work handed out so far: measuring
  // comes first, so the measurer is always "ahead" early on without the division of labour being unfair
  function overShare(p) {
    const fair = Math.max(1, fairTotal[p.id] || 1)
    return (loads[p.id] || 0) > fair * (1 + (policy.measuringFairnessTolerance ?? 0.25))
  }
  /** Who should measure this: { cands } to choose from, or { wait } to wait for the measurer. */
  function pendingMeasuringSeconds() {
    let sum = 0
    for (const x of rt.values()) if (x.status === 'pending' && isMeasuringTask(x.task)) sum += x.task.active || 0
    return sum
  }
  function measuringChoice(r, task, cands, t) {
    const owner = measuring.owner ? pById.get(measuring.owner) : null
    if (!owner) {
      // whoever starts measuring should be able to keep at it: prefer lanes without an appointment in the way
      const run = pendingMeasuringSeconds() + (policy.switchMatrix?.measuring ?? 10) * 4
      const clear = cands.filter((c) => !laneBlockOverlap(c.p, t, t + run / c.p.speed))
      return { cands: clear.length ? clear : cands }
    }
    // fairness: the cheapest candidate takes the rest over (and becomes the measurer, so nothing interleaves)
    if (overShare(owner)) return { cands }
    const own = cands.find((c) => c.p.id === owner.id)
    if (own) return { cands: [own] }
    const fits = !Number.isFinite(r.window.LS) || owner.freeAt <= r.window.LS + 1e-9
    if (owner.freeAt - t <= (policy.measuringHandoffWaitSeconds ?? 180) && fits) return { wait: owner.freeAt }
    return { cands } // the measurer is busy for long or the deadline presses
  }
  function ownsPendingMeasuring(p, ready) {
    return measuring.owner === p.id && ready.some((x) => x.status === 'pending' && isMeasuringTask(x.task))
  }

  // ---- fairness bookkeeping ------------------------------------------------------------------------------
  const loads = {}
  const expected = {}
  const totalActive = Object.values(graph.tasks).reduce((s, t) => s + (t.active || 0) * (t.tedium || 1), 0)
  const shareSum = participants.reduce((s, p) => s + p.targetShare, 0) || 1
  for (const p of participants) { loads[p.id] = p.load; expected[p.id] = totalActive * (p.targetShare / shareSum) }
  const fairTotal = { ...expected }
  // fair share of the work assigned SO FAR (plus a floor so early decisions are not over-penalised)
  function refreshExpected() {
    const sum = participants.reduce((a, p) => a + (loads[p.id] || 0), 0)
    const floor = totalActive * 0.25
    for (const p of participants) expected[p.id] = Math.max(sum, floor) * (p.targetShare / shareSum)
  }

  // ---- helpers -------------------------------------------------------------------------------------------
  /**
   * When a placed producer has made its first k units (k ≥ 1). Each part (chunk) works at its own pace from its
   * start; a part stretched by its own producer (a streaming consumer waiting for supply) makes its last units at
   * that pace before its end. Parallel parts: the first k units are made when every part has made its share of them.
   */
  function unitsMadeAt(pr, k) {
    const n0 = Math.max(1, pr.task.units || 1)
    const parts = pr.chunks && pr.chunks.length ? pr.chunks : [{ from: 1, to: n0, start: pr.start, activeEnd: pr.activeEnd, own: pr.ownActive }]
    let at = -INF
    for (const c of parts) {
      if (c.from > k) continue
      const n = c.to - c.from + 1
      const m = Math.min(k, c.to) - c.from + 1
      const own = Math.min(c.own ?? INF, c.activeEnd - c.start)
      at = Math.max(at, c.start + (own * m) / n, c.activeEnd - (own * (n - m)) / n)
    }
    return at === -INF ? pr.start : at
  }
  /** Earliest start a streaming edge allows: the producer has made the first unit this consumer needs (spec §3.4). */
  function streamStartAt(e, pr) {
    if (!e.units) return pr.start + (e.lag || 0)
    return unitsMadeAt(pr, e.units.from + 1) + (e.handoff || 0)
  }
  /** Earliest active end a streaming edge allows: the producer has made the last unit this consumer needs. */
  function streamEndAt(e, pr) {
    if (!e.units) return pr.activeEnd + (e.ffLag || 0)
    const pu = pr.task.perUnit || 0
    return unitsMadeAt(pr, e.units.to) + (e.ffLag || 0) + pu * (e.units.of - e.units.to)
  }

  function predsSatisfiedAt(r) {
    // returns the time all incoming edges are satisfied, or null if a predecessor is not placed yet
    let ready = -INF
    for (const e of pred.get(r.id) || []) {
      const pr = rt.get(e.from)
      if (!pr || pr.status === 'pending') return null
      if (e.kind === 'fs' || e.kind === 'maxlag') ready = Math.max(ready, pr.end)
      else if (e.kind === 'stream') ready = Math.max(ready, streamStartAt(e, pr))
    }
    return ready === -INF ? 0 : ready
  }

  /**
   * A just-in-time trip to the fridge or freezer may go before its release time once the food is all its users still
   * wait for: the release time comes from latest starts that assume nobody is busy, and holding the trip back then
   * only leaves people idle (spec §3.10). The freshness edges still bound how long the food may wait.
   */
  function tripNeededNow(r, t) {
    if (!isGatheringTask(r.task) || !Number.isFinite(r.task.hold)) return false
    // its direct users (often a measuring step) and the tasks its freshness edges point at (the real use)
    // (not the step that puts the rest back: it waits for the uses, it is not one)
    const users = new Set((succ.get(r.id) || []).filter((e) => (e.kind === 'fs' || e.kind === 'maxlag') && !graph.tasks[e.to]?.putBack).map((e) => e.to))
    if (!users.size) return false
    // a user held back by its own release time cannot use the food early either, and every use must be due within the
    // out-of-storage time: ice put into a glass that waits an hour for the drink is not fresh, whatever the glass says
    if ([...users].some((u) => { const w = rt.get(u)?.window; return w && Number.isFinite(w.r) && w.r > t + 1e-9 })) return false
    if ([...users].some((u) => { const w = rt.get(u)?.window; return !w || !Number.isFinite(w.LS) || w.LS - t > r.task.hold })) return false
    return [...users].every((u) => (pred.get(u) || []).every((e) => {
      if (e.from === r.id || users.has(e.from) || e.kind === 'maxlag' || isGatheringTask(graph.tasks[e.from])) return true
      const p = rt.get(e.from)
      if (!p || p.status === 'pending') return false
      return e.kind === 'stream' ? streamStartAt(e, p) <= t + 1e-9 : p.end <= t + 1e-9
    }))
  }

  /**
   * How long a streaming consumer would wait for supply if `p` started it at `t`: its active end is pushed to the
   * producer's progress (streamEndAt), so a person who starts it early is booked for the whole span although the work
   * itself is shorter ("place on sheet 2" while the buns of sheet 2 are still being rolled). 0 when not stretched.
   */
  function stretchOf(r, p, t, setup) {
    const a = (r.task.active || 0) / p.speed
    let minEnd = -INF
    for (const e of pred.get(r.id) || []) {
      if (e.kind !== 'stream') continue
      const pr = rt.get(e.from)
      if (pr && pr.status !== 'pending' && pr.end !== null) minEnd = Math.max(minEnd, streamEndAt(e, pr))
    }
    return Math.max(0, minEnd - (t + setup + a))
  }
  /**
   * Start when possible (spec §5.5): a batch whose inputs are all there may go before a stretched streaming step of the
   * same person when it fits in the wait, so it delays nothing; the stretched step then starts later and still ends
   * when its supply does ("brush sheet 1" while the buns for sheet 2 are rolled). A batch held back by its release time
   * goes early only when the food would not wait past its hold: every other input of its users is already under way
   * and they could take it in time (like tripNeededNow for gathering trips).
   */
  function fillerFor(r, cand, t) {
    const p = cand.p
    // a few seconds of delay to the stretched step are accepted (the switch back to it), never more
    const slack = stretchOf(r, p, t, cand.setup) + (policy.fillerDelaySeconds ?? 15)
    if (slack < (policy.minFillerSeconds ?? 60)) return null
    let best = null
    for (const x of rt.values()) {
      if (x === r || x.status !== 'pending' || !x.task.batch || x.isCleaning || x.fixedStart !== null) continue
      const task = x.task
      if (task.kind === 'sink' || (task.passive || 0) > 0 || applianceNeed(task) || holdingNeed(task) || task.access) continue
      if (freeStationPlaces(task, t, x) < 1) continue
      if (task.requires && task.requires.length && p.caps && !task.requires.every((c) => p.caps.has(c))) continue
      const at = predsSatisfiedAt(x)
      if (at === null || at > t + 1e-9) continue
      const setup = switchSeconds(p.lastContext, contextOf(task), policy.switchMatrix)
      const a = (task.active || 0) / p.speed
      const back = switchSeconds(contextOf(task), contextOf(r.task), policy.switchMatrix)
      if (setup + a + back > slack + 1e-9) continue
      if (stretchOf(x, p, t, setup) > 1e-9) continue // the filler itself must not wait for supply
      if (!availableThrough(p, t, t + setup + a) || laneBlockOverlap(p, t, t + setup + a + back)) continue
      if (Number.isFinite(x.window.r) && x.window.r > t + 1e-9 && !earlyBatchKeepsFresh(x, t + setup + a)) continue
      if (!requiredToolBindings(x, t).ok) continue
      const key = priorityKey(x)
      if (!best || cmpKey(key, best.key) < 0) best = { x, key }
    }
    return best ? best.x : null
  }
  function earlyBatchKeepsFresh(x, end) {
    const hold = Number.isFinite(x.task.hold) ? x.task.hold : INF
    if (!Number.isFinite(hold)) return true
    return (succ.get(x.id) || []).every((e) => {
      const u = rt.get(e.to)
      if (!u || u.task.kind === 'sink') return true
      return (pred.get(u.id) || []).every((f) => {
        if (f.from === x.id) return true
        const q = rt.get(f.from)
        if (!q || q.status === 'pending') return false
        const ready = f.kind === 'stream' ? streamStartAt(f, q) : q.end
        return ready <= end + hold + 1e-9
      })
    })
  }

  function priorityKey(r) {
    const u = r.task.completion ? URGENCY_RANK[r.task.completion.urgency] ?? 2 : 2
    const anchoredBoost = r.window.anchored ? 0 : 1
    // mise en place: gathering and measuring of shelf-stable ingredients comes first
    // (and so is putting cold ingredients back: right after their last use, the measuring that took what was needed)
    const mise = policy.miseEnPlace && (((isMeasuringTask(r.task) || isGatheringTask(r.task) || isSettingUpTask(r.task)) && !r.window.anchored) || (r.task.putBack && Number.isFinite(r.window.LS))) ? 0 : 1
    // batches of one stage share their resource-free latest start: the earlier batch goes first (sheet 1 occupies the
    // oven first), so the line works sheet by sheet rather than stage by stage
    return [r.fixedStart !== null ? 0 : r.isCleaning ? 1 : 2, mise, u, r.window.LS + (priorityOffsets[r.id] || 0), r.task.batch ? r.task.batch.index : 0, anchoredBoost, -(r.task.tedium || 1), r.id]
  }
  function cmpKey(a, b) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue
      if (typeof a[i] === 'string') return byId(a[i], b[i])
      return a[i] - b[i]
    }
    return 0
  }

  function carrierKey(task, type) {
    return `${task.dishId}:${type}:b${task.batch ? task.batch.index : 0}`
  }
  /** Binding key for an output of a task: batch instances get their own key so carriers follow their batch. Output ids
   * are only unique within a recipe, so the key carries the dish: two cakes both make 'cooled-cake-in-mould'. */
  function bindKey(task, outId) {
    const key = `${task.dishId}:${outId}`
    return task.batch ? `${key}#b${task.batch.index}` : key
  }
  /** Keys under which our predecessors' outputs (and the tools holding them) are bound. */
  function predKeys(r) {
    if (r._predKeys) return r._predKeys
    const keys = new Set()
    for (const e of pred.get(r.id) || []) {
      const pr = rt.get(e.from)
      if (!pr) continue
      for (const o of pr.task.outputs || []) keys.add(bindKey(pr.task, o.id))
    }
    r._predKeys = keys
    return keys
  }
  const carrierTypes = new Set(graph.buffers.map((b) => b.carrier).filter(Boolean))
  function carriersNeeded(task, type) {
    if (!(task.batch && task.unitStream)) return Infinity
    const buf = graph.buffers.find((b) => b.carrier === type && (b.from === task.id || b.to === task.id))
    let cap = buf ? buf.capPerCarrier : null
    if (!cap) { const inv = (session.inventory.tools || []).find((x) => x.type === type); if (inv && inv.capacity && inv.capacity.unit === task.unitStream) cap = inv.capacity.number }
    return cap ? Math.max(1, Math.ceil(task.units / cap)) : 1
  }

  const NEVER_SOIL = new Set(['kitchen-scale', 'precision-scale', 'towel', 'parchment-paper', 'cling-film', 'cover', 'cooling-rack', 'serving-plate'])

  function compatibleDirty(inst, task) {
    // a dirty tool last used on the same food (same dish and same recipe step or unit stream) needs no cleaning
    const u = inst.lastUse
    if (!u || u.dishId !== task.dishId) return false
    if (u.recipeTaskId === task.recipeTaskId || (!!task.unitStream && u.unitStream === task.unitStream)) return true
    // or on food that ends up in the same next step: the jigger used for the rum may measure the Campari for the same
    // drink without a rinse in between
    return !!u.feeds && (succ.get(task.id) || []).some((e) => e.kind !== 'maxlag' && u.feeds.includes(e.to))
  }

  function soilOf(need, task) {
    return NEVER_SOIL.has(need.type) ? 'none' : (need.soil || task.soil || 'rinse')
  }

  /** The bindings of a step already done or under way: the instances it really took (`used`: [{ type, instanceId }]). */
  function recordedBindings(r, used) {
    const keys = predKeys(r)
    const bindings = []
    for (const need of r.task.tools || []) {
      for (const u of used) {
        const instance = u.type === need.type ? tools.all(need.type).find((i) => i.id === u.instanceId) : null
        if (!instance || bindings.some((b) => b.instance === instance)) continue
        bindings.push({ instance, type: need.type, mode: need.mode || 'active', soil: soilOf(need, r.task), reserved: need.mode === 'reserved', inherited: !!instance.binding && keys.has(instance.binding) })
      }
    }
    return bindings
  }

  function requiredToolBindings(r, t) {
    // Returns { ok, bindings: [{instance, type, mode, soil, reserved}], missingType, needsCleaning, waitUntil }
    const task = r.task
    const bindings = []
    const keys = predKeys(r)
    for (const need of task.tools || []) {
      const soil = soilOf(need, task)
      const reserved = need.mode === 'reserved'
      // 0. a step divided between cooks: the food's container that an earlier part took is the one they all work at
      const ours = r.boundTools.filter((b) => b.type === need.type && (b.reserved || b.returned))
      if (ours.length) {
        for (const b of ours) if (!bindings.some((x) => x.instance === b.instance)) bindings.push({ instance: b.instance, type: need.type, mode: need.mode || 'active', soil, reserved: true, inherited: true, again: true })
        continue
      }
      // 1. every instance that physically holds one of our inputs (reserved containers, carriers) comes with the input
      let holding = tools.all(need.type).filter((i) => i.binding && keys.has(i.binding) && !bindings.some((b) => b.instance === i))
      if (holding.length) {
        // a batch on a unit stream takes only the carriers its units need; siblings take the rest
        if (task.batch && task.unitStream) {
          // with fewer carriers than batches, batches take carriers in order: a later batch holding a sheet while an
          // earlier one waits for it can deadlock the consumer that needs both (two sheets per oven round)
          // (carriers that already hold this batch's own food are not taken from anyone: no order to keep)
          const ownBatch = holding.every((i) => (pred.get(r.id) || []).some((e) => {
            const pt = rt.get(e.from)?.task
            return pt && pt.batch && pt.batch.index === task.batch.index && pt.batch.of === task.batch.of && (pt.outputs || []).some((o) => bindKey(pt, o.id) === i.binding)
          }))
          if (!ownBatch && tools.all(need.type).length < task.batch.of) {
            const earlier = [...rt.values()].some((x) => x.status === 'pending' && x !== r && x.task.dishId === task.dishId && x.task.recipeTaskId === task.recipeTaskId && x.task.batch && x.task.batch.index < task.batch.index)
            if (earlier) return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: INF }
          }
          const needed = Math.min(holding.length, carriersNeeded(task, need.type))
          holding = holding.filter((i) => i.busyUntil <= t + 1e-9).slice(0, needed)
          if (holding.length < needed) {
            const soonest = tools.all(need.type).filter((i) => i.binding && keys.has(i.binding)).map((i) => i.busyUntil).sort((a, b) => a - b)[0]
            return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: soonest ?? INF }
          }
        } else {
          const busy = holding.find((i) => i.busyUntil > t + 1e-9)
          if (busy) return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: busy.busyUntil }
        }
        for (const i of holding) bindings.push({ instance: i, type: need.type, mode: need.mode || 'active', soil, reserved: true, inherited: true })
        continue
      }
      let qty = Math.max(1, need.qty || 1)
      const total = tools.all(need.type).length
      if (qty > total) {
        if (!diagnostics.some((d) => d.code === 'TOOL_QTY_CAPPED' && d.tool === need.type)) diagnostics.push({ code: 'TOOL_QTY_CAPPED', message: `'${task.title}' asks for ${qty} × ${need.type} but the kitchen has ${total}; using ${total}.`, tool: need.type, task: r.id })
        qty = total
      }
      for (let q = 0; q < qty; q++) {
        let inst = null
        // 2. carrier bound to this batch
        const c = tools.bound(need.type, carrierKey(task, need.type))
        if (c && !bindings.some((b) => b.instance === c)) {
          if (c.busyUntil > t + 1e-9) return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: c.busyUntil }
          inst = c
        }
        // 2b. share an instance reserved for an output that feeds the same consumer as our output
        if (!inst) {
          const myOuts = new Set((task.outputs || []).map((o) => o.id))
          for (const cand of tools.all(need.type)) {
            if (!cand.binding || bindings.some((b) => b.instance === cand)) continue
            const consumer = [...rt.values()].find((x) => x.status === 'pending' && predKeys(x).has(cand.binding))
            // the consumer must take OUR output (this batch's), not the same output of a sibling batch: sheet 3 must
            // not take the sheet that holds sheet 2's buns
            if (consumer && consumer.task.kind !== 'sink' && [...myOuts].some((o) => predKeys(consumer).has(bindKey(task, o))) && consumer.task.dishId === task.dishId) {
              if (cand.busyUntil > t + 1e-9) return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: cand.busyUntil }
              inst = cand; break
            }
          }
        }
        // 3. a free instance that needs neither cleaning nor carrying across the kitchen (spec §3.5): one last used on
        // the same food, then a clean one already at this station, then a clean one not used yet, then a clean one
        // from another station. A dirty one is cleaned only when no other unit is free.
        if (!inst) {
          const free = tools.all(need.type).filter((i) => i.binding === null && i.busyUntil <= t + 1e-9 && !bindings.some((b) => b.instance === i))
          const here = task.context?.station || null
          const rank = (i) => (compatibleDirty(i, task) ? 0 : i.state !== 'clean' ? 9 : !i.lastUse ? 2 : i.lastUse.station === here ? 1 : 3)
          inst = free.filter((i) => rank(i) < 9).sort((a, b) => rank(a) - rank(b) || byId(a.id, b.id))[0] || null
          if (inst && inst.state !== 'clean') inst.cleaningScheduled = false
        }
        // 3b. a container holding another batch's finished food for the same serve, when no unit is free to take
        if (!inst) {
          const myOuts = new Set((task.outputs || []).map((o) => o.id))
          for (const cand of tools.all(need.type)) {
            if (!cand.binding || bindings.some((b) => b.instance === cand)) continue
            const consumer = [...rt.values()].find((x) => x.status === 'pending' && predKeys(x).has(cand.binding))
            if (consumer && consumer.task.kind === 'sink' && [...myOuts].some((o) => predKeys(consumer).has(bindKey(task, o))) && consumer.task.dishId === task.dishId) {
              if (cand.busyUntil > t + 1e-9) return { ok: false, bindings: [], missingType: need.type, needsCleaning: null, waitUntil: cand.busyUntil }
              inst = cand; break
            }
          }
        }
        if (!inst) {
          const dirty = tools.dirtyCandidate(need.type, t)
          return { ok: false, bindings: [], missingType: need.type, needsCleaning: dirty, waitUntil: tools.nextFreeTime(need.type, t) }
        }
        bindings.push({ instance: inst, type: need.type, mode: need.mode || 'active', soil, reserved })
      }
    }
    return { ok: true, bindings }
  }

  /**
   * How many cooks can work on a task at once as far as its tools go: the food's containers and carriers are shared
   * (`bindings` that stay with the result), every other tool is in one cook's hands, so each cook needs a set.
   */
  function toolSets(task, bindings, t) {
    let sets = Infinity
    for (const need of task.tools || []) {
      const shared = bindings.some((b) => b.type === need.type && (b.reserved || b.inherited || carrierTypes.has(b.type)))
      if (shared) continue
      const free = tools.all(need.type).filter((i) => i.binding === null && i.busyUntil <= t + 1e-9 && (i.state === 'clean' || compatibleDirty(i, task))).length
      sets = Math.min(sets, Math.floor(free / Math.max(1, need.qty || 1)))
    }
    return sets
  }

  function applianceNeed(task) {
    if (task.appliance && appliances.has(task.appliance.type)) return { type: task.appliance.type, mode: task.appliance.mode || null, slots: Math.max(1, task.appliance.slots || 1) }
    const st = task.context?.station
    if (st === 'hob' && appliances.has('hob')) return { type: 'hob', mode: null, slots: 1 }
    return null
  }
  /**
   * Food baked (or simmered) in an appliance stays in it until a later step takes it out: when a direct successor
   * needs the same appliance (bake → take out of the oven), the slots stay occupied until that successor, not only
   * until the timer fires. Otherwise the next oven round takes the slots while the first sheets are still inside.
   */
  function keepsAppliance(r, an) {
    if (!an || r.task.operation === 'preheat-oven' || !(r.task.passive > 0)) return false
    return (succ.get(r.id) || []).some((e) => {
      if (e.kind !== 'fs') return false
      const s = rt.get(e.to)
      return s && s.status === 'pending' && s.task.operation !== 'preheat-oven' && applianceNeed(s.task)?.type === an.type
    })
  }
  /** Slots our predecessors left occupied for us to take the food out of. */
  function heldForUs(r, an) {
    if (!an) return []
    const out = []
    for (const e of pred.get(r.id) || []) if (e.kind === 'fs') for (const slot of appliances.heldBy(an.type, e.from)) if (!out.includes(slot)) out.push(slot)
    return out
  }
  function applianceSlotsFor(r, an, t) {
    const held = heldForUs(r, an)
    if (held.length) return held
    return appliances.freeSlots(an.type, t, an.mode, r.task.operation === 'preheat-oven' ? 1 : an.slots)
  }

  function holdingNeed(task) {
    const st = task.context?.station
    if (st === 'fridge' && stations.has('fridge') && (task.passive || 0) > 0) return 'fridge'
    return null
  }
  /**
   * The work place a task occupies while its hands-on part runs (spec §3.4): one cook per place, as many places as the
   * kitchen has of the station (inventory.stations: two counter places, one sink, one bar, one hob, one oven door).
   * Trips that fetch, bring or put back things (gathering, getting tools out, putting back) only drop things off at a
   * station and occupy none. A station the kitchen does not list is not limited.
   */
  function stationNeed(task) {
    const st = task.context?.station
    if (!st || !stations.has(st) || stations.isHolding(st)) return null
    if (isGatheringTask(task) || isSettingUpTask(task) || task.putBack) return null
    return st
  }
  /**
   * How many places of a task's station are free from t for its hands-on part (Infinity when it needs none): free now,
   * less the steps pinned to a timer (take-outs) that will stand there before it would be done. Those cannot move.
   */
  function freeStationPlaces(task, t, self = null) {
    const sn = stationNeed(task)
    if (!sn) return Infinity
    const until = t + (task.active || 0) + (policy.switchMatrix?.otherStation ?? 30)
    let pinned = 0
    for (const x of rt.values()) {
      if (x === self || x.status !== 'pending' || x.fixedStart === null || x.fixedStart === undefined) continue
      if (x.fixedStart < until && x.fixedStart + (x.task.active || 0) > t && stationNeed(x.task) === sn) pinned++
    }
    // (not the timer of a step this one follows: "the dough has risen" is the cue to start splitting it, not a cook
    // standing in the way)
    const own = new Set((pred.get(self?.id) || []).map((e) => `${e.from}@done`))
    for (const b of pinnedDone(sn)) if (b.start < until && b.end > t && !own.has(b.uuid)) pinned++
    return stations.freeCount(sn, t) - pinned
  }
  /** Timer acknowledgements ("the soak is done; take care of it") booked at a station, from the holders' lanes. */
  function pinnedDone(sn) {
    const out = []
    for (const p of participants) for (const b of p.blocked) {
      if (!String(b.uuid).endsWith('@done')) continue
      const task = graph.tasks[String(b.uuid).slice(0, -5)]
      if (task && stationNeed(task) === sn) out.push(b)
    }
    return out
  }
  /**
   * A tool a step pinned to a timer needs (the tongs to lift out the chicken) is not given to flexible work that would
   * still have it, or leave it dirty, when the timer rings: the flexible step waits until the pinned one is done. Tools
   * that hold the pinned step's own food are not counted (they are not free anyway). Returns { type, retry } or null.
   */
  function pinnedToolConflict(r, t) {
    if (r.fixedStart !== null && r.fixedStart !== undefined) return null
    const task = r.task
    const own = predKeys(r)
    const until = t + (task.active || 0) + cleanSeconds.wash + (policy.switchMatrix?.afterCleaning ?? 30)
    for (const need of task.tools || []) {
      const all = tools.all(need.type)
      // a tool that comes with our own food is ours already
      if (all.some((i) => i.binding && own.has(i.binding))) continue
      let wanted = 0, retry = INF
      for (const x of rt.values()) {
        if (x === r || x.status !== 'pending' || x.fixedStart === null || x.fixedStart === undefined || x.fixedStart >= until) continue
        const n = (x.task.tools || []).find((u) => u.type === need.type)
        if (!n) continue
        const keys = predKeys(x)
        if (all.some((i) => i.binding && keys.has(i.binding))) continue
        wanted += Math.max(1, n.qty || 1)
        retry = Math.min(retry, Math.max(t + 1, x.fixedStart) + (x.task.active || 0))
      }
      if (!wanted) continue
      const free = all.filter((i) => i.binding === null).length
      if (free - wanted < Math.max(1, need.qty || 1)) return { type: need.type, retry }
    }
    return null
  }
  /**
   * Whether starting a step early ties up something others need: a container of its own (a bowl the paste then sits
   * in for an hour), an appliance or a timer (a preheat, a bake). A step that only uses what holds its inputs and hand
   * tools frees everything when it is done and may as well be done now.
   */
  function tiesUpEarly(r) {
    const task = r.task
    if ((task.passive || 0) > 0 || task.appliance || applianceNeed(task)) return true
    const keys = predKeys(r)
    // a container of its own ties something up only when it is short: the result keeps, so it is made now unless the
    // container is wanted by steps due before this one (the onions sit in a bowl the kitchen has plenty of)
    return (task.tools || []).some((need) => need.mode === 'reserved' && !tools.all(need.type).some((i) => i.binding && keys.has(i.binding)) && containerShort(r, need))
  }
  /** Whether taking a fresh container of `need.type` now leaves too few for the pending steps due before `r`. */
  function containerShort(r, need) {
    const all = tools.all(need.type)
    const free = all.filter((i) => i.binding === null).length
    let wanted = 0
    for (const x of rt.values()) {
      if (x === r || x.status !== 'pending' || x.isCleaning || !(x.window.LS < r.window.LS)) continue
      const n = (x.task.tools || []).find((u) => u.type === need.type && u.mode === 'reserved')
      if (!n) continue
      const keys = predKeys(x)
      if (all.some((i) => i.binding && keys.has(i.binding))) continue
      wanted += Math.max(1, n.qty || 1)
    }
    return free - Math.max(1, need.qty || 1) < wanted
  }
  /** When to look again at a task held back by its station: a place frees, or a pinned step there is over. */
  function stationRetryAt(task, t) {
    const sn = stationNeed(task)
    let at = stations.nextFreeTime(sn, t)
    for (const x of rt.values()) if (x.status === 'pending' && x.fixedStart !== null && x.fixedStart !== undefined && stationNeed(x.task) === sn && x.fixedStart + (x.task.active || 0) > t) at = Math.min(at, x.fixedStart + (x.task.active || 0))
    for (const b of pinnedDone(sn)) if (b.end > t) at = Math.min(at, b.end)
    return at
  }

  function laneBlockOverlap(p, s, e, { soft = false } = {}) {
    // checks (a glance at the pot) are soft blocks: work that can be interrupted anywhere may overlap them
    const hits = p.blocked.filter((b) => b.start < e && s < b.end && !(soft && String(b.uuid).includes('@check')))
    if (!hits.length) return null
    return hits.reduce((a, b) => (b.start < a.start ? b : a))
  }

  function makeCleaningTask(instance, needingTask, t, id = `clean:${instance.id}:${++seq}`) {
    const level = instance.state === 'wash' ? 'wash' : 'rinse'
    const active = cleanSeconds[level]
    const task = {
      id, dishId: needingTask ? needingTask.dishId : null, recipeTaskId: null, operation: 'clean',
      title: `Wash ${instance.type}`, instructions: `${level === 'wash' ? 'Wash' : 'Rinse'} the ${instance.type} (${instance.id})${needingTask ? ` so it is ready for ${needingTask.title.toLowerCase()}` : ''}`,
      units: 1, unitStream: null, batch: null, active, passive: 0, timeModel: 'fixed', perUnit: 0,
      attention: 'attended', divisible: 'none', preemptible: 'anywhere', resumeCost: 10, completion: null,
      context: { dish: needingTask ? needingTask.dishId : 'kitchen', station: 'sink', tool: instance.type }, tedium: 1.5, requires: [],
      tools: [], appliance: null, returnsTools: [], hold: INF, outputs: [], inputs: [], kind: 'work',
    }
    const needW = needingTask ? rt.get(needingTask.id).window : null
    const r = {
      id, task, status: 'pending', start: null, activeEnd: null, end: null, participant: null, chunks: null,
      fixedStart: null, fixedParticipant: null, waitedFor: null, readySince: t, isCleaning: true, cleans: instance, needing: needingTask || null,
      window: { ES: t, LS: needW && Number.isFinite(needW.LS) ? needW.LS - active : t + 3600, LF: INF, r: -INF, anchored: false, duration: active, slack: INF },
      boundTools: [],
    }
    instance.cleaningScheduled = true
    extra.push(r)
    rt.set(id, r)
    pred.set(id, []); succ.set(id, [])
    return r
  }

  // ---- wash-ups -------------------------------------------------------------------------------------------
  // Whoever washes up washes everything that is waiting to be washed when they start (p.washQueue), one cleaning
  // item per tool, back to back: nobody has to pick which dishes to do. A tool needed sooner, while a wash-up is under
  // way, is added to it (washed next, and the item says so); anything dirtied meanwhile waits for the next wash-up.
  const washable = (i, t) => i.binding === null && i.busyUntil <= t + 1e-9 && i.state !== 'clean'
  function soonestNeed(type) {
    let best = INF
    for (const x of rt.values()) if (x.status === 'pending' && !x.isCleaning && (x.task.tools || []).some((u) => u.type === type)) best = Math.min(best, x.window.LS)
    return best
  }
  const needBy = (e) => (e.needing ? rt.get(e.needing.id)?.window.LS ?? INF : INF)
  function sortQueue(q) {
    return q.sort((a, b) => needBy(a) - needBy(b) || soonestNeed(a.inst.type) - soonestNeed(b.inst.type) || a.inst.dirtySince - b.inst.dirtySince || byId(a.inst.id, b.inst.id))
  }
  // "the bowl, 4 spoons and the saucepan", in washing order
  const PLURAL = { knife: 'knives' }
  const toolList = (list) => {
    const counts = new Map()
    for (const i of list) counts.set(i.type, (counts.get(i.type) || 0) + 1)
    const names = [...counts].map(([type, n]) => {
      const name = type.replace(/-/g, ' ')
      return n === 1 ? `the ${name}` : `${n} ${PLURAL[name] || (/(s|sh|ch|x)$/.test(name) ? `${name}es` : `${name}s`)}`
    })
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
  }
  /** `r` (a cleaning task just placed on p) starts a wash-up: everything else waiting to be washed joins it. */
  function startWashUp(r, p, item) {
    const run = { id: `wash-up:${r.id}`, count: 1 }
    r.washUp = run
    item.washUp = { id: run.id, index: 1 }
    const queue = []
    // washing-up somebody asked for that nobody has started yet goes into this one
    for (const x of [...rt.values()]) {
      if (x === r || !x.isCleaning || x.status !== 'pending') continue
      queue.push({ inst: x.cleans, needing: x.needing, added: false })
      rt.delete(x.id); pred.delete(x.id); succ.delete(x.id)
      const k = extra.indexOf(x)
      if (k >= 0) extra.splice(k, 1)
    }
    for (const i of tools.dirtyInstances()) if (i !== r.cleans && washable(i, r.start) && !i.cleaningScheduled) { i.cleaningScheduled = true; queue.push({ inst: i, needing: null, added: false }) }
    p.washQueue = sortQueue(queue)
    p.washRun = run
    if (queue.length) {
      item.title = 'Wash up'
      item.instructions = `Wash up what is waiting by the sink: ${toolList([r.cleans, ...queue.map((e) => e.inst)])}. First: ${item.instructions.charAt(0).toLowerCase()}${item.instructions.slice(1)}`
    }
  }
  function endWashUp(p) {
    for (const e of p.washQueue || []) e.inst.cleaningScheduled = false
    p.washQueue = []
    p.washRun = null
  }
  const washingUp = (p, t) => !!p.washRun && (p.washQueue.length > 0 || p.freeAt > t + 1e-9)
  /** Ask for a tool to be washed for `needingTask`: added to a wash-up under way, else a cleaning task of its own. */
  function requestCleaning(inst, needingTask, t) {
    const p = participants.find((q) => washingUp(q, t))
    if (!p) return makeCleaningTask(inst, needingTask, t)
    // (one tool per waiting step: it asks again each round until the one it got is washed)
    if (needingTask && (p.washQueue.some((e) => e.needing === needingTask && e.inst.type === inst.type) || [...rt.values()].some((x) => x.isCleaning && x.needing === needingTask && x.cleans.type === inst.type && x.status === 'placed' && x.activeEnd > t + 1e-9))) return null
    inst.cleaningScheduled = true
    p.washQueue = sortQueue([...p.washQueue.filter((e) => e.inst !== inst), { inst, needing: needingTask, added: true }])
    return null
  }
  /** A tool `task` waits for is in a wash-up's queue, behind others: it goes to the front. */
  function promoteQueued(type, task, t) {
    for (const p of participants) {
      if (!washingUp(p, t)) continue
      const e = p.washQueue.find((x) => x.inst.type === type)
      if (!e || e.needing) continue
      e.needing = task
      sortQueue(p.washQueue)
    }
  }
  /** Ready work that would be late if it waited `d` seconds (a wash-up item): its latest start is that close. */
  function dueWithin(t, d) {
    for (const x of rt.values()) {
      if (x.status !== 'pending' || x.isCleaning || x.task.kind === 'sink' || x.fixedStart !== null) continue
      // (food for an appliance that is free now goes in now: the hot oven does not wait for the washing-up)
      const an = applianceNeed(x.task)
      if (!(x.window.LS <= t + d + 1e-9) && !(an && x.task.operation !== 'preheat-oven' && applianceSlotsFor(x, an, t))) continue
      if (Number.isFinite(x.window.r) && x.window.r > t + 1e-9) continue
      const pr = predsSatisfiedAt(x)
      if (pr !== null && pr <= t + 1e-9) return true
    }
    return false
  }
  /**
   * Washers whose last item is over take the next tool in their queue. A washer with work due that cannot wait for
   * the next item steps away (`washPaused`, free for other work this round) and comes back to the wash-up after.
   */
  function continueWashUps(t, { yieldToDue = true } = {}) {
    let placed = false
    for (const p of participants) {
      if (!p.washRun || p.freeAt > t + 1e-9) continue
      if (!yieldToDue && !p.washPaused) continue
      p.washPaused = false
      while (p.washQueue.length) {
        const e = p.washQueue[0]
        if (!washable(e.inst, t)) { p.washQueue.shift(); if (e.inst.state !== 'clean') e.inst.cleaningScheduled = false; continue }
        break
      }
      if (!p.washQueue.length) { p.washRun = null; continue }
      const e = p.washQueue[0]
      const next = cleanSeconds[e.inst.state === 'wash' ? 'wash' : 'rinse'] / p.speed + (policy.switchMatrix?.any ?? 10)
      if (yieldToDue && !e.needing && dueWithin(t, next)) { p.washPaused = true; continue }
      const c = makeCleaningTask(e.inst, e.needing, t)
      // one wash after another at the sink is one activity: only picking up the next thing
      const setup = policy.switchMatrix?.any ?? 10
      // a timer of theirs, or a step pinned to the sink, ends the wash-up: what is left waits for the next one
      if (laneBlockOverlap(p, t, t + setup + (c.task.active || 0) / p.speed) || freeStationPlaces(c.task, t, c) < 1) {
        rt.delete(c.id); pred.delete(c.id); succ.delete(c.id); extra.splice(extra.indexOf(c), 1)
        endWashUp(p)
        continue
      }
      p.washQueue.shift()
      c.washUp = p.washRun
      const item = place(c, p, t, { setupSeconds: setup })
      item.washUp = { id: p.washRun.id, index: ++p.washRun.count }
      if (e.added) {
        const why = e.needing ? ` for ${e.needing.title.toLowerCase()}` : ''
        item.instructions = `Added to your wash-up: the ${e.inst.type.replace(/-/g, ' ')} is needed${why}, wash it next. ${item.instructions}`
        item.addedToWashUp = true
      }
      placed = true
    }
    return placed
  }

  function chooseHolder(r, endTime, dur, appointmentUuid = null, lead = policy.leadSeconds) {
    let best = null, bestCost = INF
    for (const p of participants) {
      p.timers = p.timers.filter((x) => x.firesAt > r.activeEnd)
      if (p.timers.length >= p.maxTimers) continue
      if (!availableThrough(p, endTime - lead, endTime + dur)) continue
      if (laneBlockOverlap(p, endTime - lead, endTime + dur)) continue
      // free in time to walk up; whoever placed the task may come straight from it, not from other work
      if (p.freeAt > Math.max(endTime - lead, p.id === r.participant ? r.activeEnd : -INF) + 1e-9) continue
      const exp = Math.max(1, expected[p.id])
      let cost = policy.weights.fair * 60 * ((loads[p.id] || 0) - exp) / exp
      cost += 10 * p.timers.length
      // prefer whoever placed the task (they know the oven) unless overloaded
      if (p.id === r.participant) cost -= 10
      // stability: keep the holder the previous plan had (spec §6.2)
      if (appointmentUuid && preferAssignments.get(appointmentUuid) === p.id) cost -= stableBonus
      if (cost < bestCost) { bestCost = cost; best = p }
    }
    return best
  }

  function placeAppointment(r) {
    const c = r.task.completion
    if (!c || !(r.task.passive > 0) || c.urgency === 'relaxed') return
    if (r.task.passive < (policy.minAppointmentPassiveSeconds ?? 180)) {
      // too short to walk away from: the participant waits by the pan
      const p = pById.get(r.participant)
      if (p) { p.freeAt = Math.max(p.freeAt, r.end); p.load += (r.end - r.activeEnd) * 0.5; loads[p.id] = p.load }
      return
    }
    // successor that is the completion follow-up (take-out) when short; otherwise synthetic item
    const fsSucc = (succ.get(r.id) || []).filter((e) => e.kind === 'fs').map((e) => rt.get(e.to)).filter((s) => s && s.status === 'pending')
    // the follow-up may have other predecessors (the mise en place set-up of the counter) as long as they are already
    // placed and over by the time the timer fires: otherwise the take-out drifts away from the timer, and whatever is
    // in the oven stays there while the appointment only says "it is done"
    const waitsOnlyForUs = (s) => (pred.get(s.id) || []).every((e) => {
      if (e.from === r.id) return true
      const p = rt.get(e.from)
      if (!p || p.status === 'pending') return false
      return (e.kind === 'stream' ? streamStartAt(e, p) : p.end) <= Math.max(r.end, now0) + 1e-9
    })
    const follow = fsSucc.filter((s) => s.task.kind !== 'sink' && !s.task.putBack && (s.task.active || 0) <= APPOINTMENT_MAX_ACTIVE && waitsOnlyForUs(s)).sort((a, b) => byId(a.id, b.id))[0] || null
    // a timer that ended before now (a re-plan): its follow-up is due now; without one there is nothing left to pin
    if (r.end <= now0 && !follow) return
    const due = Math.max(r.end, now0)
    const dur = follow ? (follow.task.active || c.duration || 30) : (c.duration || 30)
    const uuidFor = follow ? follow.id : `${r.id}@done`
    let lead = Math.min(policy.leadSeconds, due - now0)
    let holder = chooseHolder(r, due, dur, uuidFor, lead)
    let at = due
    if (!holder) {
      // another take-out at about the same moment (two sheets put in a minute apart by one cook): a shorter walk-up,
      // or this one right after it within the completion's late tolerance, rather than leaving it to an interrupt
      const late = c.late ?? 60
      const ends = [...new Set(participants.flatMap((p) => p.blocked.filter((b) => b.end > due - policy.leadSeconds && b.end <= due + late + 1e-9).map((b) => b.end)))].sort((a, b) => a - b)
      for (const e of ends) {
        const tryAt = Math.max(due, e)
        const tryLead = Math.max(0, tryAt - e)
        holder = chooseHolder(r, tryAt, dur, uuidFor, tryLead)
        if (holder) { at = tryAt; lead = tryLead; break }
      }
    }
    if (!holder) {
      diagnostics.push({ code: 'NO_APPOINTMENT_HOLDER', message: `Nobody is free to handle the end of '${r.task.title}'; it will be an interrupt.`, task: r.id })
      return
    }
    holder.timers.push({ firesAt: r.end, taskId: r.id })
    holder.blocked.push({ start: at - lead, end: at + dur / holder.speed, uuid: uuidFor })
    if (follow) {
      follow.fixedStart = at
      follow.fixedParticipant = holder.id
      follow.appointmentFor = r.id
      r.appointment = { holder: holder.id, uuid: follow.id, dur }
    } else {
      r.appointment = { holder: holder.id, uuid: `${r.id}@done`, dur, synthetic: true }
    }
    // monitored: periodic checks
    if (r.task.attention === 'monitored' && r.task.checkInterval > 0) {
      for (let k = r.activeEnd + r.task.checkInterval; k < r.end - 1; k += r.task.checkInterval) {
        const d = r.task.checkDuration || 10
        if (holder.freeAt > k + 1e-9 || laneBlockOverlap(holder, k, k + d)) continue
        holder.blocked.push({ start: k, end: k + d, uuid: `${r.id}@check${Math.round(k)}` })
        items.push(itemFor({ uuid: `${r.id}@check${Math.round(k)}`, taskId: r.id, kind: 'check', participantId: holder.id, start: k, end: k + d, title: `Check: ${r.task.title}`, instructions: `Have a look: ${r.task.instructions || r.task.title}`, task: r.task, window: { earliest: k - r.task.checkInterval / 2, latest: k + r.task.checkInterval / 2 }, urgency: 'timed' }))
      }
    }
    if (r.appointment.synthetic) {
      items.push(itemFor({ uuid: r.appointment.uuid, taskId: r.id, kind: 'appointment', participantId: holder.id, start: at, end: at + dur / holder.speed, title: `Finish: ${r.task.title}`, instructions: doneText(r), task: r.task, window: { earliest: r.end - (c.early || 0), latest: r.end + (c.late || 60) }, urgency: c.urgency, timer: { title: r.task.title, durationSeconds: r.task.passive, firesAt: r.end } }))
    }
  }

  /** What to do when a timer ends and no short follow-up step is pinned to it: say what is over and what comes next. */
  function doneText(r) {
    const next = (succ.get(r.id) || []).filter((e) => e.kind === 'fs').map((e) => rt.get(e.to)).filter((x) => x && x.task.kind !== 'sink' && !x.task.putBack).sort((a, b) => byId(a.id, b.id))[0]
    const serves = (succ.get(r.id) || []).some((e) => rt.get(e.to)?.task.kind === 'sink')
    const then = next ? ` Next: ${next.task.instructions || next.task.title}` : serves ? ' It is ready to serve.' : ''
    return `The time is up: ${r.task.title}.${then}`
  }

  /** A chunk's instructions name the units it covers, so the cook handles that part only ("… (buns 1–32 of 64)"). */
  function withUnits(task, from, to) {
    const word = task.unitStream ? (/s$/.test(task.unitStream) ? task.unitStream : `${task.unitStream}s`) : 'units'
    const range = from === to ? `${word.replace(/s$/, '')} ${from}` : `${word} ${from}–${to}`
    return `${task.instructions || task.title} (${range} of ${task.units})`
  }

  function itemFor(x) {
    return {
      uuid: x.uuid, taskId: x.taskId, kind: x.kind, participantId: x.participantId, start: x.start, end: x.end,
      status: 'planned', title: x.title, instructions: x.instructions, dishId: x.task ? x.task.dishId : null,
      context: x.task ? { dish: x.task.dishId || x.task.context?.dish || null, station: x.task.context?.station || 'counter', tool: x.task.context?.tool || null, activity: isMeasuringTask(x.task) ? 'measure' : null } : null,
      units: x.units || null, inputsFrom: [], outputsTo: [], preemptible: x.task ? x.task.preemptible || 'never' : 'never',
      urgency: x.urgency || null, window: x.window || null, timer: x.timer || null, dependencies: x.dependencies || [],
      tools: x.tools || [], passiveUntil: x.passiveUntil || null, setupSeconds: x.setupSeconds || 0, waitedFor: x.waitedFor || null,
    }
  }

  /**
   * Take the tool instances of a step that runs from `start` (hands-on until `activeEnd`, over at `end`): the chosen
   * `bindings`, and the containers its inputs are in. Returns the item's tool list. Used when a step is placed and when
   * the steps already done or under way are replayed for a re-plan.
   */
  function bindTools(r, bindings, start, activeEnd, end) {
    const task = r.task
    const toolRefs = []
    const firstOut = task.outputs && task.outputs[0] ? task.outputs[0].id : null
    const myKey = firstOut ? bindKey(task, firstOut) : carrierKey(task, 'x')
    const returns = new Set(task.returnsTools || [])
    for (const b of bindings || []) {
      const inst = b.instance
      const isCarrier = carrierTypes.has(b.type)
      let binding = null
      if ((b.reserved || b.inherited || isCarrier) && !returns.has(b.type)) binding = myKey
      const until = binding ? end : activeEnd
      tools.acquire(inst, { until, binding })
      if (binding) inst.filledBy = task
      // a tool this task returns (empties) is no longer bound to the input it held
      if (!binding) inst.binding = null
      inst.lastUse = { dishId: task.dishId, recipeTaskId: task.recipeTaskId, unitStream: task.unitStream || null, station: task.context?.station || null, feeds: (succ.get(r.id) || []).filter((e) => e.kind !== 'maxlag').map((e) => e.to) }
      if (!b.again) r.boundTools.push({ instance: inst, soil: b.soil, binding, reserved: !!binding, type: b.type, returned: returns.has(b.type) })
      toolRefs.push({ type: b.type, instanceId: inst.id })
    }
    // tools bound to our inputs that we do not list: carriers travel with the food; other reserved tools are freed now
    const keys = predKeys(r)
    const listed = new Set((task.tools || []).map((x) => x.type))
    const carriedCount = {}
    for (const list of tools.instances.values()) for (const inst of list) {
      if (r.task.putBack || !inst.binding || !keys.has(inst.binding) || listed.has(inst.type) || r.boundTools.some((b) => b.instance === inst)) continue
      if (returns.has(inst.type)) {
        // the bowl the dough was split from goes back only with the last batch that takes from it: a later batch of
        // the same step still needs it (and what is in it)
        const siblings = batchSiblings(r)
        if (siblings.some((x) => x.status === 'pending' && predKeys(x).has(inst.binding))) {
          tools.acquire(inst, { until: end })
          r.boundTools.push({ instance: inst, soil: 'none', binding: inst.binding, reserved: true, type: inst.type, kept: true, released: true })
          toolRefs.push({ type: inst.type, instanceId: inst.id })
          continue
        }
        const lastEnd = Math.max(end, ...siblings.filter((x) => x.status !== 'pending' && x.end !== null).map((x) => x.end))
        tools.release(inst, lastEnd, 'none', { unbind: true }); r.boundTools.push({ instance: inst, soil: 'none', binding: null, reserved: false, type: inst.type, returned: true, released: true }); toolRefs.push({ type: inst.type, instanceId: inst.id }); continue
      }
      const lastStep = (succ.get(r.id) || []).some((e) => { const x = rt.get(e.to); return x && x.task.kind === 'sink' })
      if (carrierTypes.has(inst.type) || lastStep) {
        // the last step of a dish carries the container the food is in on to the serve
        if (carrierTypes.has(inst.type)) {
          carriedCount[inst.type] = (carriedCount[inst.type] || 0) + 1
          if (carriedCount[inst.type] > carriersNeeded(task, inst.type)) { carriedCount[inst.type]--; continue }
        }
        tools.acquire(inst, { until: end, binding: myKey })
        r.boundTools.push({ instance: inst, soil: 'none', binding: myKey, reserved: true, type: inst.type, carried: true })
        toolRefs.push({ type: inst.type, instanceId: inst.id })
      } else {
        // The scheduler follows the food (a container is occupied from the step that fills it until a step empties it
        // or the dish is served). This step takes from a container it does not name:
        // - other steps still take from it too: it stays as it is, whoever empties it is the last of them;
        // - a measured amount is poured in, and a step that names a container of its own moves the food there: the
        //   old one is empty (and dirty) when this step is over;
        // - otherwise the step works on the food where it is, and its result is in that container.
        const shared = [...rt.values()].some((x) => x !== r && x.status === 'pending' && x.task.kind !== 'sink' && predKeys(x).has(inst.binding))
        const emptied = isMeasuringTask(inst.filledBy) || (task.tools || []).some((x) => x.mode === 'reserved')
        toolRefs.push({ type: inst.type, instanceId: inst.id })
        if (shared) tools.acquire(inst, { until: activeEnd })
        else if (emptied) tools.release(inst, activeEnd, inst.state === 'clean' ? 'rinse' : 'none', { unbind: true })
        else {
          tools.acquire(inst, { until: end, binding: myKey })
          inst.filledBy = task
          r.boundTools.push({ instance: inst, soil: 'none', binding: myKey, reserved: true, type: inst.type, carried: true })
        }
      }
    }
    return toolRefs
  }

  function place(r, p, t, { units = null, chunkIndex = null, chunkOf = null, fixed = false, setupSeconds = null } = {}) {
    const task = r.task
    const setup = fixed ? 0 : setupSeconds ?? switchSeconds(p.lastContext, contextOf(task), policy.switchMatrix)
    const s = fixed ? t : t + setup
    const unitsHere = units ?? task.units
    let active = task.active || 0
    if (units !== null && task.units > 0 && task.timeModel === 'per-unit') active = (task.perUnit || 0) * units
    else if (units !== null && task.units > 0) active = active * (units / task.units)
    const a = active / p.speed
    let activeEnd = s + a
    let end = activeEnd + (task.passive || 0)
    // stream finish-to-finish lag
    for (const e of pred.get(r.id) || []) {
      if (e.kind === 'stream') {
        const pr = rt.get(e.from)
        if (pr && pr.end !== null) {
          const minEnd = streamEndAt(e, pr)
          if (activeEnd < minEnd) { activeEnd = minEnd; end = activeEnd + (task.passive || 0) }
        }
      }
    }
    const toolRefs = bindTools(r, requiredToolBindings(r, t).bindings, s, activeEnd, end)
    const an = applianceNeed(task)
    if (an) {
      const held = heldForUs(r, an)
      const until = task.operation === 'preheat-oven' ? activeEnd : keepsAppliance(r, an) ? INF : end
      for (const slot of held) appliances.handOver(slot, { until, holder: r.id })
      const slots = held.length ? [] : appliances.freeSlots(an.type, t, an.mode, task.operation === 'preheat-oven' ? 1 : an.slots) || []
      for (const slot of slots) appliances.acquire(an.type, slot, { until, holder: r.id, mode: an.mode })
      if (task.operation === 'preheat-oven' && an.mode) r.setsMode = an
    }
    const hn = holdingNeed(task)
    if (hn) { const slot = stations.freeSlot(hn, t); if (slot) stations.acquire(slot, end) }
    const sn = stationNeed(task)
    if (sn) { const slot = stations.freeSlot(sn, t); if (slot) stations.acquire(slot, activeEnd) }
    for (const seg of accessPlan(task, s, activeEnd - s)) {
      if (!placeBusy.has(seg.place)) placeBusy.set(seg.place, [])
      placeBusy.get(seg.place).push({ start: seg.start, end: seg.end, participantId: p.id, uuid: chunkIndex !== null ? `${r.id}/c${chunkIndex}` : r.id })
    }

    r.status = 'placed'; r.start = s; r.activeEnd = activeEnd; r.end = end; r.participant = p.id; r.ownActive = a
    p.freeAt = Math.max(p.freeAt, activeEnd)
    if (isMeasuringTask(task)) measuring.owner = p.id
    p.lastContext = contextOf(task)
    p.load += (active * (task.tedium || 1)) + setup
    loads[p.id] = p.load
    p.lastItemEnd = activeEnd

    const uuid = chunkIndex !== null ? `${r.id}/c${chunkIndex}` : r.id
    const item = itemFor({
      uuid, taskId: r.id, kind: r.isCleaning ? 'cleaning' : (fixed && r.appointmentFor ? 'appointment' : 'work'), participantId: p.id, start: s, end: activeEnd,
      title: task.title, instructions: chunkIndex !== null ? withUnits(task, chunkOf.from, chunkOf.to) : task.instructions, task,
      units: chunkIndex !== null ? { from: chunkOf.from, to: chunkOf.to, of: task.units } : (task.units > 1 && task.unitStream ? { from: 1, to: task.units, of: task.units } : null),
      dependencies: (pred.get(r.id) || []).map((e) => e.from), tools: toolRefs, passiveUntil: task.passive > 0 ? end : null,
      urgency: fixed && r.appointmentFor ? rt.get(r.appointmentFor).task.completion.urgency : null,
      // measured from the timer, not from a take-out that follows another one
      window: fixed && r.appointmentFor ? { earliest: rt.get(r.appointmentFor).end - (rt.get(r.appointmentFor).task.completion.early || 0), latest: rt.get(r.appointmentFor).end + (rt.get(r.appointmentFor).task.completion.late || 60) } : null,
      timer: null,
      setupSeconds: setup, waitedFor: r.waited || null,
    })
    if (setup > 0) item.setupSeconds = setup
    item.preemptible = task.preemptible || 'never'
    if (fixed && r.appointmentFor) item.appointmentFor = r.appointmentFor // the timed task this step follows
    // Hand-over at a storage place: nobody marks "done at the drawer", so a step that follows someone else there says
    // to go when they have finished (spec §3.10). `after.until` is when they are expected to leave.
    const after = handOverFor(task, p.id, s, activeEnd - s)
    if (after) {
      item.after = after
      const who = (participants.find((q) => q.id === after.participantId) || {}).name || 'the others'
      const text = item.instructions || ''
      item.instructions = `When ${who} has finished at ${after.placeName}, ${text.charAt(0).toLowerCase()}${text.slice(1)}`
    }
    items.push(item)
    r.item = item
    if (r.isCleaning && !r.washUp && policy.washUps !== false) startWashUp(r, p, item)
    return item
  }

  /** Other batch instances of the same recipe step (same dish). */
  function batchSiblings(r) {
    if (!r.task.batch) return []
    if (!r._siblings) r._siblings = [...rt.values()].filter((x) => x !== r && x.task.batch && x.task.dishId === r.task.dishId && x.task.recipeTaskId === r.task.recipeTaskId)
    return r._siblings
  }

  /** Release a step's tools at its end; a container stays with the result while a later step needs it. */
  function releaseTools(r) {
    const task = r.task
    const returns = new Set(task.returnsTools || [])
    const hasSuccessors = (succ.get(r.id) || []).some((e) => { const s = rt.get(e.to); return s && s.task.kind !== 'sink' })
    // the last step of a dish: its container holds the finished food until the serve (released when the sink is placed)
    const feedsSink = (succ.get(r.id) || []).some((e) => { const s = rt.get(e.to); return s && s.task.kind === 'sink' })
    for (const b of r.boundTools) {
      const inst = b.instance
      if (b.released) continue
      if (!b.reserved && r.activeReleased) continue // already released at the end of the active phase; it may be in use again
      if (b.reserved && !returns.has(inst.type) && (hasSuccessors || feedsSink)) {
        // the tool stays with the result until a consumer takes it (and either carries it on, returns it or frees it);
        // a streaming consumer may already have re-bound it, so never overwrite the binding here
        if (inst.binding === null) inst.binding = b.binding
        inst.busyUntil = Math.max(inst.busyUntil, r.end)
        if (b.soil !== 'none' && inst.state === 'clean') { inst.state = b.soil; inst.dirtySince = r.end }
        continue
      }
      tools.release(inst, b.reserved ? r.end : r.activeEnd, b.soil, { unbind: true })
    }
  }

  function finish(r, t) {
    // release resources at the task's end (called when the clock passes r.end)
    releaseTools(r)
    if (r.setsMode) appliances.setMode(r.setsMode.type, r.setsMode.mode)
    if (r.isCleaning && r.cleans) tools.markCleaned(r.cleans, r.activeEnd)
    r.status = 'done'
    // tighten consumers for freshness
    for (const e of succ.get(r.id) || []) {
      if (e.kind === 'maxlag') {
        const s = rt.get(e.to)
        if (s && s.status === 'pending') s.window = tightenForHold(s.window, r.end, e.hold)
      }
    }
  }

  function releaseDueTasks(t) {
    for (const r of rt.values()) {
      if (r.status === 'placed' && r.end <= t + 1e-9) finish(r, t)
      else if (r.status === 'placed' && r.activeEnd <= t + 1e-9 && !r.activeReleased) releaseActive(r)
    }
  }
  /** The hands-on part is over: the tools that do not stay with the result are free (and dirty). */
  function releaseActive(r) {
    r.activeReleased = true
    for (const b of r.boundTools) if (!b.reserved) tools.release(b.instance, r.activeEnd, b.soil, { unbind: true })
  }

  /**
   * Tools of the past and the present (spec §6.2): the steps already done or under way are replayed in the order they
   * happened, with the instances they really took (`tools` of the frozen entries; chosen afresh when a caller gives
   * none), through the same rules as a planned step. The re-plan then starts from the kitchen as it is: which bowl
   * holds what, what is dirty, what is being washed.
   */
  function replayFrozenTools() {
    const steps = [...rt.values()].filter((r) => r.frozenItem)
    const real = new Map(steps.map((r) => [r, r.status]))
    for (const r of steps) r.status = 'pending' // as it was when the steps before it took their tools
    const events = [] // releases before takes at the same moment, except a step's own
    for (const r of steps) {
      events.push({ at: r.start, order: 2, run: () => {
        r.status = real.get(r)
        const used = r.frozenItem.tools
        bindTools(r, used ? recordedBindings(r, used) : requiredToolBindings(r, r.start).bindings, r.start, r.activeEnd, r.end)
      } })
      if (r.activeEnd <= now0 + 1e-9) events.push({ at: r.activeEnd, order: r.activeEnd > r.start ? 0 : 3, run: () => releaseActive(r) })
      if (r.end <= now0 + 1e-9) events.push({ at: r.end, order: r.end > r.start ? 1 : 4, run: () => releaseTools(r) })
    }
    for (const d of frozenCleaning) {
      const m = /^clean:(.+):(\d+)$/.exec(d.taskId || d.uuid || '')
      if (!m) continue
      seq = Math.max(seq, Number(m[2])) // new washing-up never takes the id of one that happened
      const inst = tools.all(m[1].split('#')[0]).find((i) => i.id === m[1])
      if (!inst) continue
      if (d.done) { events.push({ at: d.end, order: 1, run: () => tools.markCleaned(inst, d.end) }); continue }
      events.push({ at: d.start, order: 2, run: () => {
        // somebody is washing it: they are busy and it is not free until they are done
        const r = makeCleaningTask(inst, null, d.start, m[0])
        const p = pById.get(d.participantId)
        r.status = 'placed'; r.start = d.start; r.activeEnd = r.end = now0 + Math.max(0, d.remainingActive || 0); r.participant = d.participantId
        tools.acquire(inst, { until: r.end })
        if (p) { p.freeAt = Math.max(p.freeAt, r.activeEnd); p.lastContext = contextOf(r.task) }
      } })
    }
    events.sort((a, b) => a.at - b.at || a.order - b.order)
    for (const e of events) e.run()
  }

  /**
   * When the dispatch is stuck, name the containers that ran out: every instance of a type a stuck step needs holds
   * food whose next step is itself stuck. Waiting cannot free them; another instance, or fewer dishes at once, can.
   */
  function containerShortages(stuckRt) {
    const out = []
    const types = [...new Set(stuckRt.map((r) => r.waitedFor?.type).filter((type) => type && tools.all(type).length))].sort(byId)
    for (const type of types) {
      const list = tools.all(type)
      if (!list.every((i) => i.binding !== null)) continue
      const holders = list.map((i) => {
        const filler = [...rt.values()].find((x) => x.boundTools.some((b) => b.instance === i && b.binding === i.binding))
        return `${i.id} from ${filler ? filler.id : i.binding}`
      })
      const waiting = stuckRt.filter((r) => r.waitedFor?.type === type).map((r) => r.id)
      out.push({
        code: 'TOOL_SHORTAGE', tool: type, count: list.length, tasks: waiting,
        message: `Not enough ${type}: the kitchen has ${list.length} and every one holds food that is waiting for a later step (${holders.join('; ')}), while ${waiting.join(', ')} still need${waiting.length === 1 ? 's' : ''} one. Add a ${type}${graph.dishes.length > 1 ? ', or plan fewer dishes at the same time' : ''}.`,
      })
    }
    return out
  }

  replayFrozenTools()
  // a wash-up under way carries on with the tools it had left (online re-plan)
  for (const w of frozen.washUps || []) {
    const p = pById.get(w.participantId)
    if (!p) continue
    const queue = w.instanceIds.map((id) => tools.all(id.split('#')[0]).find((i) => i.id === id)).filter((i) => i && i.state !== 'clean' && !i.cleaningScheduled)
    if (!queue.length) continue
    for (const i of queue) i.cleaningScheduled = true
    p.washRun = { id: w.washUp.id, count: w.washUp.index }
    p.washQueue = queue.map((inst) => ({ inst, needing: null, added: false }))
  }
  // frozen tasks whose passive phase is still running, or over with the follow-up not started, need their completion
  // appointment (take-out) pinned
  for (const r of rt.values()) if (r.frozenItem && r.task.passive > 0) placeAppointment(r)

  // ---- main loop ------------------------------------------------------------------------------------------
  let t = now0
  let guard = 0
  const maxIter = 20000
  const dishServe = {}

  while (guard++ < maxIter) {
    releaseDueTasks(t)
    // a step pinned to a timer (drain the leeks, lift out the chicken) gets its dirty tools washed before the timer
    // rings, not when it rings: otherwise it waits the wash while the food overcooks
    if (policy.cleaning !== 'never') {
      const ahead = cleanSeconds.wash + (policy.switchMatrix?.afterCleaning ?? 30) + 120
      for (const x of rt.values()) {
        if (x.status !== 'pending' || x.fixedStart === null || x.fixedStart === undefined || x.fixedStart <= t || x.fixedStart - t > ahead) continue
        // tool by tool: a container that holds its food (the casserole until the timer) is not waited for here
        const keys = predKeys(x)
        for (const need of x.task.tools || []) {
          const all = tools.all(need.type)
          if (all.some((i) => i.binding && keys.has(i.binding))) continue
          const usable = all.filter((i) => i.binding === null && (i.state === 'clean' || compatibleDirty(i, x.task) || i.cleaningScheduled))
          if (usable.length >= Math.max(1, need.qty || 1)) continue
          const dirty = tools.dirtyCandidate(need.type, t)
          if (!dirty) continue
          const c = requestCleaning(dirty, x.task, t)
          if (c) c.window.LS = Math.min(c.window.LS, x.fixedStart - (c.task.active || 0))
        }
      }
    }
    for (const p of participants) p.timers = p.timers.filter((x) => x.firesAt > t)
    const pending = [...rt.values()].filter((r) => r.status === 'pending')
    if (pending.length === 0) break

    // ready set
    const ready = []
    const waitingTimes = []
    for (const r of pending) {
      const pr = predsSatisfiedAt(r)
      if (pr === null) continue
      if (pr > t + 1e-9) { waitingTimes.push(pr); continue }
      if (r.readySince === null) r.readySince = Math.max(pr, t)
      r.inputsAt = pr
      // cold ingredients go back soon after their last use (graph/mise.js): due from the moment that use is over
      if (r.task.putBack && Number.isFinite(r.task.backWithin) && !Number.isFinite(r.window.LS)) r.window = { ...r.window, LS: pr + r.task.backWithin, LF: pr + r.task.backWithin + r.window.duration }
      if (r.fixedStart !== null) {
        if (r.fixedStart > t + 1e-9) { waitingTimes.push(r.fixedStart); continue }
      } else if (Number.isFinite(r.window.r) && r.window.r > t + 1e-9 && !tripNeededNow(r, t)) { waitingTimes.push(r.window.r); continue }
      else if (!r.window.anchored && !r.isCleaning && !(policy.miseEnPlace && (isMeasuringTask(r.task) || isGatheringTask(r.task) || isSettingUpTask(r.task) || r.task.putBack)) && Number.isFinite(r.window.LS) && tiesUpEarly(r)) {
        // floating work that would tie something up may not start more than a float window before its latest start
        // (spec §5.3); work that only uses its own inputs and hand tools starts when it can
        const earliest = r.window.LS - (policy.floatWindowSeconds ?? 3600)
        if (earliest > t + 1e-9) { waitingTimes.push(earliest); continue }
      }
      ready.push(r)
    }
    ready.sort((a, b) => cmpKey(priorityKey(a), priorityKey(b)))
    // batches of one stage are the same work on different carriers: whatever the priorities (search offsets, hints),
    // the lower batch takes the earliest place among its ready siblings, so sheet 1 is always ahead of sheet 2
    const slotsByStage = new Map()
    ready.forEach((r, i) => {
      if (!r.task.batch || r.fixedStart !== null) return
      const key = `${r.task.dishId}:${r.task.recipeTaskId}`
      if (!slotsByStage.has(key)) slotsByStage.set(key, [])
      slotsByStage.get(key).push(i)
    })
    if (slotsByStage.size) {
      const sorted = ready.slice()
      for (const idx of slotsByStage.values()) {
        const members = idx.map((i) => sorted[i]).sort((a, b) => a.task.batch.index - b.task.batch.index)
        idx.forEach((i, j) => { ready[i] = members[j] })
      }
    }

    let placedAny = continueWashUps(t)
    for (const r of ready) {
      const task = r.task
      if (r.status !== 'pending') continue // placed earlier in this round as a filler
      // What a step waits for is what holds it back in this round. `waited` is the wait that ends if it is placed now:
      // only that one is shown to the cook ("waiting for a free sieve"), not a tool it once waited for before it
      // waited for somebody to be free.
      r.waited = r.waitedFor
      r.waitedFor = null
      const waitFor = (type, resource) => { r.waitedFor = { type, resource, since: r.waited && r.waited.type === type ? r.waited.since : t, beingCleaned: resource === 'tool' && tools.all(type).some((i) => i.cleaningScheduled) } }
      if (task.kind === 'sink') {
        // served when its last steps are over, which in a re-plan after the meal was before now
        const earliest = task.serveWindow ? (task.serveWindow.earliest - session.t0) / 1000 : r.inputsAt
        const st = Math.max(r.inputsAt, earliest)
        r.status = 'placed'; r.start = st; r.activeEnd = st; r.end = st; r.participant = null
        dishServe[task.dishId] = st
        // the dish is served: the containers that held its finished food are free (dirty) from the serve on
        for (const e of pred.get(r.id) || []) {
          const pr = rt.get(e.from)
          if (!pr) continue
          for (const b of pr.boundTools) {
            if (b.released || !b.reserved || b.returned || b.instance.binding !== b.binding) continue
            tools.release(b.instance, st, b.soil, { unbind: true })
            b.released = true
          }
        }
        placedAny = true
        continue
      }
      // fixed appointment follow-ups
      if (r.fixedStart !== null) {
        const p = pById.get(r.fixedParticipant)
        if (!p) continue
        const bind = requiredToolBindings(r, t)
        if (!bind.ok && bind.needsCleaning) { requestCleaning(bind.needsCleaning, task, t); continue }
        if (!bind.ok) { waitFor(bind.missingType, 'tool'); promoteQueued(bind.missingType, task, t); continue }
        // at its booked time the holder's lane is kept free for it; a follow-up that missed that time (it waited for
        // a tool) goes when its holder is free again, never on top of their other work
        if (t > r.fixedStart + 1e-9) {
          const other = laneBlockOverlap(p, t, t + (task.active || 0) / p.speed, { soft: task.preemptible === 'anywhere' })
          const freeAt = Math.max(p.freeAt, other && other.uuid !== r.id ? other.end : -INF)
          if (freeAt > t + 1e-9) { waitingTimes.push(freeAt); continue }
        }
        place(r, p, Math.max(t, r.fixedStart), { fixed: true })
        placedAny = true
        continue
      }
      // resources other than people
      const an = applianceNeed(task)
      if (an && !applianceSlotsFor(r, an, t)) { waitFor(an.type, 'appliance'); waitingTimes.push(appliances.nextFreeTime(an.type, t)); continue }
      const hn = holdingNeed(task)
      if (hn && !stations.freeSlot(hn, t)) { waitFor(hn, 'holding'); waitingTimes.push(stations.nextFreeTime(hn, t)); continue }
      const sn = stationNeed(task)
      if (sn && freeStationPlaces(task, t, r) < 1) { waitFor(sn, 'station'); waitingTimes.push(stationRetryAt(task, t)); continue }
      const pc = task.access ? placeConflict(task, t) : null
      if (pc) { waitFor(pc.place, 'storage'); waitingTimes.push(pc.retry); continue }
      const pinned = pinnedToolConflict(r, t)
      if (pinned) { waitFor(pinned.type, 'tool'); waitingTimes.push(pinned.retry); continue }
      const bind = requiredToolBindings(r, t)
      if (!bind.ok) {
        if (bind.needsCleaning && policy.cleaning !== 'never') { requestCleaning(bind.needsCleaning, task, t); placedAny = true }
        waitFor(bind.missingType, 'tool')
        if (!bind.needsCleaning) promoteQueued(bind.missingType, task, t)
        if (Number.isFinite(bind.waitUntil)) waitingTimes.push(bind.waitUntil)
        continue
      }
      // candidates
      refreshExpected()
      let cands = []
      for (const p of participants) {
        if (p.freeAt > t + 1e-9) continue
        if (p.washQueue && p.washQueue.length && !p.washPaused) continue
        if (p.role === 'cleaner' && !r.isCleaning && policy.cleaning === 'dedicated' && participants.some((q) => q.role !== 'cleaner')) { /* still allowed, cost penalised */ }
        if (task.requires && task.requires.length && p.caps && !task.requires.every((c) => p.caps.has(c))) continue
        const setup = switchSeconds(p.lastContext, contextOf(task), policy.switchMatrix)
        const a = (task.active || 0) / p.speed
        const s = t + setup
        if (!availableThrough(p, s, s + Math.min(a, policy.minChunkSeconds))) continue
        const block = laneBlockOverlap(p, s, s + a, { soft: task.preemptible === 'anywhere' })
        if (block && (task.preemptible === 'never' || !task.preemptible)) {
          if (block.start - s >= policy.minChunkSeconds && a > 0) { /* could do part? not preemptible → no */ }
          continue
        }
        const continuesChain = p.lastContext && p.lastContext.dish === task.dishId && task.unitStream && p.lastContext.station === (task.context?.station || 'counter')
        let cost = assignmentCost({ p, task, setup, loads, expected, policy, isCleaning: !!r.isCleaning, continuesChain })
        // stability hook (online re-plan): the previous plan's assignee within the horizon gets W_stable × 60 off
        if (preferAssignments.size && preferAssignments.get(r.id) === p.id) cost -= stableBonus
        // the measurer stays on measuring while some of it is waiting
        if (!isMeasuringTask(task) && !r.isCleaning && ownsPendingMeasuring(p, ready)) cost += policy.measuringOwnerFocus ?? 90
        cands.push({ p, cost, setup, a, block })
      }
      if (cands.length === 0) continue
      cands.sort((x, y) => x.cost - y.cost || byId(x.p.id, y.p.id))
      if (isMeasuringTask(task)) {
        const choice = measuringChoice(r, task, cands, t)
        if (choice.wait !== undefined) { waitingTimes.push(choice.wait); continue }
        cands = choice.cands
      }

      // chunking of divisible per-unit work: a chunk is placed in one go, so only people with no appointment in the
      // way take one (someone with an appointment ahead may still do the whole task, split around it, below)
      // as many people as there are free places at the task's station (two counter places: two cooks roll at once)
      // ... and as there are sets of the tools each of them works with (one pastry brush: one cook brushes)
      const chunkCands = cands.filter((c) => !c.block).slice(0, Math.max(1, Math.min(freeStationPlaces(task, t, r), toolSets(task, bind.bindings, t))))
      const canChunk = task.divisible === 'units' && task.units > 1 && chunkCands.length > 1 && (task.perUnit || 0) > 0
      const planned = canChunk && Array.isArray(chunkPlan[r.id]) && chunkPlan[r.id].length ? chunkPlan[r.id] : null
      let chunks = null // [{ from, to, cand }]
      if (planned) {
        // Phase D / F hook: honour the planned unit ranges; a chunk goes to its owner when free at t, else to the
        // cheapest free candidate; consecutive chunks that end up with the same participant are merged. A participant
        // may own several ranges that are not next to each other (the cooks who roll sheets 1 and 3 split the dough for
        // them): they do them one after the other, in unit order.
        const free = new Map(chunkCands.map((c) => [c.p.id, c]))
        chunks = []
        for (const ch of planned) {
          const from = Math.max(1, Math.floor(ch.from)), to = Math.min(task.units, Math.floor(ch.to))
          if (to < from) continue
          const cand = free.get(ch.participantId) || chunkCands[Math.min(chunkCands.length - 1, chunks.length)]
          const last = chunks[chunks.length - 1]
          if (last && last.cand === cand && last.to + 1 === from) last.to = to
          else chunks.push({ from, to, cand })
        }
        if (chunks.length) { chunks[0].from = 1; chunks[chunks.length - 1].to = task.units }
        if (chunks.length === 1) {
          // everything ended up with one person: they do the whole task (not whoever is cheapest)
          cands = [chunks[0].cand, ...cands.filter((c) => c !== chunks[0].cand)]
          chunks = null
        } else if (!chunks.length) chunks = null
      }
      if (canChunk && !planned) {
        const best = chunkCands[0]
        const needParallel = Number.isFinite(r.window.LS) && t + best.a > r.window.LS + 1e-9
        const othersIdle = ready.filter((x) => x !== r && x.status === 'pending').length < chunkCands.length - 1
        const maxChunks = Math.max(1, Math.floor((task.active || 0) / policy.minChunkSeconds))
        let k = 1
        if (needParallel) k = Math.min(chunkCands.length, maxChunks, Math.max(2, Math.ceil(best.a / Math.max(1, r.window.LS - t))))
        else if (othersIdle && maxChunks >= 2) k = Math.min(chunkCands.length, maxChunks, 2)
        if (k > 1) {
          const per = Math.floor(task.units / k)
          let from = 1
          chunks = []
          // whoever is at it first takes the first units: the next step is waiting for those
          const first = chunkCands.slice(0, k).sort((a, b) => a.setup - b.setup)
          for (let i = 0; i < k; i++) {
            const n = i === k - 1 ? task.units - per * (k - 1) : per
            chunks.push({ from, to: from + n - 1, cand: first[i] })
            from += n
          }
        }
      }
      if (chunks) {
        r.chunks = []
        const nextAt = new Map() // a participant's next chunk starts when their previous one ends
        for (let i = 0; i < chunks.length; i++) {
          const { from, to, cand } = chunks[i]
          // place each chunk as part of the same runtime; emulate by placing and then merging times
          const saveStart = r.start, saveEnd = r.end, saveActiveEnd = r.activeEnd
          const item = place(r, cand.p, nextAt.get(cand.p.id) ?? t, { units: to - from + 1, chunkIndex: i + 1, chunkOf: { from, to } })
          nextAt.set(cand.p.id, r.activeEnd)
          r.chunks.push({ participant: cand.p.id, from, to, own: r.ownActive, start: r.start, activeEnd: r.activeEnd, end: r.end, item })
          if (i > 0) {
            r.start = Math.min(saveStart, r.start)
            r.activeEnd = Math.max(saveActiveEnd, r.activeEnd)
            r.end = Math.max(saveEnd, r.end)
          }
        }
        r.participant = r.chunks[0].participant
        // a tool the task returns (the bowl the dough is split from) is free only once the last chunk is done
        for (const b of r.boundTools) if (b.returned && b.instance.binding === null) b.instance.busyUntil = Math.max(b.instance.busyUntil, r.end)
        placedAny = true
        if (task.passive > 0) placeAppointment(r)
        continue
      }
      const best = cands[0]
      if (best.block && task.preemptible && task.preemptible !== 'never') {
        // split around the appointment: first part until block.start, remainder after block.end + resume cost
        const firstLen = Math.max(0, best.block.start - (t + best.setup))
        if (firstLen < 30) {
          // not worth starting; wait until after the block
          continue
        }
        const p = best.p
        const total = best.a
        const ratio = Math.min(1, firstLen / total)
        const unitsFirst = task.units > 1 ? Math.floor(task.units * ratio) : null
        // the first part must be over when the appointment starts: at least one whole unit fits, and the step is not
        // one that waits for its supply (its end would be pushed past the appointment); otherwise it waits
        if (unitsFirst !== null && (unitsFirst < 1 || stretchOf(r, p, t, best.setup) > 1e-9)) continue
        // first segment
        const item1 = place(r, p, t, unitsFirst !== null ? { units: unitsFirst, chunkIndex: 1, chunkOf: { from: 1, to: unitsFirst } } : {})
        if (unitsFirst === null) { item1.end = best.block.start; r.activeEnd = best.block.start }
        // second segment as a resume item
        const remaining = unitsFirst !== null ? task.units - unitsFirst : null
        const remA = unitsFirst !== null ? (task.perUnit || 0) * remaining / p.speed : total - firstLen
        // resume after the appointment, and after any later one the remainder would run into
        let resumeStart = best.block.end + (task.resumeCost || 20)
        for (let next; (next = laneBlockOverlap(p, resumeStart, resumeStart + remA, { soft: task.preemptible === 'anywhere' }));) resumeStart = next.end + (task.resumeCost || 20)
        const item2 = itemFor({ uuid: `${r.id}/c2`, taskId: r.id, kind: 'resume', participantId: p.id, start: resumeStart, end: resumeStart + remA, title: task.title, instructions: unitsFirst !== null ? withUnits(task, unitsFirst + 1, task.units) : task.instructions, task, units: unitsFirst !== null ? { from: unitsFirst + 1, to: task.units, of: task.units } : null, dependencies: (pred.get(r.id) || []).map((e) => e.from) })
        items.push(item2)
        r.activeEnd = resumeStart + remA
        r.ownActive = unitsFirst !== null ? (r.ownActive || 0) + remA : total
        r.end = r.activeEnd + (task.passive || 0)
        p.freeAt = r.activeEnd
        p.load += remA
        loads[p.id] = p.load
        placedAny = true
        if (task.passive > 0) placeAppointment(r)
        continue
      }
      if (!best.block && policy.fillStretchedSteps !== false) {
        const filler = fillerFor(r, best, t)
        if (filler) {
          place(filler, best.p, t)
          placedAny = true
          continue // r stays ready; its person comes back to it with time to spare
        }
      }
      place(r, best.p, t)
      placedAny = true
      if (task.passive > 0) placeAppointment(r)
    }

    // a washer who stepped away for due work that somebody else took goes back to the wash-up now
    if (continueWashUps(t, { yieldToDue: false })) placedAny = true

    // fillers: end-of-session cleaning for idle participants
    if (policy.endOfSessionCleaning && policy.cleaning !== 'deferred') {
      for (const p of participants) {
        if (p.freeAt > t + 1e-9) continue
        if (p.role === 'spectator') continue
        if (p.washRun) continue
        if (policy.cleaning === 'dedicated' && p.role !== 'cleaner' && participants.some((q) => q.role === 'cleaner' && q.freeAt <= t + 1e-9)) continue
        const hasReadyWork = ready.some((r) => r.status === 'pending')
        if (hasReadyWork) continue
        const dirty = tools.dirtyInstances().filter((i) => i.binding === null && i.busyUntil <= t && !i.cleaningScheduled)
        if (dirty.length === 0) continue
        // skip instances that are needed soon (a pending task of that type with LS within 2× the clean time) — cleaning them now is still fine, it makes them clean
        dirty.sort((a, b) => a.dirtySince - b.dirtySince || byId(a.id, b.id))
        const inst = dirty[0]
        const m = policy.switchMatrix
        const cleanDur = cleanSeconds[inst.state === 'wash' ? 'wash' : 'rinse'] / p.speed + m.any + (m.otherStation ?? 30) + m.afterCleaning
        if (laneBlockOverlap(p, t, t + cleanDur)) continue
        if (stations.has('sink') && !stations.freeSlot('sink', t)) continue
        const cr = makeCleaningTask(inst, null, t)
        cr.window.LS = t + 3600 * 4
        place(cr, p, t)
        placedAny = true
      }
    }

    // next event time
    let next = INF
    for (const r of rt.values()) {
      if (r.status === 'placed') {
        if (r.activeEnd > t + 1e-9) next = Math.min(next, r.activeEnd)
        if (r.end > t + 1e-9) next = Math.min(next, r.end)
      }
    }
    for (const w of waitingTimes) if (w > t + 1e-9) next = Math.min(next, w)
    // a streaming consumer whose producer was placed in this round becomes ready once the first unit is made, which
    // may be long before the producer ends
    for (const r of rt.values()) {
      if (r.status !== 'pending') continue
      const at = predsSatisfiedAt(r)
      if (at !== null && at > t + 1e-9) next = Math.min(next, at)
    }
    for (const p of participants) {
      if (p.freeAt > t + 1e-9) next = Math.min(next, p.freeAt)
      for (const b of p.blocked) { if (b.start > t + 1e-9) next = Math.min(next, b.start); if (b.end > t + 1e-9) next = Math.min(next, b.end) }
      const ae = nextAvailabilityEdge(p, t)
      if (ae > t + 1e-9) next = Math.min(next, ae)
    }
    for (const r of ready) if (r.status === 'pending' && r.waitedFor) {
      const type = r.waitedFor.type
      next = Math.min(next, tools.nextFreeTime(type, t), appliances.nextFreeTime(type, t), stations.nextFreeTime(type, t))
    }
    if (!placedAny && next === INF) {
      const stuckRt = [...rt.values()].filter((r) => r.status === 'pending')
      const stuck = stuckRt.map((r) => r.id)
      const why = stuckRt.slice(0, 20).map((r) => {
        const unmet = (pred.get(r.id) || []).map((e) => rt.get(e.from)).filter((p) => p && p.status !== 'done').map((p) => p.id)
        const on = r.waitedFor?.type
        return `${r.id}: ${unmet.length ? 'waits for ' + unmet.join(', ') : on ? 'no free ' + on : 'ready but unassignable'}`
      })
      diagnostics.push(...containerShortages(stuckRt))
      diagnostics.push({ code: 'DEADLOCK', message: `Could not schedule ${stuck.length} task(s). ${why.join('; ')}${stuck.length > 6 ? '; …' : ''}`, tasks: stuck })
      break
    }
    if (next === INF) {
      // everything placed but some items still pending? loop again to process releases
      if (!placedAny) break
      continue
    }
    if (next > t) t = next
    else if (!placedAny) t = next + 1
  }

  // ---- blocked items --------------------------------------------------------------------------------------
  for (const r of rt.values()) {
    if (r.status === 'done' || r.status === 'placed') {
      const waited = r.item?.waitedFor
      if (waited && r.participant) {
        const p = pById.get(r.participant)
        const since = waited.since
        const gapStart = Math.max(since, laneEndBefore(p, r.item.start))
        // the wait ends when the step is given out; walking over and setting up after that is not waiting
        const gapEnd = r.item.start - (r.item.setupSeconds || 0)
        if (gapEnd - gapStart >= 60) {
          items.push(itemFor({ uuid: `${r.id}@blocked`, taskId: r.id, kind: 'blocked', participantId: p.id, start: gapStart, end: gapEnd, title: `Waiting for ${waited.type}`, instructions: `Waiting for a ${waited.beingCleaned ? 'clean' : 'free'} ${waited.type} before: ${r.task.title}`, task: r.task, waitedFor: { type: waited.type, resource: waited.resource || 'tool' } }))
        }
      }
    }
  }
  function laneEndBefore(p, before) {
    let e = now0
    for (const it of items) if (it.participantId === p.id && it.kind !== 'blocked' && it.end <= before + 1e-9) e = Math.max(e, it.end)
    return e
  }

  // ---- hand-offs and dependencies -----------------------------------------------------------------------
  for (const r of rt.values()) {
    if (!r.item) continue
    for (const e of pred.get(r.id) || []) {
      const pr = rt.get(e.from)
      if (!pr || !pr.task || pr.task.kind === 'sink') continue
      const outs = (pr.task.outputs || []).map((o) => o.id)
      const consumed = (r.task.inputs || []).filter((i) => outs.includes(i.ref)).map((i) => i.ref)
      for (const outputId of consumed) {
        if (pr.participant && pr.participant !== r.participant) {
          r.item.inputsFrom.push({ outputId, participantId: pr.participant, byTime: pr.end })
          if (pr.item) pr.item.outputsTo.push({ outputId, participantId: r.participant, byTime: pr.end })
        }
      }
    }
  }

  const done = [...rt.values()].every((r) => r.status !== 'pending')
  const dishes = graph.dishes.map((d) => {
    // the spread that matters is between the batches served fresh (those with a hold into the serve, spec §3.8)
    const into = pred.get(d.sinkId) || []
    const held = into.filter((e) => e.kind === 'maxlag')
    const finals = (held.length ? held : into).map((e) => rt.get(e.from)).filter(Boolean)
    const ends = finals.map((f) => f.end).filter((x) => x !== null)
    return { dishId: d.id, plannedServeRel: dishServe[d.id] ?? null, spread: ends.length ? Math.max(...ends) - Math.min(...ends) : 0, lastFinishRel: ends.length ? Math.max(...ends) : null }
  })

  return { items, participants, loads, expected, diagnostics, dishes, done, runtime: rt, log }
}
