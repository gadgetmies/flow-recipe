# Scheduler review

Review of `packages/scheduler`. No scheduler code was changed. The visual companion is
[`scheduler-review.html`](scheduler-review.html) (lane timelines of the worked example, the buns task graph).

Two passes:

- **First pass** at commit `5ac8bd0`: how the algorithm works, planning cost, heuristics, online behaviour.
- **Second pass** at commit `7c31cca` (per-chunk completion, fill-in work, fresh servings, tail alignment replaced
  by a rule in the windows): every earlier finding re-checked, and the emitted plans read step by step as a cook
  would, which the first pass did not do.

## Outcome

The drafts are on time, but the plan handed to the cooks has logical gaps, and during cooking a small delay can
leave a session stuck. Planning cost, the focus of the first pass, has dropped to a quarter and matters less.

| At `7c31cca`, default session (buns + Rum Negroni, 2 cooks, mise en place, seed 1) | |
|---|---|
| Containers holding finished food that are washed or reused before the serve | 4 across the sample menus |
| Steps that put something back, or switch the oven off | 0 |
| Simulated runs that never finish | 1 of 20 (3 cooks, seed 2) |
| Simulated runs showing an `INVARIANT` diagnostic | 8 of 20 |
| Full plans / dispatcher runs / time per draft | 3 / 283 / 1.1 s (was 11 / 1,027 / 4.0 s) |

Top five:

1. The container a finished dish sits in is released when its last step ends, so it is washed or reused before
   serving (soup bowl, tiramisu dish, negroni glass, cooling rack).
2. Nothing is put back, switched off or closed out: such actions exist only as words inside other instructions.
3. A timer that starts up to 90 s late moves its follow-up but not the steps that depend on it; the lane order
   inverts and a simulated session never finishes.
4. Re-plans during cooking break invariants in 8 of 20 simulated runs.
5. Prepared food waits without a limit when it has no hold (orange peel 80 min, coffee 86 min), because mise en
   place switches the float window off for every step.

## Logic errors a cook would notice

Found by printing each plan in time order with its instructions and tools, and by four checks run over the sample
menus (2 cooks, search off): a container of a final output used again before the serve; instructions that contain
a second action; ingredients sharing a name; results that wait over 45 min with no hold.

| # | Sev | Finding | Evidence | Suggested fix |
|---|---|---|---|---|
| L1 | High | A reserved container of a dish's last step is released at that step's end | `dispatch.js:852-857`; list below | Keep it bound until the dish's serve |
| L2 | High | No put-back, switch-off or put-away steps; the action is text in another step | `mise.js:225`; no task turns the oven off | Generate return steps as tasks; keep instructions to one action |
| L3 | High | Steps without a hold run as early as their inputs allow under mise en place | `dispatch.js:935-941`; list below | Float window for non-mise steps; flag long waits |
| L4 | Med | Gathering text merges ingredients that share a name; consumable inputs are not fetched | `mise.js:177,224`; `buns.xml:32,74` | List by ingredient id with its type; treat consumables as items to get out |
| L5 | Med | Measured ingredients have no container | "Measure 900 g white bread flour into kitchen scale", then sugar and cardamom onto the same scale | Diagnose a measure step without a holding tool |
| L6 | Med | One lining step for four sheets lists one sheet | `buns:line-sheets` has 4 units, tools `{baking-sheet#1}` | Bind one instance per unit |
| L7 | Med | Two fridge trips for eggs 30 s apart | 16:27 Bea "milk, yeast, egg and butter"; 16:28 Ada "egg" | Merge trips whose release times overlap |
| L8 | Med | Buns stay on the hot sheet 8 min while a cook is idle | out 17:38, to the rack 17:46; Bea idle 17:40–17:46 | See finding 7 (the hold delays the transfer) |
| L9 | Med | The drink is built on ice 5 min before stirring and strained 14 min before the serve | fill 17:46, build 17:48, stir 17:53, strain 17:56, serve 18:10 | Holds in the recipe; spec §14 "ready too early" |
| L10 | Low | The end of a passive step without a follow-up says "Raise is done; take care of it." | `dispatch.js:696` | Name the next step, or drop the item when the next step follows at once |
| L11 | Low | Instruction text built from output names reads wrong | "Sprinkle brushed bun on sugar", "Take baking oven ready bun out of oven", "Measure 2 orange bitters" | Review `graph/instructions.js` templates per operation |

### L1. Finished food loses its container

`finish()` keeps a reserved tool bound only when the task has a successor that is not the dish sink
(`hasSuccessors`). For the last step of a dish the tool is released and marked dirty, and the idle-time cleaning
filler or a sibling batch takes it.

| Menu | What happens |
|---|---|
| buns + negroni | `cooling-rack#1` takes sheets 1–2 at 17:46 and sheets 3–4 at 17:56; `cooling-rack#2` is fetched and never used |
| buns + negroni | "Rinse the rocks-glass" at 18:06; the negroni in it is served at 18:10 |
| tomato soup + sandwich | `bowl#1` holds the ladled soup; washed at 17:50, serve 18:00 |
| cheese cake + tiramisu | `square-dish#1` holds the chilled tiramisu; washed at 17:58, serve 18:10 |

`checkPlan` does not see it: it only compares tool use between work items of unrelated tasks on different lanes.

### L2. Actions that exist only as text

- "Take milk, yeast, egg and butter out of the fridge. Use within 1 h; put back what is left." There is no task
  for putting anything back, so nobody is assigned to it and no time is planned. For ice the sentence makes no
  sense. (The orchestrator has this fix in hand on another branch.)
- The same pattern, not yet reported: the oven is switched on by a task and never off; pantry items, spirits and
  tools are fetched by tasks and never returned; "Cover the dough with a towel" needs no return of the towel.
- A check for it: an instruction should hold one action. The `; `, "then", "put back" scan above lists the
  generated steps that break this in every menu.

### L3. Early work with no limit

