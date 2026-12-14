# Simulation issue hunt

Plans and simulated runs of `packages/scheduler`, read step by step as a cook and checked mechanically.
The hunt changed no scheduler code or recipe (branch `claude/sim-issue-hunt`, from `claude/five-course-recipes`,
`21b6db1`). The fixes are on `claude/sim-issue-fixes` and `claude/sim-issue-fixes-2`: see the two status sections first; the rest of this file
is the hunt as it was written.

- Audit script: [`packages/scheduler/scripts/plan-audit.mjs`](../packages/scheduler/scripts/plan-audit.mjs)
  (checks in `plan-audit-checks.mjs`, sweep in `plan-audit-sweep.mjs`).
- Tests: `packages/scheduler/test/audit.test.js` (one `todo` per open check and session: 68 at the hunt, 52 now).
- Sessions × all checks: [`sim-findings-sessions.tsv`](sim-findings-sessions.tsv).

## Status after the second fix session

Branch `claude/sim-issue-fixes-2` (from `claude/sim-issue-fixes`). Full sweep (291 drafts, 618 runs) at `9154688`.
The work goes on in `claude/sim-issue-fixes-3` (decisions B second half, C2, D, N13–N18).

| Headline | Hunt start | After session 1 | Now |
|---|---|---|---|
| Runs over 5 min late | 83 | 148 | 28 (default noise: 110 → 6 of 564; the other 22 are the high-noise runs) |
| Runs with `INVARIANT` or `DEADLOCK` | 353 | 42 | 18 (8 before the container commits; see below) |
| Runs that never finish | 12 | 4 | 0 |
| Runs with a wrong tool instance | 330 | 23 | 1 |
| Drafts: full container washed or reused | 174 | 75 | 44 |
| Drafts: nothing to hold a measured or cooked amount | 170 | 182 | 0 |
| Drafts: hot dish older than its hold | 175 | 177 | 181 |

Tests: 315 pass, 0 fail, 49 todo (was 291 pass, 52 todo). The server suite passes (19 of 19); one of its tests
waits 10 s for a plan that takes about 5 s and can time out on a loaded machine.

**Worse, open:** the 18 runs with `INVARIANT` are all two items overlapping in one cook's lane where one is a timer
item (a check, a "time is up" note, a timed follow-up). 6 of them are new and come from the cheese cake: its glogg now
boils in a saucepan with a timer, and the last check falls on the timer's end. Timer handling is decision C2.

**The lateness (N17).** Bisect over session 1's commits, 36 sessions × 6 seeds, runs over 5 min late:

| Commit | Late of 216 | Median of the worst dish (s) |
|---|---|---|
| `cc0c0d1` before | 29 | −162 |
| `b438224` N1 tool replay | 55 | −88 |
| `aff2daa`, `6179772`, `2328932`, `43d4ac8`, `1e119be`, `9449612`, `c6bc522` | 54 each | −77 to −57 |
| `8c93a37`, `9bbd108`, `6b02de5`, `fd6b3be`, `53b2779` | 51, 49, 49, 51, 54 | −47 to −101 |
| now | 0 | −392 |

- The whole jump is N1. Before it every re-plan forgot which tools were dirty or occupied, so runs skipped the
  washing-up. N1 is correct; the earlier numbers were too good. Waiting for a tool, a place or the oven door, take-outs
  at the timer's end and `settle` cost nothing measurable.
- With honest tools, noise alone made 0 of 216 runs late; the simulated late starts made 42 late. Three causes, fixed:
  a re-plan threw away the draft's search result (it now starts from the previous plan's search state); simulated
  cooks waited for the planned minute although free (a free cook now goes on; the plan marks the steps it held back
  on purpose with `notBefore`); the search's cooling followed the wall clock (plans were not deterministic per seed).
- Worse, and open: with cooks going on, a dish is ready more than 1 min past its hold in 23 of 216 runs (was 12), at
  most 3.5 min over. Release times allow the hold plus the slack buffer. Belongs to decision B.

**Also fixed in step 1:** two cooks at the one sink in the simulator; a `settle` cycle on a shared pot; a step waiting
for a "check the pot" or for the "time is up" note of its own timer (three hangs); washing-up that named no tool (a
tool washed while in use); two cooks taking from one sieve; overdue timer notes stacked on each other; a timer that
had ended reported as lacking an appointment. The simulated oven-wait limit is back at 300 s for 2 and 3 cooks (now
110 s and 25 s; the 340 s came from the late starts that never healed).

| Item | Status | What |
|---|---|---|
| 1 Lateness | done | above |
| 2 Decision E, single units (N6) | done | `counted="single"` on the ingredient; trip says how many; no put-back. `PUT_BACK_USED` 83 → 0 by construction (check is exact now) |
| 2 Decision E, by-products | done | each output names its container (`in=`): wrong bowl in the birthday cake 12 of 12 runs → 0. `leftover="discard"` or a place on an output nobody uses (user's choice A): not served; a stored one joins the put-back step of its place |
| 3 Decision A rest (N2, N7) | mostly done | `food` flag in the inventory, glogg in a saucepan: `NO_CONTAINER` 170 → 0 drafts. An input's container is emptied only when the result already has one: washed or reused 79 → 44 drafts. `CONTAINER_SHORT` names the container measuring waited for. Left: the 44 (most are one bowl washed seconds before the step that empties it ends, and eggs separated over the cup of sugar); a container check in `checkPlan` (tried: it cannot tell a refilled container from a full one without the dispatcher's bindings) |
| 4 Decision D (N11, N9) | not started | only: a timed follow-up now waits for a free work place |
| 5 Decision B (N3) | partly | every hold that is not kept is reported (`HOLD`). Holds from the last heat step to the serve: tried, taken back (12 tests failed; clashes with the fresh-servings choice, one cook late with buns) |
| 6 Decision C2 (N5) | not started | |
| 7 N13–N16, N18, review items | not started | |

Not investigated: the 1 wrong-instance run, the 22 late high-noise runs.

## Status after the first fix session

Branch `claude/sim-issue-fixes` (from this branch, `spec/scheduling-algorithm` merged in). Same sweep as below,
run again on the fixed code. "Before" is this branch's starting point after the first merge (one cook per work
place), which moved a few numbers of the hunt.

