// Measuring steps (spec §3.10): what the amount is measured with, in which unit, and what it is measured into.
//
// Recipes say what to measure and how much, and may name tools. The planner decides how to measure it from the
// kitchen's inventory (`measures`, `forMeasured`) and the unit system the cooks use (policy.units):
//
// - 'grams' (default): everything that can be weighed is weighed. A volume becomes grams through the ingredient's
//   density (catalogue/densities.js, or the recipe's `density` property); one without a known density keeps its volume.
// - 'metric': masses are weighed, volumes measured with a volume measure (measuring spoons for tsp and tbsp, a jigger
//   for ounces, the measuring jug for larger amounts).
// - 'imperial': as metric, and the instructions show oz, lb, tsp, tbsp, cups and °F (catalogue/instructions.js).
//
// Instrument: the inventory tool for that kind of amount whose range holds it (the narrowest; small amounts go on the
// precision scale), else the nearest one the kitchen has. It replaces a measuring tool the recipe names: the recipe
// says what to measure, the kitchen and the cooks decide with what.
//
// Container: a reserved tool the step lists, else a second input, else the instrument itself when it can hold the
// amount (a measuring jug), else the empty container the next step takes them in (the flour, sugar and cocoa are
// weighed straight into the bowl the dry ingredients are mixed in: nothing extra to wash), else the smallest inventory
// container (`forMeasured`) that holds the amount. The next step's container counts only when it is empty: a bowl that
// arrives holding food from an earlier step (the buns' large bowl with the warm milk) is not there yet when the
// measuring is done. Amounts that go into the same next step share one container when they fit in it together (sugar
// and cardamom for the wet mix). They are measured in recipe order (fs edges between them), so each step can say what
// is in the container already ("into the cup with the sugar") and none refers to a step still to come. The dispatcher
// puts them in the same instance (it shares a reserved instance between outputs that feed the same consumer, and the
// consumer takes the instance that holds its inputs).
//
// The wording is the measure template's (catalogue/instructions.js); this module hands it the choices (`context`).

import { toBase, isCount, canonicalUnit } from '../units.js'
import { densityOf } from '../catalogue/densities.js'

/**
 * Instruments, containers, order and template context for every measuring task of a recipe.
 * @param {object} recipe RecipeModel
 * @param {Array} tasks the expanded recipe tasks
 * @param {object} inventory session inventory
 * @param {{ units?: 'grams'|'metric'|'imperial' }} [prefs]
 * @returns {Map<string, { add: [{ type, qty, mode, soil, shared? }], drop: [type], after: string|null, context: object }>}
 *   recipe task id → tools to add and to drop, the measuring step to follow (same container), template context
 */
