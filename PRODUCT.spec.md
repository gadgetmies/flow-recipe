# Flow Recipe — Functional Specification

Status: v1, describes the functionality of the application as built. Companion to `RECIPE.spec.md` (recipe format)
and `SCHEDULING.spec.md` (planning algorithm).

This document says **what** the application does: the concepts it manages, the information it holds and shows, the
actions people can take and the rules that govern them. It deliberately says nothing about screens, layout, navigation,
visual style, controls or the order in which people move through the application. Any user interface that offers every
capability below and respects every rule is a valid implementation.

---

## 1. Purpose

Flow Recipe lets a group of people cook one or more dishes together without anyone having to plan the work. The
application turns the chosen recipes, the people present, the kitchen equipment and the desired serving times into a
personal, time-ordered list of tasks for each person, and keeps those lists correct while the cooking is happening.

Goals:

1. Every dish is ready at the time it should be served.
2. The work is shared fairly and nobody stands idle for long while others are busy.
3. Each person only needs to know what to do now and next; coordination between people (hand-offs, shared tools,
   oven timing) is handled by the application.
4. Time-critical moments (taking something out of the oven) are never missed: somebody is always assigned and alerted.
5. Cooking together is relaxed and social. It is a collaboration, not a test of speed or skill.

## 2. Context of use

These facts about the environment the application is used in are requirements on any implementation:

- People use it **while cooking**: hands may be wet, floury, greasy or busy holding something; attention is split
  between the food and the device.
- The device (usually a phone, sometimes a tablet or laptop) may be **propped up or lying on a counter at a distance**
  rather than held. People need to take in their current task, the time remaining and any alert from that distance.
- The kitchen may be **noisy** and people move around it; alerts must be noticeable without looking at the device.
- Several people cook in the **same kitchen at the same time**, each with their own device, and talk to each other.
- Users range from experienced cooks to people who rarely cook, and include people who are not comfortable with
  phones or apps. Some participants may join only for part of the session or only to watch.
- A session typically lasts from 30 minutes to several hours.

## 3. Concepts

| Concept | Meaning |
|---|---|
| **Session** | One cooking event: a set of dishes, a group of people, a kitchen and a plan. Identified by a unique id; anyone with the session's link can join it. |
| **Host** | The person who created the session. Configures it, starts it and can act on behalf of anyone. Exactly one per session. |
| **Participant** | A person in the session. Either a **cook** (receives tasks) or a **spectator** (follows along, receives no tasks). |
| **Expected participant** | A placeholder for a person who is planned for but has not joined yet. Gets tasks in the draft plan. When a real person joins, they take over the best-matching expected participant's tasks. Expected participants who never arrive are removed when the session starts and their work is redistributed. |
| **Recipe** | A structured description of a dish from the recipe library: ingredients, tools, steps, durations, temperatures, how long results keep. |
| **Dish** | A recipe chosen for this session, with a scale (quantity multiplier) and a target serving time. |
| **Kitchen inventory** | The equipment available: appliances (oven, hob, microwave, stand mixer) with their number of slots, stations (sink, counter) with counts, and tools (bowls, baking sheets, knives, …) with counts and, for some, a capacity (e.g. a baking sheet holds 16 buns). |
| **Policy** | Session-wide preferences that shape the plan (cleaning arrangement, mise en place, priorities). |
| **Plan** | The schedule computed by the application: for every cook, an ordered list of tasks with planned times, plus projected serving times, a fairness report, warnings and a shopping list. |
| **Lane** | One cook's part of the plan: their sequence of tasks over time. |
| **Task** | One unit of work in a lane (see §8 for its kinds and contents). |
| **Appointment** | A short, time-critical task at a fixed moment, such as "take the buns out of the oven". Always assigned to exactly one cook in advance. |
| **Timer** | A countdown attached to a task with waiting time (baking, rising, chilling), ending when the follow-up action is due. |
| **Hand-off** | An intermediate result one cook makes and another cook needs, e.g. dough passed from the person kneading to the person shaping. |
| **Interrupt** | An urgent request to a specific cook to drop what they are doing and handle a time-critical moment, because the cook originally assigned to it is not free. |
| **Plan change** | A difference between the previous and the updated plan that affects a given cook, with the reason. |
| **Help request** | A signal a participant raises to say they need assistance. |

## 4. Roles and permissions

