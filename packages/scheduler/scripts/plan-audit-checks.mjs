// Mechanical checks for plan-audit.mjs. Each check looks at a plan the way a cook would: where is the food, where are
// the tools, what does the text say. `audit()` returns [{ check, detail, ...data }]; ids are stable (docs/sim-findings.md).
//
// A check never throws on a plan shape it does not know: it skips. Thresholds are in `LIMITS`.

export const LIMITS = {
  putBackColdSeconds: 300, // a cold ingredient goes back within this of its last use
  putBackShelfSeconds: 1800,
  holdToleranceSeconds: 60, // a hold is "exceeded" beyond this
  longWaitSeconds: 45 * 60, // a result that waits this long with no hold declared
  ovenEmptySeconds: 300, // a hot oven waiting empty
  foodWaitsSeconds: 300, // food ready for an appliance that is not
  readyEarlySeconds: 15 * 60, // a dish with no hold finished this long before its serve
  mergeTripSeconds: 180, // two trips to one place this close could be one
  idleSeconds: 300,
  lateSeconds: 300, // simulated lateness beyond the session's lateTolerance
}

const WORK = new Set(['work', 'resume', 'appointment'])
const clock = (ms) => new Date(ms).toISOString().slice(11, 19)
const mins = (ms) => `${Math.round(ms / 6000) / 10} min`
const baseOf = (taskId) => taskId.split('#')[0].replace(/\.(in|out|preheat)$/, '')

/** Index a plan: times (actual when simulated), items per task, uses per tool instance. */
function index({ plan, graph, session, phase }) {
  const actual = phase === 'sim'
  const S = (it) => (actual && it.actualStart) || it.start
  const E = (it) => (actual && it.actualEnd) || it.end
  const P = (it) => (it.passiveUntil ? E(it) + (it.passiveUntil - it.end) : E(it)) // end of the passive phase
  const nameOf = Object.fromEntries(session.participants.map((p) => [p.id, p.name]))
  const items = plan.lanes.flatMap((l) => l.items.map((it) => ({ ...it, who: nameOf[l.participantId] || l.participantId }))).filter((it) => it.kind !== 'idle')
  const byTask = new Map()
  for (const it of items) {
    if (!WORK.has(it.kind) || String(it.uuid).endsWith('@done')) continue
    if (!byTask.has(it.taskId)) byTask.set(it.taskId, [])
    byTask.get(it.taskId).push(it)
  }
  const span = (taskId) => {
    const list = byTask.get(taskId)
    if (!list) return null
    return { start: Math.min(...list.map(S)), end: Math.max(...list.map(E)), passiveEnd: Math.max(...list.map(P)), who: [...new Set(list.map((x) => x.who))].join('+') }
  }
  const succ = new Map(), pred = new Map()
  for (const e of graph.edges) {
    if (!succ.has(e.from)) succ.set(e.from, [])
    succ.get(e.from).push(e)
    if (!pred.has(e.to)) pred.set(e.to, [])
    pred.get(e.to).push(e)
  }
  const inv = new Map((session.inventory?.tools || []).map((t) => [t.type, t]))
  const dishOf = new Map(plan.dishes.map((d) => [d.dishId, d]))
  const graphDish = new Map(graph.dishes.map((d) => [d.id, d]))
  return { plan, graph, session, actual, S, E, P, items, byTask, span, succ, pred, inv, dishOf, graphDish }
}

const CHECKS = []
const check = (id, fn) => CHECKS.push({ id, fn })
// checks of the text and the task list: the same for a draft and for every simulated run of it
const STATIC = new Set(['PUT_BACK_USED', 'STATION_TEXT', 'DURATION', 'TEXT_MULTI', 'TEXT_UNTIL', 'TEXT_ODD', 'TEXT_TITLE', 'NO_PUT_BACK', 'NO_SWITCH_OFF', 'NO_PUT_AWAY', 'TOOL_NOT_LISTED'])

// ---------------------------------------------------------------------------------------------------------------
// Instruction text
// ---------------------------------------------------------------------------------------------------------------

// One action per instruction: a second action, or a wait nobody is assigned, hidden in the sentence.
check('TEXT_MULTI', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    if (it.kind === 'blocked' || it.kind === 'check' || seen.has(it.taskId)) continue
    const text = it.instructions || ''
    const m = text.match(/\bthen\b|; |\bput back\b|\bmeanwhile\b|\bafterwards\b|\band (then )?leave\b|\bonce\b|\. [A-Z][a-z]+ (it|them|the)\b/)
    if (m) { seen.add(it.taskId); out(`${it.taskId}: “${text}” (${m[0].trim()})`, { task: it.taskId }) }
  }
})

// "until …" on a step whose time is fixed: the cook is told to wait for a state, the plan gives a number of seconds.
check('TEXT_UNTIL', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    if (!WORK.has(it.kind) || seen.has(it.taskId)) continue
    const m = (it.instructions || '').match(/\buntil\b[^.]*/)
    if (m) { seen.add(it.taskId); out(`${it.taskId}: “${m[0]}”`, { task: it.taskId }) }
  }
})

// Text that reads wrong: generated sentences with the wrong object, missing units, placeholders, doubled names.
const ODD = [
  [/\binto (the |a )?(kitchen|precision) scale\b/, 'measured into the scale'],
  [/\b(back )?in the counter\b/, '"in the counter"'],
  [/from the counter and set (it|them) out on the counter/, 'gathered from the counter onto the counter'],
  [/take care of it/i, 'no named action'],
  [/undefined|\bnull\b|NaN|\[object/, 'placeholder'],
  [/\b(\w{3,}) \1\b/i, 'doubled word'],
  [/^Measure \d+(\.\d+)? [a-z]+ (?!of\b)[a-z]/, 'amount without a unit'],
  [/\b(with|into|onto|in|on|from) (knife|bowl|plate|pot|pan|spoon|whisk|oven|baking sheet|baking tin|cup|jug|sugar)\b/, 'missing article'],
  [/\bbring (pot|pan|bowl|blender|whisk|spoon|plate|knife|cup|jug|sieve|grater|towel|tray)\b/, 'missing article'],
  [/^(Split|Slice) .* into \d+ parts( with knife)?\.?$/, 'generic split text'],
  [/^Check on [a-z-]+$/, 'check names the operation, not the food'],
  [/\b(a) [aeiou]/, '"a" before a vowel'],
  [/ {2,}| ,| \./, 'spacing'],
  [/\b(two|three|four|five|six|eight|twelve|\d+|each of the|all the) (of the )?((?!of\b)[a-z-]+ ){0,3}(sheet|thigh|bun|slice|piece|ramekin|spoon|scallop|gougère|potato|half)\b(?!s)/, 'singular after a number'],
  [/\b(Take|Put) (baking )?(oven[- ]ready|baking) /, 'output name used as the object'],
  [/^Plan on\b|^Count (two|three|\d+) /, 'a step that only plans or counts'],
  [/\bwarm(ed)? (serving |dinner |dessert |side )?(plate|bowl)/, 'a warm plate or bowl that no step warms'],
]
check('TEXT_ODD', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    if (it.kind === 'blocked') continue
    const text = it.instructions || ''
    for (const [re, why] of ODD) {
      const key = `${it.taskId}|${why}`
      if (re.test(text) && !seen.has(key)) { seen.add(key); out(`${why}: ${it.taskId}: “${text}”`, { task: it.taskId, why }) }
    }
    // the same name twice in one list ("milk, egg, egg and butter"), or one title for every step of an operation
    const list = text.match(/(?:Gather|Take|Put the) ([^.]*?) (?:from|out of|back)/)
    if (list) {
      const names = list[1].split(/, | and /).map((s) => s.trim())
      const dup = names.find((n, i) => names.indexOf(n) !== i)
      if (dup && !seen.has(`${it.taskId}|dup`)) { seen.add(`${it.taskId}|dup`); out(`same name twice (${dup}): ${it.taskId}: “${text}”`, { task: it.taskId, why: 'same name twice' }) }
    }
  }
})