| Step | Waits | For |
|---|---|---|
| `negroni:peel-orange` (16:39) | 80 min | `express-peel` at 17:59 |
| `layer-cake:grate-chocolate` | 71 min | `sprinkle-curls` |
| `bday-cake:grate-lime` | 74 min | `sprinkle-lime` |
| `tiramisu:pour-coffee` | 86 min | `dip-ladyfingers` |

The float window (start no more than an hour before the latest start) is skipped for every floating task when
`policy.miseEnPlace` is on, not only for gathering, measuring and set-up. Whether each wait is harmful is a recipe
question; the scheduler neither limits nor reports it.

## How the algorithm works

### Phases and data

#### D1. Phase pipeline

```mermaid
flowchart TD
  R[Recipe models + catalogue + session] --> A
  A["A. Expand<br/>graph/expand.js"] --> B
  B["B. Quantities, batches, edges, mise en place<br/>graph/build.js, quantities.js, mise.js"] --> C
  C["C. Windows: backward and forward pass<br/>planner/windows.js"] --> E
  E["E. Forward dispatch<br/>planner/dispatch.js"] --> D
  D["D. Chain hints, second dispatch<br/>planner/pipeline.js"] --> F
  F["F. Search: 100 moves, one dispatch each<br/>planner/search.js"] --> G
  G["G. Repair ladder, only when late<br/>planner/repair.js"] --> H
  H["H. Emit lanes, dishes, report, invariant check<br/>planner/index.js, check.js"] --> L
  L{"Retry loops<br/>planner/index.js"}
  L -- "new targets: call C to H again" --> C
  L -- "best plan" --> P[Plan]
```

Phase D runs after the first dispatch in the code (it needs the chain's start time), not before it as the spec's
A–H list suggests.

| Phase | Input | Output |
|---|---|---|
| A expand | recipe tasks | tasks with `bake-in-oven` split into preheat, put in, take out; `split` amounts fixed |
| B build | expanded tasks, inventory | `Graph`: `tasks`, `edges` (`fs`, `stream`, `maxlag`), `buffers`, `sequences`, `dishes` |
| C windows | graph, origin `t0`, slack, `targetLead`, `notBefore` | per task `ES`, `LS`, `LF`, release `r`, `anchored`; `suggestedStart`; `criticalPathInfeasible` |
| E dispatch | graph, windows, options (frozen prefix, preferences, chunk plan, priority offsets) | items per cook, runtime per task, loads, dish finish times, diagnostics |
| D pipeline | graph, windows, first dispatch | per chain: cell / pipeline / hybrid per burst → `preferAssignments`, `chunkPlan` |
| F search | dispatch options, objective | the best options found and their dispatch |
| G repair | late dispatch | a less late dispatch, or proposals as diagnostics |
| H emit | dispatch result | `Plan`: lanes (epoch ms), dishes (`behind`, `late`), report, diagnostics |

#### D2. Data flow

```mermaid
flowchart LR
  subgraph Graph
    T[tasks]
    ED[edges fs / stream / maxlag]
    SQ[sequences]
    BF[buffers]
  end
  subgraph Windows
    LS[LS, LF per task]
    RL[release r = LS - hold]
    ES[ES per task]
  end
  T --> LS
  ED --> LS
  SQ --> LS
  LS --> RL
  ED --> ES
  LS --> PK[priority key]
  RL --> RDY[ready set]
  ES --> ST[session start = min LS - slack]
  PK --> DSP[dispatch]
  RDY --> DSP
  BF --> CH[chains]
  CH --> HN[hints]
  HN --> DSP
  DSP --> IT[items per cook]
  DSP --> RT[runtime per task]
  IT --> OBJ[objective]
  RT --> OBJ
  OBJ --> SR[search moves]
  SR --> DSP
  IT --> PL[plan]
  PL --> SC["retry score: late, behind, staleness, oven wait"]
  SC --> TG[targetLead, notBefore]
  TG --> LS
  TG --> RL
```

### Phase A and B: the graph

- One recipe step is one task, except where a capacity-bearing tool forces batches. 64 buns on sheets of 16 give 4
  instances (`#b1`–`#b4`) of placing, brushing, sprinkling, putting in and taking out. Rolling is split at the same
  boundaries because it streams into a batched stage (`build.js:261-273`).
- Edges:
  - `fs`: finish to start.
  - `stream`: the consumer may start once the producer has made the first unit it needs (`lag`) and may finish
    once it has made the last one (`ffLag`). Each edge carries its unit range (`build.js:104-122`).
  - `maxlag`: a freshness hold between a producer's end and its consumer's start.
- `sequences` say that sheet `k + slots` cannot be in the oven before sheet `k` is out. Only the backward pass uses
  them (`build.js:367-378`).
- With mise en place, gathering and set-up tasks are generated (`mise.js`).

### Phase C: windows

- Backward from each dish's serve time: `LF = min(successors' LS) − slack`, `LS = LF − duration`, with the stream
  and sequence lags applied (`windows.js:77-101`). The slack (120 s) is subtracted at every task.
- Forward, without people: `ES`.
- A task whose output has a hold gets a release time `r = LS − hold`: it may not start before that. `notBefore`
  raises a release; `targetLead` moves a dish's whole backward pass earlier.
- When no start is given, the session starts at `min LS − slack` (`index.js:54-60`).

### Phase E: the dispatcher

#### D3. Dispatcher main loop

```mermaid
flowchart TD
  S([clock t = now]) --> REL[Release tools and slots of ended tasks; tighten consumers by their hold]
  REL --> PEND{Any task pending?}
  PEND -- no --> DONE([done])
  PEND -- yes --> READY[Ready set: predecessors satisfied, release reached, fixed starts due]
  READY --> SORT[Sort by fixed, mise, urgency, latest start, batch, tedium, id; sheet 1 ahead of sheet 2]
  SORT --> EACH{Next ready task}
  EACH -- none left --> FILL[Idle cooks wash a dirty tool]
  EACH --> SINK{Dish sink?}
  SINK -- yes --> SERVE[Record the planned serve time] --> EACH
  SINK -- no --> FIX{Fixed take-out?}
  FIX -- yes --> PF[Place with its holder at the fixed time] --> EACH
  FIX -- no --> RES{Oven slot, station, storage place and tools free?}
  RES -- "no" --> WAIT[Note when to retry; a dirty tool spawns a cleaning task] --> EACH
  RES -- yes --> CAND[Cost of each free cook: switch + fairness + speed + timers - bonuses]
  CAND --> NONE{Anyone free?}
  NONE -- no --> EACH
  NONE -- yes --> HOW{How to place}
  HOW -- "divisible and worth it" --> CHUNK[Chunks across cooks]
  HOW -- "appointment in the way" --> SPLIT[First part, then a resume item after it]
  HOW -- otherwise --> WHOLE[Whole task to the cheapest cook]
  CHUNK --> APPT
  SPLIT --> APPT
  WHOLE --> APPT
  APPT[Task with a timer: choose a holder and pin the take-out] --> EACH
  FILL --> NEXT{Next event time?}
  NEXT -- found --> ADV[t = next event] --> REL
  NEXT -- "none, nothing placed" --> DEAD([DEADLOCK diagnostic])
