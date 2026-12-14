// Instruction text for a task (README §3), ported from the client's operations.js `instruction` functions to the
// RecipeModel. Never throws on missing names: an unresolved ref renders as its id.

import { isMass, isVolume, isTime, isCount, normaliseAmount, canonicalUnit, toBase } from '../units.js'

/** Unit systems for amounts in instructions (policy.units): 'grams' (metric, and measuring weighs), 'metric', 'imperial'. */
export const UNIT_SYSTEMS = ['grams', 'metric', 'imperial']

/**
 * Human-readable amount with unit: mass/volume normalised ("250 g", "0.5 l"), time with singular/plural
 * ("1 hour", "20 minutes"), temperature as "30 °C", percent as "200 %", counts without a unit ("1"). With
 * `{ units: 'imperial' }` masses are given in oz and lb, volumes in tsp, tbsp and cups (fluid ounces stay fluid
 * ounces) and temperatures in °F.
 *
 * @param {{ number?: number, unit?: string, text?: string }} value option or amount
 * @param {{ units?: 'grams'|'metric'|'imperial' }} [prefs]
 * @returns {string}
 */
export function formatAmount(value, prefs = {}) {
  if (!value) return ''
  if (value.number === undefined || value.number === null) return value.text !== undefined ? String(value.text) : ''
  const number = Number(value.number)
  const unit = value.unit ? String(value.unit) : ''
  if (!unit) return `${number}`
  if (prefs.units === 'imperial' && (isMass(unit) || isVolume(unit))) return imperial(number, unit)
  if (prefs.units === 'imperial' && canonicalUnit(unit) === 'celsius') return `${Math.round((number * 9) / 5 / 5 + 32 / 5) * 5} °F`
  if (isMass(unit) || isVolume(unit)) {
    const n = normaliseAmount({ number, unit })
    return `${n.number} ${n.unit}`
  }
  if (isTime(unit)) {
    const c = canonicalUnit(unit)
    return `${number} ${number === 1 ? c.replace(/s$/, '') : c}`
  }
  if (isCount(unit)) return `${number}`
  const c = canonicalUnit(unit)
  if (c === 'celsius') return `${number} °C`
  if (c === 'fahrenheit') return `${number} °F`
  if (c === 'percent') return `${number} %`
  return `${number} ${unit}`
}

const G_PER_OZ = 28.3495
const ML_PER_TSP = 4.92892
const ML_PER_CUP = 236.588
const ML_PER_FL_OZ = 29.5735

/** "2", "1/2", "1 1/4": the nearest of the given fractions of a whole. */
function fraction(x, parts) {
  const whole = Math.floor(x)
  let best = { d: Infinity, f: 0 }
  for (const f of [0, ...parts, 1]) {
    const d = Math.abs(x - whole - f)
    if (d < best.d - 1e-9) best = { d, f }
  }
  const w = best.f === 1 ? whole + 1 : whole
  const f = best.f === 1 ? 0 : best.f
  const names = { 0.25: '1/4', [1 / 3]: '1/3', 0.5: '1/2', [2 / 3]: '2/3', 0.75: '3/4' }
  const frac = f ? names[f] : ''
  return w && frac ? `${w} ${frac}` : frac || `${w}`
}

function imperial(number, unit) {
  const base = toBase({ number, unit })
  if (base.unit === 'g') {
    const oz = base.number / G_PER_OZ
    if (oz >= 16) return `${fraction(oz / 16, [0.25, 0.5, 0.75])} lb`
    if (oz >= 1) return `${fraction(oz, [0.25, 0.5, 0.75])} oz`
    return `${Math.max(0.05, Math.round(oz * 20) / 20)} oz`
  }
  const ml = base.number
  const u = canonicalUnit(unit)
  if (u === 'oz' || u === 'fl-oz' || u === 'floz') return `${fraction(ml / ML_PER_FL_OZ, [0.25, 0.5, 0.75])} fl oz`
  if (ml < 3 * ML_PER_TSP - 1e-6) { const t = fraction(ml / ML_PER_TSP, [0.25, 0.5, 0.75]); return `${t === '0' ? '1/4' : t} tsp` }
  if (ml < ML_PER_CUP / 4 - 1e-6) return `${fraction(ml / (3 * ML_PER_TSP), [0.5])} tbsp`
  const cups = fraction(ml / ML_PER_CUP, [0.25, 1 / 3, 0.5, 2 / 3, 0.75])
  return `${cups} ${cups === '1' || /^\d\/\d$/.test(cups) ? 'cup' : 'cups'}`
}