| Capability | Host | Cook | Spectator |
|---|---|---|---|
| See the session's dishes, participants and policy | ✓ | ✓ | ✓ |
| Change dishes, kitchen inventory and policy | ✓ (draft only for dishes) | — | — |
| Add or remove expected participants | ✓ | — | — |
| Edit own name and own profile | ✓ | ✓ | ✓ |
| Edit another participant's profile or participation | ✓ | — | — |
| Switch self between cooking and spectating | ✓ | ✓ | ✓ |
| Start and restart the session | ✓ | — | — |
| See the full plan and its reports | ✓ | ✓ | ✓ |
| See own tasks in detail | ✓ | ✓ | — (has no tasks) |
| See every cook's tasks in detail | ✓ | — | ✓ |
| Report progress on own tasks | ✓ | ✓ (while running) | — |
| Report progress on anyone's tasks | ✓ | — | — |
| Receive timers, appointments and interrupts | if cooking | ✓ | — |
| Raise a help request | — | ✓ | ✓ |
| See who has raised a help request | ✓ | ✓ | ✓ |
| Invite others (share the session link) | ✓ | ✓ | ✓ |
| See the shopping list | ✓ | ✓ | ✓ |
| See the task dependency graph | ✓ | — | — |

## 5. Session lifecycle

A session is in one of three states:

```
draft ──(host starts)──▶ running ──(every task done)──▶ done
  ▲  └─ any setting changes: plan recomputed, stays draft   │
  └──────────────────── host restarts ◀─────────────────────┘
```

- **Draft.** The session is being prepared. The plan is a forecast that is recomputed from scratch whenever any
  setting changes (dishes, participants, profiles, inventory, policy). The same inputs always give the same plan, so
  changes can be compared ("what if we were four?", "what if one person does all the cleaning?"). Everyone can already
  read the plan and their own tasks; nobody can report progress except the host.
- **Running.** Started by the host when everyone is ready (at least one cook is required). The start moment becomes
  the session's start time. Expected participants who have not joined are dropped and their work redistributed.
  Progress reports from cooks keep the plan up to date (§9). Dishes can no longer be changed.
- **Done.** Every task in the plan is done. The group is congratulated.
- **Restart.** The host can return the session to draft at any time. All progress is discarded and the plan is
  recomputed as a fresh forecast.

All participants are told when the session starts, so everyone begins together.

## 6. Session setup

### 6.1 Creating and joining

- Opening the application without a session creates a new session, with the opener as host. The session starts in
  draft with one dish (optionally a recipe chosen in advance through the link) served 90 minutes from now.
- A session can be created directly for a given recipe through a link that names the recipe. The host of an existing
  session can create a new session with the same recipe.
- Every session has a shareable join link. The link must be easy to pass on to people in the same room (it can be
  shown as a scannable code) and easy to copy for sending through other channels.
- On joining, a person gives a display name and chooses whether to participate (cook) or spectate. Both are required.
- The device remembers, per session, who the person is, their name and choice, so returning to the link (after closing
  the app, a reload or a lost connection) resumes the same identity. The last name used is offered as the default for
  new sessions.
- Each participant's connection status (connected / offline) is tracked and visible to others.

### 6.2 Dishes

The host chooses the dishes for the session from the recipe library. Each recipe in the library has an id, a title and
a default serving size. For each dish the host sets:

| Field | Rule |
|---|---|
| Recipe | Any recipe from the library. The same recipe may be chosen at most once per added dish by default (a new dish defaults to a recipe not yet chosen). |
| Scale | Multiplier on quantities; positive, in steps of 0.25 (default 1). |
| Serve time | Clock time the dish should be ready (default now + 90 min). |
| Early tolerance | How many minutes before the serve time the dish may be ready (default 0). |
| Late tolerance | How many minutes after the serve time is still acceptable (default 5). |

There is always at least one dish. Dishes can be added and removed while in draft.

### 6.3 Participants and profiles

Every participant (real or expected) has a profile that influences which tasks they get and how many:

| Field | Meaning | Range / default |
|---|---|---|
| Name | Display name | text |
| Participation | Cook or spectator | — |
| Speed | How fast the person works relative to the recipe's estimate (0.5 = takes twice as long) | 0.5–1.5, default 1 |
| Share | How much of the work they should take relative to others (0.5 = light duty) | 0.25–2, default 1 |
| Role | `cook`, `cleaner` (does the cleaning when cleaning is dedicated) or `spectator` | default cook |
| Capabilities | Which kinds of sensitive tasks they may be given: `knife`, `hot-pan`, `oven` (e.g. a child without `knife`) | default all |

The host can add expected participants (with a default name such as "Cook 2") and remove them; every change to the
roster or a profile recomputes the draft plan. The host is marked as host; expected participants are marked as
expected; disconnected participants as offline.

