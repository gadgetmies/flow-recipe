// Default kitchen inventory and helpers. Counts are per tool TYPE; recipes reference types, not instances.
// `kept` is where a tool usually lives when not in use (a sensible default; a household may differ): mise en place
// can gather tools by that place instead of by station (policy.setUpBy, spec §3.10).
// `name` is how instructions call a tool when it differs from its type. `measures` marks a measuring instrument: the
// kind of amount it measures and its useful range (g or ml), whether the measured amount can stay in it (`holds`) and
// the soil measuring leaves. `forMeasured` marks containers a measured amount may wait in. The planner adds an
// instrument and a container to measuring steps that do not name one (graph/measuring.js).

export const TOOL_TYPES = [
  // carriers and containers
  { type: 'bowl', count: 4, capacity: { number: 4, unit: 'l' }, kept: 'cupboard', forMeasured: true },
  { type: 'large-bowl', count: 1, capacity: { number: 8, unit: 'l' }, kept: 'cupboard' },
  { type: 'cup', count: 6, capacity: { number: 0.3, unit: 'l' }, kept: 'cupboard', forMeasured: true },
  { type: 'jug', name: 'measuring jug', count: 1, capacity: { number: 1, unit: 'l' }, kept: 'cupboard', measures: { kind: 'volume', min: 50, max: 1000, holds: true, soil: 'rinse' } },
  { type: 'plate', count: 6, capacity: null, kept: 'cupboard' },
  { type: 'serving-plate', count: 2, capacity: null, kept: 'cupboard' },
  { type: 'baking-sheet', count: 4, capacity: { number: 16, unit: 'bun' }, kept: 'bakeware' },
  { type: 'baking-tin', count: 1, capacity: { number: 1, unit: 'cake' }, kept: 'bakeware' },
  { type: 'cake-mould', count: 1, capacity: { number: 1, unit: 'cake' }, kept: 'bakeware' },
  { type: 'square-dish', count: 1, capacity: null, kept: 'cupboard' },
  { type: 'shallow-dish', count: 1, capacity: null, kept: 'cupboard' },
  { type: 'cooling-rack', count: 2, capacity: { number: 32, unit: 'bun' }, kept: 'bakeware' },
  { type: 'pot', count: 2, capacity: { number: 4, unit: 'l' }, kept: 'pots' },
  { type: 'pan', count: 2, capacity: null, kept: 'pots' },
  // a heavy lidded casserole for braises, and small saucepans for sauces
  { type: 'casserole', count: 1, capacity: null, kept: 'pots' },
  { type: 'saucepan', count: 2, capacity: { number: 2, unit: 'l' }, kept: 'pots' },
  { type: 'tray', count: 3, capacity: null, kept: 'cupboard' },
  { type: 'ramekin', count: 6, capacity: null, kept: 'bakeware' },
  // plates by size: a course that is on the table keeps its plates, so the courses of a menu use different ones
  { type: 'side-plate', count: 6, capacity: null, kept: 'cupboard' },
  { type: 'dinner-plate', count: 6, capacity: null, kept: 'cupboard' },
  { type: 'dessert-plate', count: 6, capacity: null, kept: 'cupboard' },
  { type: 'mixing-glass', count: 1, capacity: { number: 2, unit: 'drink' }, kept: 'glassware' },
  { type: 'rocks-glass', count: 6, capacity: { number: 1, unit: 'drink' }, kept: 'glassware' },
  // hand tools
  { type: 'whisk', count: 1, capacity: null, kept: 'drawer' },
  { type: 'spatula', count: 2, capacity: null, kept: 'drawer' },
  { type: 'frosting-spatula', count: 1, capacity: null, kept: 'drawer' },
  { type: 'spoon', count: 6, capacity: null, kept: 'drawer' },
  { type: 'fork', count: 6, capacity: null, kept: 'drawer' },
  { type: 'knife', count: 2, capacity: null, kept: 'knife-block' },
  { type: 'pastry-brush', count: 1, capacity: null, kept: 'drawer' },
  { type: 'grater', count: 1, capacity: null, kept: 'drawer' },
  { type: 'peeler', count: 1, capacity: null, kept: 'drawer' },
  { type: 'sieve', count: 1, capacity: null, kept: 'drawer' },
  { type: 'measuring-spoon', name: 'measuring spoons', count: 1, capacity: null, kept: 'drawer', measures: { kind: 'volume', min: 1, max: 15, units: ['tsp', 'tbsp'], soil: 'rinse' } },
  // bar tools live with the drinks, not with the kitchen utensils
  { type: 'strainer', count: 1, capacity: null, kept: 'bar-drawer' },
  { type: 'bar-spoon', count: 1, capacity: null, kept: 'bar-drawer' },
  { type: 'jigger', count: 1, capacity: null, kept: 'bar-drawer', measures: { kind: 'volume', min: 10, max: 60, units: ['oz'], soil: 'rinse' } },
  { type: 'fruit-baller', count: 1, capacity: null, kept: 'drawer' },
  { type: 'blender', count: 1, capacity: null, kept: 'appliances' },
  { type: 'ladle', count: 1, capacity: null, kept: 'drawer' },
  { type: 'colander', count: 1, capacity: null, kept: 'cupboard' },
  { type: 'food-mill', count: 1, capacity: null, kept: 'appliances' },
  { type: 'tongs', count: 1, capacity: null, kept: 'drawer' },
  { type: 'kitchen-scale', count: 1, capacity: null, kept: 'appliances', measures: { kind: 'mass', min: 2, max: 5000, soil: 'none' } },
  { type: 'precision-scale', count: 1, capacity: null, kept: 'appliances', measures: { kind: 'mass', min: 0.1, max: 20, soil: 'none' } },
  { type: 'towel', count: 3, capacity: null, kept: 'linen' },
  // consumables modelled as tools with large counts
  { type: 'parchment-paper', count: 20, capacity: null, consumable: true, kept: 'bakeware' },
  { type: 'cling-film', count: 20, capacity: null, consumable: true, kept: 'wrap-drawer' },
  { type: 'cover', count: 3, capacity: null, kept: 'wrap-drawer' },
  { type: 'kitchen-paper', count: 20, capacity: null, consumable: true, kept: 'wrap-drawer' },
]

