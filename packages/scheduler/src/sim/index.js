// Simulation (README §8): simulated participants execute a plan with noisy durations; every start/finish goes through
// the online mode (applyEvent / replan), appointments trigger the interrupt chooser when the holder is busy.
//
// `createSimulation` holds the loop state and advances it one tick at a time (the browser demo drives it from an
// animation frame); `simulate` runs the same loop to completion.

import { createState, applyEvent, replan, dueInterrupts } from '../online/index.js'
import { fmt } from './render.js'
import { defaultInventory } from '../inventory.js'
import { sharedByDesign } from '../planner/check.js'

/** Deterministic PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gauss(r) {
  const u = Math.max(1e-9, r()), v = r()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const WORK_KINDS = new Set(['work', 'cleaning', 'resume', 'appointment', 'check'])

/**
 * Create a stepwise simulation. The session is started (sessionStarted + first online re-plan) immediately; ticks are
 * processed by `step(ms)` / `run()`.
 *
 * @param {object} cfg { session, catalogue, graph?, draft?, seed, speedNoise, lateStartProbability, tick, maxSimHours, verbose }
 * @param {function} [onTick] optional (now, state, log) → void, called after every processed tick
 * @returns {{
 *   step: (ms: number) => { now, clock, state, log, entries, done, metrics },   // advance the clock by `ms`; processes every tick it passes
 *   run: () => { now, clock, state, log, entries, done, metrics },             // process ticks until done
 *   result: () => { events, finalPlan, draftPlan, metrics, log },              // the `simulate` result shape for the current state
 *   state, now, clock, log, entries, done, metrics, counters, tick, startTime, draftPlan   // getters
 * }}
 * `now` is the next tick to process (ticks are at startTime + k·tick), `clock` the continuous time the caller advanced
 * to; `entries` are the log lines as { at, text }.
 */
