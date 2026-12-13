# Handoff: per-batch production line and oven timing

Start here if you are the session that picks up this work. It is written for an **orchestrator** session: you own
the outcome, you may start sub sessions for independent parts (see "Orchestration"), and you merge their work.

## The problem the user saw

In the kitchen simulation, the sprinkle steps run after the oven is already hot, so the oven waits for the first
sheet. The user wants the first sheet ready for the oven when the oven is ready.

Reproduce with `node packages/scheduler/scripts/oven-timeline.mjs --sim` (from the repo root; the default is the
kitchen view's default session: buns + Rum Negroni, 2 cooks, mise en place, seed 1, serve 18:00 UTC):

| | Oven hot | Sheets 1–2 sprinkled | First sheet in | Oven waits |
|---|---|---|---|---|
| Draft plan | 17:20:14 | 17:24:19 | 17:24:59 | 285 s |
| Simulated run | 17:20:01 | 17:26:51 | 17:27:31 | 450 s |

## What causes it (verified)

The buns chain is split-dough → roll-buns (64 buns, 15 s/bun) → place-on-sheet → brush → sprinkle (5 s/bun each)
→ bake. The graph splits place/brush/sprinkle into 4 sheet batches (`#b1`–`#b4`, sheet capacity 16) and the bake
into 2 oven rounds of 2 sheets. Rolling is **not** split: no capacity-bearing tool forces it.

1. **A batch waits for the whole producer.** Streaming edges (`packages/scheduler/src/graph/build.js` ~line 283:
   `lag: producer.perUnit + HANDOFF_SECONDS`, `ffLag: consumer.perUnit`) say the consumer may start once the
   producer has started, and may finish only `ffLag` after the producer has finished. That applies to all 64 buns,
   not to the batch's 16. In the dispatcher (`src/planner/dispatch.js` ~lines 596–604) the consumer's active end
   is pushed to `producer.activeEnd + ffLag`, and the participant is booked for the whole span. Example from the
   draft: Ada free at 17:02:19, placing 16 buns takes 80 s, rolling ends 17:15:49 → "place on sheet 1" is booked
   17:02:19–17:15:54 (13 min 35 s for 80 s of work). Nothing for sheet 1 can finish before the last bun is rolled.
   The simulator applies the same rule (`src/sim/index.js` ~lines 78–100, `streams` / `streamHold`).
2. **Stage by stage instead of sheet by sheet.** `computeWindows` (`src/planner/windows.js`) is resource-free, so
   both oven rounds get the same latest start (bake-in#b1 and #b2 both LS 17:30:56), and so do all four batches of
   each stage (place 17:23, brush 17:25, sprinkle 17:27). The dispatcher orders ready work by latest start
   (`priorityKey` ~line 289), so cooks place all four sheets, then brush all four, then sprinkle. Sheets 3–4 are
   prepared before sheets 1–2 are sprinkled although they go in 16 minutes later.
3. **The preheat starts as soon as it may.** Its release is `LS − hold` (hold 1200 s for the oven), tuned by the
   just-in-time `notBefore` retry in `src/planner/index.js` (~lines 220–270), and the forward dispatcher starts it
   when released and someone is free. It is not timed from the planned first bake. Once started it cannot move, so
   delays after it (rolling ran ~2 min long, placing sheet 1 started 5 min late in the simulated run) widen the gap.

Related: **Phase D** (`src/planner/pipeline.js`) detects the chain and chose a *cell with one person* for all 64
units (one burst 1–64, buffer not binding). Its hints are only preferences, kept when the objective improves; when
a divisible task is chunked across people (`dispatch.js` ~lines 865–920) the chunks are merged into one runtime,
so downstream steps still wait for the whole task. One person never gets sequential chunks of the same task.

The backward pass still runs from the serve time (LF of a dish sink = serve target − `targetLead`), but placement
is a forward, greedy list schedule from a derived start time, plus retries (start earlier, `targetLead`,
`notBefore`) until dishes land on time.

### Experiments already tried (scratch patches, all reverted)

- Priority offset only (sheets 3–4 and round 2 pushed back by one bake, 930 s): draft becomes sheet-first for round
  1, but sheets 1–2 are ready only ~40 s sooner because of cause 1.
- Per-batch stream lags (batch k of n: `lag += D·(k−1)/n`, `ffLag −= D·(n−k)/n`, D = producer active time):
  place-on-sheet#b1 becomes 80 s long. The planner accepted negative `ffLag`; the simulator still waited for the
  whole producer.
- Both together: sheets 1–2 sprinkled 17:20:45, in 17:21:25, oven waits 3 min (within the preheat's 5-min late
  tolerance).
- An extra FS edge "round 1 out → round 2 in" (needs `graph.order = topologicalOrder(graph)` afterwards, else NaN
  windows): sheet-first order, but the whole buns dish then finished ~20 min early because round 2 has no release
  and rushes. Needs release handling if pursued.

## What the user wants (their words, condensed)

- Batching should make the line efficient: split work into per-sheet batches that **unlock the next steps**. Rolling
  should be split per sheet so that sheet 1 can move on after 16 buns.
- The scheduler stays **recipe-agnostic**. The recipe has one task per step and must not multiply tasks per step,
  even when it defines a batch size. Ideally the sheet size and the bun ball size define the batch size (today the
  recipe states `capacity 16 bun` on the baking sheet; deriving it is a possible later step, not required now).
- **Sheet 1 first**, since it occupies the oven; the remaining sheets can be prepared together if that fits in
  sheet 1's bake time. The user expects this to improve efficiency and reduce total time, at least with some
  switching-cost settings. Note the measured caveat: with a 2-sheet oven and a 15-min bake the end time is set by
  the oven, so sheet-first mostly starts the oven earlier (≈4 min) without moving the end; a bigger oven gains
  more. It also spreads the finishing times, which the buns' 10-min freshness counts against. So let the objective
  compare filling by rounds against filling each free slot, rather than hard-coding the order.
- **Preheat**: place it so the oven is hot when the first thing that can go in is ready. If something is delayed
  and the oven stays hot longer, that is fine. If every cook would be busy with a task longer than the heating time
  at the moment the preheat should start, start the preheat **before** that task, even if the oven then stays hot
  longer than necessary.

## Proposed changes (agreed direction; refine as you go)

1. **Per-batch unlocking.** A consumer batch covering units `[a, b]` may start once the producer has made unit `a`
   (plus hand-off) and finish once it has made unit `b` (plus the consumer's per-unit time), not the producer's
   last unit. Apply in the backward pass (`windows.js`), the dispatcher (`dispatch.js` stream rules and readiness),
   and the simulator (`sim/index.js`). Unit ranges are available (`batchRanges` in `build.js`; `detectChains`
   computes `ranges`).
2. **Batch boundaries upstream.** Split per-unit producers (rolling) into per-batch parts that are real tasks with
   their own items, so one person can roll sheet 1, finish it, and return to roll sheet 2 (switching cost counted),
   or two people can split it. Generated by the scheduler from the downstream carrier capacity; the recipe keeps
   one task per step. Check spec §3.1, §3.3, §5.2, §5.4 and update them.
3. **Bake per sheet, oven slots as capacity.** Plan bake-in/out per carrier batch (sheet) with the oven's `slots`
   limiting concurrency, so the oven can take each sheet as a slot frees. Prefer the earliest batch through every
   stage (priority by batch order when stages tie, or windows that account for serialised oven use). Let the
   objective compare this with filling by rounds.
4. **Preheat timing.** After placement, move the preheat so the oven is hot when the first sheet is planned to go
   in; if every cook is busy with a longer task at that moment, start it before that task. Online, a replan moves a
   preheat that has not started yet when prep slips; once started, the oven just stays hot.
5. **Checks.** Simulator tests: the oven waits no longer than its late tolerance (300 s) and sheet 1 goes in first,
   in the default session and the 3-cook session; before/after numbers for the sample sessions (on time, total
   time, oven wait). Keep every existing test green.

Order matters: 1 → 2 → 3 build on each other (the planned times change); 4 depends on the new times; 5 runs
throughout. Update `SCHEDULING.spec.md` (§3.1, §3.3, §5.2–§5.5, the §14 open question on dishes ready too early), the scheduler
README, and the diagrams that show the buns line (`docs/scheduling-diagrams.md`: D10 batches and carriers, D18
Phase D, D23 the oven, D34–D36 the buns graph, pipeline and timeline).

## Orchestration

- Do the core changes (1–4) yourself, in order, on one branch: they touch the same files and depend on each other.
- Start sub sessions (`create_session`, from your branch, each on its own branch) only for independent work, for
  example: a simulation sweep comparing before/after across the sample sessions and seeds; the spec, README and
  diagram updates once the code has settled; the kitchen view if it needs changes for per-sheet bakes. Give each a
  self-contained brief, check on it, and merge its branch into yours yourself (review the diff, run the tests).
- When done, merge into `spec/scheduling-algorithm` (fast-forward or merge commit, no rebase of shared history) and
  push. Archive finished sub sessions. Branch deletion through the git proxy has failed with 403 before; if it does,
  tell the user which branches to delete on GitHub.

## Working conventions (user preferences)

- Branch: start from `spec/scheduling-algorithm` (pushed; contains everything to date). Do **not** open a pull
  request unless the user asks.
- Skip long tests. Fine to run: `cd packages/scheduler && npm test` (~3 s, 113 tests), the server jest suite
  (`packages/server`, 19 tests) and the client jest suite (`packages/client`, 9 tests). Skip the client production
  build.
- Commit messages end with the attribution lines the session gives you; commit and push as you go.
- The user reads on a phone: keep reports short, lead with the outcome, use small tables for numbers.

## Useful places

- Scheduler: `packages/scheduler/src/graph/` (build, mise), `src/planner/` (windows, dispatch, pipeline, search,
  repair, index), `src/online/` (replan, events, state), `src/sim/` (simulator), `src/viz/` (kitchen view logic).
- Tests: `packages/scheduler/test/` (`pipeline.test.js`, `sim.test.js`, `on-time.test.js`, `mise.test.js` are the
  closest to this work).
- Repro: `packages/scheduler/scripts/oven-timeline.mjs` (options `--recipes`, `--cooks`, `--no-mise`, `--seed`,
  `--sim`).
- Kitchen simulation page: build with `node packages/client/scripts/build-kitchen.mjs` → `packages/client/kitchen/
  dist/kitchen.html`; published at https://claude.ai/artifact/Fy9CH3auQPfG6W6XLU9tT2 (read it with the Artifact
  tool before republishing to that URL).
- Diagrams page: https://claude.ai/artifact/1Y2qxwSn5ThVa1XW3czxss, generated from `docs/scheduling-diagrams.md`.
  Read the artifact to get its HTML, run `python3 docs/tools/sync-diagrams.py <page.html>`, validate with
  `NODE_PATH=$(npm root -g) node docs/tools/check-mermaid.cjs docs/scheduling-diagrams.md <mermaid.min.js>` (mermaid 11.4.1), republish.
