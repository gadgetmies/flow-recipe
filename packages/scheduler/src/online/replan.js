// Online re-plan (spec §6.2): freeze the past and the present, re-run the planner from `now`, carry the frozen
// items over, and report a per-participant diff against the previous plan (stability, spec §4.2 term C).

import { plan as runPlanner, checkPlan } from '../planner/index.js'
import { WORK_KINDS, policyOf, allItems, remainingSeconds, sortItems, appointmentOpensAt } from './plan-utils.js'

const FIELD_START_TOLERANCE_MS = 120_000

function isFrozen(it) {
  return it.status === 'done' || it.status === 'started' || it.status === 'paused'
}

/** Items that stand for a graph task (not synthetic completions or checks). */
function representsTask(it) {
  return (it.kind === 'work' || it.kind === 'resume' || it.kind === 'appointment' || it.kind === 'cleaning') && !/@done$|@check\d+$|@blocked$/.test(it.uuid)
}

/**
 * Build the planner's frozen set and the graph overrides for paused tasks from the current plan.
 * @returns {{ frozen: { done: [], running: [] }, graph: object, paused: Map<taskId, Item[]> }}
 */
export function frozenFromPlan(state, now) {
  const items = allItems(state.plan).filter((it) => representsTask(it) && isFrozen(it))
  const byTask = new Map()
  for (const it of items) { if (!byTask.has(it.taskId)) byTask.set(it.taskId, []); byTask.get(it.taskId).push(it) }
  const frozen = { done: [], running: [] }
  const paused = new Map()
  const tasks = { ...state.graph.tasks }
  // the instances a task's items list: the planner replays them, so the re-plan knows which bowl holds what
  const toolsOf = (list) => [...new Map(list.flatMap((it) => it.tools || []).map((t) => [t.instanceId, t])).values()]
  for (const [taskId, list] of byTask) {
    const task = state.graph.tasks[taskId]
    const started = list.filter((it) => it.status === 'started')
    const pausedItems = list.filter((it) => it.status === 'paused')
    const done = list.filter((it) => it.status === 'done')
    // planned chunks of a partly done task count as remaining work of the active holder
    const planned = allItems(state.plan).filter((it) => it.taskId === taskId && representsTask(it) && it.status === 'planned')
    if (started.length) {
      const holder = started[0]
      const remaining = started.reduce((s, it) => s + remainingSeconds(state, it, now), 0) + planned.reduce((s, it) => s + (it.end - it.start) / 1000, 0)
      const entry = { taskId, participantId: holder.participantId, start: Math.min(...list.map((it) => it.actualStart ?? it.start)), remainingActive: remaining, tools: toolsOf([...list, ...planned]) }
      const chunks = chunksOf(state, list, planned, now)
      if (chunks) entry.chunks = chunks
      frozen.running.push(entry)
    } else if (pausedItems.length && task) {
      const pi = pausedItems[0]
      const remainingActive = pi.progress && pi.progress.remainingActive !== undefined ? pi.progress.remainingActive : (pi.end - pi.start) / 1000
      const remainingUnits = pi.progress && pi.progress.done !== null && pi.progress.done !== undefined ? Math.max(1, pi.progress.of - pi.progress.done) : task.units
      const resumeCost = task.resumeCost ?? 20
      tasks[taskId] = { ...task, active: remainingActive + resumeCost, units: remainingUnits, title: task.title, resumeOf: pi.uuid }
      paused.set(taskId, pausedItems)
    } else if (done.length) {
      if (planned.length) {
        // some chunks done, others not started: the rest stays with the first holder as running work
        const entry = { taskId, participantId: done[0].participantId, start: Math.min(...done.map((it) => it.actualStart ?? it.start)), remainingActive: planned.reduce((s, it) => s + (it.end - it.start) / 1000, 0), tools: toolsOf([...list, ...planned]) }
        const chunks = chunksOf(state, list, planned, now, done[0].participantId)
        if (chunks) entry.chunks = chunks
        frozen.running.push(entry)
      } else {
        frozen.done.push({
          taskId, participantId: done[0].participantId,
          start: Math.min(...done.map((it) => it.actualStart ?? it.start)),
          end: Math.max(...done.map((it) => it.passiveUntil ?? it.actualEnd ?? it.end)),
          tools: toolsOf(done),
        })
      }
    }
  }
  frozen.washUps = washUpsUnderWay(state)
  return { frozen, graph: { ...state.graph, tasks }, paused }
}