```

- The main loop is `dispatch.js:818-1090`. The priority key is at `dispatch.js:319-327`.
- A streaming consumer's end is stretched to the time its producer has made its last unit
  (`dispatch.js:646-654`).
- Floating work may not start more than `floatWindowSeconds` before its latest start, unless mise en place is on
  (`dispatch.js:835-839`).

### Phase D, F and G

- **D** detects chains of per-unit stages, enumerates groupings and replicas, and simulates each against the
  carrier buffer. The result is a set of preferences; a second dispatch with them is kept only when the objective
  improves (`index.js:78-96`).
- **F** is simulated annealing over priority offsets, assignment preferences, chunk plans and the chain choice,
  seeded, capped at 100 moves offline and 30 online. Each move is a full dispatch (`search.js:182-219`).
- **G** runs only when a dish is late: wider float window, no slack, finer chunks, holding resources; then
  proposals (`repair.js:158-183`).

### The retry loops in `plan()`

#### D4. plan() and its retry loops

```mermaid
sequenceDiagram
  participant Host
  participant Plan as plan()
  participant Core as C to H (one full plan)
  Host->>Plan: plan(graph, session)
  Plan->>Core: first plan
  Core-->>Plan: result
  opt a dish is behind by more than 60 s
    loop up to 6 tries (3 online)
      Plan->>Core: targetLead raised, earlier start
      Core-->>Plan: keep if better on late, behind, staleness
    end
  end
  opt late or stale, offline only
    loop up to 3 rounds, up to 7 tries each
      Plan->>Core: notBefore = just-in-time release of fresh producers
      Core-->>Plan: keep the first better try
    end
  end
  loop up to 2 rounds (1 online), each waiting preheat, up to 4 times
    Plan->>Core: notBefore on the preheat (timePreheats)
    Core-->>Plan: keep if better
  end
  Plan-->>Host: best plan
```

Each arrow to "C to H" is a complete plan, including Phase D and the 100-move search. Nested calls carry
`_startRetry` so they do not recurse. The diagram shows `7c31cca`: the tail-alignment loop of `5ac8bd0` is gone;
the backward pass now ties a take-out's latest start and release to its bake (`windows.js`, `completionFollowUps`),
and the just-in-time loop does the rest. With fresh servings declared, `plan()` runs all of this once per variant.

## Worked example

Default session: buns for 18:00 UTC, Rum Negroni for 18:10, Ada and Bea, mise en place, seed 1. Reproduce with
`node packages/scheduler/scripts/oven-timeline.mjs`.

**Graph.** 72 tasks (45 buns, 12 negroni, 15 mise), 161 edges, 2 oven sequences (`in#b1 → in#b3`, `in#b2 → in#b4`,
lag 960 s).

**Windows.** The longest chain is 17 tasks deep, so the 120 s slack moves its first step 30 min earlier.

| Task | Earliest | Latest start | Release |
|---|---|---|---|
| measure milk | 16:20:55 | 16:24:55 | – |
| raise dough (20 min) | 16:27:40 | 16:43:40 | 16:28:40 |
| split dough | 16:48:40 | 17:06:40 | – |
| roll `#b1`, `#b2` / `#b3`, `#b4` | 16:48:53 | 17:07:41 / 17:23:41 | – |
| preheat (27 min) | 16:19:53 | 16:50:06 | 16:30:06 |
| put in `#b1`, `#b2` / `#b3`, `#b4` | 16:51:08 | 17:19:56 / 17:35:56 | – |
| take out (all) | 17:06:38 | 17:53:26 | 17:43:26 |
| transfer to rack | 17:07:56 | 17:55:56 | 17:45:56 |

Session start: 16:19:53.

**What each layer changes** (at `7c31cca`).

| Stage | Oven hot | Sheet 1 in | Oven waits | Past hold | Objective |
|---|---|---|---|---|---|
| First dispatch | 17:09:46 | 17:10:34 | 48 s | 1,185 s | 379.7 |
| After hints + search | 17:09:46 | 17:10:34 | 48 s | 1,185 s | 379.7 |
| Final (just-in-time releases) | 17:21:44 | 17:22:43 | 59 s | 80 s | 429.8 |

- Phase D proposes a 2-person pipeline for the bun line. It is rejected in the first plan and applied in the
  final one.
- Phase F's 100 moves find nothing in the first plan.
- The just-in-time loop tries 2 plans and keeps 1: the take-outs of sheets 1–2 are released at 17:36, the rack
  transfer at 17:47:36, the garnish at 18:01:40. The bakes, the preheat (16:52:44) and sheets 3–4 follow.
- Preheat timing has nothing to do.

**Final lanes, the bun line.**