// A title that is only the operation's name tells the cook nothing in a list ("Mix", "Mix", "Split").
check('TEXT_TITLE', (x, out) => {
  const titles = new Map() // within one dish: the app shows the dish with the title
  for (const it of x.items) if (WORK.has(it.kind) && x.graph.tasks[it.taskId]?.dishId) {
    const key = `${x.graph.tasks[it.taskId].dishId}|${it.title}`
    if (!titles.has(key)) titles.set(key, new Set())
    titles.get(key).add(baseOf(it.taskId))
  }
  for (const [key, tasks] of titles) if (tasks.size >= 3) out(`${tasks.size} different steps are all titled “${key.split('|')[1]}” (${[...tasks].slice(0, 4).join(', ')}…)`, { title: key.split('|')[1] })
})

// ---------------------------------------------------------------------------------------------------------------
// Taken out, returned, switched off
// ---------------------------------------------------------------------------------------------------------------

check('NO_PUT_BACK', (x, out) => {
  const tasks = Object.values(x.graph.tasks)
  // (what is counted in single units comes out in the amount called for: a trip for such things only has no return)
  for (const g of tasks.filter((t) => t.gather && (t.packs ?? 1) > 0)) {
    if (!tasks.some((t) => t.putBack && t.takenOutBy === g.id)) out(`${g.id}: “${g.instructions}” has no put-back step`, { task: g.id })
  }
})

check('PUT_BACK_LATE', (x, out) => {
  for (const pb of Object.values(x.graph.tasks).filter((t) => t.putBack)) {
    const me = x.span(pb.id)
    if (!me) continue
    const uses = (x.pred.get(pb.id) || []).filter((e) => e.from !== pb.takenOutBy).map((e) => x.span(e.from)).filter(Boolean)
    if (!uses.length) continue
    const lastUse = Math.max(...uses.map((u) => u.end))
    const cold = pb.storage === 'fridge' || pb.storage === 'freezer'
    const gap = me.start - lastUse
    if (gap < -1000) out(`${pb.id} at ${clock(me.start)} is before the last use at ${clock(lastUse)}`, { task: pb.id, early: true })
    else if (gap > (cold ? LIMITS.putBackColdSeconds : LIMITS.putBackShelfSeconds) * 1000) out(`${pb.id} (${pb.storage}) at ${clock(me.start)}, ${mins(gap)} after the last use at ${clock(lastUse)}`, { task: pb.id, gapSeconds: gap / 1000, cold })
  }
})

// A cold ingredient out of the fridge longer than its out-of-storage time (gather → put-back).
check('COLD_OUT_LONG', (x, out) => {
  for (const pb of Object.values(x.graph.tasks).filter((t) => t.putBack && (t.storage === 'fridge' || t.storage === 'freezer'))) {
    const g = x.graph.tasks[pb.takenOutBy], a = x.span(pb.takenOutBy), b = x.span(pb.id)
    if (!g || !a || !b || !Number.isFinite(g.hold)) continue
    if (b.start - a.end > (g.hold + LIMITS.holdToleranceSeconds) * 1000) out(`${g.id}: out ${clock(a.end)}, back ${clock(b.start)} = ${mins(b.start - a.end)}, may be out ${g.hold / 60} min`, { task: g.id })
  }
})

// Switched on and never off; tools fetched and never put away.
check('NO_SWITCH_OFF', (x, out) => {
  const tasks = Object.values(x.graph.tasks)
  const off = tasks.some((t) => /switch-off|turn-off|oven-off/.test(t.operation || ''))
  if (off) return
  const ovens = new Set(tasks.filter((t) => t.operation === 'preheat-oven').map((t) => t.appliance?.type || 'oven'))
  for (const o of ovens) out(`${o} is switched on by a step and never switched off`, { appliance: o })
  if (tasks.some((t) => t.context?.station === 'hob')) out('hob: steps cook on it, no step switches a ring on or off', { appliance: 'hob' })
})

check('NO_PUT_AWAY', (x, out) => {
  const tasks = Object.values(x.graph.tasks)
  const n = tasks.filter((t) => t.setUp).length
  if (n && !tasks.some((t) => /put-away/.test(t.operation || ''))) out(`${n} step(s) get tools out; none puts a tool away (washed tools stay at the sink)`, {})
})

// Fetched and never used / used and never fetched (mise en place only: without it nothing is fetched at all).
check('FETCH_MISMATCH', (x, out) => {
  const setUps = Object.values(x.graph.tasks).filter((t) => t.setUp)
  if (!setUps.length) return
  const delivered = new Map()
  for (const g of setUps) for (const d of g.delivers || []) delivered.set(d.type, (delivered.get(d.type) || 0) + (d.count || 1))
  const used = new Map()
  for (const it of x.items) for (const t of it.tools || []) {
    if (!used.has(t.type)) used.set(t.type, new Set())
    used.get(t.type).add(t.instanceId)
  }
  for (const [type, n] of delivered) {
    if (x.inv.get(type)?.consumable) continue
    const u = used.get(type)?.size || 0
    if (u < n) out(`${n} ${type} fetched, ${u} used`, { type, fetched: n, used: u, kind: 'unused' })
  }
  for (const [type, set] of used) {
    const n = delivered.get(type) || 0
    if (!x.inv.get(type)?.consumable && set.size > n) out(`${set.size} ${type} used (${[...set].join(', ')}), ${n} fetched`, { type, fetched: n, used: set.size, kind: 'not-fetched' })
  }
})

// Consumables and aids the text names but no step fetches and the task does not list.
const NAMED_AIDS = [[/parchment|baking paper/i, 'parchment-paper'], [/kitchen paper|paper towel/i, 'kitchen-paper'], [/cling film|plastic wrap/i, 'cling-film'], [/\bfoil\b/i, 'foil'], [/\btowel\b/i, 'towel'], [/\blid\b/i, 'cover'], [/\b(pieces|portions|balls) of \d+ ?g\b/i, 'kitchen-scale'], [/\bice\b/i, null], [/\bwater\b/i, 'water'], [/\boven (glove|mitt)s?\b/i, 'oven-gloves'], [/\bsieve\b/i, 'sieve'], [/\bcolander\b/i, 'colander'], [/\bladle\b/i, 'ladle'], [/\btongs\b/i, 'tongs'], [/\bwhisk\b/i, 'whisk'], [/\bspatula\b/i, 'spatula'], [/\bgrater\b/i, 'grater'], [/\bpeeler\b/i, 'peeler'], [/piping bag/i, 'piping-bag'], [/\bfork\b/i, 'fork'], [/\btimer\b/i, null], [/\b(wooden )?spoon\b/i, 'spoon'], [/\bknife\b/i, 'knife'], [/\bblender\b/i, 'blender'], [/\bbrush\b/i, 'pastry-brush']]
check('TOOL_NOT_LISTED', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    const t = x.graph.tasks[it.taskId]
    if (!WORK.has(it.kind) || !t || !t.dishId) continue
    for (const [re, type] of NAMED_AIDS) {
      if (!type || !re.test(it.instructions || '')) continue
      const listed = (t.tools || []).some((k) => k.type === type || k.type.endsWith(type)) || (it.tools || []).some((k) => k.type === type || k.type.endsWith(type))
      const key = `${baseOf(it.taskId)}|${type}`
      if (!listed && !seen.has(key)) { seen.add(key); out(`${baseOf(it.taskId)} names “${(it.instructions.match(re) || [''])[0]}” but lists no ${type}${x.inv.has(type) ? '' : ' (not in the inventory)'}: “${it.instructions}”`, { task: baseOf(it.taskId), type, inInventory: x.inv.has(type) }) }
    }
  }
})


// Put back something that is used up (a peeled orange, the one large ice cube that is now in the drink). The recipe
// says which ingredients are counted in single units (`counted="single"`): those come out in the amount called for,
// and no put-back step may name them.
check('PUT_BACK_USED', (x, out) => {
  const single = new Set()
  for (const d of x.session.dishes) for (const i of d.recipe?.ingredients || []) if (String(i.properties?.counted?.value || '').toLowerCase() === 'single') single.add(i.name || i.id)
  for (const pb of Object.values(x.graph.tasks).filter((t) => t.putBack)) {
    const listed = ((pb.instructions || '').match(/^Put the (.*) back /)?.[1] || '').split(/, (?=[a-zA-Z])| and /).map((s) => s.trim())
    for (const name of listed.filter((n) => single.has(n))) out(`${pb.id}: “${pb.instructions.length > 90 ? pb.instructions.slice(0, 90) + '…' : pb.instructions}” but ${name} is counted in single units: only what is called for comes out`, { task: pb.id, ingredient: name })
  }
})

