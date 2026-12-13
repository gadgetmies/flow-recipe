// Kitchen layout for the isometric visualisation: places the fixtures a session needs on a tile grid.
//
// The layout is derived from the inventory (counters, sink, hob, oven, microwave, fridge, freezer) and from what the
// plan uses (task stations, gathering storage places, where the tools used are kept). Nothing here knows about pixels:
// the renderer projects tile coordinates to the screen.
//
// Grid: x runs along the back wall (left → right), y runs from the back wall to the front (open side). A fixture is a
// box of `w × d` tiles at (x, y); cooks stand on `spots`, the floor tiles in front of it.

/** Where a tool type lives (inventory `kept`) → which fixture holds it. */
export const KEPT_TO_FIXTURE = {
  cupboard: 'cupboard', // bowls, cups, plates, dishes
  bakeware: 'pots',
  pots: 'pots',
  appliances: 'cupboard',
  glassware: 'bar',
  drawer: 'drawers',
  'knife-block': 'drawers',
  'wrap-drawer': 'drawers',
  linen: 'drawers',
  'bar-drawer': 'bar',
}

/** Gathering storage place (graph task `storage`) → fixture kind. */
export const STORAGE_TO_FIXTURE = {
  // dry goods live in the pantry, apart from the cupboards that hold the tools
  cupboard: 'pantry',
  pantry: 'pantry',
  'spice-rack': 'spice-rack',
  counter: 'fruit-bowl', // loose produce on the counter
  'fruit-bowl': 'fruit-bowl',
  'bread-box': 'fruit-bowl', // the bread box stands next to the fruit bowl
  bar: 'bar',
  fridge: 'fridge',
  freezer: 'freezer',
}

/** Plan item `context.station` → fixture kind. */
export const STATION_TO_FIXTURE = { counter: 'counter', hob: 'hob', oven: 'oven', sink: 'sink', fridge: 'fridge', bar: 'bar', freezer: 'freezer' }

const LABELS = {
  corner: '',
  pantry: 'Pantry',
  pots: 'Pans & bakeware',
  fridge: 'Fridge',
  freezer: 'Freezer',
  cupboard: 'Dishes',
  drawers: 'Drawers',
  'spice-rack': 'Spices',
  counter: 'Counter',
  hob: 'Hob',
  oven: 'Oven',
  sink: 'Sink',
  bar: 'Bar',
  'fruit-bowl': 'Fruit & bread',
  microwave: 'Microwave',
}

/**
 * What the session needs in the kitchen.
 * @param {object} args { inventory, items: plan items, graphTasks: { [taskId]: { storage?, delivers? } } }
 * @returns {{ counters: number, hobSlots, ovenSlots, fridgeSlots, freezerSlots, microwave: bool, sink: bool,
 *   stations: Set<string>, storage: Set<string>, kept: Set<string> }}
 */
export function kitchenNeeds({ inventory, items = [], graphTasks = {}, toolKept = {} }) {
  const stations = new Set()
  const storage = new Set()
  const kept = new Set()
  for (const it of items) {
    if (it.context && it.context.station) stations.add(it.context.station)
    for (const t of it.tools || []) if (toolKept[t.type]) kept.add(toolKept[t.type])
    const task = graphTasks[baseTaskId(it.taskId)]
    if (task && task.storage) storage.add(task.storage)
    if (task && task.delivers) for (const d of task.delivers) if (toolKept[d.type]) kept.add(toolKept[d.type])
  }
  const station = (type) => (inventory.stations || []).find((s) => s.type === type)
  const appliance = (type) => (inventory.appliances || []).find((a) => a.type === type)
  const holding = (type) => (inventory.holding || []).find((h) => h.type === type)
  return {
    counters: Math.max(1, station('counter') ? station('counter').count : 1),
    sink: !!station('sink') || stations.has('sink'),
    hobSlots: appliance('hob') ? appliance('hob').slots : stations.has('hob') ? 4 : 0,
    ovenSlots: appliance('oven') ? appliance('oven').slots : stations.has('oven') ? 2 : 0,
    microwave: !!appliance('microwave'),
    fridgeSlots: holding('fridge') ? holding('fridge').slots : stations.has('fridge') || storage.has('fridge') ? 4 : 0,
    freezerSlots: holding('freezer') ? holding('freezer').slots : storage.has('freezer') ? 2 : 0,
    stations,
    storage,
    kept,
  }
}

/** `buns:mix#b1/c2` → `buns:mix#b1` (plan chunks share their graph task). */
export function baseTaskId(taskId) {
  return String(taskId || '').replace(/\/c\d+$/, '')
}

/**
 * Place the fixtures.
 * Back wall (the "cooking line"): fridge, freezer, counter 1, drawers, hob, oven, sink.
 * Left wall (prep side): cupboard, spice rack, counters 2…n (the last one carries the fruit bowl and bread box).
 * Right wall: the bar with its drinks cabinet, when drinks are made or gathered.
 *
 * @returns {{ width, depth, fixtures: [Fixture] }}
 * Fixture = { id, kind, label, x, y, w, d, h (height in tiles), wall: 'back'|'left'|'right', spots: [{x, y}],
 *             slots: number, on?: fixtureId (sits on top of another fixture) }
 */
