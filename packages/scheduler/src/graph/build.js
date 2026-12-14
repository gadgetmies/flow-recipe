// Phases A and B (spec §5.1, §5.2): Session + Catalogue → Graph (README §5).

import { applyFreshChoice } from './fresh.js'
import { defaultInventory, toolCapacity, toolCount } from '../inventory.js'
import { expandTasks, inputName } from './expand.js'
import { propagateQuantities, streamUnit } from './quantities.js'
import { computeTaskDurations, optionCelsius } from './timing.js'
import { renderInstructions } from './instructions.js'
import { applyIngredientHandling } from './mise.js'
import { planMeasuring } from './measuring.js'

const APPLIANCE_STATIONS = new Set(['oven', 'microwave'])
const HANDOFF_SECONDS = 10
const DEFAULT_POLICY = { hotHoldSeconds: 600, coldHoldSeconds: 1200 }
const DEFAULT_LATE_TOLERANCE_MS = 300_000

/** Catalogue defaults (README §3) applied over a possibly partial operation. */
export function operationWithDefaults(name, op) {
  const time = { model: 'fixed', active: 0, perUnit: 0, passive: 0, passiveFrom: null, ...(op?.time ?? {}) }
  const perUnit = time.model === 'per-unit'
  const passive = time.passive > 0 || time.passiveFrom != null
  return {
    name,
    title: name,
    minInputs: 0,
    maxInputs: null,
    minOutputs: 0,
    maxOutputs: null,
    requiresTools: false,
    options: {},
    attention: passive ? 'unattended' : 'attended',
    checkInterval: null,
    checkDuration: null,
    divisible: perUnit ? 'units' : 'none',
    minChunk: 180,
    maxPeople: 1,
    speedup: 1,
    preemptible: perUnit ? 'units' : 'never',
    resumeCost: 0,
    completion: { urgency: 'relaxed', early: 0, late: 0, duration: 30 },
    soil: 'rinse',
    station: 'counter',
    tedium: 1,
    requires: [],
    expand: null,
    ...(op ?? {}),
    time,
  }
}

function uniq(list) {
  return [...new Set(list)]
}

function pushDiagnostic(graph, seen, diag) {
  const key = `${diag.code}|${diag.dish ?? ''}|${diag.task ?? ''}|${diag.message}`
  if (seen.has(key)) return
  seen.add(key)
  graph.diagnostics.push(diag)
}

/** Hold of a finished dish from <serving> or the policy (spec §3.8). */
export function dishHold(serving, policy) {
  const p = { ...DEFAULT_POLICY, ...(policy ?? {}) }
  const temperature = serving?.temperature ?? 'ambient'
  if (serving?.hold != null && Number.isFinite(serving.hold)) return serving.hold
  if (temperature === 'hot') return p.hotHoldSeconds
  if (temperature === 'cold') return p.coldHoldSeconds
  return Infinity
}

/** Cumulative unit ranges of batch instances: [start, end) over the task's units. */
function batchRanges(units, cap, batches) {
  const ranges = []
  let start = 0
  for (let i = 0; i < batches; i++) {
    const n = batches === 1 ? units : Math.min(cap, units - start)
    ranges.push({ start, end: start + n, units: n })
    start += n
  }
  return ranges
}

function wirePairs(prod, cons) {
  const pairs = []
  const byRange = prod.instances.length > 1 && cons.instances.length > 1 && prod.units === cons.units
  for (const p of prod.instances) {
    for (const c of cons.instances) {
      if (byRange && !(p.range.start < c.range.end && c.range.start < p.range.end)) continue
      pairs.push([p, c])
    }
  }
  return pairs
}