// The text names one place, the step is planned at another (a microwave step at the hob).
check('STATION_TEXT', (x, out) => {
  const seen = new Set()
  const places = [[/\bmicrowave\b/i, 'microwave'], [/\b(in|into|out of) the (oven)\b/i, 'oven'], [/\b(in|into|out of) the (fridge|freezer)\b/i, 'fridge'], [/\bunder (cold |running |the )+(water|tap)\b|\bin the sink\b/i, 'sink'], [/\bon the hob\b|\bover (a )?(low|medium|high) heat\b/i, 'hob']]
  for (const it of x.items) {
    const t = x.graph.tasks[it.taskId]
    if (!WORK.has(it.kind) || !t?.dishId || seen.has(baseOf(it.taskId))) continue
    for (const [re, place] of places) {
      const st = it.context?.station
      if (re.test(it.instructions || '') && st && st !== place && !(place === 'fridge' && st === 'freezer')) { seen.add(baseOf(it.taskId)); out(`${baseOf(it.taskId)} is planned at the ${st}; the text says ${place}: “${it.instructions}”`, { task: baseOf(it.taskId), station: st, place }) }
    }
  }
})

// A planned length that does not fit the text.
check('DURATION', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    const t = x.graph.tasks[it.taskId]
    if (it.kind !== 'work' || !t?.dishId || seen.has(baseOf(it.taskId)) || x.actual) continue
    const dur = (it.end - it.start) / 1000
    const text = it.instructions || ''
    const n = it.units ? it.units.to - it.units.from + 1 : t.units || 1
    if (dur < 45 && !t.passive && /\buntil\b|at a time|\bknead|in steps|\bwhisk|\bbeat\b|\bfold\b/i.test(text) && t.operation !== 'measure') { seen.add(baseOf(it.taskId)); out(`short: ${it.taskId} is planned for ${dur} s: “${text}”`, { task: baseOf(it.taskId), kind: 'short', seconds: dur }) }
    else if (dur / n < 5 && n >= 4 && !t.passive) { seen.add(baseOf(it.taskId)); out(`short: ${it.taskId}: ${n} units in ${dur} s (${Math.round(dur / n * 10) / 10} s each): “${text}”`, { task: baseOf(it.taskId), kind: 'short', seconds: dur }) }
    else if (dur > 420 && n <= 2 && t.attention === 'attended' && !t.passive && !/knead|whisk|stir|reduce|simmer/i.test(text)) { seen.add(baseOf(it.taskId)); out(`long: ${it.taskId} is planned for ${mins(dur * 1000)} of hands-on time: “${text}”`, { task: baseOf(it.taskId), kind: 'long', seconds: dur }) }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Containers
// ---------------------------------------------------------------------------------------------------------------

const isContainer = (x, type) => !!x.inv.get(type)?.food // the inventory says what can hold food

/**
 * How long the food a step put into a reserved container physically stays there: through every later step that
 * carries the container on or names no container of its own, until a step empties it (returns it, or moves the food
 * into another container) or, at the end of a dish, until the serve.
 */
function holdOf(x, taskId, type, dishServe, instanceId) {
  const chain = new Set([taskId])
  let until = x.span(taskId)?.passiveEnd ?? 0
  let reason = 'emptied'
  const walk = (id, depth) => {
    if (depth > 60) return
    const consumers = (x.succ.get(id) || []).filter((e) => e.kind !== 'maxlag').map((e) => x.graph.tasks[e.to]).filter((t) => t && !t.putBack && !t.gather && !t.setUp)
    if (!consumers.length || consumers.every((t) => t.kind === 'sink')) { until = Math.max(until, dishServe); reason = 'served'; return }
    for (const s of consumers) {
      if (s.kind === 'sink') { until = Math.max(until, dishServe); reason = 'served'; continue }
      const sp = x.span(s.id)
      if (!sp || chain.has(s.id)) continue
      chain.add(s.id)
      const lists = (s.tools || []).some((k) => k.type === type)
      // a later step that names the type but holds another instance works on another batch: not our container
      if (lists && instanceId && !(x.byTask.get(s.id) || []).some((i) => (i.tools || []).some((k) => k.instanceId === instanceId))) { chain.delete(s.id); continue }
      const returns = (s.returnsTools || []).includes(type)
      const ownContainer = (s.tools || []).some((k) => k.type !== type && isContainer(x, k.type))
      const poursFrom = lists && ownContainer && (s.tools || []).find((k) => k.type === type)?.mode !== 'reserved'
      if (returns || poursFrom || (!lists && ownContainer)) { until = Math.max(until, sp.end); continue } // emptied by this step
      until = Math.max(until, sp.passiveEnd)
      walk(s.id, depth + 1) // carried on, or the step names no container: the food is still in it
    }
  }
  walk(taskId, 0)
  return { until, chain, reason }
}

check('CONTAINER', (x, out) => {
  const uses = new Map() // instance → items using it
  for (const it of x.items) {
    for (const t of it.tools || []) { if (!uses.has(t.instanceId)) uses.set(t.instanceId, []); uses.get(t.instanceId).push(it) }
    const m = /^clean:(.+?):\d+$/.exec(it.taskId)
    if (it.kind === 'cleaning' && m) { if (!uses.has(m[1])) uses.set(m[1], []); uses.get(m[1]).push(it) }
  }
  const seen = new Set()
  for (const it of x.items) {
    const task = x.graph.tasks[it.taskId]
    if (!WORK.has(it.kind) || !task || !task.dishId) continue
    for (const tool of it.tools || []) {
      const spec = (task.tools || []).find((k) => k.type === tool.type)
      if (!spec || spec.mode !== 'reserved' || !isContainer(x, tool.type) || (task.returnsTools || []).includes(tool.type)) continue
      const dish = x.dishOf.get(task.dishId)
      const serve = dish ? Math.max(dish.serveTarget, dish.plannedServe || 0) : x.plan.endTime
      const hold = holdOf(x, it.taskId, tool.type, serve, tool.instanceId)
      const from = x.E(it)
      for (const e of x.succ.get(it.taskId) || []) {
        const s = x.graph.tasks[e.to]
        if (e.kind === 'maxlag' || !s || !(s.tools || []).some((k) => k.type === tool.type) || (s.batch?.index ?? 0) !== (task.batch?.index ?? 0)) continue
        // a step with several results says which container holds which: a step that takes another result than the one
        // in this container takes one of its own (the filling is not mixed in the bowl of cucumber juice)
        const inThis = (task.outputs || []).filter((o) => o.in === tool.type)
        if ((task.outputs || []).some((o) => o.in) && !inThis.some((o) => (s.inputs || []).some((i) => i.ref === o.id))) continue
        const theirs = new Set((x.byTask.get(s.id) || []).flatMap((i) => (i.tools || []).filter((k) => k.type === tool.type).map((k) => k.instanceId)))
        const mine = new Set((x.byTask.get(it.taskId) || []).flatMap((i) => (i.tools || []).filter((k) => k.type === tool.type).map((k) => k.instanceId)))
        if (theirs.size && ![...theirs].some((i) => mine.has(i)) && !seen.has(`wrong|${it.taskId}|${s.id}`)) { seen.add(`wrong|${it.taskId}|${s.id}`); out(`wrong one: ${it.taskId} puts its result in ${[...mine].join(', ')}; the next step ${s.id} takes ${[...theirs].join(', ')}`, { kind: 'wrong-instance', task: it.taskId, other: s.id }) }
      }
      for (const other of uses.get(tool.instanceId) || []) {
        if (other.uuid === it.uuid || hold.chain.has(other.taskId)) continue
        const os = x.S(other)
        if (os < from - 1000 || os >= hold.until - 1000) continue
        const ot0 = x.graph.tasks[other.taskId]
        const sib = ot0 && baseOf(other.taskId) === baseOf(it.taskId)
        if (sib && (task.tools || []).filter((k) => k.mode === 'reserved' && isContainer(x, k.type)).length > 1) continue // the food may be in the step's other container
        const key = `${tool.instanceId}|${hold.until}|${other.kind === 'cleaning' ? 'w' : 'u'}`
        if (seen.has(key)) continue
        seen.add(key)
        const what = `${tool.instanceId} holds the result of ${it.taskId} from ${clock(from)} until ${hold.reason === 'served' ? 'the serve at' : 'it is emptied at'} ${clock(hold.until)}`
        if (other.kind === 'cleaning') out(`washed: ${what}; ${other.who} washes it at ${clock(os)}`, { kind: 'washed', instance: tool.instanceId, task: it.taskId, served: hold.reason === 'served' })
        else {
          const ot = x.graph.tasks[other.taskId]
          const sibling = ot && baseOf(other.taskId) === baseOf(it.taskId)
          const sameConsumer = ot && (x.succ.get(other.taskId) || []).some((e) => (x.succ.get(it.taskId) || []).some((f) => f.to === e.to))
          const kind = sibling ? 'second-batch' : sameConsumer ? 'shared' : 'reused'
          out(`${kind}: ${what}; ${other.taskId} uses it at ${clock(os)}`, { kind, instance: tool.instanceId, task: it.taskId, other: other.taskId })
        }
      }
    }
  }
})

// A measured or prepared amount needs something to sit in.
check('NO_CONTAINER', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    const task = x.graph.tasks[it.taskId]
    if (!WORK.has(it.kind) || !task || task.operation !== 'measure' || seen.has(it.taskId)) continue
    seen.add(it.taskId)
    const types = (it.tools || []).map((t) => t.type)
    // counted out, not measured: eggs, sheets of gelatin, dashes straight into the glass need nothing to wait in
    if (!types.length && /^(Count out|Measure \d+ (sheets?|dash(es)?|pieces?)\b)/.test(it.instructions || '')) continue
    const holds = types.some((ty) => isContainer(x, ty) || x.inv.get(ty)?.measures?.holds)
    const odd = types.filter((ty) => !isContainer(x, ty) && !x.inv.get(ty)?.measures)
    if (!holds) out(`${it.taskId}: “${it.instructions}” {${(it.tools || []).map((t) => t.instanceId).join(', ')}}: nothing to hold the amount`, { task: it.taskId })
    else if (odd.length) out(`${it.taskId}: measured with/into ${odd.join(', ')}: “${it.instructions}”`, { task: it.taskId, odd })
  }
  // a step that empties a container and names none of its own: its result has nothing to be in
  for (const [taskId] of x.byTask) {
    const t = x.graph.tasks[taskId]
    if (!t?.dishId || !(t.returnsTools || []).some((ty) => isContainer(x, ty)) || (t.tools || []).some((k) => isContainer(x, k.type))) continue
    // (its result is on the carrier it works at: the cheese is put on the choux on the sheet)
    if ((x.byTask.get(taskId) || []).some((i) => (i.tools || []).some((k) => isContainer(x, k.type) && !t.returnsTools.includes(k.type)))) continue
    const later = (x.succ.get(taskId) || []).filter((e) => e.kind === 'fs').map((e) => x.graph.tasks[e.to]).filter((n) => n && n.kind !== 'sink' && !n.putBack)
    if (!later.length || seen.has(baseOf(taskId))) continue
    seen.add(baseOf(taskId))
    out(`${taskId} empties the ${t.returnsTools.join(', ')} and names no container; its result is used by ${later[0].id}: “${t.instructions}”`, { task: taskId, kind: 'result' })
  }
})

