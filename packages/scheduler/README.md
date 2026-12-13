# @flow-recipe/scheduler

The scheduling engine specified in `../../SCHEDULING.spec.md`. Pure JavaScript (ESM), no DOM, no framework, runs in
Node 22 and in the browser. Tested with `node --test`.

This README is the **contract** between the modules. Every module consumes and produces the plain JSON shapes below.
Keep them in sync when you change anything.

```
src/
  index.js            re-exports everything below
  units.js            unit normalisation (mass, volume, time, temperature, pieces)
  inventory.js        default kitchen inventory + helpers
  recipe/             XML → RecipeModel, validation
  catalogue/          operations.xml → Catalogue, duration model, instruction text
  graph/              Phases A+B: RecipeModel[] + Catalogue + Session → Graph
  planner/            Phases C–H: Graph + Session → Plan
  online/             events, replan with frozen prefix, diff, interrupts
  sim/                simulated participants executing a plan, metrics
bin/demo.js           CLI demo
scripts/              validate-recipes.js
test/                 node --test
```

Conventions: times are **epoch milliseconds** in Session/Plan/Events and **seconds** inside the Graph (durations).
Ids are strings. Every optional field has the default noted. Module entry points are listed in `package.json#exports`.

---

## 1. units.js

```js
normaliseAmount({ number, unit }) → { number, unit }   // 'grams'|'g' → 'g'; 'liters'|'l' → 'l'; 'deciliters'|'dl' → 'dl'; 'ml'; 'kg'→ g
toSeconds({ number, unit })        → number            // seconds|minutes|hours|min|s|h
toCelsius({ number, unit })        → number            // celsius|celcius|fahrenheit|c|f
isMass(unit), isVolume(unit), isCount(unit)             // count: pieces|pcs|piece|units
```

## 2. RecipeModel (recipe/parse.js)

`parseRecipe(xmlString, { DOMParser, id? })` → `RecipeModel`. Must work with the browser `DOMParser` and with
`@xmldom/xmldom`'s `DOMParser` (use only `getElementsByTagName`, `childNodes`, `nodeType`, `nodeName`,
`getAttribute`, `hasAttribute`, `textContent`).

```js
RecipeModel = {
  id: 'buns',                          // option id, else kebab-case of title
  title: 'Buns',
  ref: 'https://…' | null,
  serving: { temperature: 'hot'|'cold'|'ambient', hold: seconds } | null,   // <serving>; default null → ambient, ∞
  ingredients: [{ id, name, properties: { [name]: { value?: string, number?: number, unit?: string } } }],
  tools: [{ id, name, type, capacity: { number, unit } | null, properties }],  // type defaults to id
  tasks: [Task],
}
Task = {
  id: 'mix-dough',                     // explicit id attribute, else `${recipeId}:t${index}` (index in document order, 1-based)
  operation: 'mix',
  options: { [name]: { number?: number, unit?: string, text?: string } },
  inputs:  [{ ref, amount: number|null, text: string|null }],   // container inputs first, then refs embedded in <instructions>, deduped by ref
  tools:   [{ ref, reserved: bool, amount: number, soil: 'none'|'rinse'|'wash'|null, qty: number }], // from <tools>, task-level and <instructions>; defaults false, 1, null, 1
  outputs: [{ id, name, amount: number|null, unit: string|null, hold: seconds|null, volume: { number, unit }|null, final: bool }],
  returnsTools: [{ ref, name: string|null }],          // <tool> elements inside <outputs>
  instructions: [ { text } | { input: ref, amount? } | { tool: ref } | { output: id } | { option: name } ] | null,
  requires: ['knife'],                                  // from requires="a b"
  steps: [Task] | undefined,                            // only for operation 'join': the flattened children (see below)
}
```

`<join>` becomes one Task with `operation: 'join'`, `steps` = the children in order, `inputs` = refs consumed by steps
but not produced by an earlier step, `outputs` = outputs of steps not consumed by a later step, `tools` = union.
`id` of a join = id attribute or `${recipeId}:join${n}`.

The legacy `<batch>` wrapper with nested `<tasks>` is **not** supported by v2; recipes are migrated to unit streams.