export function defaultInventory() {
  return {
    tools: TOOL_TYPES.map((t) => ({ ...t, capacity: t.capacity ? { ...t.capacity } : null, ...(t.measures ? { measures: { ...t.measures, ...(t.measures.units ? { units: [...t.measures.units] } : {}) } } : {}) })),
    appliances: [
      { type: 'oven', slots: 2, modes: true, modeSwitchSeconds: 600 },
      { type: 'microwave', slots: 1, modes: false, modeSwitchSeconds: 0 },
      { type: 'hob', slots: 4, modes: false, modeSwitchSeconds: 0 },
    ],
    // work places: one cook at a place at a time (two counter places, one at the sink, the bar, the hob). The oven door
    // is not limited: putting a sheet in while someone takes another out is a few seconds, and making put-ins wait for
    // the take-outs pinned to the timers made simulated runs late (buns up to 14 min with 3 cooks).
    stations: [
      { type: 'sink', count: 1, area: null },
      { type: 'counter', count: 2, area: 40 },
      { type: 'bar', count: 1, area: null },
      { type: 'hob', count: 1, area: null },
    ],
    holding: [
      { type: 'fridge', slots: 6, keeps: 'cold', maxHold: 24 * 3600 },
      { type: 'freezer', slots: 2, keeps: 'cold', maxHold: 30 * 24 * 3600 },
    ],
    cleaning: { rinseSeconds: 20, washSeconds: 90, dishwasher: null },
  }
}

/** Merge overrides into a base inventory by type. Overrides may set count/slots to 0 to remove. */
export function mergeInventory(base, overrides = {}) {
  const out = JSON.parse(JSON.stringify(base))
  const mergeList = (listName, keyName = 'type') => {
    if (!overrides[listName]) return
    for (const o of overrides[listName]) {
      const i = out[listName].findIndex((x) => x[keyName] === o[keyName])
      if (i >= 0) out[listName][i] = { ...out[listName][i], ...o }
      else out[listName].push({ ...o })
    }
  }
  mergeList('tools'); mergeList('appliances'); mergeList('stations'); mergeList('holding')
  if (overrides.cleaning) out.cleaning = { ...out.cleaning, ...overrides.cleaning }
  return out
}

export function toolCount(inventory, type) {
  const t = inventory.tools.find((x) => x.type === type)
  return t ? t.count : 0
}

export function toolCapacity(inventory, type) {
  const t = inventory.tools.find((x) => x.type === type)
  return t && t.capacity ? t.capacity : null
}
