// Small pure helpers over Plan / Session shapes (README §4, §6) shared by the online modules. Every function that
// returns a plan returns a new object; lanes and items are copied, never mutated in place.

import { mergePolicy, normaliseParticipant } from '../planner/policy.js'
import { sharedByDesign } from '../planner/check.js'

/** Item kinds that represent something a participant actually does. */
export const WORK_KINDS = new Set(['work', 'resume', 'appointment', 'cleaning', 'check', 'setup'])

/** Statuses that freeze an item (the past and the present, spec §6.2). */
export const FROZEN_STATUSES = new Set(['done', 'started', 'paused'])

export function policyOf(session) {
  return mergePolicy(session.policy)
}

export function participantOf(session, id) {
  const p = (session.participants || []).find((x) => x.id === id)
  return p ? normaliseParticipant(p) : null
}

export function allItems(plan) {
  return plan.lanes.flatMap((l) => l.items)
}

/** Find an item by uuid, falling back to the (first not-done) item of a task id. Returns { item, lane } or null. */
export function findItem(plan, uuid) {
  if (!uuid) return null
  for (const lane of plan.lanes) for (const item of lane.items) if (item.uuid === uuid) return { item, lane }
  let fallback = null
  for (const lane of plan.lanes) for (const item of lane.items) {
    if (item.taskId !== uuid || !WORK_KINDS.has(item.kind)) continue
    if (item.status !== 'done') return { item, lane }
    if (!fallback) fallback = { item, lane }
  }
  return fallback
}

export function sortItems(items) {
  return items.slice().sort((a, b) => a.start - b.start || (a.kind === 'blocked' ? -1 : 1))
}

function emptyLane(participantId) {
  return { participantId, items: [], report: { load: 0, expectedLoad: 0, switches: 0, longestLopsidedIdle: 0, timersHeld: 0 } }
}

/** Replace one item: `patch` is an object merged over the item or a function item → item. */
export function updateItem(plan, uuid, patch) {
  const lanes = plan.lanes.map((lane) => {
    if (!lane.items.some((it) => it.uuid === uuid)) return lane
    return { ...lane, items: sortItems(lane.items.map((it) => (it.uuid === uuid ? (typeof patch === 'function' ? patch(it) : { ...it, ...patch }) : it))) }
  })
  return { ...plan, lanes }
}

/** Move an item to another participant's lane (creating the lane when needed). */
export function moveItem(plan, uuid, toParticipantId) {
  const found = findItem(plan, uuid)
  if (!found || found.lane.participantId === toParticipantId) return plan
  const moved = { ...found.item, participantId: toParticipantId }
  let placed = false
  const lanes = plan.lanes.map((lane) => {
    if (lane.participantId === found.lane.participantId) return { ...lane, items: lane.items.filter((it) => it.uuid !== uuid) }
    if (lane.participantId === toParticipantId) { placed = true; return { ...lane, items: sortItems([...lane.items, moved]) } }
    return lane
  })
  if (!placed) lanes.push({ ...emptyLane(toParticipantId), items: [moved] })
  return { ...plan, lanes }
}

/** Rename a participant everywhere in a plan (placeholder reconciliation, spec §6.0.3). */
export function renameParticipant(plan, from, to) {
  const ren = (id) => (id === from ? to : id)
  const lanes = plan.lanes.map((lane) => ({
    ...lane,
    participantId: ren(lane.participantId),
    items: lane.items.map((it) => ({
      ...it,
      participantId: ren(it.participantId),
      inputsFrom: (it.inputsFrom || []).map((x) => ({ ...x, participantId: ren(x.participantId) })),
      outputsTo: (it.outputsTo || []).map((x) => ({ ...x, participantId: ren(x.participantId) })),
      timer: it.timer ? { ...it.timer, holder: ren(it.timer.holder) } : it.timer,
    })),
  }))
  const loads = plan.report && plan.report.loads ? Object.fromEntries(Object.entries(plan.report.loads).map(([k, v]) => [ren(k), v])) : undefined
  const diff = plan.diff ? plan.diff.map((d) => ({ ...d, participantId: ren(d.participantId) })) : plan.diff
  return { ...plan, lanes, diff, report: plan.report ? { ...plan.report, loads } : plan.report }
}

export function addLane(plan, participantId) {
  if (plan.lanes.some((l) => l.participantId === participantId)) return plan
  return { ...plan, lanes: [...plan.lanes, emptyLane(participantId)] }
}

/** The item a participant is actually working on at `now`: the latest-started, not-done item of the lane. */
export function currentItem(lane, now) {
  if (!lane) return null
  const started = lane.items.filter((it) => it.status === 'started' && WORK_KINDS.has(it.kind) && (it.actualStart ?? it.start) <= now)
  if (started.length === 0) return null
  return started.sort((a, b) => (b.actualStart ?? b.start) - (a.actualStart ?? a.start))[0]
}

/** Planned active seconds of an item (start/end are kept consistent with the actuals, so this survives shifts). */
export function plannedActiveSeconds(item) {
  return Math.max(0, (item.end - item.start) / 1000)
}

/**
 * Remaining active seconds of a started item at `now` (spec §6.0.2): reported progress × perUnit when known,
 * otherwise planned active − elapsed, never negative.
 */
export function remainingSeconds(state, item, now) {
  const task = state.graph.tasks[item.taskId]
  const p = participantOf(state.session, item.participantId)
  const speed = p && p.speed > 0 ? p.speed : 1
  const prog = item.progress
  if (prog && prog.done !== null && prog.done !== undefined && prog.of > 0 && task && task.perUnit > 0) {
    return Math.max(0, (prog.of - prog.done) * task.perUnit / speed)
  }
  const since = item.resumedAt ?? item.actualStart ?? item.start
  const elapsed = Math.max(0, (now - since) / 1000)
  return Math.max(0, plannedActiveSeconds(item) - elapsed)
}