`validateRecipe(model, catalogue)` → `{ valid, errors: [string], warnings: [string] }`. Checks: unique ids across
ingredients/tools/outputs/tasks; every input ref resolves to an ingredient, tool or earlier output; every tool ref
resolves; operation exists; option arity/required per catalogue; units normalisable; outputs with `unit` form
consistent streams; at least one final output (explicit `final` or inferred as unconsumed).

## 3. Catalogue (catalogue/load.js)

`loadCatalogue(operationsXmlString, { DOMParser })` → `Catalogue`.

```js
Catalogue = { [operationName]: Operation }
Operation = {
  name, title,
  minInputs, maxInputs: number|null, minOutputs, maxOutputs: number|null, requiresTools: bool,
  options: { [name]: { required: bool, type: 'numeric'|'text'|'boolean', defaultUnit: string|null } },
  time: {
    model: 'fixed'|'per-unit'|'sub-linear',   // default fixed
    active: seconds,                           // fixed part
    perUnit: seconds,                          // per-unit part (per-unit, sub-linear)
    passive: seconds,                          // constant passive part
    passiveFrom: 'duration' | 'formula:heat' | 'formula:preheat' | null,  // passive computed from the task's options
  },
  attention: 'attended'|'monitored'|'unattended',   // default attended if passive=0 else unattended
  checkInterval: seconds|null, checkDuration: seconds|null,   // monitored only
  divisible: 'none'|'units'|'team',                 // default units for per-unit, else none
  minChunk: seconds, maxPeople: number, speedup: number,
  preemptible: 'never'|'units'|'anywhere', resumeCost: seconds,
  completion: { urgency: 'critical'|'timed'|'relaxed', early: seconds, late: seconds, duration: seconds },
  soil: 'none'|'rinse'|'wash',                      // default soil the operation leaves on its tools
  station: 'counter'|'hob'|'oven'|'sink'|'fridge'|'bar',
  tedium: number,                                   // default 1
  requires: [string],
  expand: 'bake-in-oven' | 'split' | null,          // expansion rule name handled by graph/expand.js
}
```

`durations(operation, task, units, catalogue)` → `{ active, passive }` seconds at speed 1, applying the time model,
`passiveFrom` (duration option in seconds; `formula:heat` = `(temperature°C − 10) × 5`; `formula:preheat` =
`(temperature°C − 20) × 8`) and the `sub-linear` rule `active + perUnit × sqrt(units)`.

`instructionText(task, recipeModel, catalogue)` → string. Ported from the client's `operations.js` instruction
functions; when `task.instructions` is present, render it (names of refs, option values with units).

## 4. Session (input to graph + planner)

```js
Session = {
  id: 'abc',
  startTime: epochMs | null,
  now: epochMs,                        // planner clock; offline = startTime
  dishes: [{ id: 'buns', recipeId: 'buns', recipe: RecipeModel, scale: 1, serveTime: epochMs, earlyTolerance: 0, lateTolerance: 300_000 }],
  participants: [{ id, name, availability: [[fromMs, toMs]] | null, speed: 1, capabilities: [string] | null /* null = all */, role: 'cook'|'cleaner'|'spectator', targetShare: 1, maxConcurrentTimers: 2, placeholder: bool }],
  inventory: Inventory,
  policy: Policy,
}
Inventory = {
  tools:      [{ type, count, capacity: { number, unit } | null }],          // e.g. { type:'baking-sheet', count:4, capacity:{ number:16, unit:'bun' } }
  appliances: [{ type: 'oven'|'microwave'|'hob'|'stand-mixer', slots: number, modes: bool, modeSwitchSeconds: number }],
  stations:   [{ type: 'sink'|'counter', count: number, area: number|null }],   // counter area in units (buffer when no carrier)
  holding:    [{ type: 'fridge'|'freezer'|'warming-drawer', slots: number, keeps: 'cold'|'hot', maxHold: seconds }],
  cleaning:   { rinseSeconds: 20, washSeconds: 90, dishwasher: { slots, cycleSeconds } | null },
}
Policy = {   // defaults in planner/policy.js, see spec §11
  weights: { fair: 10, idle: 8, switch: 3, interrupt: 5, robust: 2, span: 1, stable: 4 },
  switchMatrix: { sameContext: 0, any: 10, otherTool: 15, otherStation: 30, afterCleaning: 30, measuring: 10 },
  minChunkSeconds: 180, maxIdleStretchSeconds: 480, slackBufferFraction: 0.1, slackBufferMinSeconds: 120,
  hotHoldSeconds: 600, coldHoldSeconds: 1200,
  cleaning: 'shared'|'dedicated'|'deferred', endOfSessionCleaning: true,
  miseEnPlace: false,
  leadSeconds: 30, reactionSeconds: 30, ackTimeoutSeconds: 15,
  preheatMarginSeconds: 120,           // a preheated appliance is planned hot this long before its first use
  replanThresholdSeconds: 90, replanDebounceSeconds: 10, stabilityHorizonSeconds: 900,
  searchBudgetMs: 400, replanBudgetMs: 120, seed: 1,
}
```

