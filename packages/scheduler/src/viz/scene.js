// Scene for the isometric kitchen visualisation: turns a (simulated) plan into what can be seen at any moment —
// where each cook is and what they do, where every tool instance is, which appliance slots are busy, and how far each
// dish has got. Pure data, no DOM; times are epoch ms like the plan.
//
// What the plan does not say, and how it is filled in here:
//  - Walking: items only name a station. Cooks walk from spot to spot at WALK_SECONDS_PER_TILE, starting early enough
//    to arrive at the item's start when they are free, else eating into the start of the item (its set-up time).
//  - Fetching: a tool that is still where it is kept (inventory `kept`), or that another cook left at another station,
//    is picked up on the way (a detour with a short dwell). Gathering trips walk to their storage place first.
//  - Which counter / which spot: stations are kinds; each cook gets a free spot of that kind, preferring the one they
//    used last.
//  - Dirty tools: after a use that is followed by a wash, the tool is put by the sink until it is washed.
//  - Appliance slots: assigned greedily (lowest free slot) from the moment the food goes in until it is taken out.

import { baseTaskId, distance, fixturesFor, kitchenLayout, kitchenNeeds, KEPT_TO_FIXTURE, STATION_TO_FIXTURE, STORAGE_TO_FIXTURE } from './layout.js'

export const WALK_SECONDS_PER_TILE = 0.8
export const LEG_OVERHEAD_SECONDS = 1
// idle long enough to step aside: at least this long, and long enough to stay a while between the walks there and back
const REST_MIN_MS = 120_000
const REST_STAY_MS = 30_000
export const FETCH_SECONDS = 3
export const COOK_COLOURS = ['#e4572e', '#2e86ab', '#7a9e1f', '#a14ebf', '#f0a202', '#1b998b']

const WORK_KINDS = new Set(['work', 'cleaning', 'resume', 'appointment', 'check'])

/**
 * @param {object} args
 *   plan          final (simulated) plan
 *   graphTasks    { [taskId]: { storage?, delivers?, appliance?, operation? } } (a slim copy of graph.tasks is enough)
 *   participants  [{ id, name }]
 *   inventory     the session inventory (tool `kept`, stations, appliances, holding)
 *   history       optional [{ at, dishes: { [dishId]: plannedServe } }]: the plan's estimate over time
 *   entries       optional sim log [{ at, text }]
 *   truncatedAt   optional epoch ms: the simulation stopped early (stall or error); later items are dropped
 * @returns Scene (see README §9)
 */