/** Epoch ms when a started (or planned) item is expected to end. */
export function projectedEnd(state, item, now) {
  if (item.status === 'started') return now + remainingSeconds(state, item, now) * 1000
  return item.end
}

/** When an appointment's window opens: window.earliest, else its timer, else its planned start (epoch ms). */
export function appointmentOpensAt(item) {
  if (item.window && item.window.earliest !== undefined && item.window.earliest !== null) return item.window.earliest
  if (item.timer && item.timer.firesAt) return item.timer.firesAt
  return item.start
}

/** Number of units an item covers. */
export function unitsOf(state, item) {
  if (item.units) return item.units.to - item.units.from + 1
  const task = state.graph.tasks[item.taskId]
  return task ? task.units || 1 : 1
}

/** Shift every time field of an item by `deltaMs`. */
export function shiftItem(item, deltaMs) {
  if (!deltaMs) return item
  return {
    ...item,
    start: item.start + deltaMs,
    end: item.end + deltaMs,
    passiveUntil: item.passiveUntil !== null && item.passiveUntil !== undefined ? item.passiveUntil + deltaMs : item.passiveUntil,
    window: item.window ? { earliest: item.window.earliest + deltaMs, latest: item.window.latest + deltaMs } : item.window,
    timer: item.timer ? { ...item.timer, firesAt: item.timer.firesAt + deltaMs } : item.timer,
  }
}

/**
 * Derive the times from the order (docs/scheduler-review.md, proposal S2). The order is the plan: the sequence of each
 * lane, the sequence of the steps that use one tool, and the steps each step waits for. A planned item starts no
 * earlier than the item before it in its lane has ended, the tools it takes are free and the steps it depends on are
 * over (their timers included); items only move later, done and started items stay where they are. A step held up by
 * another lane or a tool takes its place in its own lane by its new time, so work behind it that is free to go goes. A delay then moves what follows from it and nothing else, and a step can never stand ahead of
 * the step it waits for. Checks (a glance at the pot) keep their time.
 * @returns {{ plan: object, lateAppointments: Item[] }} `lateAppointments`: timed follow-ups that no longer fit their
 *   window, which is a reason to re-plan
 */
export function settle(plan, graph) {
  const stream = new Set((graph?.edges || []).filter((e) => e.kind === 'stream').map((e) => `${e.from}>${e.to}`))
  const sequenced = (it) => WORK_KINDS.has(it.kind) && it.kind !== 'check'
  const ofTask = (it) => sequenced(it) && !/@done$/.test(it.uuid)
  const moved = new Map() // uuid → item with its new times
  const cur = (it) => moved.get(it.uuid) || it
  // the sequence of the steps that use one tool is the plan's, whatever moves: a step pushed past a later user of
  // its bowl still has the bowl first (else the two wait for each other when the later one needs its result)
  const planned = new Map(plan.lanes.flatMap((l) => l.items).map((it) => [it.uuid, it.start]))
  const before = (o, it) => planned.get(o.uuid) < planned.get(it.uuid) || (planned.get(o.uuid) === planned.get(it.uuid) && o.uuid < it.uuid)
  for (let round = 0; round < 200; round++) {
    let changed = false
    const overAt = new Map() // taskId → when the task is over
    const users = new Map() // tool instance → items that take it
    for (const lane of plan.lanes) for (const raw of lane.items) {
      const it = cur(raw)
      if (ofTask(it)) overAt.set(it.taskId, Math.max(overAt.get(it.taskId) ?? -Infinity, it.passiveUntil ?? it.end))
      if (sequenced(it)) for (const t of it.tools || []) { if (!users.has(t.instanceId)) users.set(t.instanceId, []); users.get(t.instanceId).push(it) }
    }
    for (const lane of plan.lanes) {
      let free = -Infinity
      for (const it of lane.items.filter(sequenced).map(cur).sort((a, b) => a.start - b.start)) {
        if (it.status === 'planned') {
          let at = it.start
          for (const dep of it.dependencies || []) if (dep !== it.taskId && !stream.has(`${dep}>${it.taskId}`) && overAt.has(dep)) at = Math.max(at, overAt.get(dep))
          for (const t of it.tools || []) for (const o of users.get(t.instanceId)) {
            if (o.participantId !== it.participantId && before(o, it) && !sharedByDesign(o, it, stream)) at = Math.max(at, o.end)
          }
          // moved by what it waits for: its place in the lane may be further back now, so the next round sequences it
          const waits = at > it.start
          if (!waits) at = Math.max(at, free)
          if (at > it.start) {
            const by = at - it.start
            moved.set(it.uuid, { ...it, plannedStart: it.plannedStart ?? it.start, plannedEnd: it.plannedEnd ?? it.end, start: at, end: it.end + by, passiveUntil: it.passiveUntil ? it.passiveUntil + by : it.passiveUntil, timer: it.timer && it.kind !== 'appointment' ? { ...it.timer, firesAt: it.timer.firesAt + by } : it.timer })
            changed = true
          }
          if (waits) continue
        }
        free = Math.max(free, cur(it).end)
      }
    }
    if (!changed) break
  }
  if (!moved.size) return { plan, lateAppointments: [] }
  const lanes = plan.lanes.map((lane) => (lane.items.some((it) => moved.has(it.uuid)) ? { ...lane, items: sortItems(lane.items.map(cur)) } : lane))
  const lateAppointments = [...moved.values()].filter((it) => it.kind === 'appointment' && it.start > (it.window ? it.window.latest : it.plannedStart))
  return { plan: { ...plan, lanes }, lateAppointments }
}