export function createSimulation(cfg, onTick = cfg.onTick) {
  const { session, catalogue, graph } = cfg
  const seed = cfg.seed ?? 42
  const r = rng(seed)
  const speedNoise = cfg.speedNoise ?? 0.25
  const lateStartProbability = cfg.lateStartProbability ?? 0.1
  const tick = cfg.tick ?? 5000
  const log = []
  const entries = [] // { at, text } — the same lines with their simulated time (the browser formats the clock itself)
  const say = (now, msg) => {
    log.push(`${fmt(now)} ${msg}`)
    entries.push({ at: now, text: msg })
    if (cfg.verbose) console.log(`${fmt(now)} ${msg}`)
  }

  // cfg.draft: the draft the caller already planned for this session and graph (planning it again is the slowest step)
  let state = createState(session, catalogue, { graph, draft: cfg.draft })
  const draft = state.plan
  const startTime = session.startTime ?? draft.startTime
  let now = startTime
  state = applyEvent(state, { type: 'sessionStarted', at: now }).state
  state = replan(state, now).state
  let replans = 1
  let interrupts = 0
  let eventsCount = 1
  let done = false
  let clock = startTime // the caller's continuous clock; the tick at `now` is processed once the clock passes it

  const sims = new Map() // participantId → { current: { uuid, title, finishAt, unitsDone }, delayUntil }
  for (const lane of state.plan.lanes) sims.set(lane.participantId, { current: null, delayUntil: 0, paused: null })

  const itemsDone = () => state.plan.lanes.every((l) => l.items.filter((it) => WORK_KINDS.has(it.kind)).every((it) => it.status === 'done'))
  // Streaming hand-offs (spec §3.4): a consumer may start once its producer has made the first unit it needs (buns go
  // on the sheet while the rest are still being rolled) and finishes no earlier than the producer has made the last
  // unit it needs (a sheet of 16 waits for 16 buns, not for all 64), plus the lag when that is the producer's last unit.
  const streams = new Map() // consumer taskId → Map(producer taskId → stream edge)
  for (const e of state.graph?.edges || []) {
    if (e.kind !== 'stream') continue
    if (!streams.has(e.to)) streams.set(e.to, new Map())
    streams.get(e.to).set(e.from, e)
  }
  const itemsOf = (taskId) => state.plan.lanes.flatMap((l) => l.items).filter((x) => x.taskId === taskId && WORK_KINDS.has(x.kind))
  // has the producer made its first k units? Every item covering some of them has made its share
  const madeUpTo = (taskId, k) => {
    const n = state.graph?.tasks?.[taskId]?.units || 1
    for (const d of itemsOf(taskId)) {
      const from = d.units ? d.units.from : 1
      const to = d.units ? d.units.to : n
      if (from > k) continue
      const need = Math.min(k, to) - from + 1
      if (d.status === 'done') continue
      if (d.status !== 'started') return false
      const cur = [...sims.values()].find((x) => x.current && x.current.uuid === d.uuid)?.current
      if (!cur || !cur.dur) return false
      if (Math.floor(((to - from + 1) * (now - cur.startedAt)) / cur.dur) < need) return false
    }
    return true
  }
  // `at`: the moment the step would start (a follow-up taken through an interrupt starts when its timer has ended)
  const depsDone = (item, at = now) => {
    const streamed = streams.get(item.taskId)
    return (item.dependencies || []).every((taskId) => {
      const dep = itemsOf(taskId)
      if (dep.length === 0) return true
      if (streamed?.has(taskId)) {
        const e = streamed.get(taskId)
        if (!e.units) return dep.some((d) => d.status === 'started' || d.status === 'done')
        return dep.some((d) => d.status === 'started' || d.status === 'done') && madeUpTo(taskId, e.units.from + 1)
      }
      // a predecessor with a passive phase is "done" for us only when its passive phase has elapsed
      return dep.every((d) => d.status === 'done' && (!d.passiveUntil || (d.actualEnd || d.end) + ((d.passiveUntil - d.end) || 0) <= at))
    })
  }
  // a streaming consumer cannot finish before its producers have made the units it needs (plus the lag)
  const madeAt = new Map() // `${consumer}<${producer}` → when the producer had made the last unit the consumer needs
  const streamHold = (taskId) => {
    for (const [from, e] of streams.get(taskId) || []) {
      const dep = itemsOf(from)
      if (e.units && e.units.to < e.units.of) {
        // the producer has made the last unit we need, and we have had our own per-unit time after it
        if (!madeUpTo(from, e.units.to)) { madeAt.delete(`${taskId}<${from}`); return true }
        const key = `${taskId}<${from}`
        if (!madeAt.has(key)) madeAt.set(key, now)
        if (madeAt.get(key) + (state.graph.tasks[taskId]?.perUnit || 0) * 1000 > now) return true
        continue
      }
      const lag = e.units ? e.ffLag + (state.graph.tasks[from]?.perUnit || 0) * (e.units.of - e.units.to) : e.ffLag || 0
      if (dep.some((d) => d.status !== 'done')) return true
      if (dep.some((d) => (d.actualEnd || d.end) + lag * 1000 > now)) return true
    }
    return false
  }
  // When the person a step follows at a storage place (`item.after`) walks away from it: their visit at the planned
  // offset, scaled by how fast they really work, plus a few seconds to step aside. Until they have started, the
  // place is theirs; if the plan no longer has their step, or they never come, the planned start counts.
  const WALK_AWAY_MS = 10_000
  const leftPlaceAt = (item) => {
    const after = item.after
    const blocker = state.plan.lanes.flatMap((l) => l.items).find((x) => x.uuid === after.uuid)
    if (!blocker) return item.start
    if (!blocker.actualStart) return now >= after.until + 10 * 60_000 ? item.start : Infinity
    const planned = Math.max(1, blocker.end - blocker.start)
    const cur = sims.get(blocker.participantId)?.current
    const actual = blocker.actualEnd ? blocker.actualEnd - blocker.actualStart : cur && cur.uuid === blocker.uuid ? cur.finishAt - blocker.actualStart : planned
    return blocker.actualStart + (after.until - blocker.start) * (actual / planned) + WALK_AWAY_MS
  }
  // the item's own work: a streaming consumer's planned span includes waiting for its producer
  const ownActive = (item) => {
    const task = state.graph?.tasks?.[item.taskId]
    const span = Math.max(1000, item.end - item.start)
    if (!task || !streams.has(item.taskId) || item.kind !== 'work') return span
    const n = item.units ? item.units.to - item.units.from + 1 : task.units
    const active = task.timeModel === 'per-unit' && task.units > 0 ? (task.perUnit || 0) * n : task.units > 0 ? (task.active || 0) * (n / task.units) : task.active || 0
    return Math.max(1000, Math.min(span, active * 1000))
  }

  const apply = (ev) => {
    eventsCount++
    const res = applyEvent(state, ev)
    state = res.state
    if (res.ignored) { say(now, res.reason); return }
    if (res.replanNeeded) {
      const rp = replan(state, now)
      state = rp.state
      replans++
      say(now, `replan: ${res.reason || 'drift'}; ${rp.diff ? rp.diff.reduce((a, d) => a + d.changes.length, 0) : 0} change(s)`)
    }
  }

  const hasItem = (uuid) => state.plan.lanes.some((l) => l.items.some((it) => it.uuid === uuid))

  const limitMs = (cfg.maxSimHours ?? 8) * 3600 * 1000
  const nameOf = (pid) => (session.participants.find((p) => p.id === pid) || {}).name || pid

  /** Process the tick at `now` (finishes, interrupts, starts). */
  const processTick = () => {
    // 0. someone who walked up to a timer before it ended starts the follow-up when it ends
    for (const [pid, s] of sims) {
      if (!s.current || !s.current.startsAt || s.current.startsAt > now) continue
      const uuid = s.current.uuid
      s.current.startsAt = null
      if (hasItem(uuid)) apply({ type: 'taskStarted', at: now, participantId: pid, uuid })
      else s.current = null
    }
    // 1. finishes
    for (const [pid, s] of sims) {
      if (s.current && !s.current.startsAt && s.current.finishAt <= now && !(s.current.taskId && streamHold(s.current.taskId))) {
        const uuid = s.current.uuid
        say(now, `${nameOf(pid)} done: ${s.current.title}`)
        s.current = null
        if (hasItem(uuid)) apply({ type: 'taskDone', at: now, participantId: pid, uuid })
      }
    }
    // One cook per work place at a time (the planner's rule, planner/dispatch.js stationNeed): someone who would be one
    // too many at the counter or the oven door waits for a place to free, a timed take-out included; trips that only
    // drop things off do not wait.
    const placesOf = new Map(((state.session?.inventory ?? session.inventory ?? defaultInventory()).stations ?? []).map((x) => [x.type, Math.max(1, Number(x.count) || 1)]))
    const workPlace = (it) => {
      const task = state.graph?.tasks?.[it.taskId]
      // (washing up is no recipe step: the sink is its place all the same)
      if (it.kind === 'cleaning') return placesOf.has(it.context?.station) ? it.context.station : null
      if (!task || task.gather || task.setUp || task.putBack) return null
      const st = it.context?.station
      return st && placesOf.has(st) ? st : null
    }
    const busyAt = (st, except) => [...sims].filter(([id, x]) => id !== except && x.current && x.current.place === st).length
    // and one cook per tool: a step waits while someone else works with a tool it takes (the scale, a knife)
    const streamPairs = new Set([...streams].flatMap(([to, m]) => [...m.keys()].map((from) => `${from}>${to}`)))
    const toolInUse = (it, except) => [...sims].some(([id, x]) => id !== except && x.current && x.current.item && !sharedByDesign(x.current.item, it, streamPairs) && (x.current.tools || []).some((t) => (it.tools || []).some((u) => u.instanceId === t.instanceId)))
    // 2. interrupts: ask again after every handled one, since its events may have re-planned (moved, replaced or
    // dropped the other due items, or changed who is free to take them)
    const handled = new Set()
    for (;;) {
      const due = dueInterrupts(state, now).find((d) => !handled.has(d.uuid))
      if (!due) break
      handled.add(due.uuid)
      const target = due.target
      if (!target || !target.participantId) continue
      const s = sims.get(target.participantId)
      if (!s) continue
      if (target.preempts && s.current && s.current.uuid === target.preempts) {
        say(now, `INTERRUPT ${nameOf(target.participantId)}: pause '${s.current.title}' for '${due.item.title}'`)
        interrupts++
        apply({ type: 'taskPaused', at: now, participantId: target.participantId, uuid: s.current.uuid, units: s.current.unitsDone(now) })
        s.current = null
      }
      if (!s.current) {
        // the holder keeps their item; the target takes the appointment. The pause above may have re-planned:
        // only act on the appointment while the plan still has it.
        if (!hasItem(due.item.uuid)) continue
        const place = workPlace(due.item)
        if (place && busyAt(place, target.participantId) >= placesOf.get(place)) continue // next tick
        // a follow-up that also needs something else (the soaked gelatin for the hot glogg) waits for that too
        if (!depsDone(due.item, Math.max(now, due.opensAt))) continue
        apply({ type: 'appointmentAcknowledged', at: now, participantId: target.participantId, uuid: due.item.uuid })
        if (!hasItem(due.item.uuid)) continue
        // the interrupt comes a lead time ahead: they walk up now and start when the timer has ended
        const startsAt = Math.max(now, due.opensAt)
        if (startsAt <= now) apply({ type: 'taskStarted', at: now, participantId: target.participantId, uuid: due.item.uuid })
        const dur = Math.max(5000, (due.item.end - due.item.start))
        s.current = { uuid: due.item.uuid, title: due.item.title, startsAt: startsAt > now ? startsAt : null, finishAt: startsAt + dur, place, tools: due.item.tools || [], item: due.item, unitsDone: () => null }
        say(now, `${nameOf(target.participantId)} handles appointment: ${due.item.title}`)
      }
    }
    // a container a step lists that already holds one of its inputs (the dough's bowl), not a fresh one
    const inputsHeldIn = (it, type) => {
      const preds = (state.graph?.edges || []).filter((e) => e.to === it.taskId).map((e) => e.from)
      return state.plan.lanes.flatMap((l) => l.items).some((x) => preds.includes(x.taskId) && (x.tools || []).some((u) => u.type === type && (it.tools || []).some((v) => v.instanceId === u.instanceId)))
    }
    const mayStartEarly = (it) => {
      if (it.kind !== 'work' && it.kind !== 'cleaning') return false
      const task = state.graph?.tasks?.[it.taskId]
      // washing up early: only once everything planned with that tool before it is done (a sheet still holding
      // buns is not washed)
      if (it.kind === 'cleaning') {
        const inst = String(it.uuid).replace(/^clean:/, '').replace(/:\d+$/, '')
        return state.plan.lanes.every((l) => l.items.every((x) => x === it || x.status === 'done' || !(x.tools || []).some((u) => u.instanceId === inst) || x.start >= it.start))
      }
      if (!task || Number.isFinite(task.hold) || Number.isFinite(task.releaseLead) || task.gather) return false
      // nor a step with a timer or an appliance (a preheat, a bake, a simmer: their timing is the plan's), nor one that
      // takes a container of its own (starting early would tie it up longer than the plan allows for, and others wait)
      if ((task.passive || 0) > 0 || task.appliance) return false
      const held = new Set((it.tools || []).map((x) => x.type))
      if ((task.tools || []).some((x) => x.mode === 'reserved' && held.has(x.type) && !inputsHeldIn(it, x.type))) return false
      return true
    }
    // 3. starts (re-read the lane after every event: an apply() may have re-planned)
    for (const laneId of state.plan.lanes.map((l) => l.participantId)) {
      const lane = state.plan.lanes.find((l) => l.participantId === laneId)
      if (!lane) continue
      const s = sims.get(lane.participantId)
      if (!s) { sims.set(lane.participantId, { current: null, delayUntil: 0 }); continue }
      if (s.current || s.delayUntil > now) continue
      const next = lane.items
        .filter((it) => WORK_KINDS.has(it.kind) && it.status !== 'done' && it.status !== 'started')
        .sort((a, b) => a.start - b.start)[0]
      if (!next) continue
      // a step that follows someone at a storage place goes when they have left it (nobody marks that in the app),
      // otherwise at its planned start, or earlier when the cook is free, what it needs is ready and starting early
      // spoils nothing: a cook does not stand idle waiting for the clock. Timed steps, checks and steps whose result
      // keeps only for a while (a hold) still wait for their planned time.
      if (next.after) { if (leftPlaceAt(next) > now) continue } else if (next.start > now && !mayStartEarly(next)) continue
      if (!depsDone(next)) continue
      if (next.kind === 'appointment' && next.window && next.window.earliest > now) continue
      const place = workPlace(next)
      if (place && busyAt(place, lane.participantId) >= placesOf.get(place)) continue
      if (toolInUse(next, lane.participantId)) continue
      // (a timer's follow-up is not dawdled over: the cook is there for the timer; the draw is kept so that the
      // rest of the run's randomness stays as it was)
      if (r() < lateStartProbability && next.kind !== 'appointment') { s.delayUntil = now + (60 + Math.floor(r() * 120)) * 1000; say(now, `${nameOf(lane.participantId)} dawdles before: ${next.title}`); continue }
      const plannedActive = ownActive(next)
      const noise = Math.max(0.4, 1 + speedNoise * gauss(r))
      const dur = Math.round(plannedActive * noise)
      apply({ type: 'taskStarted', at: now, participantId: lane.participantId, uuid: next.uuid })
      const units = next.units ? next.units.to - next.units.from + 1 : null
      const startedAt = now
      s.current = { uuid: next.uuid, taskId: next.taskId, place, tools: next.tools || [], item: next, title: next.title, finishAt: now + dur, startedAt, dur, unitsDone: (t) => (units ? Math.min(units, Math.floor(units * (t - startedAt) / dur)) : null) }
      say(now, `${nameOf(lane.participantId)} starts: ${next.title} (${Math.round(dur / 60000)} min)`)
    }
  }

  /**
   * One iteration of the simulation loop: process the tick at `now`, then either stop (every item done or the time
   * limit reached) or advance `now` by one tick. Returns false once the simulation is done.
   */
  const runTick = () => {
    if (done) return false
    if (now - startTime >= limitMs) { done = true; return false }
    processTick()
    if (onTick) onTick(now, state, log)
    if (itemsDone()) { done = true; return false }
    now += tick
    return true
  }

  const metrics = () => computeMetrics(state.plan, session, { interrupts, replans, events: eventsCount, simEnd: now })
  const snapshot = () => ({ now, clock, state, log, entries, done, finished: itemsDone(), metrics: metrics() })
  /** What every cook is waiting at when the run stopped at the time limit: the first open item of each lane. */
  const stuckAt = () => state.plan.lanes.map((l) => l.items.filter((it) => WORK_KINDS.has(it.kind) && it.status !== 'done').sort((a, b) => a.start - b.start)[0]).filter(Boolean).map((it) => `${nameOf(it.participantId)}: '${it.title}' (${it.uuid}, ${it.status}, planned ${fmt(it.start)})`)

  const sim = {
    /** Advance the caller's clock by `ms` and process every tick it passes (one tick per `tick` ms). */
    step(ms) {
      clock += Math.max(0, ms || 0)
      while (!done && now < clock) if (!runTick()) break
      return snapshot()
    },
    /** Process ticks until the simulation is done. */
    run() {
      while (runTick()) { /* keep going */ }
      clock = now
      return snapshot()
    },
    /** The `simulate` result shape for the current state. */
    result() {
      return { events: state.events || [], finalPlan: state.plan, draftPlan: draft, metrics: metrics(), log, finished: itemsDone(), stuckAt: itemsDone() ? [] : stuckAt() }
    },
    get state() { return state },
    get now() { return now },
    get clock() { return clock },
    get done() { return done },
    /** every item done; false when the run stopped at the time limit (`done` is true then, too) */
    get finished() { return itemsDone() },
    get log() { return log },
    get entries() { return entries },
    get metrics() { return metrics() },
    get counters() { return { replans, interrupts, events: eventsCount } },
    tick,
    startTime,
    draftPlan: draft,
  }
  return sim
}