// A step lists as many instances as it handles units of the thing it is counted in (4 sheets lined → 4 sheets).
check('TOOL_COUNT', (x, out) => {
  const seen = new Set()
  for (const it of x.items) {
    const task = x.graph.tasks[it.taskId]
    if (!WORK.has(it.kind) || !task || seen.has(it.taskId)) continue
    seen.add(it.taskId)
    const all = x.byTask.get(it.taskId) || [it]
    const inst = (type) => new Set(all.flatMap((i) => (i.tools || []).filter((t) => t.type === type).map((t) => t.instanceId))).size
    // (a) counted in the tool itself: "ladle into 4 bowls" → unit stream 'bowl'
    for (const k of task.tools || []) {
      const unit = task.unitStream || (task.outputs || []).map((o) => o.unit).find(Boolean)
      if (unit && (unit === k.type || `${unit}` === k.type.replace(/^.*-/, '')) && task.units > 1 && inst(k.type) < task.units && !x.inv.get(k.type)?.consumable) {
        out(`${it.taskId} handles ${task.units} ${unit}(s) and lists ${inst(k.type)} ${k.type}: “${it.instructions}”`, { task: it.taskId, type: k.type, units: task.units, listed: inst(k.type) })
      }
    }
    // (b) feeds k batches that each sit on their own carrier, lists fewer carriers
    for (const k of task.tools || []) {
      if (task.batch) continue
      const downstream = new Set()
      for (const e of x.succ.get(it.taskId) || []) {
        const s = x.graph.tasks[e.to]
        if (s?.batch) for (const i of x.byTask.get(s.id) || []) for (const t of i.tools || []) if (t.type === k.type) downstream.add(t.instanceId)
      }
      if (downstream.size > inst(k.type) && inst(k.type) > 0) out(`${it.taskId} prepares ${downstream.size} ${k.type}(s) and lists ${inst(k.type)}: “${it.instructions}”`, { task: it.taskId, type: k.type, units: downstream.size, listed: inst(k.type) })
    }
  }
})