`inventory.js` exports `defaultInventory()` (a reasonable home kitchen) and `mergeInventory(base, overrides)`.

## 5. Graph (graph/build.js) — Phases A and B

`buildGraph(session, catalogue)` → `Graph`.

```js
Graph = {
  tasks: { [id]: TaskInstance },
  order: [id],                       // topological
  edges: [Edge],
  buffers: [Buffer],
  dishes: [{ id, recipeId, title, serveTime, earlyTolerance, lateTolerance, temperature, hold, sinkId }],
  diagnostics: [Diagnostic],
  sequences: [Sequence],             // appliance sequences: Phase C only, not precedences (see below)
}
TaskInstance = {
  id: 'buns:roll-buns#b1',               // `${dishId}:${recipeTaskId}` + `#b<n>` per batch instance; chunks add `/c<n>` later
  dishId, recipeTaskId, operation, title,
  instructions: string,              // rendered text (per batch: "sheet 2 of 4" suffix where relevant)
  units: number,                     // n_j
  unitStream: string|null,           // e.g. 'bun'
  batch: { index, of } | null,
  active: seconds, passive: seconds, timeModel, perUnit: seconds,
  attention, checkInterval, checkDuration, divisible, minChunk, maxPeople, speedup, preemptible, resumeCost,
  completion: { urgency, early, late, duration } | null,   // present when passive > 0
  context: { dish, station, tool: string|null },
  tedium, requires: [string],
  tools: [{ type, qty, mode: 'active'|'reserved', soil }],
  appliance: { type, slots: number, of?: number, mode: string|null } | null,   // slots this task needs (of how many the
                                     // appliance has, for a per-carrier bake); mode = temperature string, e.g. '225c'
  returnsTools: [type],
  hold: seconds | Infinity,
  outputs: [{ id, amount, unit }], inputs: [{ ref, amount }],
  kind: 'work' | 'sink',             // sink = virtual serve task (active 0)
  serveWindow: { earliest, target, latest } | null,   // epochMs, sinks only; the planner aims at `target` (the serve time)
}
Edge = { from, to, kind: 'fs' | 'stream' | 'maxlag', lag: seconds /* stream: SS lag */, ffLag: seconds, hold: seconds /* maxlag */, unitStream,
         units: { from, to, of } | undefined /* stream: the producer's units this consumer needs, [from, to) of its own `of` */,
         handoff: seconds | undefined /* stream */ }
