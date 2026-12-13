// Measuring steps (spec §3.10): what the amount is measured with and what it is measured into.
//
// Recipes say what to measure and how much, and may name the tools. A measuring step needs an instrument that fits the
// amount (a scale for grams, a measuring jug or a jigger for volumes) and, unless the amount goes straight into a
// container the recipe names or the instrument can hold it, something to put the measured amount in until it is used.
// The planner adds both from the kitchen's inventory (`measures`, `forMeasured`), so recipes stay free of kitchen
// details and the measuring steps can be done ahead (mise en place) or right before use alike:
//
// - instrument: a tool the step lists that has `measures`, else the inventory tool for that kind of amount whose range
//   holds the amount (the narrowest such range);
// - container: a reserved tool the step lists, else a second input, else the instrument itself when it can hold the
//   amount (a measuring jug), else the empty container the next step takes them in (the flour, sugar and cocoa are
//   weighed straight into the bowl the dry ingredients are mixed in: nothing extra to wash), else the smallest inventory
//   container (`forMeasured`) that holds the amount. The next step's container counts only when it is empty: a bowl
//   that arrives holding food from an earlier step (the buns' large bowl with the warm milk) is not there yet when
//   the measuring is done. Measured amounts that go into the same next step share one container when they fit in it
//   together (sugar and cardamom for the wet mix): they are combined there anyway, and one cup to rinse is less than
//   two. The dispatcher puts them in the same instance (it shares a reserved instance between outputs that feed the
//   same consumer, and the consumer takes the instance that holds its inputs).
// - the instrument decides the verb: weigh on a scale, measure with a jug, jigger or spoons. A unit an instrument is
//   made for (tsp and tbsp for measuring spoons) picks it before any range does.
//
// Amounts in grams are taken as about one millilitre per gram when sizing a container.

import { toBase, isCount, canonicalUnit } from '../units.js'
import { formatAmount } from '../catalogue/instructions.js'

const ML_PER_G = 1

/**
 * Instruments, containers and instruction text for every measuring task of a recipe.
 * @param {object} recipe RecipeModel
 * @param {Array} tasks the expanded recipe tasks
 * @param {object} inventory session inventory
 * @returns {Map<string, { add: [{ type, qty, mode, soil }], text: string }>} recipe task id → what to add
 */