Outcome: simulated runs now keep the plan's rules and finish; a re-plan knows where the food is; a container stays
occupied until it is emptied. Of the user's decisions (A–E), A (containers) and C1 (attended pan work) are in;
freshness (B), reserving a cook for a timer's end (C2), one mechanism for all places (D) and single units and
by-products (E) are not started.

| Headline | Before | After |
|---|---|---|
| Runs with `INVARIANT` or `DEADLOCK` | 353 of 618 | 42 of 618 |
| Runs that never finish | 12 | 4 |
| Runs with a wrong tool instance (N1) | 330 | 23 |
| Runs with a step out of order | 139 | 4 |
| Runs with one tool in two steps | 196 | 9 |
| Runs with a false alarm | 394 | 29 |
| Runs over 5 min late | 83 | 148 |
| Drafts with `INVARIANT`, `DEADLOCK` | 20 of 291 | 1 |
| Drafts: full container washed or reused (N2) | 174 | 75 |
| Drafts: hot dish older than its hold (N3) | 175 | 177 |

**Worse, not better: lateness.** Runs more than 5 min late went from 83 to 148 (default noise 52 → 110 of 564;
median of the worst dish −170 s → −72 s). On the 65 sessions swept before decisions A and C1 it was already 35 → 52,
so it comes mostly from steps N1–N13, not from the container rule. Likely causes, not separated: the simulated
cooks now wait for a tool, a work place and the oven door and start a take-out when its timer ends (before, they
did not), and small delays now move the following steps without a re-plan. This is open and needs its own look
before the branch is merged.

Also not at zero: 4 runs still stop at the time limit (12 before; the simulator now throws on them), 42 runs still
show `INVARIANT` at some point, and 23 runs name a wrong container, all in the birthday cake alone.

Per finding (plans with the check, drafts / simulated runs):

| # | Status | Commit | Before → after |
|---|---|---|---|
| N1 | fixed, but for the birthday cake (23 runs, not investigated) | `b438224` | wrong instance: runs 330 → 23; `TOOL_DOUBLE` runs 196 → 9 |
| N2 | mostly fixed (decision A) | `fd6b3be` | `CONTAINER` drafts 240 → 189 |
| N3 | open (decision B, not started) | | `AGE_AT_SERVE` 175 → 177, `HOLD_EXCEEDED` 82 → 87 |
| N4 | mostly fixed (4 hangs, 42 broken runs left) | `aff2daa`, `9449612`, `9bbd108` | broken runs 353 → 42; hangs 12 → 4; `ORDER` 139 → 4; `LANE_OVERLAP` runs 75 → 10 |
| N5 | partly (C1 done, C2 open) | `aff2daa`, `9449612`, `8c93a37`, `53b2779` | draft `INVARIANT` 20 → 1; "take care of it" drafts 210 → 0; late timers 84 → 69 (C2, open) |
| N6 | open (decision E, not started) | | `PUT_BACK_USED` 95 → 83 |
| N7 | open (part of A, not started) | | `NO_CONTAINER` 170 → 182 |
| N8 | fixed | `2328932` | `BLOCKED_FREE` drafts 91 → 8 |
| N9 | open | `8c93a37` (counter only) | `TRIPS` 58 → 67, `TRIPS_REPEAT` 30 → 30, `PUT_BACK_LATE` 50 → 16, `COLD_OUT_LONG` 42 → 43 |
| N10 | fixed (scheduler); recipe part open | `1e119be` | `CHUNKS` drafts 36 → 0, runs 53 → 5 |
| N11 | open (decision D, not started) | | `OVEN` 100 → 102, `NO_SWITCH_OFF` 243 → 243 |
| N12 | fixed | `43d4ac8`, `6b02de5` | `DIAG_FALSE_ALARM` drafts 86 → 15; runs with a false alarm 394 → 29 |
| N13 | partly (catalogue done, recipes open) | `8c93a37` | `TEXT_ODD` 280 → 201, `TEXT_TITLE` 255 → 37, `TEXT_MULTI` 267 → 252, `TEXT_UNTIL` 230 → 230 |
| N14 | open | | `TOOL_COUNT` 128 → 128, `FETCH_MISMATCH` 101 → 92, `TOOL_NOT_LISTED` 207 → 223 |
| N15 | open | | `STATION_TEXT` 157 → 157, `HOB` 89 → 89, `DURATION` 173 → 173 |
| N16 | open | | `LONG_WAIT` 135 → 130, `DIAG_OTHER` 159 → 96 |
| N17 | worse (open) | | runs over 5 min late 83 → 148 |
| N18 | open | | `PING_PONG` 53 → 41, `IDLE_WAIT` 34 → 29 |

What was fixed, and the cause where the hunt had only inferred it:

- **N1** (cause confirmed). `dispatch()` restored the cook, the times and the oven slot of done and running steps, not
  their tools. The tool instances each frozen step listed, and the washing-up that happened, are now replayed in order
  through the same bind and release rules as a planned step.
- **N4.** Four causes. (1) A start under the re-plan threshold moved a step and its take-out only: the times of what
  is still planned now follow from the order after every event (`settle`: lane, tool, dependencies; review proposal
  S2). (2) A cook busy with other work was made holder of a timer because they had placed the task. (3) In a re-plan
  an overdue take-out lost its oven slot and its appointment, and a cook at a started "…@done" step counted as free.
  (4) A timed follow-up that missed its booked time (it waited for a tool) was placed on top of its holder's other
  work. (5) After a re-plan the timer of a done step could point at a follow-up item that no longer existed; it
  looked unattended and the finished step was started again. The simulator now throws at the time limit, starts a take-out when its timer has ended, and keeps one cook
  per tool and per work place.
- **N8** (cause found; not what was guessed). The scale was not bound to a bowl. A step that had once waited for a
  tool kept that reason while it later waited for its cook, who stood by the microwave for a short timer. A wait is
  now named after what holds the step back when it is given out, and it ends there.
- **N10** (cause found). Every part of a divided step chose its tools anew, so the second part found the container
  re-bound and the one brush taken and got no tools. Parts now share the container; a step is divided among no more
  cooks than there are tool sets.