// One instance, two unrelated steps at once (active or passive time).
check('TOOL_DOUBLE', (x, out) => {
  const uses = new Map()
  for (const it of x.items) for (const t of it.tools || []) { if (!uses.has(t.instanceId)) uses.set(t.instanceId, []); uses.get(t.instanceId).push(it) }
  const stream = new Set(x.graph.edges.filter((e) => e.kind === 'stream').map((e) => `${e.from}>${e.to}`))
  for (const [inst, list] of uses) {
    list.sort((a, b) => x.S(a) - x.S(b))
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]
      if (x.S(b) >= x.E(a) - 1000) break
      const related = a.taskId === b.taskId || baseOf(a.taskId) === baseOf(b.taskId) || stream.has(`${a.taskId}>${b.taskId}`) || stream.has(`${b.taskId}>${a.taskId}`)
      if (!related) out(`${inst}: ${a.taskId} (${a.who} ${clock(x.S(a))}–${clock(x.E(a))}) and ${b.taskId} (${b.who} ${clock(x.S(b))}) at once`, { instance: inst })
    }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Freshness
// ---------------------------------------------------------------------------------------------------------------

const HEAT = new Set(['hob', 'oven', 'microwave'])
const isHeat = (t) => !!t && (HEAT.has(t.context?.station) || (t.appliance && HEAT.has(t.appliance.type))) && t.operation !== 'preheat-oven'

// Age of the food at the serve, from its last heat step (per path, so every sheet counts), against the dish's hold.
check('AGE_AT_SERVE', (x, out) => {
  for (const d of x.plan.dishes) {
    const gd = x.graphDish.get(d.dishId)
    if (!gd || gd.temperature !== 'hot') continue
    const tasks = Object.values(x.graph.tasks).filter((t) => t.dishId === d.dishId && isHeat(t))
    const memo = new Map()
    const heatAfter = (id) => {
      if (memo.has(id)) return memo.get(id)
      memo.set(id, false)
      const r = (x.succ.get(id) || []).some((e) => e.kind !== 'maxlag' && (isHeat(x.graph.tasks[e.to]) || heatAfter(e.to)))
      memo.set(id, r)
      return r
    }
    // the dish's last heat step is the one that ends last; of its batches (sheets, pan-loads) the oldest counts
    const groups = new Map()
    for (const t of tasks) {
      if (heatAfter(t.id)) continue
      const sp = x.span(t.id)
      if (!sp) continue
      const g = groups.get(baseOf(t.id)) || { last: 0, first: Infinity, task: t.id }
      if (sp.passiveEnd < g.first) { g.first = sp.passiveEnd; g.task = t.id }
      g.last = Math.max(g.last, sp.passiveEnd)
      groups.set(baseOf(t.id), g)
    }
    const main = [...groups.values()].sort((a, b) => b.last - a.last)[0]
    const worst = main ? { age: d.serveTarget - main.first, task: main.task, at: main.first } : null
    // against what the recipe says that step's result keeps until the serve, when it says so; else the dish's hold
    const own = worst && x.graph.edges.find((e) => e.from === worst.task && e.to === gd.sinkId && e.kind === 'maxlag')
    const hold = own?.hold ?? gd.hold ?? 600
    if (worst && worst.age > (hold + LIMITS.holdToleranceSeconds) * 1000) out(`${d.dishId}: off the heat at ${clock(worst.at)} (${worst.task}), served ${clock(d.serveTarget)}: ${mins(worst.age)} old, hold ${hold / 60} min`, { dish: d.dishId, ageSeconds: worst.age / 1000, hold })
  }
})

// A dish finished long before its serve (any temperature).
check('READY_EARLY', (x, out) => {
  for (const d of x.plan.dishes) {
    const gd = x.graphDish.get(d.dishId)
    const its = x.items.filter((it) => it.dishId === d.dishId && WORK.has(it.kind))
    if (!its.length) continue
    const last = Math.max(...its.map(x.P))
    const early = d.serveTarget - last
    const limit = Math.max(LIMITS.readyEarlySeconds, gd?.hold ?? 0)
    if (early > limit * 1000) out(`${d.dishId}: last step ends ${clock(last)}, serve ${clock(d.serveTarget)}: ${mins(early)} early (hold ${gd?.hold ? gd.hold / 60 + ' min' : 'none'})`, { dish: d.dishId, earlySeconds: early / 1000 })
  }
})

// A dish whose last step is over more than its hold before the serve: ready, and waiting past what it keeps.
check('READY_PAST_HOLD', (x, out) => {
  for (const d of x.plan.dishes) {
    const gd = x.graphDish.get(d.dishId)
    if (!gd) continue
    const fs = new Set(x.graph.edges.filter((e) => e.to === gd.sinkId && e.kind === 'fs').map((e) => e.from))
    const held = x.graph.edges.filter((e) => e.to === gd.sinkId && e.kind === 'maxlag' && fs.has(e.from) && Number.isFinite(e.hold) && x.span(e.from))
    if (!held.length) continue
    // the dish is ready when the last of its last steps is over (earlier sheets are AGE_AT_SERVE's business)
    const last = held.map((e) => ({ e, end: x.span(e.from).passiveEnd })).sort((a, b) => b.end - a.end)[0]
    const over = (d.serveTarget - last.end) / 1000 - last.e.hold
    const reported = (x.plan.diagnostics || []).some((q) => q.code === 'HOLD' && q.dish === d.dishId)
    if (over > LIMITS.holdToleranceSeconds) out(`${d.dishId}: ready at ${clock(last.end)} (${last.e.from}), served ${clock(d.serveTarget)}: ${mins(over * 1000)} past its ${last.e.hold / 60} min hold${reported ? '' : '; no diagnostic'}`, { dish: d.dishId, overSeconds: over, reported })
  }
})

// A declared hold exceeded, and whether the plan says so.
check('HOLD_EXCEEDED', (x, out) => {
  const diag = (x.plan.diagnostics || []).map((d) => `${d.code} ${d.message} ${d.task || ''}`).join('\n')
  for (const e of x.graph.edges) {
    if (e.kind !== 'maxlag' || !Number.isFinite(e.hold)) continue
    const a = x.span(e.from), b = x.span(e.to)
    if (!a || !b) continue
    const gap = b.start - a.passiveEnd
    if (gap <= (e.hold + LIMITS.holdToleranceSeconds) * 1000) continue
    const from = x.graph.tasks[e.from]
    const mise = !from?.dishId
    const reported = diag.includes(e.from) || diag.includes(e.to)
    // was the cook of the waiting step free?
    const consumer = (x.byTask.get(e.to) || [])[0]
    const lane = x.items.filter((i) => i.participantId === consumer?.participantId && i.kind !== 'blocked').sort((p, q) => x.S(p) - x.S(q))
    const prev = lane.filter((i) => x.E(i) <= x.S(consumer) + 1000 && i.uuid !== consumer.uuid).pop()
    const idle = consumer ? x.S(consumer) - Math.max(prev ? x.E(prev) : 0, a.passiveEnd) : 0
    out(`${e.from} ends ${clock(a.passiveEnd)}, ${e.to} starts ${clock(b.start)}: ${mins(gap)}, hold ${Math.round(e.hold / 6) / 10} min${reported ? '' : '; no diagnostic'}${idle > 120000 ? `; ${consumer.who} is free for ${mins(idle)} before it` : ''}`, { from: e.from, to: e.to, gapSeconds: gap / 1000, hold: e.hold, mise, reported, idleSeconds: idle / 1000 })
  }
})

// A prepared result that waits long with no hold declared (the recipe may want one).
check('LONG_WAIT', (x, out) => {
  const held = new Set(x.graph.edges.filter((e) => e.kind === 'maxlag').map((e) => `${e.from}>${e.to}`))
  const seen = new Set()
  for (const e of x.graph.edges) {
    if ((e.kind !== 'fs' && e.kind !== 'stream') || held.has(`${e.from}>${e.to}`)) continue
    const from = x.graph.tasks[e.from], to = x.graph.tasks[e.to]
    if (!from?.dishId || !to || to.kind === 'sink' || to.putBack || ['preheat-oven', 'line', 'grease', 'dust'].includes(from.operation)) continue
    const a = x.span(e.from), b = x.span(e.to)
    if (!a || !b) continue
    const gap = b.start - a.passiveEnd
    // shelf-stable measuring ahead is the point of mise en place: listed only beyond an hour and a half, as 'measured'
    if (from.operation === 'measure' && gap <= 90 * 60000) continue
    if (gap > LIMITS.longWaitSeconds * 1000 && !seen.has(baseOf(e.from))) { seen.add(baseOf(e.from)); out(`${e.from} (${from.operation}) ends ${clock(a.passiveEnd)}, used by ${e.to} at ${clock(b.start)}: waits ${mins(gap)}, no hold declared`, { from: e.from, to: e.to, gapSeconds: gap / 1000, operation: from.operation, kind: from.operation === 'measure' ? 'measured' : 'prepared' }) }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Appliances
// ---------------------------------------------------------------------------------------------------------------

check('OVEN', (x, out) => {
  const tasks = Object.values(x.graph.tasks)
  const ins = tasks.filter((t) => t.operation === 'put-into-oven' || /\.in(#|$)/.test(t.id)).map((t) => ({ t, sp: x.span(t.id) })).filter((r) => r.sp)
  for (const pre of tasks.filter((t) => t.operation === 'preheat-oven')) {
    const sp = x.span(pre.id)
    if (!sp) continue
    const mine = ins.filter((r) => r.t.dishId === pre.dishId).sort((a, b) => a.sp.start - b.sp.start)
    if (!mine.length) continue
    const wait = mine[0].sp.start - sp.passiveEnd
    if (wait > LIMITS.ovenEmptySeconds * 1000) out(`empty: ${pre.dishId} oven hot ${clock(sp.passiveEnd)}, first in ${clock(mine[0].sp.start)}: waits ${mins(wait)}`, { kind: 'empty', dish: pre.dishId, waitSeconds: wait / 1000 })
    if (wait < -1000) out(`cold: ${pre.dishId} first in ${clock(mine[0].sp.start)}, oven hot only at ${clock(sp.passiveEnd)}`, { kind: 'cold', dish: pre.dishId })
    const first = mine[0].t.batch?.index ?? (/#b(\d+)/.exec(mine[0].t.id)?.[1] ? Number(/#b(\d+)/.exec(mine[0].t.id)[1]) : 1)
    if (mine.length > 1 && first !== 1 && !/#b1$/.test(mine[0].t.id)) out(`order: ${pre.dishId} first sheet in is ${mine[0].t.id}`, { kind: 'order', dish: pre.dishId })
    // the food waits for the oven: everything else the put-in needs was done long before
    for (const r of mine) {
      const preds = (x.pred.get(r.t.id) || []).filter((e) => e.kind !== 'maxlag' && x.graph.tasks[e.from]?.dishId && x.graph.tasks[e.from].operation !== 'preheat-oven').map((e) => x.span(e.from)).filter(Boolean)
      if (!preds.length) continue
      const ready = Math.max(...preds.map((p) => p.passiveEnd))
      if (r.sp.start - ready > LIMITS.foodWaitsSeconds * 1000) out(`food waits: ${r.t.id} ready ${clock(ready)}, goes in ${clock(r.sp.start)} (${mins(r.sp.start - ready)}); oven hot ${clock(sp.passiveEnd)}`, { kind: 'food-waits', task: r.t.id, waitSeconds: (r.sp.start - ready) / 1000 })
    }
  }
  // one oven door: two cooks at it at the same moment
  const atOven = x.items.filter((it) => WORK.has(it.kind) && it.context?.station === 'oven' && x.graph.tasks[it.taskId]?.operation !== 'preheat-oven').sort((a, b) => x.S(a) - x.S(b))
  for (let i = 0; i < atOven.length; i++) for (let j = i + 1; j < atOven.length; j++) {
    const a = atOven[i], b = atOven[j]
    if (x.S(b) >= x.E(a) - 1000) break
    if (a.participantId !== b.participantId) out(`door: ${a.who} ${a.taskId} ${clock(x.S(a))}–${clock(x.E(a))} and ${b.who} ${b.taskId} ${clock(x.S(b))}–${clock(x.E(b))} are at the oven at once`, { kind: 'door' })
  }
  // the door is opened during a bake whose text says not to open it
  for (const a of atOven) {
    if (!/without opening/i.test(a.instructions || '') || !a.passiveUntil) continue
    const b = atOven.find((o) => o.uuid !== a.uuid && x.S(o) > x.E(a) && x.S(o) < x.P(a) - 60000)
    if (b) out(`door opened: ${a.taskId} bakes ${clock(x.E(a))}–${clock(x.P(a))} “without opening the door”; ${b.who} opens it at ${clock(x.S(b))} for ${b.taskId}`, { kind: 'door-opened' })
  }
  // two temperatures or more sheets than shelves at once
  const occ = []
  for (const r of ins) {
    const outTask = (x.succ.get(r.t.id) || []).map((e) => x.graph.tasks[e.to]).find((t) => t && (t.operation === 'take-out-of-oven' || /\.out(#|$)/.test(t.id)))
    const o = outTask && x.span(outTask.id)
    occ.push({ id: r.t.id, from: r.sp.start, to: o ? o.end : r.sp.passiveEnd, mode: r.t.appliance?.mode ?? x.graph.tasks[r.t.id.replace(/\.in/, '.preheat').replace(/#b\d+$/, '')]?.appliance?.mode })
  }
  const slots = (x.session.inventory?.appliances || []).find((a) => a.type === 'oven')?.slots ?? 2
  for (const a of occ) {
    const together = occ.filter((b) => b.from <= a.from && a.from < b.to - 1000) // in the oven at the moment `a` goes in
    if (together.length > slots) out(`full: ${together.length} things in an oven with ${slots} shelves at ${clock(a.from)} (${together.map((b) => b.id).join(', ')})`, { kind: 'full' })
    for (const b of together) if (a.id !== b.id && a.mode != null && b.mode != null && String(a.mode) !== String(b.mode)) out(`two temperatures: ${a.id} (${JSON.stringify(a.mode)}) and ${b.id} (${JSON.stringify(b.mode)}) at ${clock(Math.max(a.from, b.from))}`, { kind: 'modes' })
  }
  // hot and empty between two uses (another dish, or a later round), with nobody told to switch it off
  const sorted = occ.slice().sort((a, b) => a.from - b.from)
  let busyTo = sorted[0]?.to
  for (const o of sorted.slice(1)) {
    if (o.from - busyTo > 20 * 60000) out(`idle between uses: empty from ${clock(busyTo)} to ${clock(o.from)} (${mins(o.from - busyTo)}), on or off is not said`, { kind: 'between', gapSeconds: (o.from - busyTo) / 1000 })
    busyTo = Math.max(busyTo, o.to)
  }
})

check('HOB', (x, out) => {
  const slots = (x.session.inventory?.appliances || []).find((a) => a.type === 'hob')?.slots ?? 4
  const on = x.items.filter((it) => WORK.has(it.kind) && it.context?.station === 'hob' && x.graph.tasks[it.taskId]?.dishId && !String(it.uuid).endsWith('@done')).map((it) => ({ it, from: x.S(it), to: x.P(it), vessel: (it.tools || []).find((t) => ['pot', 'pan', 'casserole', 'saucepan'].includes(t.type))?.instanceId }))
  const events = [...new Set(on.map((o) => o.from))].sort()
  let worst = 0, when = 0
  for (const t of events) {
    const vessels = new Set(on.filter((o) => o.from <= t && o.to > t).map((o) => o.vessel || o.it.taskId))
    if (vessels.size > worst) { worst = vessels.size; when = t }
  }
  if (worst > slots) out(`${worst} vessels on a hob with ${slots} rings at ${clock(when)}`, { rings: worst })
  const seen = new Set()
  for (const o of on) if (!o.vessel && !seen.has(o.it.taskId)) { seen.add(o.it.taskId); out(`no vessel: ${o.it.taskId} is at the hob with {${(o.it.tools || []).map((t) => t.instanceId).join(', ')}}: “${o.it.instructions}”`, { task: o.it.taskId, kind: 'no-vessel' }) }
})

// ---------------------------------------------------------------------------------------------------------------
// Lanes: one cook, one place; trips; idle time
// ---------------------------------------------------------------------------------------------------------------

check('LANE_OVERLAP', (x, out) => {
  for (const lane of x.plan.lanes) {
    // (an item of no length is a note: a timer seen to by starting the step that follows it)
    const list = x.items.filter((it) => it.participantId === lane.participantId && it.kind !== 'blocked' && x.E(it) > x.S(it)).sort((a, b) => x.S(a) - x.S(b))
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]
      if (x.S(b) >= x.E(a) - 1000) break
      if ((a.kind === 'check' && b.preemptible === 'anywhere') || (b.kind === 'check' && a.preemptible === 'anywhere')) continue
      if (x.actual && !(a.actualStart && b.actualStart)) continue
      if (x.actual && a.pausedAt) continue // paused for the other step and resumed: its span covers the interruption
      const appt = a.kind === 'appointment' || b.kind === 'appointment' || a.kind === 'check' || b.kind === 'check'
      out(`${a.who}: ${a.uuid} (${clock(x.S(a))}–${clock(x.E(a))}, ${a.context?.station}) and ${b.uuid} (${clock(x.S(b))}–${clock(x.E(b))}, ${b.context?.station})${appt ? ' [timer step]' : ''}`, { appt })
    }
  }
})

// Trips to one storage place that could be one trip.
check('TRIPS', (x, out) => {
  const trips = x.items.filter((it) => WORK.has(it.kind) && x.graph.tasks[it.taskId]?.access).map((it) => ({ it, t: x.graph.tasks[it.taskId] })).sort((a, b) => x.S(a.it) - x.S(b.it))
  for (let i = 0; i < trips.length; i++) for (let j = i + 1; j < trips.length; j++) {
    const a = trips[i], b = trips[j]
    if (x.S(b.it) - x.E(a.it) > LIMITS.mergeTripSeconds * 1000) break
    const kindA = a.t.putBack ? 'back' : a.t.gather ? 'take' : 'tools', kindB = b.t.putBack ? 'back' : b.t.gather ? 'take' : 'tools'
    const shared = a.t.access.map((p) => p.place).filter((p) => b.t.access.some((q) => q.place === p))
    if (!shared.length || kindA === 'tools' || kindB === 'tools') continue
    // a trip's own way back is not a second trip: taking the vermouth out, measuring it and putting it back is one
    if (kindA === 'take' && kindB === 'back' && b.it.taskId === `mise:put-back:${a.it.taskId.replace('mise:gather-', '')}`) continue
    out(`${shared[0]}: ${a.it.who} ${a.it.taskId} ${clock(x.S(a.it))}–${clock(x.E(a.it))} and ${b.it.who} ${b.it.taskId} ${clock(x.S(b.it))} (${kindA}/${kindB}, ${mins(x.S(b.it) - x.E(a.it))} apart)`, { place: shared[0], kinds: `${kindA}/${kindB}` })
  }
})

// The same ingredient is taken out again while an earlier trip's is still out; how many trips a place gets in all.
check('TRIPS_REPEAT', (x, out) => {
  const names = (t) => ((t.instructions || '').match(/^Take (.*) out of the/)?.[1] || '').split(/, | and /).map((s) => s.trim()).filter(Boolean)
  const trips = Object.values(x.graph.tasks).filter((t) => t.gather && (t.storage === 'fridge' || t.storage === 'freezer')).map((g) => ({ g, sp: x.span(g.id), back: x.span(`mise:put-back:${g.id.replace('mise:gather-', '')}`) })).filter((r) => r.sp).sort((a, b) => a.sp.start - b.sp.start)
  for (let i = 0; i < trips.length; i++) for (let j = i + 1; j < trips.length; j++) {
    const a = trips[i], b = trips[j]
    if (!a.back || b.sp.start >= a.back.start) continue
    const both = names(a.g).filter((n) => names(b.g).some((m) => m === n || m.endsWith(` ${n}`) || n.endsWith(` ${m}`)))
    if (both.length) out(`${both.join(', ')}: taken out by ${a.g.id} at ${clock(a.sp.start)} (back ${clock(a.back.start)}) and again by ${b.g.id} at ${clock(b.sp.start)}`, { items: both })
  }
  const byPlace = new Map()
  for (const r of trips) byPlace.set(r.g.storage, (byPlace.get(r.g.storage) || 0) + 1)
  for (const [place, n] of byPlace) if (n >= 4) out(`${n} trips to the ${place} to take things out, and ${n} to put them back`, { place, trips: n, kind: 'count' })
})

// A step divided between cooks: the pieces run in order and each piece names the tools.
check('CHUNKS', (x, out) => {
  for (const [taskId, list] of x.byTask) {
    const parts = list.filter((it) => it.units).sort((a, b) => a.units.from - b.units.from)
    if (parts.length < 2 || new Set(parts.map((p) => p.participantId)).size < 2) continue
    const t = x.graph.tasks[taskId]
    // (two cooks who start within a minute of each other work side by side: no order to speak of)
    for (let i = 1; i < parts.length; i++) if (x.S(parts[i]) < x.S(parts[i - 1]) - 60000) out(`order: ${taskId} units ${parts[i].units.from}–${parts[i].units.to} (${parts[i].who} ${clock(x.S(parts[i]))}) start before units ${parts[i - 1].units.from}–${parts[i - 1].units.to} (${parts[i - 1].who} ${clock(x.S(parts[i - 1]))})`, { task: taskId, kind: 'order' })
    const bare = parts.filter((p) => !(p.tools || []).length)
    if ((t?.tools || []).length && bare.length && bare.length < parts.length) out(`tools: ${taskId} is split between ${[...new Set(parts.map((p) => p.who))].join(' and ')}; ${bare.map((p) => p.who).join(', ')}'s part lists no tools, the other lists {${parts.find((p) => (p.tools || []).length).tools.map((k) => k.instanceId).join(', ')}}`, { task: taskId, kind: 'tools' })
  }
})

// Walking: A → B → A between stations within a few minutes, on short steps.
check('PING_PONG', (x, out) => {
  let n = 0, example = null
  for (const lane of x.plan.lanes) {
    const list = x.items.filter((it) => it.participantId === lane.participantId && (WORK.has(it.kind) || it.kind === 'cleaning')).sort((a, b) => x.S(a) - x.S(b))
    for (let i = 2; i < list.length; i++) {
      const [a, b, c] = [list[i - 2], list[i - 1], list[i]]
      const sa = a.context?.station, sb = b.context?.station, sc = c.context?.station
      if (sa && sb && sa === sc && sa !== sb && x.S(c) - x.E(a) < 180000) { n++; example ??= `${a.who} ${clock(x.S(a))} ${sa} → ${sb} → ${sc}: ${a.taskId}, ${b.taskId}, ${c.taskId}` }
    }
  }
  if (n >= 6) out(`${n} there-and-back station changes within 3 min; e.g. ${example}`, { count: n })
})

// A cook stands idle while their next step, with everything it needs done, waits; and food sits meanwhile.
check('IDLE_WAIT', (x, out) => {
  for (const lane of x.plan.lanes) {
    const list = x.items.filter((it) => it.participantId === lane.participantId && it.kind !== 'blocked').sort((a, b) => x.S(a) - x.S(b))
    for (let i = 1; i < list.length; i++) {
      const it = list[i], prev = list[i - 1], task = x.graph.tasks[it.taskId]
      if (it.kind !== 'work' || !task?.dishId) continue
      const deps = (x.pred.get(it.taskId) || []).filter((e) => e.kind !== 'maxlag').map((e) => ({ e, sp: x.span(e.from), t: x.graph.tasks[e.from] })).filter((d) => d.sp && d.t?.dishId)
      if (!deps.length) continue
      const ready = Math.max(x.E(prev), ...deps.map((d) => d.sp.passiveEnd))
      const idle = x.S(it) - ready
      // only when hot food is what waits: the producer is a heat step
      const hot = deps.find((d) => isHeat(d.t) && x.S(it) - d.sp.passiveEnd > LIMITS.idleSeconds * 1000)
      if (idle > 120000 && hot) out(`${it.who} is free from ${clock(ready)}; ${it.taskId} starts ${clock(x.S(it))} (${mins(idle)}), while the result of ${hot.t.id} waits since ${clock(hot.sp.passiveEnd)}`, { task: it.taskId, idleSeconds: idle / 1000 })
    }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Appointments (timers)
// ---------------------------------------------------------------------------------------------------------------

check('TIMER', (x, out) => {
  for (const [taskId, list] of x.byTask) {
    const task = x.graph.tasks[taskId]
    if (!task?.completion || task.completion.urgency === 'relaxed' || !(task.passive >= 180)) continue
    const end = Math.max(...list.map(x.P))
    const takers = x.items.filter((it) => (it.kind === 'appointment' || it.kind === 'work') && (it.uuid === `${taskId}@done` || (x.pred.get(it.taskId) || []).some((e) => e.from === taskId && e.kind === 'fs')))
    const first = takers.sort((a, b) => x.S(a) - x.S(b))[0]
    const allowed = ((task.completion.late ?? 60) + 60) * 1000
    if (!first) out(`nobody: ${taskId} timer ends ${clock(end)}; no step takes it (${task.completion.urgency})`, { kind: 'nobody', task: taskId })
    else if (x.S(first) - end > allowed) out(`late: ${taskId} timer ends ${clock(end)} (${task.completion.urgency}, ${task.completion.late ?? 0} s late allowed); ${first.who} comes at ${clock(x.S(first))} for ${first.uuid} (+${mins(x.S(first) - end)})`, { kind: 'late', task: taskId, lateSeconds: (x.S(first) - end) / 1000 })
    else if (x.S(first) < end - 5000) out(`early: ${first.uuid} at ${clock(x.S(first))} is before the timer of ${taskId} ends at ${clock(end)}`, { kind: 'early', task: taskId })
  }
  for (const it of x.items) if (it.kind === 'appointment' && /take care of it|is done[;.]/.test(it.instructions || '')) out(`text: ${it.uuid}: “${it.instructions}”`, { kind: 'text', task: it.taskId })
})

// ---------------------------------------------------------------------------------------------------------------
// Diagnostics against the plan
// ---------------------------------------------------------------------------------------------------------------

check('DIAG_BROKEN', (x, out) => {
  for (const d of [...(x.graph.diagnostics || []), ...(x.plan.diagnostics || [])]) if (['INVARIANT', 'DEADLOCK', 'INCOMPLETE'].includes(d.code)) out(`${d.code}: ${d.message}`, { code: d.code })
})
check('DIAG_FALSE_ALARM', (x, out) => {
  if (x.actual) return // SIM_DIAG reports these for a run, with the time they first appear
  const onTime = x.plan.dishes.every((d) => !d.late)
  if (!onTime) return
  // (SPREAD is not here: how far apart the batches finish is about freshness, and true or not whatever the serve
  // time; AGE_AT_SERVE measures the same thing)
  for (const d of x.plan.diagnostics || []) if (/^(CRITICAL_PATH|REPAIR_|START_EARLIER|LATE|NEEDS_HELPER)/.test(d.code)) out(`${d.code} on a plan with every dish on time: ${d.message}`, { code: d.code })
})
check('DIAG_OTHER', (x, out) => {
  for (const d of [...(x.graph.diagnostics || []), ...(x.plan.diagnostics || [])]) if (!['INVARIANT', 'DEADLOCK', 'INCOMPLETE'].includes(d.code) && !/^(CRITICAL_PATH|REPAIR_|SPREAD|HOLD|START_EARLIER)/.test(d.code)) out(`${d.code}: ${d.message}`, { code: d.code })
  for (const it of x.items) if (it.kind === 'blocked' && x.E(it) - x.S(it) > 60000) out(`BLOCKED: ${it.who} ${clock(x.S(it))}–${clock(x.E(it))} ${it.instructions}`, { code: 'BLOCKED' })
})
// A cook waits for a tool while an instance of it is in no step and holds nothing.
check('BLOCKED_FREE', (x, out) => {
  for (const b of x.items) {
    if (b.kind !== 'blocked' || b.waitedFor?.resource !== 'tool' || x.E(b) - x.S(b) < 30000) continue
    if (/^Waiting for a clean /.test(b.instructions || '')) continue // the tool is there but dirty: a wait for the washing-up
    if (b.waitedFor.own) continue // the container its own input is in: no other one will do
    const type = b.waitedFor.type
    const count = x.inv.get(type)?.count ?? 1
    const busy = new Set()
    for (const it of x.items) for (const k of it.tools || []) {
      if (k.type !== type) continue
      const task = x.graph.tasks[it.taskId]
      let until = x.P(it)
      if (task?.dishId && (task.tools || []).some((q) => q.type === type && q.mode === 'reserved') && !(task.returnsTools || []).includes(type)) {
        const dish = x.dishOf.get(task.dishId)
        until = Math.max(until, holdOf(x, it.taskId, type, dish ? dish.serveTarget : x.plan.endTime, k.instanceId).until)
      }
      if (x.S(it) < x.E(b) - 1000 && until > x.S(b) + 1000) busy.add(k.instanceId)
    }
    for (const it of x.items) { const m = /^clean:(.+?)#\d+:\d+$/.exec(it.taskId); if (m && m[1] === type && x.S(it) < x.E(b) && x.E(it) > x.S(b)) busy.add(it.taskId.split(':')[1]) }
    if (busy.size < count) out(`${b.who} waits ${clock(x.S(b))}–${clock(x.E(b))} for a ${type}; ${count - busy.size} of ${count} is in no step and holds nothing then (${b.instructions})`, { type, task: b.taskId })
  }
})

check('LATE', (x, out) => {
  if (x.actual) return
  for (const d of x.plan.dishes) if (d.late) out(`${d.dishId} planned ${clock(d.plannedServe)} for ${clock(d.serveTarget)} (late ${d.late})`, { dish: d.dishId })
})

// Dependencies in time order: nothing starts before what it needs has ended (planned or actual times).
check('ORDER', (x, out) => {
  const seen = new Set()
  for (const e of x.graph.edges) {
    if (e.kind !== 'fs') continue
    const a = x.span(e.from), b = x.span(e.to)
    if (!a || !b) continue
    const early = (x.graph.tasks[e.from]?.completion?.early || 0) * 1000 // a timer that may be attended to early
    if (b.start < a.passiveEnd - early - 5000 && !seen.has(`${e.from}>${e.to}`)) { seen.add(`${e.from}>${e.to}`); out(`${e.to} starts ${clock(b.start)} before ${e.from} ends ${clock(a.passiveEnd)}`, { from: e.from, to: e.to, mise: !x.graph.tasks[e.from]?.dishId }) }
  }
})

// ---------------------------------------------------------------------------------------------------------------
// Simulated runs
// ---------------------------------------------------------------------------------------------------------------

check('SIM_STUCK', (x, out, ctx) => {
  if (!x.actual || !ctx.run) return
  if (!ctx.run.simFinished) {
    const open = x.items.filter((it) => (WORK.has(it.kind) || it.kind === 'cleaning' || it.kind === 'check') && it.status !== 'done').sort((a, b) => a.start - b.start)
    out(`run ends at the time limit with ${open.length} item(s) not done; first: ${open.slice(0, 3).map((it) => `${it.who} ${clock(it.start)} ${it.uuid} [${it.status}]`).join('; ')}`, { open: open.length })
  }
})
check('SIM_DIAG', (x, out, ctx) => {
  if (!x.actual || !ctx.run) return
  const first = new Map()
  for (const d of ctx.run.simDiagnostics || []) if (!first.has(d.code)) first.set(d.code, d)
  for (const [code, d] of first) {
    if (['INVARIANT', 'DEADLOCK', 'INCOMPLETE'].includes(code)) out(`${code} first at ${clock(d.at)}: ${d.message}`, { code })
    else if (/^(CRITICAL_PATH|REPAIR_|SPREAD|START_EARLIER|NEEDS_HELPER|LATE)/.test(code)) {
      const worst = Math.max(0, ...Object.values(ctx.run.simMetrics?.lateness || {}).map((v) => v || 0))
      // how far apart the batches finish is not about lateness: a false alarm only when the run ended without it
      if (/SPREAD/.test(code) && (x.plan.diagnostics || []).some((f) => f.code === code)) continue
      if (worst <= LIMITS.lateSeconds) out(`false alarm: ${code} first at ${clock(d.at)} (${mins(d.at - ctx.run.simStart)} in); the run ends with every dish within ${LIMITS.lateSeconds} s: ${d.message}`, { code, falseAlarm: true })
    }
  }
})
check('SIM_LATE', (x, out, ctx) => {
  if (!x.actual || !ctx.run) return
  for (const [dish, s] of Object.entries(ctx.run.simMetrics?.lateness || {})) if (s > LIMITS.lateSeconds) out(`${dish} ready ${mins(s * 1000)} after its serve time`, { dish, lateSeconds: s })
})
// The lane order still has a not-done step ahead of something it depends on (the simulator would wait for ever).
check('SIM_INVERSION', (x, out) => {
  if (!x.actual) return
  for (const lane of x.plan.lanes) {
    const list = x.items.filter((it) => it.participantId === lane.participantId && (WORK.has(it.kind) || it.kind === 'cleaning' || it.kind === 'check')).sort((a, b) => a.start - b.start)
    for (let i = 0; i < list.length; i++) for (const dep of list[i].dependencies || []) {
      const later = list.slice(i + 1).find((o) => o.taskId === dep && o.status !== 'done')
      if (later && list[i].status !== 'done') out(`${list[i].who}: ${list[i].uuid} (${clock(list[i].start)}) is ahead of ${later.uuid} (${clock(later.start)}), which it needs`, { task: list[i].taskId })
    }
  }
})

/** Run every check. `phase` is 'draft' (planned times) or 'sim' (actual times of a simulated run, `run` given). */
export function audit({ plan, graph, session, phase = 'draft', run = null, only = null }) {
  const x = index({ plan, graph, session, phase })
  const found = []
  for (const c of CHECKS) {
    if (only && !only.includes(c.id)) continue
    if (phase === 'sim' && STATIC.has(c.id)) continue
    try {
      c.fn(x, (detail, data = {}) => found.push({ check: c.id, detail, ...data }), { run })
    } catch (err) {
      found.push({ check: 'AUDIT_ERROR', detail: `${c.id}: ${err.message}` })
    }
  }
  return found
}

export const CHECK_IDS = CHECKS.map((c) => c.id)
export const STATIC_CHECKS = STATIC