/**
 * A streaming edge from producer instance `p` to consumer instance `c` (spec §3.4, §5.2). The consumer's units map onto
 * the producer's units in proportion (`prodUnits`, `consUnits` are the recipe task totals); `units` is the part of the
 * producer instance the consumer needs, as a half-open range [from, to) of the producer instance's own units. A batch
 * covering units [a, b] may start once the producer has made unit a (plus the hand-off) and finish once it has made
 * unit b (plus the consumer's own per-unit time), not the producer's last unit:
 *   lag = perUnit_p · (from + 1) + hand-off,   ffLag = perUnit_c − perUnit_p · (of − to)   (may be negative)
 * The planner and the simulator use the range against the producer's real progress; lag / ffLag are the nominal values
 * the resource-free windows use.
 */
function streamEdge(p, c, prodUnits, consUnits, unitStream) {
  const of = p.range.units
  let from = 0
  let to = of
  if (prodUnits > 0 && consUnits > 0) {
    const a = Math.max(p.range.start, (c.range.start / consUnits) * prodUnits)
    const b = Math.min(p.range.end, (c.range.end / consUnits) * prodUnits)
    if (b > a) {
      from = Math.max(0, Math.min(of - 1, Math.floor(a - p.range.start + 1e-9)))
      to = Math.max(from + 1, Math.min(of, Math.ceil(b - p.range.start - 1e-9)))
    }
  }
  const pu = p.instance.perUnit || 0
  return {
    from: p.instance.id, to: c.instance.id, kind: 'stream',
    lag: pu * (from + 1) + HANDOFF_SECONDS, ffLag: (c.instance.perUnit || 0) - pu * (of - to),
    hold: null, unitStream, units: { from, to, of }, handoff: HANDOFF_SECONDS,
  }
}

function batchWord(record) {
  if (record.batchedFrom) return batchWord(record.batchedFrom)
  if (record.carrier) return record.carrier.type.split('-').pop()
  return 'batch'
}