function collectNames(recipe) {
  const names = new Map()
  const add = (id, name) => {
    if (id && !names.has(id)) names.set(id, name || null)
  }
  const addTask = (task) => {
    for (const output of task.outputs || []) add(output.id, output.name)
    for (const tool of task.returnsTools || []) if (tool.name) add(tool.ref, tool.name)
    for (const tool of task.tools || []) if (tool.name) add(tool.ref, tool.name)
    for (const step of task.steps || []) addTask(step)
  }
  if (recipe) {
    for (const ingredient of recipe.ingredients || []) add(ingredient.id, ingredient.name)
    for (const tool of recipe.tools || []) add(tool.id, tool.name)
    for (const task of recipe.tasks || []) addTask(task)
  }
  return names
}

function tidy(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .trim()
}

function joinList(items) {
  const list = items.filter((s) => s !== null && s !== undefined && s !== '')
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`
}

class Context {
  constructor(task, recipe, catalogue, prefs = {}, measuring = null) {
    this.task = task || {}
    this.recipe = recipe || {}
    this.catalogue = catalogue || {}
    this.prefs = prefs || {}
    // a measuring step's instrument, container and amount as the planner chose them (graph/measuring.js)
    this.measuring = measuring
    this.names = collectNames(recipe)
    this.operation = this.catalogue[this.task.operation] || null
  }

  name(ref) {
    if (ref === undefined || ref === null) return ''
    return this.names.get(ref) || String(ref)
  }

  inputs() {
    return this.task.inputs || []
  }

  inputName(i) {
    const input = this.inputs()[i]
    return input ? this.name(input.ref) : ''
  }

  /** An input as the object of a sentence: "2 eggs" with an amount, otherwise "the dough". */
  input(i) {
    const input = this.inputs()[i]
    if (!input) return ''
    const name = this.name(input.ref)
    return input.amount !== null && input.amount !== undefined ? `${input.amount} ${plural(name, Number(input.amount))}` : the(name)
  }

  /** The first output as an object: "the buns" (the name in the plural when the step makes several). */
  output(i) {
    const output = (this.task.outputs || [])[i]
    if (!output || !output.name) return ''
    return the(Number(output.amount) > 1 ? plural(output.name, Number(output.amount)) : output.name)
  }

  inputList() {
    return this.inputs().map((_, i) => this.input(i))
  }

  /** A tool as it is asked for: "a whisk", "an oven dish", "2 spoons". */
  tool(i) {
    const tool = (this.task.tools || [])[i]
    if (!tool) return ''
    const name = this.name(tool.ref)
    return Number(tool.qty) > 1 ? `${tool.qty} ${plural(name, Number(tool.qty))}` : a(name)
  }

  option(name) {
    const options = this.task.options || {}
    return options[name] || null
  }

  optionText(name) {
    const value = this.option(name)
    if (!value) return ''
    const declared = this.operation && this.operation.options && this.operation.options[name]
    const unit = value.unit || (declared && declared.defaultUnit) || undefined
    return formatAmount(unit ? { ...value, unit } : value, this.prefs)
  }

  optionNumber(name) {
    const value = this.option(name)
    return value && value.number !== undefined && value.number !== null ? `${value.number}` : ''
  }

  title() {
    return (this.operation && this.operation.title) || this.task.operation || ''
  }
}

const or = (...candidates) => candidates.find((c) => c) || ''

// One function per operation; `c` is a Context. Order and wording follow operations.js.
const TEMPLATES = {
  measure: (c) => {
    if (c.measuring) return measuringText(c, c.measuring)
    const amount = c.optionText('amount')
    const what = `${amount ? `${amount} ` : ''}${c.inputName(0)}`
    const container = c.inputName(1)
    if (container) return `Measure ${what} into ${the(container)}`
    const tool = c.tool(0)
    const second = c.tool(1)
    return `Measure ${what}${tool ? ` into ${tool}${second ? ` using ${second}` : ''}` : ''}`
  },
  heat: (c) =>
    c.option('temperature')
      ? `Heat ${c.input(0)} to ${c.optionText('temperature')}`
      : `Heat ${c.input(0)} for ${c.optionText('duration')}`,
  rinse: (c) => `Rinse ${c.input(0)} under cold water`,
  drain: (c) => `Drain ${c.input(0)}${c.tool(0) ? ` through ${c.tool(0)}` : ''}`,
  trim: (c) => `Trim ${c.input(0)}`,
  'pat-dry': (c) => `Pat ${c.input(0)} dry`,
  sear: (c) => `Sear ${c.input(0)}${c.tool(0) ? ` in ${c.tool(0)}` : ''}`,
  brown: (c) => `Brown ${c.input(0)} for ${c.optionText('duration')}`,
  saute: (c) => `Sauté ${c.input(0)} for ${c.optionText('duration')}`,
  deglaze: (c) => `Deglaze ${c.input(0)} with ${c.input(1)}`,
  reduce: (c) => `Reduce ${c.input(0)} for ${c.optionText('duration')}`,
  simmer: (c) => `Simmer ${c.input(0)} for ${c.optionText('duration')}`,
  'cook-stirring': (c) => `Cook ${c.input(0)}, stirring all the time`,
  'melt-over-water': (c) => `Melt ${joinList(c.inputList())} over barely simmering water`,
  'mount-butter': (c) => `Whisk ${c.input(1)} into ${c.input(0)} a piece at a time`,
  'whisk-emulsion': (c) => `Whisk ${joinList(c.inputList())} into an emulsion`,
  whisk: (c) => `Whisk ${joinList(c.inputList())}`,
  'beat-in': (c) => `Beat ${c.input(1)} into ${c.input(0)} a little at a time`,
  mill: (c) => `Pass ${c.input(0)} through ${or(c.tool(0), 'a food mill')}`,
  pipe: (c) => `Pipe ${c.input(0)} onto ${or(c.tool(0), c.input(1), 'a sheet')}`,
  rest: (c) => `Leave ${c.input(0)} to rest for ${c.optionText('duration')}`,
  unmould: (c) => `Turn ${c.input(0)} out onto ${or(c.tool(0), 'a plate')}`,
  plate: (c) => `Put ${c.input(0)} on ${or(c.tool(0), 'a plate')}`,
  'preheat-oven': (c) => `Set the oven to ${c.optionText('temperature')}`,
  crumble: (c) => `Crumble ${c.input(0)}`,
  mix: (c) => {
    const tool = c.tool(0)
    const second = c.tool(1)
    return `Mix ${joinList(c.inputList())}${tool ? ` with ${tool}${second ? ` in ${second}` : ''}` : ''}`
  },
  incorporate: (c) => {
    const [first, ...rest] = c.inputList()
    if (rest.length === 0) return `Mix ${first}`
    return `Incorporate ${joinList(rest)} into ${first}`
  },
  'mix-in-steps': (c) => `Mix ${c.input(1)} to ${c.input(0)} in steps`,
  wait: (c) => `Wait for ${c.optionText('duration')}`,
  raise: (c) => `Raise ${the(c.inputName(0))} for ${c.optionText('duration')}`,
  batch: () => 'Process in batches',
  fill: (c) => `Fill ${or(c.input(0), c.tool(0))}`,
  pour: (c) => `Pour ${c.input(0)} into ${or(c.tool(0), c.input(1))}`,
  strain: (c) => `Strain ${the(c.inputName(0))} into ${or(c.tool(1), c.tool(0), c.input(1))}`,
  express: (c) => `Express oils from ${c.input(0)} over ${or(c.input(1), c.tool(0))}`,
  spherify: (c) => `Roll ${c.input(0)} into balls`,
  separate: (c) => `Separate ${the(c.inputName(0))}`,
  grease: (c) => `Grease ${c.tool(0)} with ${the(c.inputName(0))}`,
  stir: (c) => `Stir ${c.input(0)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  muddle: (c) => `Muddle ${c.input(0)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  peel: (c) => `Peel ${c.input(0)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  soften: (c) => `Soften ${c.input(0)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  ball: (c) => `Carve out balls from ${c.input(0)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  enjoy: (c) => `Enjoy ${c.input(0)}!`,
  decorate: (c) => `Decorate ${c.input(0)} with ${c.input(1)}`,
  cream: (c) => `Cream ${c.input(0)} and ${c.input(1)}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`,
  stack: (c) => `Stack ${c.input(0)} on top of ${c.input(1)}`,
  'bake-in-microwave': (c) =>
    c.option('power')
      ? `Bake ${c.input(0)} with ${c.optionText('power')} in the microwave oven for ${c.optionText('duration')}`
      : `Bake ${c.input(0)} for ${c.optionText('duration')} in the microwave oven`,
  place: (c) => `Place ${c.input(0)} into ${or(c.tool(0), c.input(1))}`,
  split: (c) => {
    const parts = c.optionNumber('parts')
    if (parts) return `Split ${c.input(0)} into ${parts} parts`
    const size = c.optionText('unit-size')
    return size ? `Split ${c.input(0)} into pieces of ${size}` : `Split ${c.input(0)}`
  },
  'bake-in-oven': (c) =>
    `Bake ${c.input(0)} at ${c.optionText('temperature')}${c.option('duration') ? ` for ${c.optionText('duration')}` : ''}`,
  'put-into-oven': (c) => `Put ${c.input(0)} into the oven`,
  // named after what comes out ("the buns"), not after the input, which is called "baking …" while it is inside
  'take-out-of-oven': (c) => `Take ${or(c.output(0), c.input(0))} out of the oven`,
  brush: (c) => `Brush ${c.input(0)} with ${c.input(1)}`,
  // inputs: what is sprinkled on, then what is sprinkled (like spoon, cover and add-on-top)
  sprinkle: (c) => `Sprinkle ${c.input(1)} on ${c.input(0)}`,
  dust: (c) => `Dust ${c.input(0)} with ${c.input(1)}${c.tool(0) ? ` using ${c.tool(0)}` : ''}`,
  slice: (c) => {
    const parts = c.optionNumber('parts')
    return `Slice ${c.input(0)}${parts ? ` into ${parts} parts` : ''}${c.tool(0) ? ` with ${c.tool(0)}` : ''}`
  },
  grate: (c) => `Grate ${c.input(0)}`,
  spread: (c) => `Spread ${c.input(0)} onto ${c.input(1)}`,
  transfer: (c) => `Transfer ${c.input(0)} onto ${or(c.tool(1), c.tool(0), c.input(1))}`,
  beat: (c) => `Beat ${c.input(0)}`,
  'place-on-sheet': (c) => `Place ${c.input(0)} on a sheet`,
  chill: (c) => `Chill ${c.input(0)} for ${c.optionText('duration')}`,
  spoon: (c) => `Spoon ${c.input(1)} on ${c.input(0)}`,
  cover: (c) => `Cover ${c.input(1)} with ${c.input(0)}`,
  level: (c) => `Level ${c.input(0)}`,
  'add-on-top': (c) => `Add ${c.input(1)} on top of ${c.input(0)}`,
  press: (c) => `Press ${c.input(1)} into ${c.input(0)}`,
  line: (c) => {
    if (c.inputs().length >= 2) return `Line ${c.input(0)} with ${c.input(1)}`
    const target = or(c.tool(0), c.input(0))
    const material = c.tool(0) ? c.input(0) : c.tool(1)
    return material ? `Line ${target} with ${material}` : `Line ${target}`
  },
  melt: (c) => `Melt ${the(c.inputName(0))}`,
  fold: (c) => `Fold ${the(c.inputName(1))} into ${the(c.inputName(0))}`,
  boil: (c) => `Boil ${c.input(0)}`,
  soak: (c) =>
    `Soak ${c.input(0)}${c.input(1) ? ` in ${c.input(1)}` : ''}${c.option('duration') ? ` for ${c.optionText('duration')}` : ''}`,
  whip: (c) => `Whip ${c.input(0)}`,
  clean: (c) => {
    const tools = (c.task.tools || []).map((t) => c.name(t.ref)).filter(Boolean)
    return tools.length ? `Wash up ${joinList(tools)}` : 'Wash up'
  },
  serve: (c) => {
    const list = joinList(c.inputList())
    return list ? `Serve ${list}` : 'Serve'
  },
}

/**
 * A measuring step as the planner set it up (graph/measuring.js): `m` = { amount: { number, unit } in the unit to
 * show, count: bool, what, instrument: { name, kind: 'mass'|'volume', holds } | null, into: { name, article: 'a'|'the',
 * forWhat, with: [names already in it] } | null }. Says what is in the container already, never what comes later.
 */
function measuringText(c, m) {
  const n = Number(m.amount?.number)
  const unit = m.amount ? canonicalUnit(m.amount.unit ?? 'pieces') : null
  const into = m.into
    ? m.into.with?.length
      ? `the ${m.into.name} with the ${andList(m.into.with)}`
      : m.into.article === 'the'
        ? `the ${m.into.name}${m.into.forWhat ? ` for the ${m.into.forWhat}` : ''}`
        : `a ${m.into.name}`
    : null
  if (m.count) {
    const text = !unit || unit === 'pieces' || unit === 'units' || unit === 'unit'
      ? `Count out ${n} ${plural(m.what, n)}`
      : `Measure ${n} ${n === 1 ? unit.replace(/(e?s)$/, '') : unit} of ${m.what}`
    return `${text}${into ? ` into ${into}` : ''}.`
  }
  const amt = formatAmount(m.amount, c.prefs)
  const instr = m.instrument
  if (instr && instr.kind === 'mass') return `Weigh ${amt} ${m.what}${into ? ` into ${into}` : ''} on the ${instr.name}.`
  if (instr && instr.holds) return `Measure ${amt} ${m.what} in the ${instr.name}${into ? ` and pour it into ${into}` : ''}.`
  if (instr) return `Measure ${amt} ${m.what} with the ${instr.name}${into ? ` and pour it into ${into}` : ''}.`
  return `Measure ${amt} ${m.what}${into ? ` into ${into}` : ''}.`
}

export function plural(name, n) {
  if (n === 1 || !Number.isFinite(n) || /s$/.test(name)) return name
  if (/(sh|ch|x)$/.test(name)) return `${name}es`
  if (/[^aeiou]y$/.test(name)) return `${name.slice(0, -1)}ies`
  if (/(?:^|[^a-z])(half|loaf|leaf|knife|shelf)$/.test(name)) return name.replace(/fe?$/, 'ves')
  return `${name}s`
}

const HAS_DETERMINER = /^(the|a|an|some|all|both|each|every|any|no|your|its|\d)/i

/** "the dough"; a name that brings its own article or number stays as it is. */
function the(name) {
  return !name || HAS_DETERMINER.test(name) ? name : `the ${name}`
}

/** "a whisk", "an oven dish". */
function a(name) {
  return !name || HAS_DETERMINER.test(name) ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`
}

// A name right after a number is in the plural: "two of the <baking sheet>" reads "two of the baking sheets".
const COUNT_BEFORE = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|sixteen|[2-9]|\d{2,}|both|each of)( of)?( the)?\s*$/i

function andList(list) {
  const uniq = [...new Set(list)]
  if (uniq.length <= 1) return uniq.join('')
  return `${uniq.slice(0, -1).join(', ')} and ${uniq[uniq.length - 1]}`
}

function renderInstructions(c, items) {
  let before = ''
  const pieces = items.map((item) => {
    if (!item) return ''
    const counted = COUNT_BEFORE.test(before) ? 2 : 1
    const named = (name) => plural(name, counted)
    let piece = ''
    if (item.text !== undefined) piece = String(item.text)
    else if (item.input !== undefined) {
      const name = c.name(item.input)
      piece = item.amount !== undefined && item.amount !== null ? `${item.amount} ${plural(name, Number(item.amount))}` : named(name)
    } else if (item.tool !== undefined) piece = named(c.name(item.tool))
    else if (item.output !== undefined) piece = named(c.name(item.output))
    else if (item.option !== undefined) piece = c.optionText(item.option) || String(item.option)
    before = piece
    return piece
  })
  return tidy(pieces.join(' '))
}

function generic(c) {
  const list = joinList(c.inputList())
  return list ? `${c.title()} ${list}` : c.title()
}

function textFor(task, recipe, catalogue, prefs = {}, measuring = null) {
  const c = new Context(task, recipe, catalogue, prefs, measuring)
  if (Array.isArray(task.instructions) && task.instructions.length > 0) return renderInstructions(c, task.instructions)
  if (task.operation === 'join' && Array.isArray(task.steps)) {
    return task.steps
      .map((step) => textFor(step, recipe, catalogue, prefs))
      .filter(Boolean)
      .map((s) => s.replace(/[.!]\s*$/, ''))
      .join('. ')
  }
  const template = TEMPLATES[task.operation]
  let text
  try {
    text = template ? template(c) : generic(c)
  } catch (e) {
    text = generic(c)
  }
  return tidy(text)
}

/**
 * Plain-text instruction for a task. Uses the task's `<instructions>` mixed content when present, otherwise the
 * per-operation template ported from operations.js; a `join` concatenates its steps with ". ".
 *
 * @param {object} task RecipeModel Task
 * @param {object} recipe RecipeModel (for names of ingredients, tools and outputs)
 * @param {object} catalogue Catalogue (for titles and option default units)
 * @param {{ units?: number, batch?: { index: number, of: number } | null, prefs?: { units?: 'grams'|'metric'|'imperial' },
 *   measuring?: object }} [extra] batch suffix ("sheet 2 of 4"); prefs: the unit system amounts are shown in; measuring:
 *   a measuring step's instrument, container and amount (graph/measuring.js), rendered by the measure template
 * @returns {string}
 */
export function instructionText(task, recipe, catalogue, { units, batch, prefs, measuring } = {}) {
  if (!task) return ''
  let text = textFor(task, recipe || {}, catalogue || {}, prefs || {}, measuring || null)
  if (batch && batch.of > 1) text = `${text} (batch ${batch.index} of ${batch.of})`
  return text
}