export function planMeasuring(recipe, tasks, inventory, prefs = {}) {
  const units = prefs.units ?? 'grams'
  const out = new Map()
  const inv = new Map((inventory?.tools ?? []).map((t) => [t.type, t]))
  const toolType = (ref) => recipe?.tools?.find((x) => x.id === ref)?.type ?? ref
  const toolLabel = (type, ref) => recipe?.tools?.find((x) => x.id === ref)?.name ?? inv.get(type)?.name ?? type.replace(/-/g, ' ')
  const ingredientOf = (ref) => recipe?.ingredients?.find((i) => i.id === ref) ?? null
  const refName = (ref) => {
    const ing = ingredientOf(ref)
    if (ing) return ing.name || ing.id
    for (const t of tasks) for (const o of t.outputs ?? []) if (o.id === ref) return o.name || o.id
    const tool = recipe?.tools?.find((x) => x.id === ref)
    return tool ? tool.name || tool.id : ref
  }
  const consumerOf = (task) => {
    const outs = new Set((task.outputs ?? []).map((o) => o.id))
    return tasks.find((t) => t !== task && (t.inputs ?? []).some((i) => outs.has(i.ref))) ?? null
  }
  const producersOf = (task) => {
    const ins = new Set((task.inputs ?? []).map((i) => i.ref))
    return tasks.filter((t) => t !== task && (t.outputs ?? []).some((o) => ins.has(o.id)))
  }
  // the empty container a step takes its inputs in: one it reserves that can hold food (not the spatula it keeps in
  // hand) and that no step before it (other than measuring) holds food in already
  const emptyContainerOf = (consumer) => {
    if (!consumer) return null
    const held = new Set(producersOf(consumer).filter((p) => p.operation !== 'measure').flatMap((p) => (p.tools ?? []).filter((t) => t.reserved).map((t) => toolType(t.ref))))
    const c = (consumer.tools ?? []).find((t) => t.reserved && !held.has(toolType(t.ref)) && !inv.get(toolType(t.ref))?.measures && inv.get(toolType(t.ref))?.food)
    return c ? { type: toolType(c.ref), ref: c.ref } : null
  }
  const capacityMl = (t) => {
    const b = t?.capacity ? toBase(t.capacity) : null
    return b && b.unit === 'ml' ? b.number : null
  }
  /** The instrument for an amount of this kind and size (g or ml), preferring one made for the unit. */
  const instrumentFor = (kind, size, unit) => {
    const usable = [...inv.values()].filter((t) => t.measures && t.measures.kind === kind && (t.count ?? 1) > 0)
    if (!usable.length) return null
    const forUnit = unit ? usable.find((t) => (t.measures.units ?? []).includes(unit)) : null
    if (forUnit) return forUnit
    const off = (t) => Math.max(0, (t.measures.min ?? 0) - size, size - (t.measures.max ?? Infinity))
    return usable.sort((a, b) => off(a) - off(b) || (a.measures.max ?? Infinity) - (b.measures.max ?? Infinity) || (a.type < b.type ? -1 : 1))[0]
  }

  // pass 1: what each measuring step measures, how, and whether it needs a container
  const steps = []
  for (const task of tasks) {
    if (task.operation !== 'measure') continue
    const amount = task.options?.amount ?? null
    const ingredient = ingredientOf(task.inputs?.[0]?.ref)
    const base = amount && Number.isFinite(Number(amount.number)) && amount.unit ? toBase({ number: Number(amount.number), unit: amount.unit }) : null
    const unit = amount?.unit ? canonicalUnit(amount.unit) : null
    const count = !base && !!amount && isCount(amount.unit ?? 'pieces')
    let kind = base ? (base.unit === 'g' ? 'mass' : 'volume') : null
    let size = base ? base.number : null // g or ml
    let shown = amount
    let ml = kind === 'volume' ? size : null
    // grams: weigh a volume when the density is known (0.5 l milk → 515 g on the scale, no jug to wash)
    const density = densityOf(ingredient)
    if (kind === 'volume' && units === 'grams' && density && instrumentFor('mass', size * density, null)) {
      kind = 'mass'
      size = size * density
      shown = { number: roundGrams(size), unit: 'g' }
    }
    if (kind === 'mass' && ml === null) ml = size / (density ?? 1)
    const listed = (task.tools ?? []).map((t) => ({ ref: t.ref, type: toolType(t.ref), reserved: !!t.reserved }))
    const listedInstruments = listed.filter((t) => inv.get(t.type)?.measures)
    const chosen = kind ? instrumentFor(kind, size, shown === amount ? unit : null) : null
    const add = []
    let drop = []
    let instrument = null
    if (chosen) {
      instrument = { type: chosen.type, ref: listedInstruments.find((t) => t.type === chosen.type)?.ref ?? null }
      if (!listedInstruments.some((t) => t.type === chosen.type)) add.push({ type: chosen.type, qty: 1, mode: 'active', soil: chosen.measures.soil ?? 'rinse' })
      drop = listedInstruments.filter((t) => t.type !== chosen.type).map((t) => t.type)
    } else if (listedInstruments.length) {
      instrument = listedInstruments[0]
    }
    const listedContainer = listed.find((t) => t.reserved && !inv.get(t.type)?.measures) ?? null
    const inputContainer = !listedContainer && (task.inputs ?? [])[1] ? task.inputs[1].ref : null
    const instr = instrument ? inv.get(instrument.type) : null
    const instrumentHolds = !!instr?.measures?.holds && (capacityMl(instr) ?? Infinity) >= (ml ?? 0)
    const needsContainer = !listedContainer && !inputContainer && !instrumentHolds && (kind === 'mass' || kind === 'volume')
    // an instrument that holds the amount until it is used (milk waiting in the measuring jug) is reserved like a bowl
    if (instrumentHolds && !listedContainer && !inputContainer && add[0]?.type === instrument.type) add[0].mode = 'reserved'
    steps.push({ task, shown, count, kind, ml, what: refName(task.inputs?.[0]?.ref), instrument, instr, listedContainer, inputContainer, instrumentHolds, needsContainer, consumer: consumerOf(task), add, drop, after: null, with: [] })
  }

  // pass 2: containers. Steps feeding the same next step share one when their amounts fit in it together, in recipe
  // order: each one after the one before, and told what is in the container already.
  const containers = [...inv.values()].filter((t) => t.forMeasured && (t.count ?? 1) > 0 && capacityMl(t) != null).sort((a, b) => capacityMl(a) - capacityMl(b) || (a.type < b.type ? -1 : 1))
  const pick = (ml) => containers.find((t) => capacityMl(t) >= ml - 1e-9) ?? null
  const groups = new Map()
  for (const s of steps.filter((x) => x.needsContainer)) {
    const key = s.consumer?.id ?? s.task.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(s)
  }
  const chain = (group) => group.forEach((s, i) => {
    if (i === 0) return
    s.after = group[i - 1].task.id
    s.with = group.slice(0, i).map((x) => x.what)
  })
  for (const group of groups.values()) {
    const into = emptyContainerOf(group[0].consumer)
    if (into) {
      // straight into the container of the step that takes them (no capacity check: the recipe chose it for all of it)
      const name = toolLabel(into.type, into.ref)
      const forWhat = group[0].consumer.outputs?.[0] ? refName(group[0].consumer.outputs[0].id) : null
      for (const s of group) {
        s.container = { type: into.type, name, forWhat, article: 'the' }
        s.add.push({ type: into.type, qty: 1, mode: 'reserved', soil: 'none', shared: `measured-for:${s.consumer.id}` })
      }
      chain(group)
      continue
    }
    const together = group.length > 1 ? pick(group.reduce((n, s) => n + s.ml, 0)) : null
    for (const s of group) {
      const c = together ?? pick(s.ml)
      if (!c) continue
      s.container = { type: c.type, name: c.name ?? c.type.replace(/-/g, ' '), article: 'a' }
      // `shared`: the steps that put their amounts in one container name it alike, so mise en place gets out one
      s.add.push({ type: c.type, qty: 1, mode: 'reserved', soil: 'rinse', ...(together ? { shared: `measured-for:${s.consumer?.id}` } : {}) })
    }
    if (together) chain(group)
  }

  // pass 3: what the measure template needs
  for (const s of steps) {
    const into = s.listedContainer
      ? { name: toolLabel(s.listedContainer.type, s.listedContainer.ref), article: 'the' }
      : s.inputContainer
        ? { name: refName(s.inputContainer), article: 'the' }
        : s.container
          ? { name: s.container.name, article: s.container.article, forWhat: s.container.forWhat ?? null, with: s.with }
          : null
    const instrument = s.instrument ? { name: toolLabel(s.instrument.type, s.instrument.ref), kind: s.instr?.measures?.kind ?? null, holds: s.instrumentHolds } : null
    out.set(s.task.id, { add: s.add, drop: s.drop, after: s.after, context: { amount: s.shown, count: s.count, what: s.what, instrument, into } })
  }
  return out
}

/** Grams as a scale reads them: tenths below 10 g (precision scale), whole grams to 100 g, then 5 g steps. */
function roundGrams(g) {
  if (g < 10) return Math.round(g * 10) / 10
  if (g < 100) return Math.round(g)
  return Math.round(g / 5) * 5
}