/**
 * Wash-ups under way (one of their items started or done, others still planned): the washer carries on with the
 * rest, in order, rather than the re-plan scattering it. [{ participantId, washUp, instanceIds }]
 */
function washUpsUnderWay(state) {
  const runs = new Map()
  for (const it of allItems(state.plan)) {
    if (it.kind !== 'cleaning' || !it.washUp) continue
    const key = `${it.participantId}|${it.washUp.id}`
    if (!runs.has(key)) runs.set(key, { participantId: it.participantId, washUp: it.washUp, begun: false, planned: [] })
    const run = runs.get(key)
    if (isFrozen(it)) { run.begun = true; if (it.washUp.index > run.washUp.index) run.washUp = it.washUp } else if (it.status === 'planned') run.planned.push(it)
  }
  return [...runs.values()].filter((r) => r.begun && r.planned.length).map((r) => ({
    participantId: r.participantId, washUp: r.washUp,
    instanceIds: r.planned.sort((a, b) => a.start - b.start).map((it) => String(it.uuid).replace(/^clean:/, '').replace(/:\d+$/, '')),
  }))
}

/**
 * The parts of a chunked task (spec §6.2): each chunk keeps its cook and its units, so a done chunk's units count as
 * made when it was done (the next batch can go on) and a cook still working on their chunk stays busy until it ends.
 * Chunks not started yet go to `holder` (the first cook still at it) after their own work. Times in epoch ms.
 * @returns {Array<{ from, to, participantId, start, activeEnd }> | null} null when the items do not carry unit ranges
 */
function chunksOf(state, list, planned, now, holder = null) {
  const parts = [...list, ...planned]
  if (parts.length < 2 || !parts.every((it) => it.units && Number.isFinite(it.units.from))) return null
  const out = []
  for (const it of list) {
    if (it.status === 'done') out.push({ from: it.units.from, to: it.units.to, participantId: it.participantId, start: it.actualStart ?? it.start, activeEnd: it.actualEnd ?? it.end })
    else if (it.status === 'started') out.push({ from: it.units.from, to: it.units.to, participantId: it.participantId, start: it.actualStart ?? it.start, activeEnd: now + remainingSeconds(state, it, now) * 1000 })
  }
  const who = holder ?? (list.find((it) => it.status === 'started') || list[0]).participantId
  let at = Math.max(now, ...out.filter((c) => c.participantId === who).map((c) => c.activeEnd))
  for (const it of planned.slice().sort((a, b) => a.units.from - b.units.from)) {
    const len = it.end - it.start
    out.push({ from: it.units.from, to: it.units.to, participantId: who, start: at, activeEnd: at + len })
    at += len
  }
  return out.sort((a, b) => a.from - b.from)
}

/**
 * Pure diff of two plans within a horizon: participant / start (> 2 min) / kind changes, additions and removals
 * of planned items. Returns [{ participantId, changes: [{ uuid, field, from, to, reason }] }] (empty when nothing moved).
 */
export function diffPlans(prev, next, now, horizonSeconds, reason = null) {
  const horizonEnd = now + horizonSeconds * 1000
  const relevant = (it) => WORK_KINDS.has(it.kind) && it.status === 'planned' && it.start <= horizonEnd
  const prevItems = new Map(allItems(prev).filter((it) => WORK_KINDS.has(it.kind)).map((it) => [it.uuid, it]))
  const nextItems = new Map(allItems(next).filter((it) => WORK_KINDS.has(it.kind)).map((it) => [it.uuid, it]))
  const byParticipant = new Map()
  const add = (pid, change) => { if (!byParticipant.has(pid)) byParticipant.set(pid, []); byParticipant.get(pid).push(change) }
  for (const it of nextItems.values()) {
    if (!relevant(it)) continue
    const old = prevItems.get(it.uuid)
    if (!old) { add(it.participantId, { uuid: it.uuid, field: 'added', from: null, to: it.participantId, title: it.title, reason }); continue }
    if (old.status !== 'planned') continue
    if (old.participantId !== it.participantId) {
      const change = { uuid: it.uuid, field: 'participantId', from: old.participantId, to: it.participantId, title: it.title, reason }
      add(it.participantId, change)
      add(old.participantId, change)
    }
    if (Math.abs(old.start - it.start) > FIELD_START_TOLERANCE_MS) add(it.participantId, { uuid: it.uuid, field: 'start', from: old.start, to: it.start, title: it.title, reason })
    if (old.kind !== it.kind) add(it.participantId, { uuid: it.uuid, field: 'kind', from: old.kind, to: it.kind, title: it.title, reason })
  }
  for (const old of prevItems.values()) {
    if (!relevant(old) || nextItems.has(old.uuid)) continue
    add(old.participantId, { uuid: old.uuid, field: 'removed', from: old.participantId, to: null, title: old.title, reason })
  }
  return [...byParticipant.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([participantId, changes]) => ({ participantId, changes }))
}