| Time | Ada | Bea |
|---|---|---|
| 16:20–16:42 | get tools, measure everything, line sheets, beat egg | gather, milk, dough, raise dough (timer to 16:58), peel orange |
| 16:53 | start preheat (hot 17:21:44) | – |
| 16:59–17:08 | roll sheet 1, place sheets 1–2 | split dough, roll sheet 2 |
| 17:08–17:21 | roll 3, sprinkle 2, place 3–4, sprinkle 3–4 | brush 1–2, sprinkle 1, roll 4, brush 3–4 |
| 17:21–17:25 | sheet 2 in (17:23:20) | fridge trip, sheet 1 in (17:22:43), measure vermouth |
| 17:38–17:40 | sheet 1 out, sheet 3 in | sheet 2 out, sheet 4 in |
| 17:45–17:58 | ice, build drink, sheet 3 out, strain | rack 1, stir, sheet 4 out, rack 2 |
| 17:59–18:06 | express peel, garnish, rinse the glass | wash up |

Each cook is idle for about 60 of the 107 min, mostly during the proof and the bakes.

## Findings from the first pass

The table and the details below were measured at `5ac8bd0`. Status at `7c31cca`:

| # | Status at `7c31cca` | New numbers |
|---|---|---|
| 1 | Still there, different trigger | 1 cook seed 1 now finishes. 3 cooks seed 2 hangs: the dough timer's `raise-dough@done` moves to 17:00:38, `split-dough/c1`, which waits for it, stays at 17:00:33 ahead of it on Bea's lane. `oven-timeline.mjs --sim --cooks 3 --seed 2` |
| 2 | Still there | 8 of 20 runs: lane overlaps (cleaning with a bake step, `raise-dough@done` with `split-dough`), `baking-sheet#1` and `kitchen-scale#1` booked twice, timers without an appointment |
| 3 | Smaller, same shape | 3 plans, 283 dispatches, 1.06 s. Without the search: 29 ms, past hold 95 s (80 with), oven wait 62 s (59), objective 436 (430). `npm test`: 128 pass, 14 s |
| 4 | Still there | objective 380 after the first dispatch, 430 in the final plan. A `fresh` term exists, only for dishes that declare fresh servings |
| 5 | Still there | 1 cook: oven waits 1,132 s; the try with 45 s scores `[0, 43, 412]` against `[0, 0, 1447]` and is rejected. Simulated: 1,590 s |
| 6 | Unchanged | – |
| 7 | Unchanged | see L8 |
| 8 | Changed | hints are now applied with 2 and 3 cooks; with them off the result differs slightly (past hold 95 s vs 80 s). The orchestrator lists the cell choice for split + roll as a known gap |
| 9 | Still there | `CRITICAL_PATH` in 18 of 20 simulated runs, first after 3–8 min |
| 10 | Still there | `objective.js:203` |
| 11 | Not re-checked | – |
| 12 | Improved | 2 cooks seeds 1–6: sheet 1 first, oven waits 70–190 s. 3 cooks seed 1: sheet 2 first |
| 13 | Still there | `search.js:208-210`; null moves 344 of 500 with 1 cook |
| 14–20 | Unchanged or not re-checked | the just-in-time loop of finding 3 now earns its keep: 2 tries, 1 kept |

Severity: **High** = wrong or stuck plans, or a large cost for little gain; **Medium** = weak heuristic,
misleading output or a clear inefficiency; **Low** = tidy-up.

Evidence numbers come from scratch scripts run against an instrumented copy of `src` (counters only) at `5ac8bd0`,
search budgets of 60 s as in `oven-timeline.mjs`, so the iteration caps end the searches.

| # | Sev | Area | Finding | Evidence | Suggested fix |
|---|---|---|---|---|---|
| 1 | High | online | A late start under the re-plan threshold shifts the take-out but not what follows it; the lane order inverts and the simulation never finishes | `events.js:30-35,115`; `sim/index.js:219-226`; `oven-timeline.mjs --sim --cooks 1 --seed 1` | Shift every dependent item, or re-plan when a shift crosses a dependent |
| 2 | High | online | Re-plans break invariants in 6 of 20 simulated runs | `INVARIANT` diagnostics; list below | Check after carrying frozen items, fail tests on any `INVARIANT` |
| 3 | High | cost | 11 plans × 100-move search = 1,027 dispatches, 4.0 s; without the search 0.1 s and the same quality | ablation table below | Search once, after the retry loops; drop or gate the just-in-time loop |
| 4 | High | objective | The search minimises an objective without freshness or oven wait; the retry loops compare on those and ignore the objective | `objective.js`; `index.js:225,308,344` | One scoring function |
| 5 | High | preheat | 1 cook: oven waits hot 1,084 s; the try with 45 s is rejected because total `behind` goes 0 → 35 s | `index.js:307-309,342-345` vs `216-217` | Use the 60 s on-target tolerance in all three comparisons |
| 6 | High | windows | Slack is subtracted at every task: 17 deep × 120 s = 30 min earlier latest starts | `windows.js:91`; slack table below | Margin once per dish (spec §14 already asks) |
| 7 | Med | freshness | Holds are measured per edge; moving buns to the rack restarts the clock | sheet 1 is 22 min 47 s old at the serve, 10 min hold, counted as 95 s | Measure from the last heat step to the serve |
| 8 | Med | Phase D | No effect with 2–3 cooks; one-unit "chains" are detected | identical results with it off; 4 trivial negroni chains | Skip chains with 1 unit; revisit whether D earns its 440 lines |
| 9 | Med | online | `CRITICAL_PATH` and `REPAIR_START` appear within minutes in almost every simulated run, including on-time ones | `windows.js:132`; `index.js:112,121` | Test feasibility against slack-free latest starts |
| 10 | Med | objective | Dangling `else`: an incomplete dispatch counts every task as a violation | `objective.js:186-187`; 85 instead of 1 | Braces |
| 11 | Med | dispatch | Split around an appointment: load counted twice, tools released early | `dispatch.js:992-1022`, by reading | Place the first part with its real length |
| 12 | Med | sim | Sheet 2 goes in first, or the oven waits 4–5 min, in some seeds | seeds 1 (4 cooks) and 6 (2 cooks) | Follow-up to the per-sheet work |
| 13 | Med | search | Moves that do not apply still count; the temperature follows the wall clock | `search.js:204-210`; 68 % null moves with 1 cook | Retry the move; cool by iteration |
| 14 | Med | design | Recipe-agnostic in the spec, but operation, station and tool names are hard-coded | list below | Catalogue flags |
| 15 | Med | dispatch | Float window is switched off for all floating work under mise en place | `dispatch.js:835` | Exempt only the mise steps |
| 16 | Low | dispatch | Each loop pass rescans every task; tool bindings are computed twice per placement | `dispatch.js:821,656,432` | Index pending tasks; pass the bindings to `place()` |
| 17 | Low | code | Dead and duplicated code | list below | Remove |
| 18 | Low | spec | Spec and code differ on the ladder, budgets, sort key, objective | list below | Update the spec |
| 19 | Low | tests | `npm test` takes 25 s; the handoff says about 3 s | 118 tests | Follows from finding 3 |
| 20 | Low | staffing | The start time is the same for 2, 3 and 4 cooks; extra cooks add idle time only | idle 57–61 min each (2 cooks), 72–77 min (3) of 105 | Report it; consider fewer cooks as advice |