export function planMeasuring(recipe, tasks, inventory) {
  const out = new Map()
  const inv = new Map((inventory?.tools ?? []).map((t) => [t.type, t]))
  const toolType = (ref) => recipe?.tools?.find((x) => x.id === ref)?.type ?? ref
  const toolLabel = (type, ref) => recipe?.tools?.find((x) => x.id === ref)?.name ?? inv.get(type)?.name ?? type.replace(/-/g, ' ')
  const refName = (ref) => {
    const ing = recipe?.ingredients?.find((i) => i.id === ref)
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
  // the empty container a step takes its inputs in: one it reserves that no step before it (other than measuring) holds
  // food in already
  const emptyContainerOf = (consumer) => {
    if (!consumer) return null
    const held = new Set(producersOf(consumer).filter((p) => p.operation !== 'measure').flatMap((p) => (p.tools ?? []).filter((t) => t.reserved).map((t) => toolType(t.ref))))
    const c = (consumer.tools ?? []).find((t) => t.reserved && !held.has(toolType(t.ref)) && !inv.get(toolType(t.ref))?.measures && inv.has(toolType(t.ref)))
    return c ? { type: toolType(c.ref), ref: c.ref } : null
  }
  const capacityMl = (t) => {
    const b = t?.capacity ? toBase(t.capacity) : null
    return b && b.unit === 'ml' ? b.number : null
  }

  // pass 1: what each measuring step measures, with what, and whether it needs a container
  const steps = []
  for (const task of tasks) {
    if (task.operation !== 'measure') continue
    const amount = task.options?.amount ?? null
    const base = amount && Number.isFinite(Number(amount.number)) && amount.unit ? toBase({ number: Number(amount.number), unit: amount.unit }) : null
    const kind = base ? (base.unit === 'g' ? 'mass' : 'volume') : amount && isCount(amount.unit ?? 'pieces') ? 'count' : null
    const size = base ? base.number : null // g or ml
    const listed = (task.tools ?? []).map((t) => ({ ref: t.ref, type: toolType(t.ref), reserved: !!t.reserved }))
    let instrument = listed.find((t) => inv.get(t.type)?.measures) ?? null
    let added = []
    if (!instrument && (kind === 'mass' || kind === 'volume')) {
      const unit = canonicalUnit(amount.unit)
      const usable = [...inv.values()].filter((t) => t.measures && t.measures.kind === kind && (t.count ?? 1) > 0)
      const fit = usable.find((t) => (t.measures.units ?? []).includes(unit)) ?? usable
        .filter((t) => size >= (t.measures.min ?? 0) - 1e-9 && size <= (t.measures.max ?? Infinity) + 1e-9)
        .sort((a, b) => (a.measures.max ?? Infinity) - (b.measures.max ?? Infinity) || (a.type < b.type ? -1 : 1))[0]
      if (fit) {
        instrument = { ref: null, type: fit.type, reserved: false, added: true }
        added.push({ type: fit.type, qty: 1, mode: 'active', soil: fit.measures.soil ?? 'rinse' })
      }
    }
    const listedContainer = listed.find((t) => t.reserved && !inv.get(t.type)?.measures) ?? null
    const inputContainer = !listedContainer && (task.inputs ?? [])[1] ? task.inputs[1].ref : null
    const instr = instrument ? inv.get(instrument.type) : null
    const instrumentHolds = !!instr?.measures?.holds && (capacityMl(instr) ?? Infinity) >= (size ?? 0)
    const needsContainer = !listedContainer && !inputContainer && !instrumentHolds && (kind === 'mass' || kind === 'volume')
    // an instrument that holds the amount until it is used (milk waiting in the measuring jug) is reserved like a bowl
    if (instrumentHolds && !listedContainer && !inputContainer && instrument?.added) added[0].mode = 'reserved'
    steps.push({ task, amount, kind, size, what: refName(task.inputs?.[0]?.ref), instrument, listedContainer, inputContainer, instrumentHolds, needsContainer, consumer: consumerOf(task), added })
  }

  // pass 2: containers. Steps feeding the same next step share one when their amounts fit in it together.
  const containers = [...inv.values()].filter((t) => t.forMeasured && (t.count ?? 1) > 0 && capacityMl(t) != null).sort((a, b) => capacityMl(a) - capacityMl(b) || (a.type < b.type ? -1 : 1))
  const pick = (ml) => containers.find((t) => capacityMl(t) >= ml - 1e-9) ?? null
  const groups = new Map()
  for (const s of steps.filter((x) => x.needsContainer)) {
    const key = s.consumer?.id ?? s.task.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(s)
  }
  for (const group of groups.values()) {
    const into = emptyContainerOf(group[0].consumer)
    if (into) {
      // straight into the container of the step that takes them (no capacity check: the recipe chose it for all of it)
      const name = toolLabel(into.type, into.ref)
      const forWhat = group[0].consumer.outputs?.[0] ? refName(group[0].consumer.outputs[0].id) : null
      for (const s of group) {
        s.container = { type: into.type, name, forWhat, ofConsumer: true }
        s.added.push({ type: into.type, qty: 1, mode: 'reserved', soil: 'none', shared: `measured-for:${s.consumer.id}` })
        if (group.length > 1) s.sharesWith = group.filter((x) => x !== s).map((x) => x.what)
      }
      continue
    }
    const ml = (s) => (s.kind === 'mass' ? s.size * ML_PER_G : s.size)
    const together = group.length > 1 ? pick(group.reduce((n, s) => n + ml(s), 0)) : null
    for (const s of group) {
      const c = together ?? pick(ml(s))
      if (!c) continue
      s.container = { type: c.type, name: c.name ?? c.type.replace(/-/g, ' '), added: true }
      // `shared`: the steps that put their amounts in one container name it alike, so mise en place gets out one
      s.added.push({ type: c.type, qty: 1, mode: 'reserved', soil: 'rinse', ...(together ? { shared: `measured-for:${s.consumer?.id}` } : {}) })
      if (together) s.sharesWith = group.filter((x) => x !== s).map((x) => x.what)
    }
  }

  // pass 3: instruction text
  for (const s of steps) {
    const instrName = s.instrument ? toolLabel(s.instrument.type, s.instrument.ref) : null
    const into = s.listedContainer
      ? `the ${toolLabel(s.listedContainer.type, s.listedContainer.ref)}`
      : s.inputContainer
        ? `the ${refName(s.inputContainer)}`
        : s.container?.ofConsumer
          ? `the ${s.container.name}${s.container.forWhat ? ` for the ${s.container.forWhat}` : ''}`
          : s.container
            ? `a ${s.container.name}`
            : null
    const amt = s.amount ? formatAmount(s.amount) : ''
    let text
    if (s.kind === 'count') {
      const n = Number(s.amount.number)
      const unit = canonicalUnit(s.amount.unit ?? 'pieces')
      text = unit === 'pieces' || unit === 'units' || unit === 'unit'
        ? `Count out ${n} ${plural(s.what, n)}`
        : `Measure ${n} ${n === 1 ? unit.replace(/(e?s)$/, '') : unit} of ${s.what}`
      if (into) text += ` into ${into}`
    } else if (s.instrument && inv.get(s.instrument.type)?.measures?.kind === 'mass') {
      text = `Weigh ${amt} ${s.what}${into ? ` into ${into}` : ''} on the ${instrName}`
    } else if (s.instrument && s.instrumentHolds) {
      text = `Measure ${amt} ${s.what} in the ${instrName}${into ? ` and pour it into ${into}` : ''}`
    } else if (s.instrument) {
      text = `Measure ${amt} ${s.what} with the ${instrName}${into ? ` and pour it into ${into}` : ''}`
    } else {
      text = `Measure ${amt ? `${amt} ` : ''}${s.what}${into ? ` into ${into}` : ''}`
    }
    if (s.sharesWith?.length) text += `; the ${names(s.sharesWith)} ${s.sharesWith.length === 1 ? 'goes' : 'go'} in the same ${s.container.name}`
    out.set(s.task.id, { add: s.added, text: `${text}.` })
  }
  return out
}

function plural(name, n) {
  if (n === 1 || /s$/.test(name)) return name
  return /(sh|ch|x)$/.test(name) ? `${name}es` : `${name}s`
}

function names(list) {
  const uniq = [...new Set(list)]
  if (uniq.length <= 1) return uniq.join('')
  return `${uniq.slice(0, -1).join(', ')} and ${uniq[uniq.length - 1]}`
}