### 6.4 Kitchen inventory

The session starts with a default inventory describing a typical home kitchen. The host can change:

- per appliance type: number of slots (e.g. oven sheets at once),
- per station type: count (sinks, counters),
- per tool type: count, and capacity where the tool has one (with its unit, e.g. "16 bun").

Changes recompute the plan.

### 6.5 Policy

| Setting | Options |
|---|---|
| Cleaning | `shared` (anyone cleans, preferably whoever made it dirty), `dedicated` (participants with the cleaner role clean), `deferred` (only clean a tool when it is needed again). Default shared. |
| Clean up at the end | On/off. Adds cleaning of everything that is still dirty after the last dish. |
| Mise en place | On/off. Gather all ingredients and do all measuring first; fridge and freezer items are taken out just in time. |
| Priorities | Relative weights (0–20) for fairness, avoiding idle time, avoiding switching between activities, and finishing sooner. |

All participants can see the cleaning, end-cleaning and mise en place settings; only the host changes them.

## 7. The plan

The plan is recomputed automatically; nobody needs to ask for it. Until the first plan is available, participants are
told it is being prepared. A plan contains:

- **Time span:** planned start and end of the cooking.
- **Per dish:** target serve time, projected serve time, and whether that is on time, early or late (by how much); how
  far apart the portions of the dish finish; how long a finished dish has to be kept waiting.
- **Per cook (lane):** the ordered list of tasks with planned start and end times; their total amount of work versus
  their fair share; number of times they switch between activities; number of timers they look after.
- **Overall fairness:** a percentage describing how evenly the work is shared, plus the number of activity switches
  and the risk of interrupts.
- **Warnings and notes (diagnostics):** each with a code, a human-readable message, optionally the dish it concerns,
  and a severity (error: e.g. a dish will be late or a plan cannot be met; warning: e.g. a tight window or a likely
  interrupt; info).
- **Shopping list:** every ingredient across all dishes, scaled, with amount and unit.
- **Dependencies:** for every task, which tasks must be finished before it.

The full plan — every lane over time with the current moment indicated — is available to everyone. Individual
participants always also have direct access to their own tasks.

## 8. Tasks

### 8.1 Kinds

| Kind | Meaning |
|---|---|
| Work | A recipe step: mix, knead, roll, chop, bake, … |
| Appointment | A time-critical follow-up at a fixed moment (take out of oven, take off heat). Urgency `critical` (must happen within about a minute) or `timed` (within a few minutes). |
| Check | A periodic look at something that is cooking (stir the soup). |
| Cleaning | Washing or rinsing a tool so it can be used again; generated by the application, not part of the recipe. |
| Setup | Preparation such as gathering ingredients from the pantry or fridge. |
| Resume | The remainder of a task that was paused (e.g. "roll buns: 23 left"). |
| Blocked | Waiting for an input from another cook or for a tool to become free. |
| Idle | Free time with nothing assigned (not shown as a task). |

### 8.2 Contents

Each task can carry:

- title and full instruction text (ingredient names, amounts with units, temperatures, durations already filled in and
  scaled);
- the dish it belongs to;
- planned start and end, and its duration; for appointments, the window in which it must happen;
- status: planned, started, paused or done; actual start and end once reported;
- the station where it happens (counter, hob, oven, sink, fridge, bar);
- the specific tools to use (e.g. "baking sheet 2", "bowl 1");
- for repetitive per-piece work: which pieces it covers (e.g. buns 17–32 of 64) and how many are done so far;
- **inputs to get:** intermediate results to collect from another named cook, and by when;
- **outputs to hand over:** intermediate results to give to another named cook, and by when;
- a timer (name, duration, the moment it ends) and, for tasks with a waiting phase, when the waiting ends;
- urgency (critical, timed, relaxed) and whether the task may be paused (never, between pieces, anywhere);
- when blocked: what it is waiting for (a free tool of a type, or an input) and from whom.

### 8.3 Current and next task

For each cook the application determines the **current task** (the one in progress, otherwise the next one not done)
and the tasks that follow. A cook should always be able to tell what to do now, what comes next, and when.

### 8.4 Reporting progress

While the session is running, a cook reports on their own tasks; the host can report on anyone's (on their behalf):