function buildDish(dish, session, catalogue, inventory, policy, graph, seen) {
  const recipe = dish.recipe
  if (!recipe) throw new Error(`Dish '${dish.id}' has no recipe model`)
  const dishId = dish.id ?? recipe.id
  const scale = dish.scale ?? 1
  const tasks = expandTasks(recipe.tasks ?? [], catalogue, recipe)
  const q = propagateQuantities({ ...recipe, tasks }, scale)
  const resolveOp = (t) => {
    const op = catalogue?.[t.operation]
    if (!op && t.operation !== 'join') {
      pushDiagnostic(graph, seen, { code: 'UNKNOWN_OPERATION', message: `Operation '${t.operation}' is not in the catalogue; using defaults`, dish: dishId, task: t.id })
    }
    return operationWithDefaults(t.operation, op)
  }
  const counter = inventory.stations?.find((s) => s.type === 'counter') ?? null
  // measuring steps: the instrument and container the kitchen offers, and the text that names them (graph/measuring.js)
  const prefs = { units: policy.units ?? 'grams' }
  const measuring = planMeasuring(recipe, tasks, inventory, prefs)

  // --- pass 1: operation, quantities, durations, tools, appliance, own carrier ---
  const records = new Map()
  for (const task of tasks) {
    const op = task.operation === 'join' ? joinOperation(task, resolveOp) : resolveOp(task)
    const qi = q.tasks[task.id]
    const units = qi.units
    const unitStream = qi.unitStream
    const timing = computeTaskDurations(task, resolveOp, units)

    const tools = []
    const applianceRefs = []
    for (const t of task.tools ?? []) {
      const def = recipe.tools?.find((x) => x.id === t.ref) ?? null
      const type = def?.type ?? t.ref
      if (inventory.appliances?.some((a) => a.type === type)) {
        applianceRefs.push(type)
        continue
      }
      const inInventory = inventory.tools?.some((x) => x.type === type)
      if (!inInventory) {
        pushDiagnostic(graph, seen, { code: 'TOOL_NOT_IN_INVENTORY', message: `Tool type '${type}' is not in the inventory; assuming one instance`, dish: dishId, task: task.id })
      }
      tools.push({
        type,
        qty: t.qty ?? 1,
        mode: t.reserved ? 'reserved' : 'active',
        soil: t.soil ?? op.soil ?? 'rinse',
        capacity: toolCapacity(inventory, type) ?? def?.capacity ?? null,
        count: inInventory ? toolCount(inventory, type) : 1,
      })
    }
    // a measuring tool the recipe names gives way to the one the planner chose (graph/measuring.js)
    const dropped = new Set(measuring.get(task.id)?.drop ?? [])
    if (dropped.size) for (let i = tools.length - 1; i >= 0; i--) if (dropped.has(tools[i].type)) tools.splice(i, 1)
    for (const t of measuring.get(task.id)?.add ?? []) {
      tools.push({ ...t, capacity: toolCapacity(inventory, t.type), count: toolCount(inventory, t.type) })
    }
    const applianceType = APPLIANCE_STATIONS.has(op.station) ? op.station : applianceRefs[0] ?? null
    let appliance = null
    if (applianceType) {
      const inv = inventory.appliances?.find((a) => a.type === applianceType) ?? null
      if (!inv) pushDiagnostic(graph, seen, { code: 'TOOL_NOT_IN_INVENTORY', message: `Appliance '${applianceType}' is not in the inventory; assuming one slot`, dish: dishId, task: task.id })
      const celsius = inv?.modes === false ? null : optionCelsius(task, 'temperature', op)
      appliance = { type: applianceType, slots: inv?.slots ?? 1, mode: celsius != null ? `${Math.round(celsius)}c` : null }
    }

    // the task's own carrier: its smallest capacity tool in the stream's unit
    const ownCarrier = unitStream
      ? tools
          .filter((t) => t.capacity && String(t.capacity.unit).toLowerCase() === unitStream && t.capacity.number > 0)
          .map((t) => ({ type: t.type, cap: t.capacity.number, carriers: t.count }))
          .sort((a, b) => a.cap - b.cap)[0] ?? null
      : null
    const returnsTools = uniq((task.returnsTools ?? []).map((r) => recipe.tools?.find((x) => x.id === r.ref)?.type ?? r.ref))
    const holds = (task.outputs ?? []).map((o) => o.hold).filter((h) => h != null && Number.isFinite(h))
    const hold = holds.length > 0 ? Math.min(...holds) : Infinity
    records.set(task.id, { task, op, units, unitStream, timing, tools, appliance, ownCarrier, carrier: null, applianceBatched: false, returnsTools, hold, instances: [], outputs: qi.outputs })
  }

  const outputs = new Map()
  for (const task of tasks) for (const o of task.outputs ?? []) outputs.set(o.id, { task, output: o })
  const isStreamLink = (prod, cons, output) =>
    prod.timing.timeModel === 'per-unit' && cons.timing.timeModel === 'per-unit' && cons.unitStream != null && streamUnit(output) === cons.unitStream

  // --- pass 2: carriers (spec §3.9). A task's carrier is its own capacity tool, else the carrier inherited along an
  // incoming stream edge (the buns stay on the sheet through brushing and sprinkling) unless the task returns it.
  const carrierOf = (taskId) => {
    const rec = records.get(taskId)
    if (rec.carrier !== null || rec.carrierResolved) return rec.carrier
    rec.carrierResolved = true
    let carrier = rec.ownCarrier
    if (!carrier) {
      for (const input of rec.task.inputs ?? []) {
        const src = outputs.get(input.ref)
        if (!src || src.task === rec.task) continue
        const prod = records.get(src.task.id)
        if (!isStreamLink(prod, rec, src.output)) continue
        const inherited = carrierOf(src.task.id)
        if (inherited && !rec.returnsTools.includes(inherited.type)) {
          carrier = inherited
          break
        }
      }
    }
    rec.carrier = carrier ?? null
    return rec.carrier
  }
  for (const task of tasks) carrierOf(task.id)

  // --- pass 3: batch counts (spec §5.2 step 3) ---
  for (const task of tasks) {
    const record = records.get(task.id)
    const { unitStream, appliance, carrier } = record
    let cap = Infinity
    if (appliance) {
      if (carrier) {
        // one carrier per instance (a sheet goes in when it is ready); the appliance's slots limit how many are in at
        // once (spec §3.3, §5.2): the dispatcher fills each free slot, and the windows stagger the carriers (below)
        cap = carrier.cap
        record.applianceBatched = true
      } else if (unitStream) {
        pushDiagnostic(graph, seen, { code: 'NO_CAPACITY', message: `Task '${task.id}' uses the ${appliance.type} on stream '${unitStream}' without a carrier capacity; cannot derive rounds`, dish: dishId, task: task.id })
      }
    } else if (carrier) cap = carrier.cap
    record.cap = cap
  }
  // Batch boundaries upstream (spec §5.2 step 3): a per-unit producer that only works the units (no tools of its own,
  // nothing to hand back) and streams into a batched stage on the same stream is split at the same boundaries, so the
  // first sheet's buns can be rolled, finished and moved on before the rest. The recipe keeps one task per step.
  const streamConsumers = new Map()
  for (const task of tasks) {
    for (const input of task.inputs ?? []) {
      const src = outputs.get(input.ref)
      if (!src || src.task === task) continue
      const prod = records.get(src.task.id)
      const cons = records.get(task.id)
      if (!isStreamLink(prod, cons, src.output)) continue
      if (!streamConsumers.has(src.task.id)) streamConsumers.set(src.task.id, [])
      streamConsumers.get(src.task.id).push(cons)
    }
  }
  for (let changed = true; changed;) {
    changed = false
    for (const task of tasks) {
      const record = records.get(task.id)
      if (Number.isFinite(record.cap) || record.op.divisible !== 'units' || record.tools.length || record.returnsTools.length || record.appliance) continue
      const caps = (streamConsumers.get(task.id) ?? []).filter((c) => Number.isFinite(c.cap) && c.cap < c.units && c.units === record.units && !c.applianceBatched)
      if (!caps.length) continue
      const from = caps.sort((a, b) => a.cap - b.cap)[0]
      record.cap = from.cap
      record.batchedFrom = from
      changed = true
    }
  }

  // --- pass 4: instances ---
  for (const task of tasks) {
    const record = records.get(task.id)
    const { op, units, unitStream, timing, tools, appliance, returnsTools, hold, cap } = record
    const batches = Number.isFinite(cap) && cap < units ? Math.ceil(units / cap) : 1
    const ranges = batchRanges(units, cap, batches)
    const qi = q.tasks[task.id]
    const baseText = renderInstructions(task, recipe, catalogue, tasks, { prefs, measuring: measuring.get(task.id)?.context ?? null })
    const word = batchWord(record)
    // a title names what the step is about ("Measure: sugar", "Take out of oven: buns"): a list of twelve steps all
    // titled "Measure" tells a cook nothing
    const about = task.operation === 'take-out-of-oven' ? task.outputs?.[0]?.name : task.inputs?.[0] ? inputName(task.inputs[0].ref, recipe, tasks) : null
    const known = (ref) => recipe.ingredients?.some((i) => i.id === ref) || tasks.some((t) => (t.outputs ?? []).some((o) => o.id === ref && o.name))
    const named = about && (task.operation === 'take-out-of-oven' || known(task.inputs[0].ref)) && !/^baking |^oven at |^hot oven$/.test(about)
    const title = named ? `${op.title}: ${about}` : op.title

    for (let b = 0; b < batches; b++) {
      const range = ranges[b]
      const batchUnits = range.units
      const batchTiming = batches > 1 ? computeTaskDurations(task, resolveOp, batchUnits) : timing
      const id = batches > 1 ? `${dishId}:${task.id}#b${b + 1}` : `${dishId}:${task.id}`
      const batch = batches > 1 ? { index: b + 1, of: batches } : null
      const share = units > 0 ? batchUnits / units : 1
      const instance = {
        id,
        dishId,
        recipeTaskId: task.id,
        operation: task.operation,
        title,
        instructions: batch ? `${baseText} (${word} ${batch.index} of ${batch.of})` : baseText,
        units: batchUnits,
        unitStream,
        batch,
        active: batchTiming.active,
        passive: batchTiming.passive,
        timeModel: batchTiming.timeModel,
        perUnit: batchTiming.perUnit,
        attention: op.attention,
        checkInterval: op.checkInterval ?? null,
        checkDuration: op.checkDuration ?? null,
        divisible: op.divisible,
        minChunk: op.minChunk,
        maxPeople: op.maxPeople,
        speedup: op.speedup,
        preemptible: op.preemptible,
        resumeCost: op.resumeCost,
        completion: batchTiming.passive > 0 ? { ...op.completion } : null,
        context: { dish: dishId, station: op.station ?? 'counter', tool: tools[0]?.type ?? null },
        tedium: op.tedium ?? 1,
        requires: uniq([...(op.requires ?? []), ...(task.requires ?? [])]),
        tools: tools.map(({ type, qty, mode, soil, shared }) => ({ type, qty, mode, soil, ...(shared ? { shared: `${dishId}:${shared}` } : {}) })),
        // `slots`: how many slots this instance needs (one per carrier); `of`: how many the appliance has
        appliance: appliance ? (record.applianceBatched ? { ...appliance, slots: 1, of: appliance.slots } : { ...appliance }) : null,
        returnsTools,
        hold,
        // `in`: the tool type the result is in, for a step with several results in several containers
        outputs: qi.outputs.map((o) => {
          const where = (task.outputs ?? []).find((x) => x.id === o.id)?.in ?? null
          const src = (task.outputs ?? []).find((x) => x.id === o.id)
          return { id: o.id, amount: o.amount != null ? o.amount * share : null, unit: o.unit, ...(where ? { in: recipe.tools?.find((x) => x.id === where)?.type ?? where } : {}), ...(src?.leftover ? { leftover: src.leftover, name: src.name ?? o.id } : {}) }
        }),
        inputs: qi.inputs.map((i) => ({ ref: i.ref, amount: i.amount != null ? i.amount * share : null })),
        kind: 'work',
        serveWindow: null,
      }
      graph.tasks[id] = instance
      record.instances.push({ instance, range })
    }
  }

  // --- edges (spec §5.1 step 5) ---
  const edgeKeys = new Set()
  const addEdge = (edge) => {
    const key = `${edge.from}|${edge.to}|${edge.kind}`
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    graph.edges.push(edge)
  }
  // measuring steps that share a container go in recipe order, each told what is in it already (graph/measuring.js)
  for (const [id, m] of measuring) {
    const a = records.get(m.after)?.instances, b = records.get(id)?.instances
    if (m.after && a?.length && b?.length) addEdge({ from: a[a.length - 1].instance.id, to: b[0].instance.id, kind: 'fs', lag: 0, ffLag: 0, hold: null, unitStream: null })
  }
  for (const task of tasks) {
    const cons = records.get(task.id)
    for (const input of task.inputs ?? []) {
      const src = outputs.get(input.ref)
      if (!src || src.task === task) continue
      const prod = records.get(src.task.id)
      const stream = isStreamLink(prod, cons, src.output)
      for (const [p, c] of wirePairs(prod, cons)) {
        if (stream) {
          addEdge(streamEdge(p, c, prod.units, cons.units, cons.unitStream))
        } else {
          addEdge({ from: p.instance.id, to: c.instance.id, kind: 'fs', lag: 0, ffLag: 0, hold: null, unitStream: null })
        }
        // a hot oven's hold counts to its first use: while the sheets follow each other it stays hot in use
        const laterBatchOfSharedState = src.task.operation === 'preheat-oven' && c.instance.batch && c.instance.batch.index > 1
        if (src.output.hold != null && Number.isFinite(src.output.hold) && !laterBatchOfSharedState) {
          addEdge({ from: p.instance.id, to: c.instance.id, kind: 'maxlag', lag: 0, ffLag: 0, hold: src.output.hold, unitStream: null })
        }
      }
    }
  }

  // --- appliance sequences (spec §5.3): carriers that share an appliance's slots cannot all be in at once, so the
  // latest starts of carrier k must leave room for carrier k + slots after it. Only the backward pass uses these: the
  // dispatcher fills each slot as it frees, they are not precedences.
  for (const task of tasks) {
    const record = records.get(task.id)
    if (!record.applianceBatched || !(record.timing.passive > 0)) continue
    const list = record.instances.map((x) => x.instance)
    const slots = Math.max(1, record.appliance.slots || 1)
    for (let k = 0; k + slots < list.length; k++) {
      const a = list[k]
      const after = graph.edges.filter((e) => e.from === a.id && e.kind === 'fs').map((e) => graph.tasks[e.to]).find((x) => x && x.appliance && x.appliance.type === a.appliance.type)
      const lag = (a.active || 0) + (a.passive || 0) + (after ? after.active || 0 : 0)
      graph.sequences.push({ from: a.id, to: list[k + slots].id, lag, resource: a.appliance.type })
    }
  }

  // --- dish sink (spec §3.8) ---
  const hold = dishHold(recipe.serving, policy)
  const sinkId = `${dishId}:sink`
  const earlyTolerance = dish.earlyTolerance ?? 0
  const lateTolerance = dish.lateTolerance ?? DEFAULT_LATE_TOLERANCE_MS
  const serveTime = dish.serveTime ?? null
  const sink = {
    id: sinkId,
    dishId,
    recipeTaskId: null,
    operation: 'serve',
    title: `Serve ${recipe.title ?? dishId}`,
    instructions: `Serve ${recipe.title ?? dishId}`,
    units: scale,
    unitStream: null,
    batch: null,
    active: 0,
    passive: 0,
    timeModel: 'fixed',
    perUnit: 0,
    attention: 'attended',
    checkInterval: null,
    checkDuration: null,
    divisible: 'none',
    minChunk: 0,
    maxPeople: 1,
    speedup: 1,
    preemptible: 'never',
    resumeCost: 0,
    completion: null,
    context: { dish: dishId, station: 'counter', tool: null },
    tedium: 0,
    requires: [],
    tools: [],
    appliance: null,
    returnsTools: [],
    hold,
    outputs: [],
    inputs: [],
    kind: 'sink',
    // `target` is when the dish should be ready; the window around it is what still counts as on time
    serveWindow: serveTime != null ? { earliest: serveTime - earlyTolerance, target: serveTime, latest: serveTime + lateTolerance } : null,
  }
  graph.tasks[sinkId] = sink
  for (const outputId of q.finalOutputs) {
    const src = outputs.get(outputId)
    const prod = records.get(src.task.id)
    const outputHold = src.output.hold != null && Number.isFinite(src.output.hold) ? Math.min(src.output.hold, hold) : hold
    sink.inputs.push({ ref: outputId, amount: prod.outputs.find((o) => o.id === outputId)?.amount ?? null })
    for (const { instance } of prod.instances) {
      addEdge({ from: instance.id, to: sinkId, kind: 'fs', lag: 0, ffLag: 0, hold: null, unitStream: null })
      if (Number.isFinite(outputHold)) addEdge({ from: instance.id, to: sinkId, kind: 'maxlag', lag: 0, ffLag: 0, hold: outputHold, unitStream: null })
    }
  }
  // servings served fresh (spec §3.8): only the batches of the last steps that carry them keep the hold into the serve
  const finals = []
  for (const outputId of q.finalOutputs) {
    const src = outputs.get(outputId)
    const prod = records.get(src.task.id)
    const outputHold = src.output.hold != null && Number.isFinite(src.output.hold) ? Math.min(src.output.hold, hold) : hold
    for (const { instance } of prod.instances) {
      if (!finals.some((f) => f.id === instance.id)) finals.push({ id: instance.id, step: src.task.id, index: instance.batch ? instance.batch.index : 0, units: instance.units || 1, outputHold, taskHold: instance.hold })
    }
  }
  const freshServings = Number.isFinite(dish.freshServings) && dish.freshServings >= 0 ? dish.freshServings : null
  const stepUnits = new Map()
  for (const f of finals) stepUnits.set(f.step, (stepUnits.get(f.step) || 0) + f.units)
  const fresh = freshServings !== null && Number.isFinite(hold) && finals.some((f) => f.index > 0) && freshServings < Math.max(...stepUnits.values())
    ? { servings: freshServings, afterServing: !!dish.finishAfterServing, finals, choice: 'last' }
    : null
  graph.dishes.push({
    id: dishId,
    recipeId: dish.recipeId ?? recipe.id,
    title: recipe.title ?? dishId,
    serveTime,
    earlyTolerance,
    lateTolerance,
    temperature: recipe.serving?.temperature ?? 'ambient',
    hold,
    sinkId,
    ...(fresh ? { fresh } : {}),
  })
  if (fresh) applyFreshChoice(graph, dishId, 'last')

  // --- buffers for stream edges (spec §3.9, §5.2 step 2) ---
  const successors = new Map()
  for (const e of graph.edges) {
    if (e.kind === 'maxlag') continue
    if (!successors.has(e.from)) successors.set(e.from, [])
    successors.get(e.from).push(e.to)
  }
  const findRelease = (startId, carrierType) => {
    const queue = [startId]
    const visited = new Set(queue)
    while (queue.length > 0) {
      const id = queue.shift()
      const t = graph.tasks[id]
      if (t && t.returnsTools.includes(carrierType)) return id
      if (t && t.kind === 'sink') return 'served'
      // another carrier takes the units over (sheet → rack): the first one should have been returned
      const rec = t && t.recipeTaskId ? records.get(t.recipeTaskId) : null
      if (rec && rec.carrier && rec.carrier.type !== carrierType && id !== startId) return null
      for (const next of successors.get(id) ?? []) {
        if (!visited.has(next)) {
          visited.add(next)
          queue.push(next)
        }
      }
    }
    return null
  }
  for (const e of graph.edges) {
    if (e.kind !== 'stream' || graph.tasks[e.from].dishId !== dishId) continue
    const prodRecord = records.get(graph.tasks[e.from].recipeTaskId)
    const carrier = prodRecord.carrier
    if (carrier) {
      let releaseTask = findRelease(e.to, carrier.type)
      if (releaseTask === 'served') releaseTask = null // the carrier goes to the table with the food: nothing to return
      else if (!releaseTask) {
        pushDiagnostic(graph, seen, { code: 'CARRIER_NEVER_RETURNED', message: `Carrier '${carrier.type}' holding '${e.unitStream}' units from '${prodRecord.task.id}' is never returned by a downstream task`, dish: dishId, task: prodRecord.task.id })
      }
      graph.buffers.push({ from: e.from, to: e.to, carrier: carrier.type, capPerCarrier: carrier.cap, carriers: carrier.carriers, capacity: carrier.cap * carrier.carriers, releaseTask, station: null })
    } else {
      const area = counter?.area ?? null
      const count = counter?.count ?? 1
      if (area == null) {
        pushDiagnostic(graph, seen, { code: 'NO_CAPACITY', message: `No carrier and no counter area for '${e.unitStream}' units between '${e.from}' and '${e.to}'`, dish: dishId, task: prodRecord.task.id })
      }
      graph.buffers.push({ from: e.from, to: e.to, carrier: null, capPerCarrier: area ?? Infinity, carriers: count, capacity: area != null ? area * count : Infinity, releaseTask: null, station: 'counter' })
    }
  }
}