### 1. A small delay inverts a lane and the session hangs

- `onTaskStarted` and `onTaskDone` shift the item and, through `shiftLinkedAppointment`, its take-out. Below
  `replanThresholdSeconds` (90 s) nothing else moves and no re-plan runs (`events.js:104-119`).
- 1 cook, seed 1: "put sheet 4 in" starts 65 s late at 17:47:53. Its take-out moves to 18:03:33. "Transfer to
  rack 2", which needs that take-out, stays at 18:03:28.
- The simulator starts only the earliest unfinished item of a lane (`sim/index.js:219-226`). That item waits for a
  take-out that is behind it. Nothing else re-plans. The run ends at the 8-hour limit.
- Reproduce: `node packages/scheduler/scripts/oven-timeline.mjs --sim --cooks 1 --seed 1`. The last lines show
  `18:03:28 transfer-to-rack#b2` before `18:03:33 bake-buns.out#b4`.
- `crossesFixedItem` (`events.js:38-42`) guards the opposite case only: a work item running into a fixed one.
- Not addressed on `claude/batching-review-findings` (no change to `shiftLinkedAppointment`).

### 2. Invariant violations in plans made during cooking

First occurrence per run (sim noise 0.25, late starts 0.1):

| Session | Seed | Violation |
|---|---|---|
| buns + negroni, 2 cooks | 4 | lane p2: `clean:mixing-glass#1:3` and `negroni:express-peel` overlap |
| buns + negroni, 2 cooks | 6 | `baking-sheet#1` used by `sprinkle#b1` and `bake-buns.in#b2` at once; `in#b1` has no appointment |
| buns + negroni, 4 cooks | 1 | `bake-buns.in#b4` has a critical completion but no appointment |
| buns + negroni, 1 cook | 1 | lane p1: `raise-dough@done` and `split-dough` overlap |
| buns + negroni, 1 cook | 2 | `INVARIANT` in the final plan |
| cheese cake + tiramisu, 2 cooks | 1 | `boil-glogg-for-filling@done` overlaps a measuring step; `bowl#1` booked twice |

- No draft plan had a violation. All appear after a re-plan.
- Likely sources, not confirmed one by one: held appointments are put back into a lane after the planner ran
  (`replan.js:124-138`); carried items are appended without a lane check (`replan.js:152,194-203`); the shifts of
  finding 1.
- The `review-findings.test.js` on `claude/batching-review-findings` may cover part of this (per-chunk
  completion). Worth re-running this table on that branch.

### 3. Planning cost

Default session:

| Configuration | ms | Plans | Dispatches | Behind | Past hold | Oven wait | Objective |
|---|---|---|---|---|---|---|---|
| Full `plan()` | 4,249 | 11 | 1,027 | 0 / 0 | 145 s | 108 s | 396 |
| No just-in-time loop | 1,568 | 5 | 468 | 0 / 0 | 145 s | 108 s | 396 |
| No tail alignment | 2,382 | 8 | 747 | 0 / 0 | 1,188 s | 48 s | 374 |
| No preheat timing | 2,906 | 10 | 933 | 0 / 0 | 138 s | 1,175 s | 408 |
| No retry loops | 247 | 1 | 94 | 0 / 0 | 1,142 s | 563 s | 388 |
| No search, retries kept | 112 | 9 | 18 | 0 / 0 | 129 s | 110 s | 404 |
| One dispatch | 6 | 1 | 2 | 0 / 0 | 1,142 s | 563 s | 388 |

- 90 % of the time is inside `dispatch()`; a single dispatch is about 3.5 ms.
- The search is the cost: 994 of 1,027 dispatches. In the first plan it improves nothing (388.454 before and
  after).
- The just-in-time loop: 6 plans, none kept, with 2, 3 and 4 cooks. It helps with 1 cook (687 s → 93 s past hold).
- Other sessions: bday-cake 1.9 s (3 plans), 3 dishes with 3 cooks 4.8 s (11 plans), soup + sandwich 0.2 s (1).
- Online, a re-plan costs 56–260 ms; the simulated runs re-plan 5–11 times.
- `claude/batching-review-findings` adds fresh-serving variants that plan every variant in full
  (`plan()` → `planOne()` per choice), so this cost doubles for a dish with fresh servings.

Suggested shape: run the retry loops with the search off (they then cost about 0.1 s), and search once on the
chosen targets. That is what the online branch of the code already does (`index.js:240,265-268`).

### 4. Two scoring rules