- **N12.** `CRITICAL_PATH` was "some step's earliest start is after its latest start", with latest starts that carry
  the slack. It now means a dish cannot be ready by its serve window with nobody waiting. A dish whose steps are all
  done is served when they were over, not "now" (the "88 min late" in later re-plans). `SPREAD` from half a minute
  over the hold.
- **N13** (catalogue). Articles and plurals in generated text, the take-out named after what comes out, titles that
  say what a step is about, a check and a timer end that say what to do, nothing gathered from the counter.

- **N2 (decision A).** The scheduler follows the food. A step that takes from a container it does not name no
  longer frees it: while other steps still take from it, it stays; a measured amount is poured in, and a step that
  names its own container moves the food there (the old one is empty when that step ends); otherwise the result
  stays in the container and the step lists it. The default kitchen has 12 cups. Not done of the three cup
  measures: "measuring waits when no container is free" has no rule of its own (a step already waits for a tool; no
  deadlock was seen with 12 cups in the sessions tried).
- **N5 (decision C1).** Browning and sautéing are hands-on for their whole duration, with no timer.
- **N12.** No `START_EARLIER` note on a plan that is on time (decision b).

Not done, and why:

- **Decision B (N3 freshness), C2 (a cook reserved for the end of every timer), D (one mechanism for fridge,
  cupboards and oven door, with "let the other go first"), E (single-unit ingredients, by-products):** not
  started. Each is a change to the graph builder or the dispatcher of the size of N1 or N4.
- **N7:** the "holds food" flag for containers (flour weighed "into the spatula") is not done.
- **N13 (recipes):** steps that only plan or count (they exist to make a unit stream), warm plates nobody warms,
  "until …" on fixed times, a second action inside one text.
- **N9, N14, N15, N16, N18:** not started. N15 needs a station per recipe step (the microwave, "over low heat" at the
  counter) and durations in the recipes; N9 and N14 are changes to `mise.js`.