/** Operation metadata for a join: the last step's operation, titles concatenated. */
function joinOperation(task, resolveOp) {
  const steps = task.steps ?? []
  const ops = steps.map((s) => resolveOp(s))
  const last = ops[ops.length - 1] ?? operationWithDefaults('join', null)
  const perUnit = ops.some((o) => o.time.model === 'per-unit')
  const passive = ops.some((o) => o.time.passive > 0 || o.time.passiveFrom != null)
  return {
    ...last,
    name: 'join',
    title: ops.map((o) => o.title).join(' + ') || 'Join',
    attention: ops.find((o) => o.attention !== 'attended')?.attention ?? (passive ? 'unattended' : 'attended'),
    divisible: perUnit ? 'units' : 'none',
    preemptible: perUnit ? 'units' : last.preemptible,
    requires: uniq(ops.flatMap((o) => o.requires ?? [])),
    tedium: Math.max(1, ...ops.map((o) => o.tedium ?? 1)),
    station: last.station,
    expand: null,
  }
}

/** Kahn's algorithm over all edges; throws with the cycle spelled out. */
export function topologicalOrder(graph) {
  const ids = Object.keys(graph.tasks)
  const indeg = new Map(ids.map((id) => [id, 0]))
  const out = new Map(ids.map((id) => [id, []]))
  for (const e of graph.edges) {
    if (!indeg.has(e.from) || !indeg.has(e.to)) throw new Error(`Edge ${e.from} → ${e.to} references an unknown task`)
    indeg.set(e.to, indeg.get(e.to) + 1)
    out.get(e.from).push(e.to)
  }
  const queue = ids.filter((id) => indeg.get(id) === 0)
  const order = []
  while (queue.length > 0) {
    const id = queue.shift()
    order.push(id)
    for (const next of out.get(id)) {
      indeg.set(next, indeg.get(next) - 1)
      if (indeg.get(next) === 0) queue.push(next)
    }
  }
  if (order.length !== ids.length) {
    const remaining = new Set(ids.filter((id) => !order.includes(id)))
    const stack = []
    const state = new Map()
    let cycle = null
    const visit = (id) => {
      if (cycle) return
      if (state.get(id) === 'active') {
        cycle = stack.slice(stack.indexOf(id)).concat(id)
        return
      }
      if (state.get(id) === 'done') return
      state.set(id, 'active')
      stack.push(id)
      for (const next of out.get(id)) if (remaining.has(next)) visit(next)
      stack.pop()
      state.set(id, 'done')
    }
    for (const id of remaining) visit(id)
    throw new Error(`Cycle in task graph: ${(cycle ?? [...remaining]).join(' → ')}`)
  }
  return order
}

/**
 * Build the task graph (Phases A and B) for every dish of a session.
 * @param {object} session Session (README §4); `inventory` defaults to `defaultInventory()`
 * @param {object} catalogue Catalogue (README §3)
 * @returns {object} Graph (README §5)
 */
export function buildGraph(session, catalogue) {
  const inventory = session.inventory ?? defaultInventory()
  const policy = session.policy ?? {}
  const graph = { tasks: {}, order: [], edges: [], buffers: [], dishes: [], diagnostics: [], sequences: [] }
  const seen = new Set()
  const ids = new Set()
  for (const dish of session.dishes ?? []) {
    const id = dish.id ?? dish.recipe?.id
    if (ids.has(id)) throw new Error(`Duplicate dish id '${id}' in session`)
    ids.add(id)
    buildDish({ ...dish, id }, session, catalogue, inventory, policy, graph, seen)
  }
  // storage freshness and, with mise en place, gathering steps (spec §3.10)
  applyIngredientHandling(graph, { ...session, dishes: (session.dishes ?? []).map((d) => ({ ...d, id: d.id ?? d.recipe?.id })) }, policy, (name) => operationWithDefaults(name, catalogue?.[name]))
  graph.order = topologicalOrder(graph)
  return graph
}