Sequence = { from, to, lag: seconds, resource: 'oven' }   // carrier b before carrier b + slots on one appliance
Buffer = { from, to, carrier: string|null /* tool type */, capPerCarrier: number, carriers: number, capacity: number, releaseTask: id|null, station: 'counter'|null }
Diagnostic = { code, message, dish?, task?, delta? }
```

Ingredient handling (spec §3.10, `graph/mise.js`): measuring steps of fridge/freezer ingredients get an
out-of-storage hold; with `policy.miseEnPlace` the builder adds steps that belong to no dish (`dishId: null`):
`gather` tasks per shelf-stable storage place (`mise:gather-<place>`, or one `mise:gather-shelf` with
`gatherSplit: 'single'` or a single participant), just-in-time fridge and freezer trips grouped by time of use
(`mise:gather-<fridge|freezer>:<n>`, with `storage` and `releaseLead` in seconds), and `set-up` tasks that get out the tools: one trip per place the tools are kept (`mise:get-out:<place>`,
`setUpBy: 'tool'`), per station (`mise:set-up:<station>`, `setUpBy: 'station'`) or per tool type (`setUpBy: 'type'`);
the default `'auto'` is by tool with more than one cook and by station with one. They have fs
edges to their users; trips out of the fridge or freezer also have maxlag edges through measuring steps. Every one
lists the storage places it opens (`access: [{ place, items }]`, walking order); the dispatcher lets only one person at a
place at a time, and a step waiting for one is `waitedFor: { type: place, resource: 'storage' }`. A placed step that
follows someone else at a place (within a minute of them leaving) has `item.after = { place, placeName, participantId,
uuid, until }` and instructions starting "When <name> has finished at <place>, ...". Dry goods default to the `pantry`.

Rules (spec §5.1–5.2): expansion to fixpoint; join → one instance (durations summed, instructions concatenated);
quantities propagated backward from each dish's final outputs (scale applied); batch instantiation when a carrier or
appliance capacity is smaller than `units`; streaming edges between consecutive per-unit tasks on the same
`unitStream`; maxlag edges for finite `hold`; dish sinks with serve windows and hold from `serving` or policy;
buffers derived from carrier tools and their release tasks; `appliance.mode` from the `temperature` option.

Batches and the buns line (spec §3.1, §3.3, §5.2):

- **One appliance step per carrier.** An appliance step on a carrier is instantiated per carrier, not per load: four
  sheets give `bake-buns.in#b1`–`#b4` and `bake-buns.out#b1`–`#b4`, each with `appliance: { type: 'oven', slots: 1,
  of: 2, mode }`. The dispatcher fills each oven slot as it frees.
- **Batch boundaries upstream.** A per-unit producer with no tools of its own, nothing to hand back and no appliance,
  streaming into a batched stage with the same unit count, is split at that stage's boundaries: `roll-buns#b1`–`#b4`,
  16 buns each. Repeated upstream until a producer does not qualify (`split-dough` hands back its bowl and towel and
  stays one task). The recipe keeps one task per step.
- **Stream edges carry unit ranges.** `units: { from, to, of }` is the half-open range of the producer instance's own
  units that the consumer instance needs: `split-dough → roll-buns#b2` is `{ from: 16, to: 32, of: 64 }`,
  `roll-buns#b2 → place-on-sheet#b2` is `{ from: 0, to: 16, of: 16 }`. The nominal lags follow from it:
  `lag = perUnit_p × (from + 1) + handoff`, `ffLag = perUnit_c − perUnit_p × (of − to)` (may be negative). The
  windows use the lags; the dispatcher (`unitsMadeAt`, `streamStartAt`, `streamEndAt`) and the simulator (`madeUpTo`)
  use the range against the producer's real progress, chunks included.
- **Appliance sequences.** For a batched appliance step with a passive phase, `sequences` holds carrier `b` → carrier
  `b + slots` with `lag` = put-in + passive + take-out (960 s for the buns). Only `computeWindows` uses them (its
  backward pass runs over the edges plus the sequences), so sheets 1–2 get earlier latest starts than sheets 3–4.
- **Hot oven hold to first use.** The preheat's maxlag edge goes to the first sheet's put-in only; later sheets have
  an fs edge from the preheat and no hold.

## 6. Plan (planner/index.js) — Phases C–H

`plan(graph, session, { previousPlan, frozen, now, mode, status, preferAssignments, budgetMs, maxIterations })` → `Plan`.
Pipeline inside: Phase C windows → Phase E dispatch → Phase D chain hints (kept only when the objective improves) →
Phase F seeded annealing (`policy.searchIterations` moves, `searchBudgetMs` as a safety cap; 0 skips it) → Phase G
repair ladder when a dish is late → tail alignment (`alignTails`: a dish ready two minutes or more early tries its
appliance-sequence tasks later; offline only) → preheat timing (`timePreheats`: each preheat moved so the appliance is
hot `preheatMarginSeconds` before its first use, or started before the task that keeps every cook busy then; also on
re-plans, until the preheat has started). Both re-dispatch with a not-before time and keep a try only when no dish
gets later and staleness plus oven wait drops. Deterministic for a given seed.