export function kitchenLayout(needs) {
  const back = []
  const left = []
  const right = []
  const add = (list, kind, w, h, extra = {}) => list.push({ kind, w, h, ...extra })

  if (needs.fridgeSlots > 0) add(back, 'fridge', 1, 2.2, { slots: needs.fridgeSlots })
  if (needs.freezerSlots > 0) add(back, 'freezer', 1, 2.2, { slots: needs.freezerSlots })
  add(back, 'counter', 2, 0.9, { index: 1 })
  add(back, 'drawers', 1, 0.9)
  if (needs.hobSlots > 0) add(back, 'hob', 2, 0.9, { slots: needs.hobSlots })
  if (needs.ovenSlots > 0) add(back, 'oven', 1, 1.6, { slots: needs.ovenSlots })
  add(back, 'pots', 1, 0.9)
  if (needs.sink) add(back, 'sink', 2, 0.9)

  add(left, 'pantry', 1, 2.2)
  add(left, 'spice-rack', 1, 1.3)
  add(left, 'cupboard', 1, 2.2)
  for (let i = 2; i <= needs.counters; i++) add(left, 'counter', 2, 0.9, { index: i })

  const bar = needs.stations.has('bar') || needs.storage.has('bar') || needs.kept.has('glassware')
  if (bar) add(right, 'bar', 2, 1.1)

  // corner units keep the stand spots of neighbouring walls apart
  back.unshift({ kind: 'corner', w: 1, h: 0.9, noSpots: true })
  if (right.length) back.push({ kind: 'corner', w: 1, h: 0.9, noSpots: true })
  const width = Math.max(8, 1 + back.reduce((a, f) => a + f.w, 0) + (right.length ? 1 : 0))
  const sideLen = (list) => list.reduce((a, f) => a + f.w, 0)
  const depth = Math.max(6, 2 + Math.max(sideLen(left), sideLen(right)))

  const fixtures = []
  const counted = {}
  const idFor = (f) => {
    counted[f.kind] = (counted[f.kind] || 0) + 1
    return f.kind === 'counter' ? `counter-${f.index}` : f.kind === 'corner' ? `corner-${counted[f.kind]}` : counted[f.kind] > 1 ? `${f.kind}-${counted[f.kind]}` : f.kind
  }
  const label = (f) => (f.kind === 'counter' ? `Counter ${f.index}` : f.kind in LABELS ? LABELS[f.kind] : f.kind)

  // back wall: starts one tile in (the corner tile belongs to the left wall)
  let x = 1
  for (const f of back) {
    const spots = f.noSpots ? [] : Array.from({ length: f.w }, (_, i) => ({ x: x + i + 0.5, y: 1.5 }))
    fixtures.push({ id: idFor(f), kind: f.kind, label: label(f), x, y: 0, w: f.w, d: 1, h: f.h, wall: 'back', spots, slots: f.slots || 0 })
    x += f.w
  }
  // left wall: from the back towards the front
  let y = 1
  for (const f of left) {
    const spots = Array.from({ length: f.w }, (_, i) => ({ x: 1.5, y: y + i + 0.5 }))
    fixtures.push({ id: idFor(f), kind: f.kind, label: label(f), x: 0, y, w: 1, d: f.w, h: f.h, wall: 'left', spots, slots: f.slots || 0 })
    y += f.w
  }
  // right wall
  y = 1
  for (const f of right) {
    const spots = Array.from({ length: f.w }, (_, i) => ({ x: width - 1.5, y: y + i + 0.5 }))
    fixtures.push({ id: idFor(f), kind: f.kind, label: label(f), x: width - 1, y, w: 1, d: f.w, h: f.h, wall: 'right', spots, slots: f.slots || 0 })
    y += f.w
  }
  // things that sit on top of other fixtures
  const counters = fixtures.filter((f) => f.kind === 'counter')
  const host = counters[counters.length - 1]
  fixtures.push({ id: 'fruit-bowl', kind: 'fruit-bowl', label: LABELS['fruit-bowl'], x: host.x, y: host.y, w: 1, d: 1, h: host.h, wall: host.wall, spots: [host.spots[host.spots.length - 1]], slots: 0, on: host.id })
  if (needs.microwave) {
    const c1 = fixtures.find((f) => f.id === 'counter-1')
    fixtures.push({ id: 'microwave', kind: 'microwave', label: LABELS.microwave, x: c1.x, y: c1.y, w: 1, d: 1, h: c1.h, wall: 'back', spots: [c1.spots[0]], slots: 1, on: c1.id })
  }
  return { width, depth, fixtures }
}

/** Fixtures that can serve a station kind or a storage place, in preference order. */
export function fixturesFor(layout, kind) {
  const list = layout.fixtures.filter((f) => f.kind === kind)
  if (list.length > 0) return list
  // graceful fallbacks when the inventory lacks the place
  const fallback = { pantry: 'cupboard', pots: 'cupboard', bar: 'counter', freezer: 'fridge', 'fruit-bowl': 'counter', 'spice-rack': 'cupboard', drawers: 'counter', fridge: 'counter' }
  return fallback[kind] ? fixturesFor(layout, fallback[kind]) : layout.fixtures.filter((f) => f.kind === 'counter')
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