export function buildScene({ plan, graphTasks = {}, participants = [], inventory, history = [], entries = [], truncatedAt = null, reason = null }) {
  const toolKept = {}
  for (const t of inventory.tools || []) toolKept[t.type] = t.kept
  const allItems = plan.lanes.flatMap((l) => l.items.map((it) => ({ ...it, participantId: it.participantId || l.participantId })))
  const items = allItems
    .filter((it) => WORK_KINDS.has(it.kind) || it.kind === 'blocked')
    .filter((it) => truncatedAt === null || it.status === 'done' || (it.status === 'started' && it.start < truncatedAt))
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const needs = kitchenNeeds({ inventory, items, graphTasks, toolKept })
  const layout = kitchenLayout(needs)
  const fixtureById = Object.fromEntries(layout.fixtures.map((f) => [f.id, f]))

  const start = items.length ? Math.min(...items.map((it) => it.start)) - 60_000 : plan.startTime
  const lastEnd = items.length ? Math.max(...items.map((it) => Math.max(it.end, it.passiveUntil || 0))) : start
  const end = truncatedAt !== null ? truncatedAt : lastEnd + 120_000

  // ---- cooks ----
  const cookIds = plan.lanes.map((l) => l.participantId)
  const nameOf = (id) => (participants.find((p) => p.id === id) || {}).name || id
  const door = (i) => ({ x: layout.width / 2 - (cookIds.length - 1) / 2 + i, y: layout.depth - 0.6 })
  const cooks = cookIds.map((id, i) => ({ id, name: nameOf(id), speed: (participants.find((p) => p.id === id) || {}).speed || 1, color: COOK_COLOURS[i % COOK_COLOURS.length], segments: [] }))
  const cookState = new Map(cooks.map((c, i) => [c.id, { cook: c, pos: door(i), rest: door(i), fixtureId: null, spotKey: null, free: start, lastSpot: {} }]))
  // A cook with nothing to do for a while steps away from the counters to their own spot by the door (where they
  // started) instead of standing at the last station, and walks back in time for the next step. Short gaps, and
  // waiting for a turn at a storage place, keep them where they are.
  const stepAside = (cs, until, label) => {
    const there = legSeconds(cs.pos, cs.rest) * 1000
    if (there <= 0 || until - cs.free < Math.max(REST_MIN_MS, 2 * there + REST_STAY_MS)) return false
    cs.cook.segments.push({ t0: cs.free, t1: cs.free + there, type: 'walk', from: cs.pos, to: cs.rest, fixtureId: null, label, resting: true, holding: [] })
    cs.free += there
    cs.pos = cs.rest
    cs.fixtureId = null
    cs.spotKey = null
    return true
  }

  // ---- tools ----
  const tools = {} // instanceId → { type, track: [{ t, at, state, cook? }] }
  const typeOf = (instanceId) => String(instanceId).split('#')[0]
  const keptFixture = (type) => {
    const kind = KEPT_TO_FIXTURE[toolKept[type]] || 'cupboard'
    return fixturesFor(layout, kind)[0].id
  }
  const tool = (instanceId) => {
    if (!tools[instanceId]) {
      const type = typeOf(instanceId)
      tools[instanceId] = { type, track: [{ t: start, at: keptFixture(type), state: 'stored' }] }
    }
    return tools[instanceId]
  }
  const toolNow = (instanceId, t) => {
    const tr = tool(instanceId).track
    let i = tr.length - 1
    while (i > 0 && tr[i].t > t) i--
    return tr[i]
  }
  const move = (instanceId, t, at, state, cook = null) => {
    const tr = tool(instanceId).track
    // keep the track sorted even when cooks' items interleave
    const entry = { t, at, state, ...(cook ? { cook } : {}) }
    let i = tr.length
    while (i > 0 && tr[i - 1].t > t) i--
    tr.splice(i, 0, entry)
  }

  const cleanedInstance = (it) => {
    const m = /^clean:(.+?#\d+)(?::|$)/.exec(it.uuid || '') || /\(([\w-]+#\d+)\)/.exec(it.instructions || '')
    return m ? m[1] : null
  }
  // every event that touches a tool instance, to look ahead (is the next thing a wash?)
  const toolEvents = {}
  for (const it of items) {
    const ids = it.kind === 'cleaning' ? [cleanedInstance(it)].filter(Boolean) : (it.tools || []).map((t) => t.instanceId)
    for (const id of ids) (toolEvents[id] = toolEvents[id] || []).push(it)
  }
  const nextEvent = (instanceId, after) => (toolEvents[instanceId] || []).find((e) => e.start >= after)

  // ---- spots ----
  const occupancy = new Map() // spotKey → [[t0, t1, cookId]]
  const spotKey = (fixtureId, i) => `${fixtureId}/${i}`
  const isFree = (key, t0, t1, cookId) => (occupancy.get(key) || []).every(([a, b, c]) => c === cookId || b <= t0 || a >= t1)
  const occupy = (key, t0, t1, cookId) => {
    if (!occupancy.has(key)) occupancy.set(key, [])
    occupancy.get(key).push([t0, t1, cookId])
  }
  const chooseSpot = (kind, cs, t0, t1) => {
    const fixtures = fixturesFor(layout, kind).filter((f) => !f.on)
    const candidates = fixtures.flatMap((f) => f.spots.map((s, i) => ({ fixtureId: f.id, key: spotKey(f.id, i), spot: s })))
    const free = candidates.filter((c) => isFree(c.key, t0, t1, cs.cook.id))
    const pool = free.length ? free : candidates
    const last = cs.lastSpot[kind]
    const same = pool.find((c) => c.key === cs.spotKey) || pool.find((c) => c.key === last)
    if (same) return same
    return pool.slice().sort((a, b) => distance(a.spot, cs.pos) - distance(b.spot, cs.pos))[0]
  }

  // ---- appliance slots ----
  const slots = [] // { fixtureId, slot, t0, t1, timerEnd, label, dishId, tools, kind }
  const slotFree = (fixtureId, slot, t0, t1) => slots.every((s) => s.fixtureId !== fixtureId || s.slot !== slot || s.kind !== 'food' || s.t1 <= t0 || s.t0 >= t1)
  const takeSlot = (fixture, t0, t1) => {
    for (let i = 0; i < Math.max(1, fixture.slots); i++) if (slotFree(fixture.id, i, t0, t1)) return i
    return 0
  }

  const itemsByTask = new Map()
  for (const it of items) {
    if (!itemsByTask.has(it.taskId)) itemsByTask.set(it.taskId, [])
    itemsByTask.get(it.taskId).push(it)
  }
  // Food moves with the steps: a step's product inputs are picked up where they were made, together with what holds
  // them (the pot the leeks simmered in), unless the step happens there. A check-in on a running step makes nothing,
  // and neither does a timer's "Finish:" slot; a step the planner places as an appointment (drain when the simmer
  // is done) does.
  const matsOfItem = (x) => (graphTasks[baseTaskId(x.taskId)] || {}).materials || { ins: [], outs: [], gathered: [] }
  const makesFood = (x) => WORK_KINDS.has(x.kind) && x.kind !== 'check' && x.kind !== 'cleaning' && !(x.kind === 'appointment' && (/@done$/.test(x.uuid) || /^Finish: /.test(x.title || '')))
  const pickedAt = new Map() // `${producer uuid}|${output id}` → when a cook took it away from where it was made
  const producerOf = (it, m) => {
    let best = null
    for (const p of items) {
      // only what is finished: a step that takes units as they are made works next to its producer instead
      if (p.end > it.start || p === it || !makesFood(p) || p.dishId !== it.dishId || !itemFixture.has(p.uuid)) continue
      if (!matsOfItem(p).outs.some((o) => o.id === m.id)) continue
      if (!best || p.end > best.end) best = p
    }
    return best
  }
  const appointmentEnd = (taskId) => {
    const a = (itemsByTask.get(taskId) || []).find((x) => x.kind === 'appointment')
    return a ? a.end : null
  }

  // ---- waits ----
  const whoHas = (type, t) => {
    for (const [id, rec] of Object.entries(tools)) {
      if (rec.type !== type) continue
      const st = [...rec.track].reverse().find((e) => e.t <= t)
      if (st && st.cook && (st.state === 'in-use' || st.state === 'carried')) return nameOf(st.cook)
    }
    return null
  }
  const gapLabel = (it, from, to) => {
    if (it.kind === 'appointment') return { type: 'wait', label: `timer: ${it.timer ? it.timer.title : it.title.replace(/^Finish: /, '')}` }
    if (it.waitedFor) {
      const w = it.waitedFor
      const who = w.resource === 'tool' ? whoHas(w.type, from) : null
      if (w.resource === 'storage') return { type: 'wait', label: `waiting for a turn at the ${String(w.type).replace(/-/g, ' ')}`, place: w.type }
      return { type: 'wait', label: `waiting for ${w.resource === 'appliance' ? 'the ' : ''}${w.type}${who ? ` (${who} has it)` : ''}` }
    }
    let blocker = null
    let blockerEnd = -Infinity
    for (const taskId of it.dependencies || []) {
      for (const d of itemsByTask.get(taskId) || []) {
        const e = Math.max(d.end, d.passiveUntil || 0)
        if (e > blockerEnd) { blockerEnd = e; blocker = d }
      }
    }
    if (blocker && blockerEnd > from + 10_000 && blockerEnd <= to + 30_000) {
      if (blocker.passiveUntil && blocker.passiveUntil >= blocker.end && blocker.passiveUntil > from) return { type: 'wait', label: `waiting: ${blocker.title.toLowerCase()} (timer)` }
      if (blocker.participantId !== it.participantId) return { type: 'wait', label: `waiting for ${nameOf(blocker.participantId)}: ${blocker.title.toLowerCase()}` }
      return { type: 'wait', label: `waiting: ${blocker.title.toLowerCase()}` }
    }
    return { type: 'idle', label: to - from > 30_000 ? 'free' : '' }
  }

  const itemFixture = new Map() // item uuid → fixture it happened at
  const segKind = (it) => (it.kind === 'cleaning' ? 'clean' : it.kind === 'appointment' ? 'appointment' : 'work')
  const legSeconds = (a, b) => (distance(a, b) < 0.05 ? 0 : distance(a, b) * WALK_SECONDS_PER_TILE + LEG_OVERHEAD_SECONDS)

  for (const it of items) {
    const cs = cookState.get(it.participantId)
    if (!cs) continue
    const segs = cs.cook.segments
    const task = graphTasks[baseTaskId(it.taskId)] || {}
    const mats = task.materials || { ins: [], outs: [], gathered: [] }

    if (it.kind === 'blocked') {
      const from = Math.max(cs.free, it.start)
      if (cs.free < from) segs.push({ t0: cs.free, t1: from, type: 'idle', from: cs.pos, to: cs.pos, fixtureId: cs.fixtureId, label: '', holding: [] })
      const w = it.waitedFor
      const label = !w ? it.title : w.resource === 'storage' ? `waiting for a turn at the ${String(w.type).replace(/-/g, ' ')}` : `waiting for ${w.resource === 'appliance' ? 'the ' : ''}${w.type}`
      segs.push({ t0: from, t1: Math.max(from, it.end), type: 'wait', from: cs.pos, to: cs.pos, fixtureId: cs.fixtureId, label, itemUuid: it.uuid, holding: [], ...(w && w.resource === 'storage' ? { place: w.type } : {}) })
      cs.free = Math.max(from, it.end)
      continue
    }

    // a long gap before this step: wait at the cook's own spot rather than at the station
    if (it.start - cs.free >= REST_MIN_MS) {
      const g = gapLabel(it, cs.free, it.start)
      if (!g.place) stepAside(cs, it.start, g.type === 'wait' ? g.label : 'free: stepping aside')
    }

    const kind = STATION_TO_FIXTURE[(it.context && it.context.station) || 'counter'] || 'counter'
    const dest = chooseSpot(kind, cs, it.start, it.end)
    const destFixture = fixtureById[dest.fixtureId]

    // tools this item moves: its own tools, plus what a set-up step gets out
    const itemTools = it.kind === 'cleaning' ? [cleanedInstance(it)].filter(Boolean) : (it.tools || []).map((t) => t.instanceId)
    const delivered = []
    const deliverTo = {} // instance → station it is brought to (get-out trips can serve several stations)
    if (task.delivers) for (const d of task.delivers) for (let i = 1; i <= d.count; i++) { delivered.push(`${d.type}#${i}`); deliverTo[`${d.type}#${i}`] = d.station }
    const moving = [...new Set([...itemTools, ...delivered])]

    // waypoints: storage place for gathering, then wherever the tools are (not where we are going)
    const stops = [] // { fixtureId, spot, dwell, label, pick: [instanceIds] }
    const addStop = (fixtureId, dwell, label, pick = [], food = []) => {
      if (fixtureId === dest.fixtureId) return
      const ex = stops.find((s) => s.fixtureId === fixtureId)
      if (ex) { ex.pick.push(...pick); ex.food.push(...food); ex.dwell = Math.max(ex.dwell, dwell); return }
      const f = fixtureById[fixtureId]
      if (!f) return // a tool whose place this kitchen layout does not have: no detour for it
      stops.push({ fixtureId, spot: f.spots[0], dwell, label, pick: [...pick], food: [...food] })
    }
    const duration = it.end - it.start
    if (task.storage) {
      const f = fixturesFor(layout, STORAGE_TO_FIXTURE[task.storage] || task.storage)[0]
      addStop(f.id, Math.max(5, (duration / 1000) * 0.5), it.title)
    }
    const carriedFromHere = []
    // products made somewhere else come along: from where the cook stands, or picked up on the way (dough to the
    // oven, the leeks and their pot from the hob to the sink)
    const carry = []
    const pickedHere = [] // pickedAt keys taken from where the cook stands
    for (const m of mats.ins) {
      if (m.kind !== 'product') continue
      const p = producerOf(it, m)
      if (!p) continue
      const key = `${p.uuid}|${m.id}`
      const at = itemFixture.get(p.uuid)
      if (pickedAt.has(key) || at === dest.fixtureId) continue
      const t = Math.max(cs.free, it.start - 1)
      const containers = (p.tools || []).map((x) => x.instanceId).filter((id) => {
        if (moving.includes(id)) return false
        const now = toolNow(id, t)
        return now.at === at && !(now.state === 'in-use' && now.cook && now.cook !== it.participantId)
      })
      if (at === cs.fixtureId && cs.fixtureId) {
        carry.push({ kind: 'product', name: m.name })
        carriedFromHere.push(...containers)
        pickedHere.push(key)
      } else if (fixtureById[at]) {
        addStop(at, FETCH_SECONDS, `picking up ${m.name} from the ${fixtureById[at].label}`.toLowerCase(), containers, [{ kind: 'product', name: m.name, key }])
      }
    }
    for (const id of moving) {
      const now = toolNow(id, Math.max(cs.free, it.start - 1))
      if (now.state === 'in-use' && now.cook && now.cook !== it.participantId) continue // someone else holds it; it will free up
      if (now.at === dest.fixtureId) continue
      if (now.at === cs.fixtureId && cs.fixtureId) { carriedFromHere.push(id); continue }
      // in someone's hands (no fixture): ours travel with us; someone else's will be put down for us
      if (!fixtureById[now.at]) { if (now.cook === it.participantId) carriedFromHere.push(id); continue }
      addStop(now.at, FETCH_SECONDS, `getting ${typeOf(id)} from the ${(fixtureById[now.at] || {}).label || now.at}`.toLowerCase(), [id])
    }
    // nearest-neighbour order of the stops
    const ordered = []
    let cur = cs.pos
    while (stops.length) {
      stops.sort((a, b) => distance(a.spot, cur) - distance(b.spot, cur))
      const s = stops.shift()
      ordered.push(s)
      cur = s.spot
    }
    const legs = []
    cur = cs.pos
    for (const s of ordered) {
      legs.push({ type: 'walk', from: cur, to: s.spot, ms: legSeconds(cur, s.spot) * 1000, fixtureId: s.fixtureId })
      legs.push({ type: 'fetch', from: s.spot, to: s.spot, ms: s.dwell * 1000, fixtureId: s.fixtureId, label: s.label, pick: s.pick, food: s.food, gathers: task.storage && s.label === it.title })
      cur = s.spot
    }
    // drop-offs at other stations on the way (bar spoon to the bar while the rest goes to the counter)
    const itemStation = (it.context && it.context.station) || 'counter'
    const drops = {}
    for (const id of delivered) {
      const st = deliverTo[id]
      if (!st || st === itemStation) continue
      const f = fixturesFor(layout, STATION_TO_FIXTURE[st] || st).filter((x) => !x.on)[0]
      if (f && f.id !== dest.fixtureId) (drops[f.id] = drops[f.id] || []).push(id)
    }
    for (const [fid, ids] of Object.entries(drops)) {
      const f = fixtureById[fid]
      legs.push({ type: 'walk', from: cur, to: f.spots[0], ms: legSeconds(cur, f.spots[0]) * 1000, fixtureId: fid })
      legs.push({ type: 'fetch', from: f.spots[0], to: f.spots[0], ms: (FETCH_SECONDS + ids.length) * 1000, fixtureId: fid, label: `putting ${ids.map(typeOf).join(', ')} at the ${f.label.toLowerCase()}`, pick: [], drop: ids })
      cur = f.spots[0]
    }
    legs.push({ type: 'walk', from: cur, to: dest.spot, ms: legSeconds(cur, dest.spot) * 1000, fixtureId: dest.fixtureId })
    const walkMs = legs.filter((l) => l.type === 'walk').reduce((a, l) => a + l.ms, 0)
    const totalMs = legs.reduce((a, l) => a + l.ms, 0)

    // fit the travel: leave early by the walking time when free, keep at least part of the item for the work itself
    const ts = Math.max(cs.free, it.start - walkMs)
    const minWork = Math.min(duration, Math.max(5000, duration * 0.35))
    const room = Math.max(0, it.end - minWork - ts)
    const scale = totalMs > room && totalMs > 0 ? room / totalMs : 1

    // gap before leaving
    if (ts > cs.free) {
      const g = gapLabel(it, cs.free, ts)
      segs.push({ t0: cs.free, t1: ts, type: g.type, from: cs.pos, to: cs.pos, fixtureId: cs.fixtureId, label: g.label, itemUuid: it.uuid, holding: [], ...(g.place ? { place: g.place } : {}) })
    }
    let t = ts
    for (const key of pickedHere) pickedAt.set(key, ts)
    const droppedEarly = new Set()
    const holding = [...carriedFromHere]
    for (const id of carriedFromHere) move(id, t, null, 'carried', it.participantId)
    for (const leg of legs) {
      const ms = leg.ms * scale
      if (ms <= 0) continue
      if (leg.type === 'walk') {
        segs.push({ t0: t, t1: t + ms, type: 'walk', from: leg.from, to: leg.to, fixtureId: leg.fixtureId, label: it.title, itemUuid: it.uuid, holding: [...holding], carry: [...carry] })
      } else {
        segs.push({ t0: t, t1: t + ms, type: 'fetch', from: leg.from, to: leg.to, fixtureId: leg.fixtureId, label: leg.label, itemUuid: it.uuid, holding: [...holding], carry: leg.gathers ? mats.gathered.map((g) => ({ kind: g.kind, name: g.name })) : [...carry] })
        if (leg.gathers) for (const g of mats.gathered) carry.push({ kind: g.kind, name: g.name })
        for (const f of leg.food || []) { carry.push({ kind: f.kind, name: f.name }); pickedAt.set(f.key, t + ms) }
        for (const id of leg.pick) { holding.push(id); move(id, t + ms, null, 'carried', it.participantId) }
        for (const id of leg.drop || []) {
          const k = holding.indexOf(id)
          if (k >= 0) holding.splice(k, 1)
          move(id, t + ms, leg.fixtureId, 'out')
          droppedEarly.add(id)
        }
      }
      t += ms
    }
    const arrive = Math.min(t, it.end)
    const workTools = it.kind === 'cleaning' ? itemTools : (it.tools || []).map((x) => x.instanceId)
    const uses = [...mats.ins.map((m) => ({ kind: m.kind, name: m.name })), ...(task.storage ? mats.gathered.map((g) => ({ kind: g.kind, name: g.name })) : [])]
    segs.push({ t0: arrive, t1: it.end, type: segKind(it), from: dest.spot, to: dest.spot, fixtureId: dest.fixtureId, label: it.title, itemUuid: it.uuid, holding: workTools.length ? workTools : delivered, uses, makes: mats.outs.map((m) => ({ kind: m.kind, name: m.name })) })
    itemFixture.set(it.uuid, dest.fixtureId)
    occupy(dest.key, arrive, it.end, it.participantId)

    // tool states at arrival and after the item
    for (const id of delivered) if (!workTools.includes(id) && !droppedEarly.has(id)) move(id, arrive, dest.fixtureId, 'out')
    for (const id of holding) if (!workTools.includes(id) && !delivered.includes(id)) move(id, arrive, dest.fixtureId, 'out')
    for (const id of workTools) move(id, arrive, dest.fixtureId, it.kind === 'cleaning' ? 'washing' : 'in-use', it.participantId)

    const passiveEnd = it.passiveUntil && it.passiveUntil > it.end ? it.passiveUntil : null
    const holds = passiveEnd && destFixture.slots > 0
    let release = it.end
    if (passiveEnd) {
      const nexts = workTools.map((id) => nextEvent(id, it.end)).filter(Boolean).map((e) => e.start)
      release = Math.max(passiveEnd, appointmentEnd(it.taskId) || 0, ...(nexts.length ? [Math.min(...nexts)] : []))
    }
    for (const id of workTools) {
      if (it.kind === 'cleaning') { move(id, it.end, dest.fixtureId, 'clean'); continue }
      if (holds) { move(id, it.end, dest.fixtureId, 'in-appliance'); continue }
      if (passiveEnd) { move(id, it.end, dest.fixtureId, 'resting'); continue }
      const nx = nextEvent(id, it.end)
      if (nx && nx.kind === 'cleaning') {
        const sink = fixturesFor(layout, 'sink')[0]
        move(id, it.end, sink.id, 'dirty')
      } else move(id, it.end, dest.fixtureId, 'out')
    }

    // appliance slots: hob burners, oven shelves, fridge shelves
    const isPreheat = task.operation === 'preheat' || /^preheat/i.test(it.title)
    if (isPreheat && destFixture.kind === 'oven') {
      slots.push({ fixtureId: destFixture.id, slot: -1, t0: it.start, t1: passiveEnd || it.end, timerEnd: passiveEnd, label: `preheat ${(task.appliance && task.appliance.mode) || ''}`.trim(), dishId: it.dishId, tools: [], kind: 'preheat', mode: (task.appliance && task.appliance.mode) || null })
    } else if (destFixture.slots > 0 && (holds || (kind === 'hob' && workTools.length))) {
      const t0 = arrive
      const t1 = holds ? release : it.end
      const slot = takeSlot(destFixture, t0, t1)
      slots.push({ fixtureId: destFixture.id, slot, t0, t1, timerEnd: passiveEnd, label: it.title, dishId: it.dishId, tools: workTools, kind: 'food', mode: (task.appliance && task.appliance.mode) || null })
    }

    cs.pos = dest.spot
    cs.fixtureId = dest.fixtureId
    cs.spotKey = dest.key
    cs.lastSpot[kind] = dest.key
    cs.free = it.end
  }

  // a preheated oven stays hot until the last food in it comes out
  for (const p of slots.filter((s) => s.kind === 'preheat')) {
    const later = slots.filter((s) => s.kind === 'food' && s.fixtureId === p.fixtureId && s.t0 >= p.t0).map((s) => s.t1)
    if (later.length) p.t1 = Math.max(p.t1, ...later)
  }

  // close every lane
  for (const cs of cookState.values()) {
    const segs = cs.cook.segments
    if (segs.length === 0 || segs[0].t0 > start) {
      const first = segs.length ? segs[0].t0 : end
      segs.unshift({ t0: start, t1: first, type: 'idle', from: segs.length ? segs[0].from : cs.pos, to: segs.length ? segs[0].from : cs.pos, fixtureId: null, label: 'not started', holding: [] })
    }
    if (cs.free < end && truncatedAt === null) stepAside(cs, end, 'all done')
    if (cs.free < end) segs.push({ t0: cs.free, t1: end, type: 'done', from: cs.pos, to: cs.pos, fixtureId: cs.fixtureId, label: truncatedAt !== null ? 'stopped' : 'all done', holding: [] })
  }

  // ---- ingredients and products at stations ----
  // A gathered ingredient waits on the counter until the first step that uses it starts; a product waits where it was
  // made until a step that takes it starts (or to the end, for what is served). Food inside an appliance is drawn by
  // the appliance, not here.
  const stationItems = []
  const done = items.filter((x) => makesFood(x) && itemFixture.has(x.uuid))
  const matsOf = matsOfItem
  for (const x of done) {
    const m = matsOf(x)
    const fixtureId = itemFixture.get(x.uuid)
    const inAppliance = fixtureById[fixtureId].slots > 0 && x.passiveUntil && x.passiveUntil > x.end
    const users = (pred) => done.filter((y) => y.start >= x.end - 1 && pred(y)).sort((a, b) => a.start - b.start)
    if (graphTasks[baseTaskId(x.taskId)] && graphTasks[baseTaskId(x.taskId)].storage) {
      for (const g of m.gathered) {
        const u = users((y) => matsOf(y).ins.some((i) => i.kind === 'ingredient' && i.name === g.name))[0]
        stationItems.push({ fixtureId, kind: 'ingredient', name: g.name, t0: x.end, t1: u ? u.start : end })
      }
    }
    if (inAppliance) continue
    for (const o of m.outs) {
      const u = users((y) => y.dishId === x.dishId && matsOf(y).ins.some((i) => i.id === o.id))[0]
      const taken = pickedAt.get(`${x.uuid}|${o.id}`)
      stationItems.push({ fixtureId, kind: 'product', name: o.name, t0: x.end, t1: Math.max(x.end, taken ?? (u ? u.start : end)), dishId: x.dishId })
    }
  }

  // start the view just before the first action (the plan's start can precede it)
  const firstAction = Math.min(...cooks.map((c) => (c.segments.find((g) => g.type !== 'idle') || { t0: Infinity }).t0))
  const viewStart = Number.isFinite(firstAction) ? Math.max(start, firstAction - 3000) : start
  if (viewStart > start) {
    for (const c of cooks) {
      c.segments = c.segments.filter((g) => g.t1 > viewStart)
      if (c.segments.length) c.segments[0] = { ...c.segments[0], t0: Math.max(viewStart, c.segments[0].t0) }
    }
  }

  // ---- progress ----
  const work = items.filter((it) => WORK_KINDS.has(it.kind))
  const doneTimes = work.map((it) => it.end).sort((a, b) => a - b)
  const sessionDishes = (plan.dishes || []).map((d) => {
    const own = work.filter((it) => it.dishId === d.dishId)
    const allOwn = allItems.filter((it) => it.dishId === d.dishId && WORK_KINDS.has(it.kind))
    const finished = truncatedAt === null || allOwn.every((it) => it.status === 'done')
    const finish = own.length ? Math.max(...own.map((it) => it.end)) : null
    return {
      id: d.dishId,
      title: d.title,
      short: shortName(d.dishId, d.title),
      serveTarget: d.serveTarget,
      finish: finished ? finish : null,
      total: allOwn.length,
      doneTimes: own.map((it) => it.end).sort((a, b) => a - b),
      eta: history.map((h) => ({ at: h.at, value: h.dishes[d.dishId] })).filter((h) => h.value),
      firstStart: own.length ? Math.min(...own.map((it) => it.start)) : null,
    }
  })

  // ---- hand-overs at storage places ----
  // A place (pantry, drawer, cupboard) is free again once the cook has taken their things and walked away, which
  // the app cannot observe. When a step's turn at a place comes right after someone else's, the cook is told to go
  // once that person has finished there. Each step's time at a place follows the planner's model (spec §3.10): the
  // step is split over its places by item count, about 10 s plus 6 s per item at each.
  const accessSegs = (x) => {
    const gt = graphTasks[baseTaskId(x.taskId)] || {}
    const acc = gt.access
    if (!acc || !acc.length) return []
    const dur = x.end - x.start
    const w = acc.map((a) => (a.items || 0) + 1)
    const W = w.reduce((a, b) => a + b, 0)
    let off = 0
    return acc.map((a, i) => {
      const share = (dur * w[i]) / W
      // the same place name can mean the pantry (gathering ingredients) or a tool cupboard (getting tools out)
      const kind = gt.storage ? STORAGE_TO_FIXTURE[a.place] || a.place : KEPT_TO_FIXTURE[a.place] || STORAGE_TO_FIXTURE[a.place] || a.place
      const f = fixturesFor(layout, kind)[0]
      const seg = { raw: a.place, place: `${f ? f.id : ''}/${gt.storage ? 'food' : 'tools'}/${a.place}`, label: PLACE_LABELS[gt.storage ? `food:${a.place}` : a.place] || (f ? f.label.toLowerCase() : String(a.place).replace(/-/g, ' ')), start: x.start + off, end: x.start + off + Math.min(share, (10 + 6 * (a.items || 0)) * 1000) }
      off += share
      return seg
    })
  }
  const accessItems = items.filter((x) => WORK_KINDS.has(x.kind)).map((x) => ({ x, segs: accessSegs(x) })).filter((a) => a.segs.length)
  const handoverOf = new Map()
  // a planned wait for a storage place: say who is there, and tell the cook's next step to go once they have finished
  for (const c of cooks) {
    for (let i = 0; i < c.segments.length; i++) {
      const g = c.segments[i]
      if (g.type !== 'wait' || !g.place) continue
      let who = null
      for (const { x, segs } of accessItems) {
        if (x.participantId === c.id) continue
        for (const os of segs) if (os.raw === g.place && os.start < g.t1 && os.end > g.t0 - 30_000 && (!who || os.end > who.until)) who = { participantId: x.participantId, cook: nameOf(x.participantId), until: os.end, label: os.label }
      }
      if (!who) continue
      g.label = `waiting for ${who.cook} to finish at the ${who.label}`
      const blockedItem = items.find((x) => x.uuid === g.itemUuid)
      const next = blockedItem && blockedItem.kind !== 'blocked' ? { itemUuid: blockedItem.uuid } : c.segments.slice(i + 1).find((n) => n.itemUuid && n.itemUuid !== g.itemUuid && n.type !== 'idle' && n.type !== 'wait')
      if (next && !handoverOf.has(next.itemUuid)) handoverOf.set(next.itemUuid, [{ place: g.place, label: who.label, participantId: who.participantId, cook: who.cook, until: who.until }])
    }
  }

  // with mise en place on, measuring belongs to the preparation before cooking
  const miseOn = Object.values(graphTasks).some((g) => g.operation === 'gather' || g.operation === 'set-up')
  const slimItems = items.map((it) => ({
    uuid: it.uuid,
    participantId: it.participantId,
    kind: it.kind,
    start: it.start,
    end: it.end,
    title: it.title,
    instructions: it.instructions,
    dishId: it.dishId,
    station: it.context ? it.context.station : null,
    tools: (it.tools || []).map((t) => t.instanceId),
    passiveUntil: it.passiveUntil || null,
    waitedFor: it.waitedFor || null,
    // ingredients and products the task takes and makes (gathering trips: what they fetch)
    uses: (() => {
      const m = (graphTasks[baseTaskId(it.taskId)] || {}).materials
      if (!m) return []
      return [...m.ins, ...((graphTasks[baseTaskId(it.taskId)] || {}).storage ? m.gathered : [])].map((x) => ({ kind: x.kind, name: x.name }))
    })(),
    makes: (((graphTasks[baseTaskId(it.taskId)] || {}).materials || {}).outs || []).map((x) => ({ kind: x.kind, name: x.name })),
    // someone else is at one of this step's storage places just before: go when they have finished there
    // from the planner (item.after): go when that person has finished at the place; else from a planned wait
    handover: it.after
      ? [{ place: it.after.place, label: String(it.after.placeName || it.after.place).replace(/^the /, ''), participantId: it.after.participantId, cook: nameOf(it.after.participantId), until: it.after.until }]
      : handoverOf.get(it.uuid) || null,
    // set-up steps: the tool instances they get out for the station
    fetches: (((graphTasks[baseTaskId(it.taskId)] || {}).delivers) || []).flatMap((d) => Array.from({ length: d.count }, (_, i) => ({ id: `${d.type}#${i + 1}`, station: d.station }))),
    // the plan's estimate of the active part when the task was started (falls back to the scheduled span)
    estimate: it.plannedStart && it.plannedEnd ? it.plannedEnd - it.plannedStart : it.end - it.start,
    // for the estimate breakdown (estimateParts): the task, planned switching before it, and the plan's own span
    taskId: it.taskId,
    stage: stageOf(it, graphTasks[baseTaskId(it.taskId)], miseOn),
    ...(it.setupSeconds > 0 ? { setupSeconds: it.setupSeconds } : {}),
    ...(it.plannedStart && it.plannedEnd ? { plannedStart: it.plannedStart, plannedEnd: it.plannedEnd } : {}),
    units: it.units || null,
  }))

  // duration parts of every task shown, for estimateParts (seconds at speed 1)
  const timings = {}
  for (const it of slimItems) {
    const id = baseTaskId(it.taskId)
    const tm = graphTasks[id] && graphTasks[id].timing
    if (tm && !timings[id]) timings[id] = tm
  }
  const cleaning = { rinseSeconds: inventory.cleaning?.rinseSeconds ?? 20, washSeconds: inventory.cleaning?.washSeconds ?? 90 }

  return {
    start: viewStart,
    timings,
    cleaning,
    end,
    layout,
    cooks,
    items: slimItems,
    tools,
    slots,
    stationItems,
    dishes: sessionDishes,
    doneTimes,
    totalTasks: allItems.filter((it) => WORK_KINDS.has(it.kind)).length,
    entries: entries.filter((e) => !truncatedAt || e.at <= truncatedAt),
    truncatedAt,
    reason,
  }
}

/** The stages of a session, in the order they usually begin (stageOf, stagesAt). */
export const STAGES = [
  { id: 'setup', label: 'Station setup', hint: 'getting tools out to the stations' },
  { id: 'mise', label: 'Mise en place', hint: 'gathering and measuring ingredients' },
  { id: 'cooking', label: 'Cooking', hint: 'working on the dishes' },
  { id: 'cleaning', label: 'Cleaning', hint: 'washing and rinsing tools' },
  { id: 'putaway', label: 'Putting away', hint: 'putting ingredients back' },
]

/** Which stage an item belongs to: by the operation of its task (generated steps) or its kind. */
export function stageOf(it, task, miseOn = false) {
  if (it.kind === 'cleaning' || /^clean:/.test(it.taskId || '')) return 'cleaning'
  const op = task && task.operation
  if (op === 'set-up') return 'setup'
  if (op === 'gather') return 'mise'
  if (op === 'put-back') return 'putaway'
  if (op === 'measure' && miseOn) return 'mise'
  return 'cooking'
}

/**
 * The stages in progress at `t`, in STAGES order. A cook is on a stage while doing hands-on work of it, and also while
 * walking or switching to their next step of it (that step starts within `leadMs`). A dish step whose timer is
 * running (dough rising, buns in the oven) keeps Cooking in progress even when nobody is at it.
 * @returns {[{ id, label, hint, cooks: [{ id, name, color, title, heading }], timers: [title] }]}
 */
export function stagesAt(scene, t, { leadMs = 120_000 } = {}) {
  const by = new Map()
  const entry = (stage) => {
    if (!by.has(stage)) by.set(stage, { cooks: [], timers: [] })
    return by.get(stage)
  }
  const work = scene.items.filter((x) => x.stage && x.kind !== 'blocked')
  for (const cook of scene.cooks) {
    const mine = work.filter((x) => x.participantId === cook.id)
    const now = mine.find((x) => x.start <= t && t < x.end)
    const next = now ? null : mine.filter((x) => x.start > t).sort((a, b) => a.start - b.start)[0]
    const x = now || (next && next.start - t <= leadMs ? next : null)
    if (x) entry(x.stage).cooks.push({ id: cook.id, name: cook.name, color: cook.color, title: x.title, heading: !now })
  }
  for (const x of work) {
    if (x.stage === 'cooking' && x.passiveUntil && x.end <= t && t < x.passiveUntil && !entry('cooking').timers.includes(x.title)) entry('cooking').timers.push(x.title)
  }
  return STAGES.filter((s) => by.has(s.id)).map((s) => ({ ...s, ...by.get(s.id) }))
}

/**
 * How the plan arrived at an item's estimate, as the dispatcher computes it (planner/dispatch.js `place`): the
 * hands-on seconds from the catalogue for the units this item covers, divided by the cook's speed, then stretched
 * when a step feeding it unit by unit cannot keep up. Switching time comes before the item and the passive part
 * (timer) after it; neither is in the estimate, both are listed so the numbers add up to what the cook sees.
 * Returns null for items with no timing to show (idle, blocked).
 *
 * @returns {{ estimate, rows: [{ label, detail, ms, kind: 'part'|'adjust' }], before: [{ label, ms }], after: [{ label, ms }], speed } | null} ms values
 */
export function estimateParts(it, timing, { speed = 1, cleaning = {} } = {}) {
  if (!WORK_KINDS.has(it.kind)) return null
  const estimate = it.plannedStart && it.plannedEnd ? it.plannedEnd - it.plannedStart : it.end - it.start
  const sec = (x) => Math.round(x * 1000)
  const rows = []
  let base = null
  const tm = timing || null
  if (it.kind === 'appointment') {
    rows.push({ label: 'Timed finish', detail: 'a fixed slot for taking care of the finished step', ms: estimate, kind: 'part' })
    base = estimate / 1000
  } else if (it.kind === 'cleaning' || /^clean:/.test(it.taskId || '')) {
    const c = cleaning || {}
    const wash = /^Wash/.test(it.instructions || '')
    base = wash ? (c.washSeconds ?? 90) : (c.rinseSeconds ?? 20)
    rows.push({ label: wash ? 'Washing' : 'Rinsing', detail: 'kitchen cleaning time for one tool', ms: sec(base), kind: 'part' })
  } else if (tm) {
    const word = (n) => (tm.unitStream ? (n === 1 ? String(tm.unitStream).replace(/s$/, '') : /s$/.test(tm.unitStream) ? tm.unitStream : `${tm.unitStream}s`) : n === 1 ? 'unit' : 'units')
    const chunk = it.units && it.units.of === tm.units && (it.units.to - it.units.from + 1) < tm.units ? it.units.to - it.units.from + 1 : null
    if (chunk !== null && tm.timeModel === 'per-unit') {
      base = tm.perUnit * chunk
      rows.push({ label: 'Hands-on', detail: `${fmtSec(tm.perUnit)} × ${chunk} ${word(chunk)} (this part: ${word(2)} ${it.units.from}–${it.units.to} of ${tm.units})`, ms: sec(base), kind: 'part' })
    } else if (chunk !== null) {
      base = tm.active * (chunk / tm.units)
      rows.push({ label: 'Hands-on', detail: `${chunk} of ${tm.units} ${word(tm.units)} of ${fmtSec(tm.active)}`, ms: sec(base), kind: 'part' })
    } else if (tm.timeModel === 'per-unit' && tm.perUnit > 0) {
      base = tm.active
      const fixed = Math.max(0, tm.active - tm.perUnit * tm.units)
      if (fixed > 0) rows.push({ label: 'Getting started', detail: 'fixed part of the step', ms: sec(fixed), kind: 'part' })
      rows.push({ label: 'Per unit', detail: `${fmtSec(tm.perUnit)} × ${tm.units} ${word(tm.units)}`, ms: sec(tm.perUnit * tm.units), kind: 'part' })
    } else if (tm.timeModel === 'sub-linear' && tm.perUnit > 0) {
      base = tm.active
      const fixed = Math.max(0, tm.active - tm.perUnit * Math.sqrt(tm.units))
      if (fixed > 0) rows.push({ label: 'Getting started', detail: 'fixed part of the step', ms: sec(fixed), kind: 'part' })
      rows.push({ label: 'Per unit', detail: `${fmtSec(tm.perUnit)} × √${tm.units} ${word(tm.units)}`, ms: sec(tm.perUnit * Math.sqrt(tm.units)), kind: 'part' })
    } else if (tm.opPerUnit > 0 && tm.units > 0 && Math.abs(tm.active - (tm.opActive + tm.opPerUnit * tm.units)) < 1e-6) {
      // generated trips: a walk plus a little per thing fetched
      base = tm.active
      rows.push({ label: 'The trip', detail: 'walk there and back', ms: sec(tm.opActive), kind: 'part' })
      rows.push({ label: 'Per item', detail: `${fmtSec(tm.opPerUnit)} × ${tm.units} ${tm.units === 1 ? 'item' : 'items'}`, ms: sec(tm.opPerUnit * tm.units), kind: 'part' })
    } else {
      base = tm.active
      rows.push({ label: 'Hands-on', detail: tm.join ? 'the steps of this task together' : 'fixed time for this step', ms: sec(base), kind: 'part' })
    }
  }
  if (base === null) {
    rows.push({ label: 'Planned time', detail: 'no breakdown for this step', ms: estimate, kind: 'part' })
    base = estimate / 1000
  }
  const atSpeed = it.kind === 'appointment' ? base : base / (speed || 1)
  if (Math.abs(speed - 1) > 1e-9 && it.kind !== 'appointment') rows.push({ label: 'Cook speed', detail: `÷ ${speed}`, ms: sec(atSpeed - base), kind: 'adjust' })
  const rest = estimate - sec(atSpeed)
  const streamed = tm && tm.unitStream && tm.timeModel !== 'fixed'
  if (rest > 999) rows.push(streamed ? { label: 'Waiting for supply', detail: 'the step before feeds this one unit by unit and is slower', ms: rest, kind: 'adjust' } : { label: 'Planner adjustment', detail: 'set when the plan was last made', ms: rest, kind: 'adjust' })
  else if (rest < -999) rows.push({ label: 'Already done', detail: it.kind === 'resume' ? 'the part done before the pause' : 'the plan expects it to take less', ms: rest, kind: 'adjust' })
  const before = it.setupSeconds > 0 ? [{ label: 'Switching before it', ms: sec(it.setupSeconds) }] : []
  const after = it.passiveUntil && it.passiveUntil > it.end ? [{ label: 'Then unattended (timer)', ms: it.passiveUntil - it.end }] : []
  return { estimate, rows, before, after, speed }
}

function fmtSec(s) {
  const r = Math.round(s)
  return r >= 60 ? `${Math.floor(r / 60)} min${r % 60 ? ` ${r % 60} s` : ''}` : `${r} s`
}

/** A short dish name for tight places: 'tomato-soup' → 'Tomato soup' (titles can be long). */
export function shortName(dishId, title) {
  const fromId = String(dishId || '').replace(/-\d+$/, '').replace(/-/g, ' ')
  const base = fromId || String(title || '')
  return base.charAt(0).toUpperCase() + base.slice(1)
}

/** Names of storage places as a cook would say them (tools by `kept`; 'food:' for ingredient places). */
const PLACE_LABELS = {
  'food:cupboard': 'pantry',
  'food:pantry': 'pantry',
  'food:spice-rack': 'spice rack',
  'food:counter': 'fruit bowl and bread box',
  'food:bar': 'drinks cabinet',
  'food:fridge': 'fridge',
  'food:freezer': 'freezer',
  cupboard: 'dish cupboard',
  bakeware: 'bakeware cupboard',
  pots: 'pot cupboard',
  appliances: 'appliance shelf',
  glassware: 'glass cabinet',
  drawer: 'utensil drawer',
  'knife-block': 'knife block',
  linen: 'towel drawer',
  'wrap-drawer': 'foil and film drawer',
}

// ---- queries (used by the renderer every frame) ----

function bisect(list, t, key = 't0') {
  let lo = 0
  let hi = list.length - 1
  if (hi < 0 || t < list[0][key]) return -1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (list[mid][key] <= t) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** Where a cook is at `t` and what they do: { x, y, type, label, itemUuid, holding, fixtureId, walking, dx, dy }. */
export function cookAt(cook, t) {
  const segs = cook.segments
  const i = Math.max(0, bisect(segs, t))
  const s = segs[i]
  if (!s) return null
  const span = s.t1 - s.t0
  const f = span > 0 ? Math.min(1, Math.max(0, (t - s.t0) / span)) : 1
  const x = s.from.x + (s.to.x - s.from.x) * f
  const y = s.from.y + (s.to.y - s.from.y) * f
  return { x, y, type: s.type, label: s.label, itemUuid: s.itemUuid || null, holding: s.holding || [], carry: s.carry || [], uses: s.uses || [], makes: s.makes || [], fixtureId: s.fixtureId, walking: s.type === 'walk', resting: !!s.resting, dx: s.to.x - s.from.x, dy: s.to.y - s.from.y, until: s.t1 }
}

/** Every tool instance's state at `t`: [{ id, type, at, state, cook }] (stored tools included). */
export function toolsAt(scene, t) {
  const out = []
  for (const [id, rec] of Object.entries(scene.tools)) {
    const i = bisect(rec.track, t, 't')
    const e = rec.track[Math.max(0, i)]
    out.push({ id, type: rec.type, at: e.at, state: e.state, cook: e.cook || null })
  }
  return out
}

/** Ingredients and products sitting at stations at `t`: [{ fixtureId, kind, name, dishId }]. */
export function stationItemsAt(scene, t) {
  return (scene.stationItems || []).filter((s) => s.t0 <= t && t < s.t1)
}

/** Busy appliance slots at `t`. */
export function slotsAt(scene, t) {
  return scene.slots.filter((s) => s.t0 <= t && t < s.t1)
}

/** How many of the sorted numbers are ≤ t. */
const countUpTo = (sorted, t) => {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] <= t) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** Progress at `t`: tasks done/remaining overall and per dish, with the estimate of the plan at that time. */
export function progressAt(scene, t) {
  const done = countUpTo(scene.doneTimes, t)
  const dishes = scene.dishes.map((d) => {
    const dDone = countUpTo(d.doneTimes, t)
    const ready = d.finish !== null && t >= d.finish
    const etaEntry = d.eta.length ? d.eta[Math.max(0, bisect(d.eta, t, 'at'))] : null
    const eta = ready ? d.finish : etaEntry && etaEntry.at <= t ? etaEntry.value : d.eta.length ? d.eta[0].value : d.finish
    const late = eta !== null && eta !== undefined ? Math.round((eta - d.serveTarget) / 1000) : null
    return { id: d.id, title: d.title, short: d.short, serveTarget: d.serveTarget, done: dDone, total: d.total, ready, eta, late }
  })
  return { done, total: scene.totalTasks, remaining: scene.totalTasks - done, dishes }
}

/**
 * Each cook's share of the hands-on work: done by `t` and in the whole session (walks and passive time not counted).
 * @returns {{ doneMs: number, totalMs: number, cooks: Array<{ id, name, color, doneMs, totalMs, share, plannedShare }> }}
 *   share = the cook's part of everyone's work done by `t` (0..1, 0 before anything is done); plannedShare = their
 *   part of the whole session's work
 */
export function sharesAt(scene, t) {
  const cooks = scene.cooks.map((c) => {
    let doneMs = 0
    let totalMs = 0
    for (const it of scene.items) {
      if (it.participantId !== c.id || !WORK_KINDS.has(it.kind)) continue
      const ms = Math.max(0, it.end - it.start)
      totalMs += ms
      doneMs += Math.max(0, Math.min(t, it.end) - it.start)
    }
    return { id: c.id, name: c.name, color: c.color, doneMs, totalMs }
  })
  const doneMs = cooks.reduce((a, c) => a + c.doneMs, 0)
  const totalMs = cooks.reduce((a, c) => a + c.totalMs, 0)
  for (const c of cooks) {
    c.share = doneMs > 0 ? c.doneMs / doneMs : 0
    c.plannedShare = totalMs > 0 ? c.totalMs / totalMs : 0
  }
  return { doneMs, totalMs, cooks }
}