- Phase F minimises fairness, idle, switching, interrupts, robustness, makespan, stability and lateness
  (`objective.js`). It has no term for food waiting or for a hot empty oven.
- The lead and just-in-time loops compare `[late, worst behind, total behind, staleness, −start]`
  (`index.js:225`). Tail alignment and preheat timing compare `[late, behind, staleness + oven wait]`
  (`index.js:308,344`). None of them looks at the objective.
- Result: the final plan's objective (396) is worse than the first dispatch's (388), and inside each retry the
  search optimises for something the retry does not judge.
- With 1 cook the two disagree outright: with the search the final plan has 93 s past hold and 1,084 s of oven
  wait; without it 891 s and 49 s.
- `claude/batching-review-findings` adds a `fresh` term to the objective, only for dishes that declare fresh
  servings. That narrows the gap for those dishes.

### 5. Strict comparison blocks the preheat fix

- 1 cook, trace of `timePreheats`: `preheat at 16:50:36 → score [0, 35, 59] vs best [0, 0, 1057]`. Rejected.
- `behind` here is the sum of seconds after the serve time, with no tolerance. The first loop treats up to 60 s as
  on target (`ON_TARGET`, `index.js:216-217`); `alignTails` and `timePreheats` define their own `behindOf` without
  it (`index.js:307,342`).
- The same strictness rejects two of three tail-alignment tries with 2 cooks (`[0, 58, 1561]`, `[0, 30, 1526]`).
- `lateOf`, `behindOf`, `score` and `better` are defined three times in `index.js` with different meanings.

### 6. Slack at every step

| `slackBufferMinSeconds` | Resource-free start | Plan start | Past hold (draft) | Buns vs serve, simulated (4 seeds) |
|---|---|---|---|---|
| 0 | 16:51:53 | 16:29:53 | 0 s | +208 to +618 s |
| 60 | 16:36:53 | 16:29:53 | 10 s | – |
| 120 (default) | 16:21:53 | 16:19:53 | 145 s | −37 to +263 s (seeds 1–4) |
| 300 | 15:34:33 | 15:29:33 | 2,211 s | – |

- The slack buys robustness (with 0 the simulated buns are 3–10 min late) and costs freshness. It is the source
  of most of the staleness that tail alignment and preheat timing then remove.
- The spec's open question "Ready too early" (§14) describes this. The numbers above support a margin per dish.

### 7. Freshness restarts at every step

- `staleness()` sums `gap − hold` per `maxlag` edge (`index.js:398-423`). Take-out → rack has a 10 min hold and
  rack → serve has another.
- Final plan: sheet 1 comes out at 17:37:13, goes to the rack at 17:46:21 (9 min, inside the hold), and is served
  at 18:00 (11 min 35 s after the rack step ended, 95 s over). The buns are 22 min 47 s out of the oven.
- The release time of the rack step (`r = LS − hold`, 17:45:56) holds the transfer back on purpose, which makes
  the food look fresher.
- `claude/batching-review-findings` ("freshness by servings") changes which batches keep the hold. The per-edge
  measure stays.

### 8. Phase D

- Default session, 2 cooks: chain `buns:bun:split-dough`, organisation "pipeline", workforce 2. Hints rejected.
  3 cooks: "cell", workforce 1, rejected. 4 cooks: applied.
- With the hinted dispatch switched off, the final plans for 1, 2 and 3 cooks and for bday-cake are identical.
- The negroni yields four chains of 1–2 units (`fill-mixing-glass`, `peel-orange`, `express-peel`, `garnish`).
  Each is balanced, and each feeds search moves 4 and 7.
- `stageGroups` is returned by `applyChainHints` and accepted by `dispatch()`, but `plan()` never passes it.

### 9. False alarms during cooking

- Simulated 2-cook runs show `REPAIR_START` ("Start 4 min earlier … Proposal, not applied") and `CRITICAL_PATH`
  from the first re-plan after 4–8 min. Seed 4 ends with the buns 37 s early.
- `criticalPathInfeasible` is `ES > LS` for any unfrozen task (`windows.js:132`), with `LS` carrying the stacked
  slack of finding 6. A few late minutes use the slack up and the check fires.
- `SPREAD` also fires at exactly the hold ("10 min apart, 0 min more than the 10 min hold").

### 10. Dangling `else` in the objective

```js
if (d.runtime) for (const r of d.runtime.values()) if (r.status === 'pending' && !r.isCleaning) violations++
else if (d.done === false) violations++
```

The `else` belongs to the inner `if`. With `done === false`, every non-pending task adds a violation: 85 for the
default session instead of the count of pending tasks. Still present on `claude/batching-review-findings`
(`objective.js:203`).

### 11. Splitting a task around an appointment

By reading `dispatch.js:992-1022`; not reproduced.

- For a task without units, `place()` books the full duration: load, `freeAt`, tools until `s + a`. The code then
  overwrites the item end and adds the remainder to the load again (`p.load += remA`), without tedium.
- Tools are held until the original end, not the later end of the resume item, so another task can take them in
  between.

### 12. Sheet order and oven wait in simulated runs

| Cooks | Seed | Oven wait, draft → simulated | First sheet in |
|---|---|---|---|
| 2 | 1–5 | 42–108 s → 80–165 s | sheet 1 |
| 2 | 6 | 75 s → 285 s | sheet 2 |
| 4 | 1 | 40 s → 90 s | sheet 2 |
| 1 | 1 | 1,084 s → 695 s | sheet 1 |

The handoff's check ("oven waits no longer than 300 s and sheet 1 goes in first") holds for most seeds, not all.

### 13. Search details

- `neighbour()` returns `null` when a move does not apply; the loop still counts the iteration
  (`search.js:206,210`). Null moves: 106 of 1,100 (2 cooks), 406 of 600 (1 cook).