Ready siblings of one stage (same dish and recipe step) are dispatched in batch order whatever their priorities, and
the batch index breaks ties on latest start. `ovenWait(plan, graph, margin)` → `{ list: [{ taskId, start, hotAt,
firstUse, wait, over, frozen }], over }` reports how long each preheated appliance waits hot before its first use.

```js
Plan = {
  mode: 'offline'|'online', status: 'draft'|'running'|'done',
  seed, computedAt, now, startTime, endTime,
  diagnostics: [Diagnostic],
  diff: [{ participantId, changes: [{ uuid, field, from, to, reason }] }] | null,
  lanes: [Lane],
  dishes: [{ dishId, serveTarget, plannedServe, spread, holdUsed, late: seconds /* past the tolerance */, behind: seconds /* past the serve time */ }],
  report: { toolShortages: [{ type, waits, minutes, count, items: [uuid] }] /* longest wait first */,
    targets: { lead: { [dishId]: seconds }, notBefore: { [taskId]: epochMs } } /* internal targets; re-plans start from them */, fairness: number, loads: { [participantId]: { load, expected } }, switches, interruptsRisk, makespan, planningMs,
            objective: { total, terms, weighted },                 // spec §4.2, lower is better
            search: { iterations, improved, budgetMs, hintsApplied },
            chains: [ Phase D analysis per per-unit chain, incl. perBurst workforce ] },
  shoppingList: [{ name, amount, unit }],
}
Lane = { participantId, items: [Item], report: { load, expectedLoad, switches, longestLopsidedIdle, timersHeld } }
Item = {
  uuid,                               // TaskInstance id + optional `/c<n>` chunk suffix; appointments: `${taskId}@done`; cleaning: `clean:${toolType}#<n>`
  taskId,                             // the TaskInstance behind it (null for idle)
  kind: 'work'|'cleaning'|'appointment'|'check'|'setup'|'resume'|'blocked'|'idle',
  waitedFor?: { type, resource: 'tool'|'appliance'|'station'|'holding' } /* blocked items: what the wait is for */,
  start, end,                         // epochMs planned
  status: 'planned'|'started'|'paused'|'done',
  actualStart?, actualEnd?, progress?,
  title, instructions, dishId,
  context: { dish, station, tool },
  units: { from, to, of } | null,
  inputsFrom: [{ outputId, participantId, byTime }], outputsTo: [{ outputId, participantId, byTime }],
  preemptible, urgency: 'critical'|'timed'|'relaxed'|null,
  window: { earliest, latest } | null,
  timer: { title, durationSeconds, firesAt } | null,
  dependencies: [uuid],
  tools: [{ type, instanceId }],
  passiveUntil: epochMs | null,       // for work items with a passive phase
}
```

Invariants (checked by `planner/check.js` `checkPlan(plan, graph, session)` → `[string]`): no overlapping items on a
lane (except `idle`), no over-allocated tool instance/appliance slot/station, precedence and lags respected, anchored
tasks inside their windows, no non-preemptible item overlapping an appointment, every critical/timed completion has
exactly one appointment holder, serve windows met or a diagnostic present.

## 7. Online (online/index.js)

```js
Event = { type: 'sessionStarted'|'taskStarted'|'taskDone'|'taskPaused'|'taskProgress'|'timerFired'|'appointmentAcknowledged'|'participantJoined'|'participantLeft'|'participantPaused'|'resourceChanged'|'deadlineChanged', at: epochMs, participantId?, uuid?, units?, payload? }
State = { session, graph, catalogue, plan, events: [Event], frozen: { [uuid]: Item } }
createState(session, catalogue, { graph? }) → State   // builds graph (unless given) and the offline plan
applyEvent(state, event) → { state, replanNeeded: bool, reason, ignored? }   // ignored: the uuid is not in the plan (stale)
replan(state, now) → { state, plan, diff }       // frozen prefix, stability, placeholder reconciliation
diffPlans(prev, next, now, horizonSeconds) → diff
chooseInterruptTarget(state, appointment | uuid, now) → { participantId, cost, preempts: uuid|null, broadcast? } | null
dueInterrupts(state, now) → [{ item, uuid, opensAt, holder, target }]   // appointments opening within lead + reaction whose holder is busy
```
Items carry their actuals: `taskStarted` sets `actualStart` and shifts the planned times by the delta (originals kept
in `plannedStart`/`plannedEnd`); `taskPaused` turns the item into `kind: 'resume'` with `progress { done, of,
remainingActive }` under the same uuid, so later events keep addressing one item. A re-plan also keeps appointments
that are due (window opening within lead + reaction) or acknowledged under their uuid, including the synthetic
`<taskId>@done` take-out of a done task whose passive phase has ended (the planner no longer emits it; its holder's
time is blocked via `frozen.appointments`). An event naming a uuid the plan does not have (a phone racing a re-plan)
is not an error: `applyEvent` returns the state unchanged with `ignored: true` and the reason.

## 8. Simulation (sim/index.js)

```js
simulate({ session, catalogue, graph?, seed, speedNoise: 0.25, lateStartProbability: 0.1, tick: 5_000 }, onTick?)
  → { events, finalPlan, draftPlan, metrics: { lateness: {dishId: seconds}, interrupts, replans, events, fairness, blockedSeconds, idleLopsided }, log: [string] }