/**
 * Run a whole simulation synchronously.
 * @param {object} cfg { session, catalogue, graph?, draft?, seed, speedNoise, lateStartProbability, tick, maxSimHours, verbose,
 *   allowUnfinished }  a run that hits the time limit throws unless `allowUnfinished` (the result then has
 *   `finished: false` and `stuckAt`)
 * @param {function} onTick optional (now, state, log) → void
 */
export function simulate(cfg, onTick) {
  const sim = createSimulation(cfg, onTick)
  sim.run()
  const res = sim.result()
  // a run that stops at the time limit is a stuck session, not a result: fail loudly unless the caller asks for it
  if (!res.finished && !cfg.allowUnfinished) throw new Error(`simulate: the session did not finish within ${cfg.maxSimHours ?? 8} h (seed ${cfg.seed ?? 42}). Waiting at: ${res.stuckAt.join('; ')}`)
  return res
}

export function computeMetrics(plan, session, extra = {}) {
  const lateness = {}
  for (const d of plan.dishes || []) {
    // the dish is ready when its last cooking step is done; washing up after it does not make it late
    // (a dish whose other batches may be finished after the serve is ready when the steps it is served from are)
    const readyBy = Array.isArray(d.readyBy) && d.fresh && d.fresh.afterServing && d.fresh.choice === 'first' ? new Set(d.readyBy) : null
    const finals = plan.lanes.flatMap((l) => l.items).filter((it) => it.dishId === d.dishId && WORK_KINDS.has(it.kind) && it.kind !== 'cleaning' && (!readyBy || readyBy.has(it.taskId)))
    const last = finals.length ? Math.max(...finals.map((it) => it.actualEnd || it.end)) : null
    lateness[d.dishId] = last === null ? null : Math.round((last - d.serveTarget) / 1000)
  }
  const blockedSeconds = plan.lanes.flatMap((l) => l.items).filter((it) => it.kind === 'blocked').reduce((a, it) => a + (it.end - it.start) / 1000, 0)
  const idleLopsided = Math.max(0, ...plan.lanes.map((l) => (l.report && l.report.longestLopsidedIdle) || 0))
  return { lateness, interrupts: extra.interrupts || 0, replans: extra.replans || 0, events: extra.events || 0, fairness: plan.report ? plan.report.fairness : null, blockedSeconds: Math.round(blockedSeconds), idleLopsided, simEnd: extra.simEnd || null }
}

export { fmt, renderLanes } from './render.js'