/**
 * Appointments that are due (their window opens within lead + reaction time, so the interrupt may already be on a
 * phone) or acknowledged belong to the present, like started items: they keep their uuid across a re-plan.
 *
 * The planner re-places a timed task's take-out only while the task's passive phase is still running. Once it has
 * ended, the synthetic `…@done` appointment of a done task is not emitted again, and a participant acknowledging
 * or starting it (the simulator, or a phone racing the host's re-plan) would name an item that no longer exists.
 * Those are `held`: the planner gets them as `frozen.appointments` (their holder's time is blocked) and they are
 * carried over to the holder's lane, starting no earlier than `now`.
 * @returns {{ pending: Item[], held: Item[] }}
 */
function pendingAppointments(state, frozen, now) {
  const policy = policyOf(state.session)
  const lookahead = (policy.leadSeconds + policy.reactionSeconds) * 1000
  const pending = allItems(state.plan).filter((it) => it.kind === 'appointment' && it.status === 'planned' && (it.acknowledgedAt || appointmentOpensAt(it) <= now + lookahead))
  const held = []
  for (const it of pending) {
    if (state.graph.tasks[it.uuid]) continue // a take-out task of the graph: the planner places it again
    const done = frozen.done.find((d) => d.taskId === it.taskId)
    if (!done || done.end > now) continue // passive phase still running (or task not done): the planner re-places it
    const late = Math.max(0, now - it.start)
    held.push(late > 0 ? { ...it, start: it.start + late, end: it.end + late } : it)
  }
  return { pending, held }
}

/**
 * Put the held appointments back into the new plan; for pending ones the planner placed again under the same uuid
 * with the same holder, carry the acknowledgement over so the interrupt does not fire a second time.
 */
function keepPendingAppointments(next, { pending, held }) {
  const placed = new Map()
  for (const lane of next.lanes) for (const it of lane.items) placed.set(it.uuid, { it, lane })
  for (const old of pending) {
    const found = placed.get(old.uuid)
    if (!found || !old.acknowledgedAt || found.it.participantId !== old.participantId || found.it.status !== 'planned' || found.it.acknowledgedAt) continue
    found.lane.items = found.lane.items.map((it) => (it === found.it ? { ...it, acknowledgedAt: old.acknowledgedAt, acknowledgedBy: old.acknowledgedBy } : it))
  }
  for (const item of held) {
    if (placed.has(item.uuid)) continue
    let lane = next.lanes.find((l) => l.participantId === item.participantId)
    if (!lane) { lane = { participantId: item.participantId, items: [], report: { load: 0, expectedLoad: 0, switches: 0, longestLopsidedIdle: 0, timersHeld: 0 } }; next.lanes.push(lane) }
    lane.items.push(item)
  }
}

/**
 * Re-plan from `now` with a frozen prefix (README §7).
 * @param {object} state
 * @param {number} now epoch ms
 * @returns {{ state: object, plan: object, diff: Array }}
 */