- Known rough edges: the simulated 2-cook oven wait is 340 s in the seed-1 run (test limit widened from 300 to
  360 s, cause not investigated); `checkPlan` has no container invariant (a first version also fired where a step
  pours into a bowl of its own); a put-back that spans 16 min of actual time in one run (the "76-minute fridge
  trip" of the hunt) is still not investigated.

Tests: `packages/scheduler` 343 tests: 291 pass, 0 fail, 52 todo (was 322: 248 pass, 5 fail after the first merge, 69 todo); packages/server 19 of 19. Checks that turned from `todo` into tests are in `test/audit.test.js`; new
files `replan-tools`, `settle`, `diagnostics`. The audit and the five-course test now use a wall-clock budget that
never ends the search: under load the old 60 s budget changed the five-course drafts.

Caveat on the numbers: the "before" sweep ran with the 60 s budget while other work used the machine, so a few
five-course drafts in it may differ from a quiet run.

## Outcome

The drafts are on time and most simulated runs end on time, but the plans are not ones a cook could follow.
The largest problems are about where things are, not about minutes.

| What was run | |
|---|---|
| Planned sessions | 282 (15 recipes alone, 3 pairs, the five-course menu, the menu less one course) |
| Simulated runs | 618 (564 default noise, 54 with noise 0.4 and late starts 0.25) |
| Runs that never finish | 7 |
| Runs with `INVARIANT` or `DEADLOCK` at some point | 362 of 618 |
| Runs where a step names another tool than the one the food is in | 323 of 618 |
| Drafts where a container is washed or reused with food in it | 173 of 291 |
| Drafts with a hot dish older than its hold at the serve | 175 of 291 |

(291 audit runs: 9 drafts were planned a second time for the high-noise sweep.)

Top five:

1. **A re-plan forgets which bowl, sheet or cup holds what.** After the first re-plan the steps list other instances:
   sheet 2 goes in "on `baking-sheet#1`", all 64 buns go to one rack, butter is weighed into the cup of sugar.
2. **A container is freed as soon as one step that does not name it has used its contents.** The plate under the
   sandwich, the bowl with the last quarter of the vinaigrette, the cup of pancetta and the tray of browned chicken
   are washed or reused while full.
3. **"On time" means the last touch is near the serve, not the cooking.** Five courses, 2 cooks: scallops seared at
   18:14, garnished at 18:43, served at 18:45, 3 min hold, no diagnostic.
4. **Simulated runs break the plan's own rules in 59 % of runs and 7 never finish**, also with 2 and 4 cooks.
5. **A timer ends and nobody is planned to come in time.** The third pan of chicken (critical, 60 s) waits 3.6 min,
   the braise 7.6 min; nothing is reported.

## Ranked findings

Sev: High = wrong food or a stuck session; Med = a cook has to improvise; Low = reads wrong.
Kind: S scheduler, C catalogue (operations, inventory, text templates), R recipe.
"Drafts" are out of 291 (150 with mise en place), "runs" out of 618.

| # | Sev | Check id | Finding | How often | Kind | New? |
|---|---|---|---|---|---|---|
| N1 | High | `CONTAINER` (sim), `TOOL_DOUBLE` | Re-plans lose the tool instances | 323 runs; scale or bowl double-booked in 205 | S | New |
| N2 | High | `CONTAINER` (draft) | Full containers washed or reused | 173 drafts | S, R | L1 extended |
| N3 | High | `AGE_AT_SERVE`, `HOLD_EXCEEDED`, `READY_EARLY` | Food cooked long before the serve; hold exceeded silently | 175 / 85 / 36 drafts | S | Known (7, menu 4); new cases |
| N4 | High | `SIM_DIAG`, `ORDER`, `SIM_STUCK`, `SIM_INVERSION`, `LANE_OVERLAP` | Runs break invariants, run out of order, hang | 362 / 137 / 7 runs | S | Known (1, 2); new numbers and kinds |
| N5 | High | `TIMER`, `DIAG_BROKEN` | Timer ends, nobody in time; appointment on a busy cook | hob timers: 19 drafts, 169 runs; `INVARIANT` in 16 drafts | S | New (late); menu 1 (overlap) |
| N6 | Med | `PUT_BACK_USED`, `TEXT_ODD` | "Put back" what is used up | 95 of 150 mise drafts | S, C | New |
| N7 | Med | `NO_CONTAINER` | Measured or cooked amounts with no container, or a wrong one | 158 drafts | S, R | L5, menu 7; still there |
| N8 | Med | `BLOCKED_FREE` | A cook waits for a tool that is free | 99 drafts | S | New |
| N9 | Med | `TRIPS`, `TRIPS_REPEAT`, `PUT_BACK_LATE`, `COLD_OUT_LONG` | Fridge trips repeat; cold food out too long | 63 / 21 / 51 / 42 of 150 | S | L7 relative; new |
| N10 | Med | `CHUNKS` | A step shared by two cooks: one tool, wrong order | 34 / 22 drafts | S | New |
| N11 | Med | `OVEN`, `NO_SWITCH_OFF` | Door opened mid-bake, two cooks at the door, oven hot and empty | 51 / 37 / 45 drafts | S, R | L2, 12 partly; new |
| N12 | Med | `DIAG_FALSE_ALARM`, `SIM_DIAG` | Diagnostics contradict the plan | 59 drafts, 401 runs | S | Known (9), menu 5; new numbers |
| N13 | Med | `TEXT_MULTI`, `TEXT_ODD`, `TEXT_UNTIL`, `TEXT_TITLE` | Instruction text | 267 drafts | C, R | L10, L11 partly |
| N14 | Low | `TOOL_COUNT`, `FETCH_MISMATCH`, `TOOL_NOT_LISTED`, `NO_PUT_AWAY` | Tool counts; fetched and not used; never put away | 128 / 98 / 207 / 150 drafts | S, R | L4, L6 known |
| N15 | Low | `STATION_TEXT`, `HOB`, `DURATION` | Place or length does not fit the text | 157 / 89 / 147 drafts | R, C | New |
| N16 | Med | `LONG_WAIT`, `DIAG_OTHER` | Prepared long ahead; bowls run out | 136 drafts; cook blocked in 140 | S, R | L3 known; new consequence |
| N17 | Info | `SIM_LATE` | Lateness per seed | 83 runs over 5 min | S | Known |
| N18 | Low | `PING_PONG`, `IDLE_WAIT` | Walking back and forth; idle while hot food waits | 63 / 29 drafts | S | L8 known |

Numbers in the "New?" column refer to `docs/scheduler-review.md` (L1–L11, 1–20) and to "Scheduler problems" in
`docs/five-course-menu.md` (menu 1–9).

## Details

Commands run from `packages/scheduler`. `--print` adds the full listing; `--only <ids>` filters.

### N1. A re-plan forgets the tool instances

`node scripts/plan-audit.mjs --recipes buns,negroni --sim --print --only CONTAINER,TOOL_DOUBLE`

Buns + negroni, 2 cooks, simulated seed 1 (9 re-plans). Final plan:

| Time | Step | Lists |
|---|---|---|
| 17:25:28 | sheet 1 into the oven | `baking-sheet#1` |
| 17:25:43 | sheet 2 into the oven | `baking-sheet#1` |
| 17:40:53 | sheet 1 out | `baking-sheet#2` |
| 17:57:08, 17:57:43 | sheets 3 and 4 out | `baking-sheet#1`, `baking-sheet#1` |
| 17:43:38, 17:58:53 | racks "1 of 2", "2 of 2" | `cooling-rack#1` both: 64 buns on a rack for 32 |
| 16:37:38 | weigh butter "into a cup" | `cup#1`, which holds the sugar and cardamom until 16:40 |
| 17:30:23 | weigh vermouth "into the cup with the rum and Campari" | `cup#1`; the rum is in `cup#2` |

- The draft of the same session has none of this. It appears after the first re-plan.
- Five-course menu: 54 of 54 runs. Examples: the chopped chocolate is in `bowl#2`, the melt step takes `bowl#1`;
  wine in `bowl#3`, stock "into the bowl with the wine" in `bowl#1`.
- Consequences seen: one tool in two steps at once, mostly the kitchen scale (205 runs); 3 sheets in an oven with 2
  shelves (25 runs); `DEADLOCK` "no free jug" in layer cake (7 of 12 two-cook runs).
- Where (by reading): `dispatch.js:146-200` restores the cook, the times and the appliance slot of done and running
  steps, not their tools. `tools.acquire` is only called from `place()` (`dispatch.js:768-801`), so every re-plan
  starts with all tools clean and free. `replan.js:242` drops the tools of done items before the invariant check, so
  `checkPlan` cannot see it.
- Fix: carry instance bindings of done and running steps into the dispatch (who holds what, what is dirty), and keep
  the instance of a step whose predecessor is done.

### N2. Full containers are washed or reused

`node scripts/plan-audit.mjs --recipes tomato-soup,sandwich --only CONTAINER`
`node scripts/plan-audit.mjs --menu five --cooks 3 --only CONTAINER`

| Session (draft, seed 1) | What happens |
|---|---|
| soup + sandwich, 2 cooks | Sandwich base on `plate#2` at 17:23; plate washed 17:27; sandwich served 18:10 |
| five courses, 3 cooks | `bowl#1` holds the vinaigrette; three quarters used 16:56; bowl washed 16:57, choux paste in it 17:00; "the rest of the vinaigrette" is spooned at 18:01 |
| five courses, 3 cooks | Crisp pancetta lifted into `cup#1` 17:06; cup washed 17:59; butter weighed into it 18:10; pancetta needed 19:04 |
| five courses, 3 cooks | Browned chicken on `tray#1`; tray washed 17:56; chicken "with the juices from the tray" needed 17:59 |
| five courses, 3 cooks | Chicken lifted onto `tray#3` 18:40; the skinning step lists `tray#1` |
| five courses, 3 cooks | Butter and flour weighed into `cup#1`, mashed with a fork (no container named); cup washed 18:25; paste used 18:42 |
| five courses, 3 cooks | Egg whites separated "over a cup": `cup#2`, which holds the 150 g sugar |

- L1 (the dish's last container) is fixed: the rocks glass, the soup bowl and the racks are kept in drafts.
  This is the same rule one step earlier.
- Where: `dispatch.js:776-805` and `finish()` (`866-889`). A reserved tool stays with a result until "a consumer
  takes it"; a consumer that does not list the tool frees it. A result with two consumers (the vinaigrette) is freed by
  the first.
- Recipe side: `docs/five-course-menu.md` decisions 5 and 6 work around it by naming the plate or casserole on every
  step. The sandwich, the pancetta cup and the beurre manié do not.
- Fix: a container is occupied from the step that fills it until a step empties it (names another container, or
  returns it) or the serve; with several consumers, until the last.

### N3. Cooked long before the serve

`node scripts/plan-audit.mjs --menu five --cooks 2 --only AGE_AT_SERVE,HOLD_EXCEEDED,READY_EARLY`

| Session (draft) | Last heat | Served | Age | Hold |
|---|---|---|---|---|
| five courses, 2 cooks: scallops | 18:16:32 (pan 1) | 18:45 | 28 min | 3 min |
| five courses, 3 cooks: scallops | 18:33:45 | 18:45 | 11 min | 3 min |
| five courses, 3 cooks: fondants | 19:23:20 | 19:35 | 12 min | 3 min |
| buns + negroni, 2 cooks: sheets 1–2 | 17:40:00 | 18:00 | 20 min | 10 min |
| five courses, 2 cooks, no mise: gougères | done 17:33:51 | 18:00 | 26 min | 10 min |

- 2 cooks, five courses: seared 18:14–18:19, plated 18:24, sauced 18:28, chives at 18:42:57. Only the garnish is
  near the serve. `late 0, behind 0`, no diagnostic.
- Per-edge holds exceeded with no diagnostic: 85 drafts. Example: first pan of scallops waits 4.6 min for its plates
  (hold 3).
- In simulated runs the scallops are finished 15–26 min early in 10 of 54 runs.
- Known as finding 7 (freshness restarts at every hand-over) and menu problem 4. The 2-cook case is new.
- Fix: measure from the last heat step to the serve; report every exceeded hold.

### N4. Simulated runs break rules or hang

`node scripts/plan-audit.mjs --recipes buns --sim-seeds 4 --only SIM_STUCK,SIM_INVERSION,SIM_DIAG`

| | Runs |
|---|---|
| `INVARIANT` at some point | 362 of 618 (five-course menu: 54 of 54) |
| A step starts before what it needs has ended | 137 |
| Lane items overlap in actual times | 77 |
| Never finishes | 7 |
| `DEADLOCK`, `INCOMPLETE` | 7 (layer cake, 2 cooks) |

Runs that never finish:

| Session | Seed | Stops at |
|---|---|---|
| buns + negroni, 1 cook | 1 | rack 2 at 18:04:18 ahead of "sheet 4 out" at 18:04:43 |
| buns, 2 cooks | 4 | split dough 17:00:03 ahead of "dough is done" 17:00:13 |
| buns, 2 cooks, no mise | 1 | rack 2 ahead of "sheet 4 out" |
| gougères, 1 cook | 3 | plates ahead of "sheet 2 out" |
| buns + negroni, 4 cooks, high noise | 5 | 53 items open from 17:05 |
| menu without leeks, 2 cooks | 1 | 28 items open from 18:41 |
| menu without gougères, 4 cooks, no mise | 1 | 149 items open from 16:53 |

- The first four are finding 1 of the review (a shifted take-out lands behind the step that needs it). It is not a
  1-cook problem: buns alone with 2 cooks hangs.
- Out of order, new: leeks go into the water at 16:10 and the water boils at 16:22 (five courses, 3 cooks, seed 1);
  the chicken goes into the wine 15 min before the reduction ends (2 cooks, high noise, seed 1); a take-out starts
  10–60 s before its timer ends (1 cook).
- Most frequent `INVARIANT` messages: two items of one lane overlap (152 runs), one tool used twice (about 125).
  The second follows from N1.
- A fridge trip of 76 min: "take out of the fridge" runs 16:59:53–18:15:33 over six other steps (buns + negroni,
  1 cook, high noise, seed 1). Not investigated.

### N5. A timer ends and nobody comes in time

`node scripts/plan-audit.mjs --menu five --cooks 3 --only TIMER,LANE_OVERLAP,DIAG_BROKEN`

| Timer (five courses, 3 cooks, draft) | Ends | Allowed | Someone comes |
|---|---|---|---|
| third pan of chicken (critical) | 17:28:32 | 60 s | 17:32:05, as "soften onions" |
| braise (timed) | 18:33:15 | 5 min | 18:40:50 |
| melted chocolate cooling (timed) | 17:35:22 | 2 min | 17:43:25 |

- No diagnostic. 80 drafts have a late timer; in 61 of them it is only a cooling or chilling rest (chocolate, cake in
  its mould, ganache), where late is harmless. Hob timers are late in 19 drafts, all with coq au vin or the purée.
- Simulated: 200 runs, 169 with a hob or oven timer. Most often the chicken pans (47), the onions (29), the mushrooms
  (18), the wine reduction (16), the scallop reduction (13).
- Full menu, 21 drafts: chicken pan 3 late in 6, braise 4, onions 4, potatoes 5. Menu less coq au vin: only the
  chocolate. Menu less the fondants: none in 6 drafts.
- Coq au vin alone, 1 cook, has `INVARIANT` in the draft (two "done" appointments overlap).
- `INVARIANT` in drafts (menu problem 1): 7 of 18 full-menu drafts (2 cooks 5 of 6, 3 cooks 2 of 6, 4 cooks 0),
  4 of 36 with a course removed (without leeks, scallops twice, purée), 0 of 6 without coq au vin.
- Also: the follow-up of a timer is "Brown is done; take care of it." while the real instruction ("lift them back
  onto the tray") is inside the browning text (N13).

### N6. Put back what is used up

`node scripts/plan-audit.mjs --menu five --cooks 3 --only PUT_BACK_USED,TEXT_ODD`

- 16:17 "Put the leeks, unsalted butter, Dijon mustard and egg back in the fridge." The leeks are in the pot.
- 17:27 "Put the lemon back in the fruit bowl." It was halved at 17:24 and is squeezed at 17:32.
- 17:43 "Put the bone-in, skin-on chicken thighs … back in the fridge." All twelve are browned.
- Negroni: "Put the orange back" after peeling; "Put the large ice cube back in the freezer" after the drink is
  strained over it.
- "Put the onion, garlic and tomato back in the counter."
- Where: `mise.js:362-376` makes one put-back per trip for every name the trip took out. Nothing says whether an
  ingredient is a packet or used whole.
- The check lists ingredients used directly by a cutting, peeling, rinsing, filling or drying step. It cannot tell a
  whole item from a packet, so read it as a list to review. Suggested fix: a `whole` property on the ingredient, or a
  put-back only for measured ingredients.

### N7. No container, or the wrong one

`node scripts/plan-audit.mjs --menu five --cooks 3 --only NO_CONTAINER`

- "Weigh 150 g plain flour into the spatula for the flour paste" (gougères; menu problem 7 fixed two other steps).
- "Measure 2 dashes of orange bitters." 80 min before the drink, into nothing. "Count out 4 eggs." 51 min ahead.
- "Weigh 200 g cold water into the plate". "Boil glogg" in `cup#1` on the hob; the boiled glogg then has no container
  (the step returns the cup) and `cup#1` is weighed into again 2 min before the glogg is used.
- Where: `measuring.js:65-68` takes the consumer's first reserved tool that is in the inventory. A spatula qualifies.
- Fix: an inventory flag for "holds food"; a diagnostic when a result with a later consumer has no container.

### N8. A cook waits for a free tool

`node scripts/plan-audit.mjs --recipes buns,negroni --cooks 1 --seed 2 --print --only BLOCKED_FREE`

- One cook: milk weighed into the large bowl at 16:11, into the microwave 16:13:24, then "Waiting for a free
  kitchen-scale" 16:13:54–16:16:14. Nobody else exists. 99 drafts.
- Five courses, 2 cooks: "Waiting for a free knife" for 70 s while neither knife is in any step.
- Cause not confirmed. It looks as if the scale stays bound to the bowl that stood on it until that bowl's next step
  ends.

### N9. Fridge trips

`node scripts/plan-audit.mjs --menu five --cooks 3 --only TRIPS,TRIPS_REPEAT,PUT_BACK_LATE,COLD_OUT_LONG`

- Five courses, 3 cooks: 7 trips out and 7 back. Butter comes out four times.
- Butter out at 16:52 (back 17:43) and taken out again at 17:03.
- 17:43:00 put trip 3 back; 17:43:48 take milk out; 17:46:58 put trip 4 back; 17:47:52 put the milk back. Same cook.
- Chicken trip out 49.5 min, 30 allowed. Ice cream out 6.7 min in the draft, 9–11 min simulated, 5 allowed.
- Where: `mise.js:215-250` groups by time of use only; put-backs are one per trip.

### N10. A step shared by two cooks

`node scripts/plan-audit.mjs --recipes buns,negroni --cooks 4 --seed 3 --only CHUNKS`

- "Brush sheet 3" is split between Ada and Cal. There is one pastry brush; Cal's part lists no tools.
- Split dough: units 33–64 start before units 1–32.
- Gougères: "Plan on 32 heaped tablespoons…" (a step that only decides) is split between two cooks, second half first.

### N11. Oven

`node scripts/plan-audit.mjs --menu five --cooks 3 --only OVEN,NO_SWITCH_OFF`

- Gougères bake "for 28 minutes without opening the door". Sheet 2 goes in 76 s after sheet 1; sheet 1 comes out
  76 s before sheet 2 is done. 51 drafts. Recipe text against two sheets; the planner has no door.
- Two cooks at the oven in the same 30 s: sheet 3 in and sheet 2 out at 17:40:10 (buns + negroni, draft). 37 drafts.
- Oven empty 17:52–19:10 between gougères and fondants; a second "Set the oven to 200 °C" at 18:44. Nothing says
  switch it off or leave it on. No step switches the oven or a hob ring off in any plan.
- Sheet 2 goes in first: 9 drafts, 41 runs (known, finding 12).
- Shaped buns wait 9–18 min for the oven while the preheat is held back (known, finding 5 and 12).

### N12. Diagnostics that contradict the plan

| Diagnostic | Where |
|---|---|
| `START_EARLIER` on a draft with every dish on time | 59 drafts |
| `SPREAD`: "10 min apart, more than the 10 min hold" | 16 drafts |
| `CRITICAL_PATH`, `REPAIR_START` on an on-time draft | 12 drafts (coq au vin alone, every seed; menu 5) |
| `REPAIR_START` in a run that ends within 5 min | 401 runs; "Start 99 min earlier" in the final plan of an on-time run |
| `LATE` "planned 88 min after its serve window" in a run that ends early | 114 runs |
| No diagnostic: hold exceeded, timer unattended, container washed | N2, N3, N5 |

### N13. Instruction text

`node scripts/plan-audit.mjs --menu five --cooks 3 --only TEXT_MULTI,TEXT_ODD,TEXT_UNTIL,TEXT_TITLE`

| Kind | Example | Drafts | Kind |
|---|---|---|---|
| Second action inside | "Brown four of the … thigh … for 5 minutes, lifting them back onto the tray with tongs once the skin is deep golden." | not counted apart | R |
| No action | "Brown is done; take care of it." (L10) | 212 | S |
| A step that only plans | "Plan on a sixth of the batter…", "Count two thighs … for each of the six plates." | 93 | R |
| Singular after a number | "Line two of the baking sheet", "with two spoon", "Set three of the seared scallop" | 105 | C |
| Output name as object | "Take baking oven-ready gougère out of oven" (L11) | 121 | C |
| Missing article | "bring pot to the counter", "Slice cucumber into 6 parts with knife" | 165 | C |
| Check without the food | "Check on boil", eleven times | 143 | C |
| Warm plate nobody warms | "onto a warm dinner plate", "a warm serving bowl" | 81 | R |
| "until …" with a fixed length | "until the onion is soft and translucent" | 230 | R |
| One title for many steps | 12 steps titled "Measure", 7 "Sprinkle" | 255 | C |
| Two lists in one step | "bring spoon to the hob; 2 spoons to the counter" | mise | S |

"until" is listed for review, not as an error: the plan gives seconds, the text gives a state.

### N14. Tools

- One sheet listed for two or four lined (L6). Soup: 4 portions ladled into `bowl#1`.
- Fetched and not used: 98 of 150 mise drafts ("3 plates", 2 used). Used and not fetched: the fondants' baking sheet.
- Named in the text, not listed or fetched: parchment paper, cling film, a ladle, a scale for "pieces of 30 g".
- No step puts a tool away. Washed tools stay at the sink.

### N15. Place and length against the text

- "Heat the milk in the microwave" is planned at the hob, in the 8 l bowl. "Boil glogg" and "Melt the butter" in a
  cup at the hob.
- "…over medium heat" and "…over low heat" at the counter (coq au vin paste, purée liquid). The purée then counts as
  23 min off the heat at the serve.
- Add 900 g flour "a deciliter at a time": 10 s. 64 pieces of 30 g: 3.5 s each. Skin 12 thighs: 15 s. Plate 18
  scallops: 20 s. Spread butter on 2 slices: 8.5 min.

### N16. Long ahead, and the bowls run out

`node scripts/plan-audit.mjs --menu five --cooks 3 --only LONG_WAIT,DIAG_OTHER`

- Onions chopped 72 min ahead, garlic 73, carrots 54. Browned chicken up to 46 min at room temperature before the braise.
  Pancetta 118 min. Orange peel 58 min (L3).
- Wine and stock weighed into an open bowl 95 min ahead; three other bowls hold vinegar, chocolate and onions. At
  16:56 the cooked choux paste (hold 5 min) waits 3.6 min in the hot pan: "Waiting for a free bowl".
- Without mise en place a cook still waits for a bowl once in each of the three seeds (3 cooks).

### N17. Lateness in simulated runs

Worst dish per run, seconds after its serve time (negative = early), seeds 1–6, mise en place.

| Session | Default noise | Noise 0.4, late starts 0.25 |
|---|---|---|
| buns + negroni, 1 cook | hangs, 668, 1038, 558, 963, 1513 | 1218 to 3293 |
| buns + negroni, 2 cooks | 23 to 123 | 198 to 1388 |
| buns + negroni, 3 cooks | −252 to 68 | 43 to 903 |
| buns + negroni, 4 cooks | −272 to 128 | −207 to 298, one hangs |
| five courses, 2 cooks | −714 to 96 | 256 to 2106 |
| five courses, 3 cooks | −99 to 1336 | 216 to 1126 |
| five courses, 4 cooks | −209 to −4 | −99 to 486 |

- 3 and 4 cooks start the menu at the same time, 15:55 (finding 20).
- Planning time: full menu 23–29 s for 2 cooks, 10–15 s for 3 and 4; without purée or scallops up to 34 s.

### Seen by reading only

No check for these; each needs a recipe decision.

- Browned chicken is lifted "back onto the tray" where the raw thighs lay.
- Ice cream is scooped beside the hot fondants at 19:28–19:31 and served at 19:35.
- Mould butter is weighed from the fridge and brushed on "soft" 90 s later.
- Filled fondant moulds stand 18 min on the counter before the 1 h chill, with a cook free.
- Negroni: built on ice 3.5 min before stirring, strained 2.7 min after, on the large cube 13 min before the serve (L9).
- Soaked gelatin for the glaze waits 25 min; "boiling" glogg is mixed 2 min after it left the heat.

## Sessions × checks

Plans (draft or simulated) with at least one violation, **after the fixes** (the hunt's tables are in the history of
this file). A row with 7 plans counts the seed-1 draft twice (it was planned again for the high-noise runs). All
checks: [`sim-findings-sessions.tsv`](sim-findings-sessions.tsv), also regenerated.

Drafts:

| Session | Plans | N2 washed or reused | N5 timer late | N3 too old | N6 put back | N8 waits | `INVARIANT` |
|---|---|---|---|---|---|---|---|
| Each recipe alone, 1 cook | 90 | 13 | 14 | 37 | 15 | 0 | 0 |
| Each recipe alone, 2 cooks | 90 | 25 | 12 | 42 | 15 | 3 | 1 |
| buns + negroni, 1 cook | 7 | 0 | 0 | 7 | 4 | 0 | 0 |
| buns + negroni, 2 cooks | 7 | 0 | 0 | 7 | 4 | 0 | 0 |
| buns + negroni, 3 cooks | 7 | 0 | 0 | 7 | 4 | 0 | 0 |
| buns + negroni, 4 cooks | 7 | 0 | 0 | 7 | 4 | 0 | 0 |
| soup + sandwich, 2 cooks | 7 | 0 | 0 | 7 | 4 | 0 | 0 |
| soup + sandwich, 3 cooks | 6 | 0 | 0 | 6 | 3 | 1 | 0 |
| cheese cake + tiramisu, 2 cooks | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| cheese cake + tiramisu, 3 cooks | 6 | 1 | 0 | 0 | 0 | 0 | 0 |
| Five courses, 2 cooks | 7 | 0 | 6 | 7 | 4 | 0 | 0 |
| Five courses, 3 cooks | 7 | 3 | 7 | 7 | 4 | 1 | 0 |
| Five courses, 4 cooks | 7 | 6 | 4 | 7 | 4 | 0 | 0 |
| Menu less one course (6 × 6) | 36 | 27 | 26 | 36 | 18 | 3 | 0 |

Simulated runs:

| Session | Runs | N1 wrong tool | `INVARIANT`, `DEADLOCK` | Out of order | Hangs | Over 5 min late | False alarm |
|---|---|---|---|---|---|---|---|
| Each recipe alone, 1 cook | 180 | 12 | 5 | 0 | 1 | 56 | 4 |
| Each recipe alone, 2 cooks | 180 | 10 | 11 | 0 | 0 | 16 | 4 |
| buns + negroni, 1 cook | 18 | 0 | 2 | 1 | 0 | 18 | 0 |
| buns + negroni, 2 cooks | 18 | 0 | 0 | 0 | 0 | 8 | 3 |
| buns + negroni, 3 cooks | 18 | 0 | 0 | 0 | 0 | 5 | 4 |
| buns + negroni, 4 cooks | 18 | 0 | 0 | 1 | 1 | 5 | 1 |
| soup + sandwich, 2 cooks | 18 | 0 | 0 | 0 | 1 | 0 | 0 |
| soup + sandwich, 3 cooks | 12 | 0 | 0 | 0 | 0 | 0 | 0 |
| cheese cake + tiramisu, 2 cooks | 18 | 0 | 5 | 0 | 0 | 4 | 0 |
| cheese cake + tiramisu, 3 cooks | 12 | 0 | 1 | 0 | 0 | 0 | 0 |
| Five courses, 2 cooks | 18 | 0 | 5 | 0 | 0 | 9 | 7 |
| Five courses, 3 cooks | 18 | 0 | 3 | 0 | 0 | 7 | 1 |
| Five courses, 4 cooks | 18 | 0 | 1 | 0 | 0 | 4 | 0 |
| Menu less one course | 72 | 1 | 9 | 2 | 1 | 16 | 5 |

Which course causes what (menu less one course, drafts, seed 1, 2–4 cooks, mise on and off):

| Removed | Draft `INVARIANT` | Late timer | A full container reused | Hangs (of 12 runs) |
|---|---|---|---|---|
| gougères | 0 of 6 | 6 | 1 | 1 |
| leeks | 1 | 6 | 0 | 1 |
| scallops | 2 | 6 | 6 | 0 |
| coq au vin | 0 | 6 (chocolate only) | 0 | 0 |
| purée | 1 | 6 | 5 | 0 |
| fondants | 0 | 0 | 6 | 0 |

## What the checks do

| Check id | Rule |
|---|---|
| `TEXT_MULTI`, `TEXT_UNTIL`, `TEXT_ODD`, `TEXT_TITLE` | Patterns in the instruction text and titles |
| `NO_PUT_BACK`, `PUT_BACK_LATE`, `PUT_BACK_USED`, `COLD_OUT_LONG` | Every gathering trip has a return, after the last use, within 5 min (cold) or 30 min; cold items inside their out-of-storage time |
| `NO_SWITCH_OFF`, `NO_PUT_AWAY` | Something is switched on or fetched and no step undoes it |
| `FETCH_MISMATCH`, `TOOL_NOT_LISTED` | Instances fetched against instances used; aids named in the text against tools listed |
| `CONTAINER` | A reserved container holds its contents until a step empties it or the serve; no wash, no other use, the next step names the same instance |
| `NO_CONTAINER`, `TOOL_COUNT`, `TOOL_DOUBLE` | Measured amounts and results have a container; one instance per unit handled; one instance, one step at a time |
| `AGE_AT_SERVE`, `READY_EARLY`, `HOLD_EXCEEDED`, `LONG_WAIT` | Age from the last heat step (oldest batch); last step against the serve; each declared hold; waits over 45 min with none |
| `OVEN`, `HOB` | Hot and empty, food waiting, shelves, temperatures, the door, sheet order; rings and vessels |
| `LANE_OVERLAP`, `TRIPS`, `TRIPS_REPEAT`, `CHUNKS`, `PING_PONG`, `IDLE_WAIT` | One cook in one place; mergeable or repeated trips; divided steps; walking; idle while hot food waits |
| `TIMER` | Every timer has a taker inside its allowed lateness, not before its end, with a real instruction |
| `DIAG_BROKEN`, `DIAG_FALSE_ALARM`, `DIAG_OTHER`, `BLOCKED_FREE`, `LATE` | Diagnostics against the plan |
| `ORDER`, `SIM_STUCK`, `SIM_DIAG`, `SIM_LATE`, `SIM_INVERSION` | Simulated runs: order by actual times, end of run, diagnostics during the run, lateness |
| `STATION_TEXT`, `DURATION` | The place and the length against the text |

Thresholds are in `LIMITS` at the top of `plan-audit-checks.mjs`.

## Verified and inferred

- **Verified by running:** every count, time and example above, from the sweep output and printed plans.
- **Inferred from reading the code, not confirmed by a change:** the causes of N1 (`dispatch.js:146-200`), N2
  (`dispatch.js:776-805`), N6 (`mise.js:362-376`), N7 (`measuring.js:65-68`), N9 (`mise.js:215-250`).
- **Cause unknown:** N8, N10, the late timers of N5, the 76-minute fridge trip, the three hangs with many open items.
- **Heuristic checks**, to be read as lists for review: `TEXT_UNTIL`, `PUT_BACK_USED`, `TOOL_NOT_LISTED`,
  `CONTAINER` kind `shared` (two measured amounts in one cup can be intended) and `second-batch`, `DURATION`,
  `AGE_AT_SERVE` (it trusts the station of each step).

## Not covered

- Planner seeds 2 and 3: drafts only. Simulated runs use the seed-1 draft, simulation seeds 1–6.
- Menu less one course: planner seed 1, simulation seeds 1–2, default noise.
- High noise: only buns + negroni (1–4 cooks), soup + sandwich and cheese cake + tiramisu (2 cooks), the full menu
  (2–4 cooks).
- The full menu with 1 cook; scaled recipes; cleaning policies other than `shared`; `setUpBy` and `gatherSplit`
  settings; the serve times moved by 5 minutes (the menu doc's workaround).
- The client's rendering of the plan, and events a real cook sends (pause, skip, hand over).
- `checkPlan` itself was not changed; the new checks live in the script only.

## Open questions

1. Should the dispatcher own "what is in which container" (N1, N2, N7), as proposal S4 of the review suggests, or
   should recipes keep naming the container on every step?
2. Is a dish "on time" when its last step ends at the serve, or when its last heat step is inside the hold (N3)?
3. An unattended timer past its allowed lateness: a diagnostic, or a reason to re-plan (N5)?
4. Who says an ingredient is used up: the recipe (a property) or the operation (N6)?
5. Should the oven door, and a tool inside a divided step, be resources (N10, N11)?
6. Should a simulated run that hits the time limit throw (review question 9)? Today 7 of 618 end silently.
7. Which of the heuristic checks should become `checkPlan` invariants, and which stay review lists?