| Report | Applies to | Effect |
|---|---|---|
| Started | Work, setup, cleaning, resume | Marks the task started now; its timer (if any) counts from now. |
| Done | Any task | Marks it done now (if it was never started, the start is inferred). The cook's next task becomes current. |
| Paused | Started tasks that may be paused | The remainder becomes a resume task, possibly given to someone else. |
| Resumed | Paused / resume tasks | As started. |
| Pieces done | Per-piece work | Sets the number of pieces finished (count up or down, in single steps or several at once). |
| Acknowledged | Appointments | Confirms the cook is on it. |
| Input arrived | Blocked tasks | Ends the wait. |

Every report is shared with everyone immediately and may change the plan (§9).

### 8.5 Completion

- When all of a cook's tasks are done, the cook is told they have finished their part.
- When every task of the session is done, everyone is congratulated together.

## 9. Keeping the plan current (running session)

- Reports are compared with the plan. Small deviations do nothing; when a task starts or finishes noticeably early or
  late (more than about 90 seconds), when someone takes a task assigned to someone else, or when a task is paused, the
  plan is recomputed from the present moment.
- Finished and in-progress tasks are never moved or reassigned. Near-term tasks are kept where they are whenever
  possible so plans stay stable.
- A task running much longer than planned is flagged to its holder ("still rolling?") but not taken away.
- When a recomputation changes something for a cook, that cook is told **what changed and why** (e.g. a task moved
  from 18:40 to 18:52, or was reassigned to another person, because the oven is running late). The cook can dismiss
  the notice.
- If a dish can no longer be served on time, the projected serve time and a warning say so.

## 10. Timers

- Each cook has timers for their own tasks that have a waiting phase. A timer is relevant from 30 minutes before it
  ends, or as soon as its task has started.
- A running timer shows the time remaining; the cook can get from a timer to its task.
- When a timer ends, the cook is alerted with **sound and vibration** in addition to any visual signal, and the timer
  shows that the follow-up is due now. The cook can clear a finished timer.
- Several timers can run at once for the same cook (by default the plan gives a cook at most two at a time).

## 11. Interrupts

- Shortly before an appointment (about one minute ahead), if the assigned cook is not free, the application picks the
  cook for whom dropping their current work costs least and sends them an interrupt.
- An interrupt carries: what to do and its instructions, a countdown to the moment it must happen (or "now" when
  overdue), and which of the cook's current tasks will be paused, including what will remain (e.g. "23 buns left"), or
  that nothing needs pausing.
- An interrupt demands attention: it overrides whatever else the cook is looking at, with strong sound and vibration,
  until the cook acknowledges it with a single action.
- If the cook does not acknowledge within 15 seconds, the interrupt goes to the next best cook.
- Acknowledging pauses the cook's current task and re-plans; the remainder may go to someone else.

## 12. Help

- Any participant who is not the host can raise and lower a help request at any time.
- Everyone sees who currently has a help request raised, by name. Raised requests should be hard to miss.

## 13. Insight views

- **Plan report** (everyone): per-dish target vs projected serve time, per-cook work load vs fair share, fairness,
  warnings, and the full timeline of all lanes. Selecting a task in the timeline shows its details.
- **Dependency graph** (host): every task as a node with its dependencies, showing which are done. Also reachable as a
  standalone address for a session.

## 14. Demo and offline modes

- **Demo mode** runs without any server: sample data is used and all actions take effect locally, so the application
  can be tried out and published as a static site.
- **Simulation** (standalone): choose recipes and their serve times, the number of simulated cooks, the inventory
  (e.g. 4 or 2 baking sheets), the cleaning policy and a random seed; compute the draft plan (dish lateness, fairness,
  warnings, lanes); then play, step through or reset a simulation in which simulated cooks run early, late or get
  interrupted while the plan is updated live. The simulation shows the simulated clock, each cook's current task,
  dish status, metrics and an event log. The same seed always gives the same run.

## 15. Non-functional requirements

- **Real-time:** every change (settings, reports, plan updates, help requests, connection status) reaches all
  participants within a second or two, without refreshing.
- **Resilience:** a participant who loses connection or closes the app rejoins with the same identity and sees the
  current state. Progress is stored on the server.
- **Determinism:** the same inputs and seed give the same plan.
- **Responsiveness:** recomputing a plan takes well under a second.
- **Time:** all times are shown in the device's local time.
- **Errors:** failures (e.g. the server cannot be reached, a recipe cannot be loaded) are reported to the user in plain
  language and can be dismissed.

## 16. Out of scope

- Choosing what to cook, recipe recommendations, nutrition.
- Editing recipes inside the application (recipes are authored separately per `RECIPE.spec.md`).
- Accounts, logins and history across sessions.
- Ordering groceries.