export function replan(state, now) {
  const policy = policyOf(state.session)
  const prev = state.plan
  const { frozen, graph, paused } = frozenFromPlan(state, now)
  const appointments = pendingAppointments(state, frozen, now)
  frozen.appointments = appointments.held.map((it) => ({ uuid: it.uuid, participantId: it.participantId, start: it.start, end: it.end }))
  // someone at a timer's follow-up that is not a task of the graph ("the dough has risen"), or at a check, is busy
  // until it is done, like the holder of a due one
  for (const it of allItems(prev)) {
    if (it.status === 'started' && WORK_KINDS.has(it.kind) && !representsTask(it)) frozen.appointments.push({ uuid: it.uuid, participantId: it.participantId, start: now, end: now + remainingSeconds(state, it, now) * 1000 })
  }
  const carried = allItems(prev).filter((it) => it.status === 'done' || it.status === 'started')

  // stability: who had what within the horizon
  const horizonEnd = now + policy.stabilityHorizonSeconds * 1000
  const preferAssignments = {}
  for (const it of allItems(prev)) {
    if (!WORK_KINDS.has(it.kind) || it.start > horizonEnd || (it.status !== 'planned' && it.status !== 'paused')) continue
    preferAssignments[it.uuid] = it.participantId
    if (preferAssignments[it.taskId] === undefined) preferAssignments[it.taskId] = it.participantId
  }

  const session = { ...state.session, now }
  // keep the internal targets the previous plan needed to be on time (spec §5.7); the planner moves them further
  // when the dishes are still at risk
  const targets = prev?.report?.targets || {}
  const next = runPlanner(graph, session, { previousPlan: prev, frozen, now, mode: 'online', status: 'running', preferAssignments, _targetLead: targets.lead, _notBefore: targets.notBefore, freshChoice: prev?.report?.freshChoice })
  next.startTime = state.session.startTime ?? next.startTime

  // paused tasks come back as resume items under their old uuid, with their actuals
  for (const lane of next.lanes) {
    lane.items = lane.items.map((it) => {
      const list = paused.get(it.taskId)
      if (!list || !(it.kind === 'work' || it.kind === 'resume')) return it
      const pi = list[0]
      const siblings = allItems(next).filter((x) => x.taskId === it.taskId && (x.kind === 'work' || x.kind === 'resume'))
      const uuid = siblings.length === 1 ? pi.uuid : it.uuid
      // pi.units already holds the remaining range (set when it was paused); a re-chunked task offsets from it
      const offset = pi.units ? pi.units.from - 1 : 0
      const units = siblings.length === 1 ? pi.units : (it.units && pi.units ? { from: it.units.from + offset, to: it.units.to + offset, of: pi.units.of } : it.units)
      return {
        ...it, uuid, kind: 'resume', status: 'paused', actualStart: pi.actualStart, pausedAt: pi.pausedAt, progress: pi.progress,
        plannedStart: pi.plannedStart ?? pi.start, plannedEnd: pi.plannedEnd ?? pi.end, instructions: pi.instructions, units,
      }
    })
  }
  const placedPaused = new Set(allItems(next).filter((it) => it.status === 'paused').map((it) => it.taskId))
  for (const [taskId, list] of paused) if (!placedPaused.has(taskId)) carried.push(...list) // planner could not place it: keep as is

  // carry the frozen items over (the planner only emits new work)
  const laneById = new Map(next.lanes.map((l) => [l.participantId, l]))
  const nextUuids = new Set(allItems(next).map((it) => it.uuid))
  // the timer of a carried step points at the item that follows it in the new plan: the re-plan may have pinned
  // another follow-up than the plan before it (a stale link made the timer look unattended for ever)
  const followUpOf = new Map(allItems(next).filter((it) => it.kind === 'appointment').map((it) => [it.appointmentFor || it.taskId, it]))
  for (const it of carried) {
    if (nextUuids.has(it.uuid)) continue
    let item = it
    const followUp = item.timer && (item.kind === 'work' || item.kind === 'resume') ? followUpOf.get(item.taskId) : null
    if (followUp) item = { ...item, timer: { ...item.timer, appointmentUuid: followUp.uuid, holder: followUp.participantId } }
    let lane = laneById.get(item.participantId)
    if (!lane) { lane = { participantId: item.participantId, items: [], report: { load: 0, expectedLoad: 0, switches: 0, longestLopsidedIdle: 0, timersHeld: 0 } }; next.lanes.push(lane); laneById.set(item.participantId, lane) }
    lane.items.push(item)
  }
  keepPendingAppointments(next, appointments)
  for (const lane of next.lanes) lane.items = sortItems(lane.items)
  const ends = allItems(next).map((it) => it.passiveUntil || it.end)
  if (ends.length) next.endTime = Math.max(...ends)

  // the planner checked its invariants before the frozen items were back in the lanes; check the whole plan
  next.diagnostics = next.diagnostics.filter((d) => d.code !== 'INVARIANT')
  const violations = checkPlan(next, state.graph, { minPassive: policy.minAppointmentPassiveSeconds })
  if (violations.length) next.diagnostics.push({ code: 'INVARIANT', message: violations.slice(0, 5).join('; '), count: violations.length })

  const diff = diffPlans(prev, next, now, policy.stabilityHorizonSeconds, state.lastReason)
  next.diff = diff
  const frozenMap = Object.fromEntries(allItems(next).filter(isFrozen).map((it) => [it.uuid, it]))
  return { state: { ...state, plan: next, frozen: frozenMap }, plan: next, diff }
}