createSimulation(cfg) → { step(ms), state, now, log }   // the same loop, advanced incrementally (browser demo)
renderLanes(plan, { width }) → string                   // text Gantt (CLI); fmt(ms) → 'HH:MM'
```
Participants start their next item when it is due and they are free, finish after `active × speed × noise`,
acknowledge appointments with a reaction delay; every event goes through `applyEvent`/`replan`.

## 8b. Dev tools

```
node scripts/plan-recipes.js buns,tiramisu 3 [items]     # plan real recipes from packages/server/src/recipes and print the lanes
node scripts/validate-recipes.js                         # schema + parse + validate every recipe
node bin/demo.js --recipes buns,tiramisu,negroni --participants 4 --sheets 2 --seed 7 [--verbose] [--plan-only]
node scripts/oven-timeline.mjs [--recipes buns,negroni] [--cooks 2] [--no-mise] [--seed 1] [--sim]   # oven dish per sheet; oven wait
node scripts/batching-sweep.mjs [--cooks 2,3] [--seeds 1,2,3] [--no-sim]                            # buns vs serve, end, oven wait, first sheet in
```

## 9. Top-level helper

```js
planSession({ recipes: { [id]: xmlString }, operationsXml, session, DOMParser }) → { catalogue, graph, plan }
```

## 9. Kitchen visualisation (viz/)

Pure data for the isometric kitchen view (`packages/client/kitchen/`, a development tool). No DOM.

```js
runSession({ recipes: { [id]: xml }, operationsXml, DOMParser, config: { recipes: [id], cooks, mise, seed } })
  → { config, scene, metrics, status: 'ok'|'stalled'|'error', error }   // deterministic per config; a stalled or
                                                                         // failing simulation is cut at that point
buildScene({ plan, graphTasks, participants, inventory, history?, entries?, truncatedAt? }) → Scene
Scene = {
  start, end, layout: { width, depth, fixtures: [{ id, kind, label, x, y, w, d, h, wall, spots: [{x,y}], slots, on? }] },
  cooks: [{ id, name, color, segments: [{ t0, t1, type: walk|fetch|work|clean|appointment|wait|idle|done,
            from, to, fixtureId, label, itemUuid, holding: [instanceId] }] }],
  items, tools: { [instanceId]: { type, track: [{ t, at: fixtureId, state, cook? }] } },
  slots: [{ fixtureId, slot, t0, t1, timerEnd, label, tools, kind: food|preheat, mode }],
  dishes: [{ id, title, short, serveTarget, finish, total, doneTimes, eta: [{ at, value }] }],
  doneTimes, totalTasks, entries, truncatedAt, reason,
}
cookAt(cook, t), toolsAt(scene, t), slotsAt(scene, t), progressAt(scene, t)   // queries for any moment
```

Tool states: `stored` (where the inventory keeps it), `carried`, `in-use`, `out` (at a station), `resting` (passive
phase outside an appliance), `in-appliance`, `dirty` (by the sink, a wash follows), `washing`, `clean`. The view fills
in what the plan does not say (walking at `WALK_SECONDS_PER_TILE`, detours to fetch tools, which spot of a station a
cook uses, appliance slot numbers); see the header of `viz/scene.js`.