- The temperature is `T0 · 0.01^(elapsed / budgetMs)` (`search.js:207-208`): wall-clock time enters the
  acceptance test. With the clock 20× and 60× faster the plan hash did not change; at 400× the budget ended the
  search at 61 moves and the plan changed. The default budget is 1,500 ms and a search here takes about 300 ms,
  so a device 5× slower gets a different plan for the same seed.
- Same seed, three runs: identical plans. Seeds 1–4 give four different plans with objectives 396–410.

### 14. Hard-coded kitchen knowledge

| What | Where |
|---|---|
| `preheat-oven` | `dispatch.js:160,189,473,477,490,694,696,698`; `index.js:381`; `build.js:356` |
| stations `hob`, `fridge`, `sink`, `oven`, `microwave` | `dispatch.js:464,495,500`; `build.js:10` |
| tools that never get dirty | `dispatch.js:367` |
| operations `measure`, `gather`, `set-up` | `dispatch.js:14-16` |
| take-out limit of 180 s | `dispatch.js:18` |

These could be catalogue attributes (an operation that sets an appliance mode, a tool that does not soil).

### 15. Float window under mise en place

`dispatch.js:835` skips the float-window rule for every floating task when `policy.miseEnPlace` is on, not only
for the gathering, measuring and set-up steps. `repairFloat` then returns `null` (`repair.js:34`). Example: the
sheets are lined at 16:33, 34 min before their latest start; harmless here, but it applies to any floating step.

### 16. Dispatcher efficiency

- About 119 loop passes per dispatch for 72 tasks; 121,941 passes per default `plan()`.
- Each pass filters all runtimes for pending ones, recomputes predecessor readiness, sorts, and scans all runtimes
  again for the next event (`dispatch.js:821,827,1054`).
- `requiredToolBindings` runs in the loop and again inside `place()` (`dispatch.js:891,656`); its step 2b scans
  all runtimes per candidate tool (`dispatch.js:432`).
- This matters only because of the 1,000 dispatches. Fix finding 3 first.

### 17. Dead and duplicated code

- `itemByTask` is built and never read (`dispatch.js:1112-1113`). `log` is returned and never written.
- `timer: … ? null : null` (`dispatch.js:726`); `void holder` (`index.js:144-146`); two empty `if` bodies
  (`dispatch.js:904,912`).
- `ToolPool.freeClean` and `RUNGS` have no callers.
- `graph/timing.js` mirrors `catalogue/durations.js` ("will be unified", `timing.js:2`).
- `mulberry32` exists in `search.js` and `sim/index.js`; `DEFAULT_POLICY` holds are repeated in `build.js:12`.
- The docstring for `timePreheats` sits above `alignTails` (fixed on `spec/scheduling-algorithm` in `53c9660`).
- The fixed take-out path makes a cleaning task without the `policy.cleaning !== 'never'` test the normal path
  has (`dispatch.js:876` vs `893`).
- `chooseHolder` drops timers from the candidates while it searches (`dispatch.js:540`).

### 18. Spec and code

| Spec (at `5ac8bd0`) | Code |
|---|---|
| §5.0: phases A–H in order | D runs after a first E |
| §5.5: sort key `(urgencyRank, LS, −tedium, id)` | eight parts: fixed, mise, urgency, LS + offset, batch, anchored, tedium, id |
| §5.6: budget 400 ms / 120 ms | 1,500 ms / 600 ms with caps of 100 / 30 moves |
| §5.7: ladder of 6 steps | 7 rungs (float window first), plus four retry loops outside the ladder |
| §4.2: seven terms | plus `late` and `violations`; the retry loops' score is not in §4.2 |
| §4.2 `R`: `max(0, buffer − (LF − f))` | `min(slack, max(0, end − LF))` with `LF` already reduced by the slack |

`claude/batching-docs` (merged into `spec/scheduling-algorithm` after `5ac8bd0`) documents `targetLead`, tail
alignment and `preheatMarginSeconds`; the rows above were not re-checked against it.

## A simpler algorithm

The request: fewer branches, and a single method that gets a good plan directly instead of trying variations. This
section measures the complexity and names where one rule could replace several layers. None of the proposals was
prototyped; each is a design direction with the code it would remove.

### Complexity today (`7c31cca`)

Cyclomatic complexity = 1 + decision points (`if`, loops, `?:`, `&&`, `||`, `??`, `case`, `catch`) of a
function's own body; nested functions are counted on their own.

| Function | Complexity | Lines | Max nesting |
|---|---|---|---|
| `dispatch` (`dispatch.js:35`) | 269 | 1,236 | 6 |
| `buildDish` (`build.js:131`) | 145 | 382 | 4 |
| `planOne` (`index.js:60`) | 100 | 298 | 6 |
| `objectiveOf` (`objective.js:43`) | 99 | 176 | 4 |
| `place` (inside `dispatch`) | 90 | 122 | 4 |
| `applyIngredientHandling` (`mise.js:62`) | 76 | 272 | 4 |
| `computeWindows` (`windows.js:71`) | 71 | 125 | 4 |

- `dispatch.js` holds 792 decision points in 1,271 lines; the planner folder 1,826. A common lint limit per
  function is 10–20; 30 functions are above 20.
- The planner and graph code read 27 different `policy.*` settings.
- One `plan()` call runs the whole pipeline 3–11 times.

Numbers worth tracking from now on: complexity and length per function (eslint `complexity`,
`max-lines-per-function`, `max-depth`), the count of policy settings, full plans per `plan()` call, and the count
of hard-coded operation and tool names (finding 14).

### Why the layers exist

Every goal is stated at the end of the session (ready at the serve time, fresh at the serve time, oven hot when
the first sheet is ready), but the dispatcher builds the plan from the start, asking "what can begin now?". Each
layer on top corrects one consequence of that:

| Layer | Corrects |
|---|---|
| Release times `r = LS − hold`, float window, `tripNeededNow` | a forward dispatcher starts things too early |
| Slack at every step | the latest starts ignore people, so they are too late |
| Start-earlier / `targetLead` loop | the same, when the slack was not enough |
| Just-in-time `notBefore` loop | release times computed without people are too early |
| Take-out coupling in the windows (was tail alignment) | sheets rush through and the food waits |
| Preheat timing loop | the preheat started at its release, not for its first use |
| Search | the greedy order is sometimes poor |

### Proposals

| # | Proposal | Replaces | Addresses |
|---|---|---|---|
| S1 | Build the plan backward from the serve times, with people and oven slots | windows' release times, slack per step, the three retry loops, `tripNeededNow`, start-time probing | findings 3–6, L8, L9 |
| S2 | Store the plan as order decisions and derive the times | `shiftLinkedAppointment`, `crossesFixedItem`, most threshold logic | findings 1, 2, 9 |
| S3 | One lexicographic score | the objective plus three `score`/`better` pairs | findings 4, 5 |
| S4 | One resource model: capacity over an interval, with contents | four pools, `keepsAppliance`, `heldForUs`, carrier binding, `placeBusy` | L1, L2, L6, finding 14 |
| S5 | Drop Phase D; replace the search by one deterministic improvement pass, or nothing | `pipeline.js` (472 lines), `search.js` | findings 3, 8, 13 |

**S1. Backward list scheduling.** Take the tasks in reverse topological order. Place each dish's sink at its
serve time. Place every other task as late as its already-placed successors and its resources (a cook, an oven
slot, a tool) allow. One pass, no retries.

- A producer lands right before its consumer, so a hold is met whenever the people allow it, and the gap that
  remains is the true minimum.
- The preheat ends where the first bake starts. Sheets 3–4 land before the serve, sheets 1–2 one bake earlier.
- The session start is the earliest placed task. A margin is added once, at the serve.
- With few cooks the work simply stacks earlier; no `targetLead` search is needed.
- Then one forward pass from the start (each task as early as its predecessors and resources allow, keeping the
  order) closes needless gaps for steps with no hold. This backward-then-forward pair is the standard "double
  justification" for resource-constrained project scheduling and is reported to be close to the best known
  heuristics on its own.
- Mise en place steps are the exception by intent: they are placed forward from the start.
- During cooking "now" is fixed: run the forward pass from now in the stored order; if a dish ends late, re-run
  the backward pass on what is left.
- Risk: appointments (who is free when a timer fires) are easier forward than backward. In a backward pass the
  take-out is placed first and the bake before it, which is simpler than today's pinning, but needs a prototype.

**S2. Order, not times.** A plan is the precedence edges plus, per cook and per resource, the sequence of items.
Times are the longest path through those edges. A delay then moves everything that depends on it and nothing
else, in one linear pass, and can never invert a lane. A re-plan is needed only when the derived times make a
dish late or break a hold.

**S3. One score.** Lateness, then age of the food at the serve, then minutes a heated appliance waits, then
fairness and switches, each with a stated tolerance. The generator's priority rule, any improvement step and the
tests use the same function.

**S4. One resource model.** A cook, an oven slot, a bowl, a drawer and a counter are all "capacity over an
interval". A container additionally has contents: it is occupied from the step that fills it until the step that
empties it or the serve. An item with a home (fridge, cupboard, oven "off") generates its return step by the same
rule that generated its fetch step. That removes the per-kind branches and makes L1 and L2 impossible by
construction.

**S5. Less machinery.** Batches are real tasks now, which was Phase D's purpose. The search costs 97 % of the
time for 2–7 % of an objective the retry loops do not judge by. With S1 the forward pass is the improvement step.

Suggested order: S3 (small), S2 (fixes the stuck sessions), then a prototype of S1 beside the current planner,
compared on the sample menus with the checks of this review.

## Open questions

Logic:

- Should every "take out" have a generated "put back" (and "switch on" a "switch off"), or should recipes declare
  them? Who does them and when: right after the last use, or as idle-time fillers with a deadline?
- Until when is a final output's container reserved: the serve time, or a later "cleared" event?
- Should a result that waits long without a declared hold be a diagnostic, so recipes get their missing holds?
- Should the plan checker grow physical checks (a container holds one thing at a time until it is emptied; every
  item taken out is returned; one action per instruction)?

Planning and online:

1. Should Phase F run at all for a draft, given what it buys? If yes, once at the end, on which objective?
2. Is "ready up to 60 s after the serve time" on target everywhere, or only in the first retry loop?
3. Should a hot oven waiting count in the objective (weight?), or stay a tie-breaker after lateness?
4. Freshness: from the last heat step to the serve, or per hand-over as now?
5. One margin per dish instead of slack per step: what should the simulated lateness target be (the 2-cook runs
   are within ±5 min today)?
6. Below the re-plan threshold, should the online layer shift the rest of the lane, or re-plan cheaply (search
   off)?
7. Is Phase D still wanted now that batches are real tasks and the dispatcher orders them sheet by sheet?
8. With one cook the draft needs `START_EARLIER` and the simulated runs are still late (16 min with seed 2; seed 1 hangs, finding 1). Is a 1-cook
   session for this menu a supported case or a "needs a helper" case?
9. Should a simulated run that hits the time limit fail loudly (today it ends silently at 8 h)?

## How this was measured

- `yarn install --frozen-lockfile`, `cd packages/scheduler && npm test` (118 pass, 25 s).
- A copy of `src` with counters in `plan()`, `dispatch()`, `computeWindows()` and the search, and switches to turn
  each retry loop, Phase D and Phase F off. No logic changed.
- Sessions: buns + negroni with 1–4 cooks, with and without mise en place; buns; negroni; tomato soup + sandwich;
  layer cake; cheese cake + tiramisu; bday cake; three dishes with 3 cooks.
- Simulations: seeds 1–6 (2 cooks), 1–2 (1, 3, 4 cooks), seed 1 for the other menus; noise 0.25, late starts 0.1.
- Diagrams checked with `docs/tools/check-mermaid.cjs` (mermaid 11.4.1).
