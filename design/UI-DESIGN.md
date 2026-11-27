# Flow Recipe: UI design

Status: proposal v1. Derived only from `PRODUCT.spec.md`. Companion file: `prototype.html`, a static, clickable prototype. Open it in any browser and use the dashed yellow **PROTOTYPE ▸ SCREENS** tab on the left edge, or the ←/→ keys, to step through every screen and state. Screenshots are in `screenshots/`.

---

## 1. Design principles

| # | Principle | What it means in practice | Goal it serves |
|---|---|---|---|
| P1 | **One screen, one job, one big button.** | While cooking, the cook sees one screen: the **Now** screen. It shows the current task as the single focal point and one dominant action (`Done`, `Start now`, `+1`, `I've got it`, `I'm on it`). Everything else is one tap away behind **Menu**. | Streamline cooking; novices |
| P2 | **Readable from two metres.** | Task title is at least 42 px, key counts are at least 38 px, and nothing on the Now screen is smaller than 20 px. Text is near-black on warm white, or warm white on near-black, at 17:1. A dedicated **Kitchen view** (landscape, screen kept on) makes the type larger still. | Distance |
| P3 | **Say who, what, when, with what. Never say how the plan works.** | Every task answers *what* (title + key line), *when* only where it matters ("starts in 4 min", an on-the-dot moment); ordinary steps show no countdown or end time, which adds pressure without helping, *where/with what* ("Counter · big knife, board 1") and *from/to whom* ("Get from Anna", "Then give to Chloe"). Words like lane, appointment, diagnostics, policy, fairness and dependency never appear (§9). | Streamline; plain language |
| P4 | **Loudness matches urgency.** | Four alert levels (§7). Each level has its own colour, shape, sound and vibration, so no level is told apart by colour alone. Only the top two levels take over the screen. Each one is cleared with a single large button. | Noisy kitchen |
| P5 | **Forgive, don't interrogate.** | No "Are you sure?" dialogs. Reports take effect at once and offer **Undo** in a strip at the top of the screen. Destructive host actions (Start over, Remove dish) use a short countdown with Undo. | Messy hands, novices |
| P6 | **Big, labelled, still targets.** | Touch targets are at least 56 px, and primary actions are 96–120 px tall and full width. Every icon has a text label. No swipe, long-press or double-tap is ever the only way to do something. Primary actions sit in the bottom half, where a thumb or knuckle can reach them. | Novices, messy hands |
| P7 | **Calm by default.** | Warm neutral palette, one green for "go", no red unless something is really urgent. Planned work shows minutes ("about 8 min"), not a ticking stopwatch. Only real timers count seconds. Celebrations are generous; lateness is described kindly ("No rush"). | Relaxed, social |
| P8 | **Host stuff stays with the host.** | Cooks never see kitchen equipment counts, priority sliders or other people's pace and share. Hosts find them under "optional" or "advanced" sections. Insight views (plan report, step map) sit behind Menu. They are never on the cooking path. | Progressive disclosure |
| P9 | **Same answer everywhere.** | The task card component is the same on the Now screen, the watcher's feed, the host's live view and the timeline detail, so people learn it once. | Learnability |

## 2. Personas and key scenarios

| Persona | Scenario | What the design does |
|---|---|---|
| **Anna, host**, confident with phones and plans the evening | Sets up buns and soup for three people at 17:45, adds a spot for a friend who's late, and checks the forecast. | A single scrolling **Get ready** page with three numbered sections (dishes, people, optional kitchen/preferences), a live **Forecast** strip at the top, and a sticky **Start cooking** button. |
| **Ben, novice cook**, rarely uses apps | Phone propped against the fruit bowl 1.5 m away, flour on his hands. | The Now screen shows only the current task in huge type and one green button he can press with a knuckle. He can turn on **Kitchen view** to make everything bigger and keep the screen on. |
| **Ben, timer goes off** while he's washing a bowl | Hands wet, phone across the counter. | The whole screen turns amber and pulses, with a bell, the word "Now" and "Take the buns out of the oven". A chime repeats every 5 s and the phone vibrates until he taps the bottom-half **I'm on it** button. |
| **Ben, interrupted** while shaping buns | Chloe's onion pan must come off the heat in 45 s and Chloe is busy. | A red takeover screen with a striped hazard border says "QUICK! CAN YOU?". It shows a big countdown, what will pause ("11 buns left"), and one huge **I'm on it** button. If he doesn't answer in 15 s, it says so and passes the request to Anna. |
| **Chloe, stuck** | Doesn't know what "blend until smooth" means with this blender. | Taps **Ask for help** in the top bar. Everyone's screen shows a calm blue strip, "Chloe needs a hand", until she cancels. |
| **Dev, watcher** (or a grandparent at the table) | Wants to follow along without tasks. | Joins as **Watch** and sees a live feed of what each cook is doing, whether each dish is on time, and who needs help. One tap on **Join in cooking** makes him a cook. |
| **Plan change** | The oven runs late, so Ben's washing up moves and his stirring goes to Chloe. | An amber notice appears above his task: what changed, from when to when, and why, with **OK**. It does not cover the current task's action. |

## 3. Information architecture

```
Link / QR ──▶ Join (name + Cook / Watch)
                 │
      ┌──────────┴───────────────────────────┐
      ▼                                      ▼
  COOK                                    WATCHER
  Waiting (draft) ──host starts──▶ "Let's cook!" ──▶ NOW (home)     Watching feed (home)
                                                    │
                     Menu ▸ My list · Whole plan · Kitchen view · Shopping list ·
                            Invite · Me & display · [Host controls — host only]
                                                    │
                                    Full-screen alerts (timer due, interrupt) on top
                                    Inline notices (plan change, help, offline) above the task
  ──▶ "Your part is done" ──▶ "Dinner is ready!" (everyone)

HOST (has everything above if cooking, plus)
  Get ready (draft home): Dishes · People (+ person details) · Invite ·
     Optional: Kitchen equipment · How we cook (+ advanced "What matters most")
  Host controls (running): Everyone right now · act on someone's behalf ·
     Kitchen equipment · How we cook · People · Start over
  Whole plan: Dishes · Who does what · Notes · Shopping · Step map (host-only tab)

SEPARATE ADDRESSES (not in the cooking navigation)
  …/s/<id>/steps  Step map (standalone)        /demo  Demo mode (sample data, no server)
  /rehearse       Rehearsal (simulation tool)
```

Navigation model: **there is no tab bar.** A cook has one home (Now) and one way out of it (Menu, top left). The top bar is the same everywhere: `Menu` · clock · `Ask for help`. Sub-screens have a `Back` button in the same place as `Menu`. This keeps the number of choices low and means a lost user can always find "Back".

## 4. Main flows

### 4.1 Join → wait → start → cook → finish (cook)
1. **Open link or scan QR → Join.** The screen shows the dish names, the serve time and who invited you. The name field is prefilled with the last name used. There are two large choice cards: **Cook** ("I'll get my own list of things to do") and **Watch** ("Follow along, no tasks"). **Join** stays disabled until both are filled in, as the spec requires. The line "You can switch later" lowers the stakes.
2. **Working out who does what…** shows only until the first plan arrives.
3. **Waiting (draft).** "Hi Ben! We'll start together." The screen shows a preview of the first task, a summary (number of tasks, busy until, dinner at), and who's here with online/offline dots and text, including "Cook 4 · Not here yet". It also has Invite and Whole plan. When the host changes something, a quiet note says "Plan updated" (level 0).
4. **Host presses Start →** every device shows a full green screen, "Let's cook!", with the first task and one button, **Show my task**, plus a single chime. Everyone begins together (spec §5).
5. **Now.** Do the task, press **Done**, and the next task slides in. A strip at the top reads "Done: Chop the onions [Undo]" for 8 s.
6. **Your part is done.** "Nice work, Ben!" plus a dish status summary and **See how others are doing**. The device keeps receiving events: the final celebration, and a help request if someone raises one.
7. **Dinner is ready!** A full green celebration for everyone, with the actual ready time of each dish, thanks by name, **How it went** (the plan report), and, for the host, **Cook this again** (new session with the same recipes).

### 4.2 Host setup
1. Opening the app without a session creates one with the opener as host and goes to Join, which asks for name and Cook/Watch. The host then lands on **Get ready**.
2. **1 · What we're cooking.** One card per dish. It shows the recipe name and the yield at this scale ("32 buns"). **Amount** is a −/+ stepper in quarter steps shown as fractions (×1¼). **Ready at** is a time chip. **OK if it's…** reads "on time to 5 min late" and opens the early/late tolerance editor. **Remove** has Undo and is disabled on the last dish with the note "There's always at least one dish". **Add a dish** opens the recipe library and defaults to a recipe not yet chosen.
3. **2 · Who's cooking.** The roster shows host, you, online/offline status, watching, and "not here yet" spots. Tapping a person opens **Person details**: name, Taking part as (Cook / Cleaner / Watching), Can safely use (Sharp knives / Hot pans / The oven), Pace (5 named steps), How much to do (5 named steps). Also on this section: **Save a spot** (adds "Cook 4") and **Invite**.
4. **3 · Kitchen & preferences (optional).** **Kitchen equipment** has steppers for appliances, places to work and tools. A tool's capacity is shown as a tappable "holds 16 buns". **How we cook** covers washing up (3 plain options), Tidy up at the end, Get everything ready first, and an advanced section, "What matters most", with 4 sliders labelled "Doesn't matter … Matters a lot".
5. A **Forecast** strip stays at the top: "Both dishes ready 19:30 · Start 18:10 · work shared evenly · 1 note". It updates within a second of any change, so the host can try "what if" (spec §5 determinism) and see the result straight away. **See** opens the Whole plan.
6. **Start cooking** is sticky at the bottom. Under it, a line says what will happen: "Cook 4 hasn't joined (their tasks will be shared out)". It is disabled with the reason "Someone needs to be cooking" when nobody is cooking.

### 4.3 Plan change (running)
The plan recomputes and a change affects Ben → a **level 1** amber notice appears above his task card (§7): "Your plan changed. Wash bowl 1 moved to 18:52 (was 18:40), because the oven is running late." It has two buttons: `OK` and `1 more change`. The second opens a list of all changes, each with its reason. The current task card and its action stay visible and usable underneath. If the *current* task itself is reassigned, the card swaps to the new current task and the notice says so first: "Stir the soup is now Chloe's".

### 4.4 Interrupt
About 1 minute before a time-critical task, if the assigned cook is busy, the chosen cook gets a **level 3 takeover** (§7). The single action **I'm on it** acknowledges it. This pauses the current task, and a strip confirms: "Your shaping is paused (11 left). Do the pan now." The Now screen then shows the interrupt task with **Done**. Once that is done, the paused remainder comes back, possibly re-planned, as "Finish: Shape the buns · 11 left".
- After 15 s without an answer, the takeover changes to "We asked Anna instead. Nothing to do." and goes back to the previous screen.
- An optional secondary button, **I can't right now**, passes the request on straight away (see Open questions).

### 4.5 Help request
**Ask for help** is always in the top bar for cooks and watchers. The host has no button, because the host is the one who helps (spec §12). Tapping it raises help at once, with no dialog. The button turns blue and reads **Help asked**, and a strip reads "Everyone can see you asked for help. [Cancel]". Every other device shows a blue **"Chloe needs a hand"** strip at the top of its home screen, with a gentle two-note sound once. The strip stays on the host's and watchers' screens while help is raised. On cooks' screens it can be acknowledged (**OK**), which collapses it to a blue dot on the Menu button and keeps it in the People list. With several requests: "Chloe and Dev need a hand".

### 4.6 Host acting for someone
**Host controls** lists **Everyone right now**: each person's current task and status (on track / 4 min behind / offline for 2 min / needs help), with a big **Done for Ben** button and **List**. Tapping any task in the timeline opens its details with **Start for Ben / Done for Ben / Pause for Ben**. Every action is undoable for 8 s. Offline cooks are flagged at the top of this view, because their on-the-dot tasks are at risk.

### 4.7 Start over (host)
**Host controls › Start over** starts a 10-second countdown: "Starting over in 10 s… [Undo]". Nothing is sent to others until the countdown ends. After that, everyone returns to the Waiting screen with a level 1 notice: "Anna started over. Your list has been redone."

## 5. Screen-by-screen specification

Every screen supports these shared states:
- **Loading:** a skeleton with the words "One moment…". There are no spinners without words.
- **Offline:** a dashed grey banner, "No connection — trying again…". The last known state stays visible.
- **Error:** a plain-language banner with **Try again** and **OK**.

| Screen | Purpose | Content, in priority order | States | Actions |
|---|---|---|---|---|
| **Join** | Become a participant | Who invited you, dishes, serve time · Your name · Cook / Watch | Empty choice (Join disabled) · session not found ("This link doesn't work any more — ask the host for a new one") · returning device: skipped, straight to your screen | Join |
| **Working it out** | Draft plan not ready yet | "Working out who does what…" | — | none |
| **Waiting (draft)** | Calm lobby before start | Greeting · "Waiting for Anna to press Start" · first task preview · your summary · who's here | Plan updated (level 0) · you were moved from "Cook 4" ("You've taken over Cook 4's tasks") · host started over | Invite · Whole plan · Ask for help · Menu |
| **Let's cook!** | Synchronised start | Full green screen, first task | — | Show my task |
| **Now: work task** | The core | Dish (colour swatch + name) · **Title** · hand-off strip (get from / give to) · key instruction · Where · Use · Next strip | Not yet due ("in 4 min · starts 18:30" + **Start now**) · in progress (**Done**) · running long ("Still chopping? No rush…" + Done now / Still at it) · paused elsewhere | Done · Pause (only if the task can be paused) · All steps · Next (→ My list) |
| **Now: filling a sheet** | Repetitive work | Title · **16 buns onto baking sheet 2 (4 rows of 4)** · key line. No per-piece counting: tracking single buns is extra work with no benefit. The meaningful milestone is a full carrier (sheet, tray), because that is what unblocks the next step (into the oven). Follow-ups such as brushing run off the sheet, not off a bun count. A task covering several sheets shows one **Sheet N is full** action per sheet, in order. | sheet in progress · sheet full | **Sheet 2 is full** · Pause · All steps |
| **Now: waiting for input** | Blocked | "Waiting" badge · **Waiting for Anna** · what and when expected · the task it is for | Input late ("Anna is running 3 min late") | **I've got the dough** (input arrived) |
| **Now: waiting for a tool** | Blocked on tool | **Waiting for bowl 1** · who has it | — | **It's free now** |
| **Now: on-the-dot task** | Appointment | Red-outlined "On the dot" badge · title · **countdown mm:ss** to the moment · window ("between 18:59 and 19:00") | Upcoming (≥1 min) · due (level 2 takeover) · overdue ("Now — 1 min over") | I'm on it (acknowledge) → Done |
| **Now: check** | Periodic look | "Quick look" badge · Stir the soup · next look at | — | Done |
| **Now: idle** | Nothing assigned | "Nothing for you right now" · next task and when · "Fancy helping? Chloe is 4 min behind" | — | Whole plan |
| **Timers row** | Waiting phases | Pills above the task: "Buns in oven **12:40**". Shown from 30 min before the end, or once the task has started. Up to 2 side by side. | Running · last minute (amber outline) · due (solid amber "take out now") | Tap → that timer's task (sheet) · clear finished timer |
| **Menu** (sheet) | Everything else | My list · Whole plan · Kitchen view · Shopping list · Invite · Me & display · Host controls (host only) | — | — |
| **My list** | Own lane | Every task: time, dish swatch + name, title, "on the dot" marker, Done/Now badges | — | Back · tap → details |
| **Kitchen view** | At-a-distance mode | Landscape. Left: dish, title, key line, next. Right: the giant key fact (e.g. 16 buns onto sheet 2) and the primary action. Timer pill in the top bar centre. | Same as Now | Same as Now |
| **Me & display** (sheet) | Own profile and settings | Name · Cooking / Just watching · Display Auto/Light/Dark · Sounds and vibration · Keep screen on · Text size (follows the system, plus a "Larger" option) · More about me (pace, how much, can use) | — | — |
| **Your part is done** | Personal finish | "Nice work, Ben!" · dish status | — | See how others are doing |
| **Dinner is ready!** | Group finish | Celebration · actual ready time per dish · thanks by name | — | How it went · Host: cook this again / start over |
| **Watching** | Watcher home | Help strip · live card per cook · dish status | — | Join in cooking · Whole plan · Ask for help |
| **Get ready** (host) | Draft setup | Forecast strip · Dishes · People · Optional kitchen & preferences · Start | No cooks (Start disabled + reason) · forecast has a late dish (strip turns red-outlined: "Tomato soup 3 min late — see why") | as §4.2 |
| **Person details** (host sheet) | Profile | Name · taking part as · can safely use · pace · how much | Expected person: "Not here yet" + **Remove spot** (Undo) | — |
| **Kitchen equipment** (host) | Inventory | Appliances, places, tools, each with steppers; capacity per tool | — | — |
| **How we cook** (host) | Policy | Washing up · tidy at end · get ready first · advanced sliders | Visible read-only to everyone else in Whole plan › Dishes ("How we cook: everyone washes up…") | — |
| **Invite** | Share link | QR code · short link · Copy · Send… (system share) | Copied (level 0) | — |
| **Whole plan** | Plan report (all roles) | Tabs: **Dishes** (wanted vs ready, on time/late with icon + words, waits after done, spread between portions; sharing the work bars with fair-share tick; More numbers) · **Who does what** (vertical timeline, one column per cook, now line, tap task → details) · **Notes** (warnings in plain words, errors first) · **Shopping** · **Step map** (host) | Draft = forecast label "This is a forecast"; running = now line; done = actual times | Tap task → sheet; host: act for that cook |
| **Host controls** (running) | Steering | Help strip · Everyone right now · change things · Start over | Offline cook flagged at top | Done for X · List · Start over (10-s undo) |

### Why the timeline is vertical
On a 390 px phone a horizontal Gantt chart forces tiny blocks and sideways scrolling. Instead, **time runs down the page** and each cook gets a column (three columns fit at 390 px; tablets fit six or more). Scrolling is vertical, which is natural. The now line is a horizontal red rule labelled "now". Block type is encoded twice: by border style (dashed = waiting, hatched = washing up, rounded heavy outline = on the dot, ✓ = done) and by text label, so it never depends on colour alone.

## 6. At-a-distance rules (Now screen and Kitchen view)

**Sizing basis.** A comfortable reading cap height at 2 m is about 7 mm. On a typical phone (1 CSS px ≈ 0.16 mm), that is a cap height of about 44 px, or a font size of about 60 px. A minimum of 42 px gives a cap height of about 5 mm, which is readable at 1.5 m. Kitchen view (landscape) reaches 60–90 px.

| Role | Portrait phone | Kitchen view (landscape / tablet) | Weight |
|---|---|---|---|
| Takeover word / countdown ("Now", "0:45") | 58–112 px (`clamp(3.6rem,21vw,7rem)`) | up to 128 px | 900 |
| Task title | 42–64 px (`clamp(2.6rem,12vw,4rem)`) | 48–90 px | 850 |
| Key count / alert countdown | 38–58 px / 64–104 px | 64–128 px | 850 |
| Key instruction | 23–30 px | 26–35 px | 600 |
| Hand-off, Where/Use, dish name | 21–22 px | 22–24 px | 600–800 |
| Primary button label | 26–35 px, button height 96 px | 24 px, height 72 px | 700 |
| Smallest text on Now screen | 20 px (secondary buttons, next strip) | 20 px | 700 |

**Shown:** dish, title, time, hand-off, key instruction, where/use, one primary action, Pause/All steps, Next.
**Hidden on the Now screen:** other people's tasks, the plan, numbers about fairness, settings, the full multi-step instruction (one tap: **All steps**, 23 px numbered list), and timer seconds for normal work.
**Contrast:** body text 17:1 in light and dark. Secondary text at least 8.8:1. Accent button 7.6:1 (light) and 10:1 (dark). All alert pairings are 7:1 or better except the interrupt pulse peak (5.3:1, at 40 px+ type). This meets WCAG AAA for large text throughout the cooking view.
**Kitchen view:**
- Entered from Menu, or offered once when the phone is turned sideways ("Use kitchen view? [Yes] [No]").
- It requests a screen wake lock and shows "Screen stays on" in Me & display.
- It drops the Next strip into the card and moves the timer into the top bar.
- It never shows scrollable content: if the content does not fit at the chosen text size, the key instruction is truncated first, with "All steps" kept.
**Large system font.** All sizes are in `rem`. Layouts use wrapping flex, not fixed heights. At 200 % text the Now screen scrolls vertically, the action block stays sticky at the bottom, and the Next strip hides first.

## 7. Alerts and notifications

| Level | Used for | Visual | Sound | Haptic | Dismiss |
|---|---|---|---|---|---|
| **0 Info** | Plan updated (draft), link copied, "Done: … [Undo]", someone joined, host started over (draft) | Dark strip at top of content (inline, never covering the action), 8 s | none | none | Auto, or OK / Undo |
| **1 Heads-up** | Plan change for me; someone needs help; task running long; offline/reconnected; error | Inline banner above the task, pushes content down. Amber with ⚠ icon and "Your plan changed" (change), blue with ✋ "Chloe needs a hand" (help), dashed grey with crossed-wifi icon (offline). | one soft two-note chime (help, change); none (offline) | one short pulse, 150 ms | **OK** (≥60 px). Help stays until lowered. |
| **2 Your turn / Time's up** | Timer ended; on-the-dot task due in about 1 min for its assigned cook; first task at start | **Full-screen takeover**, solid amber (#FFB21F) with near-black text (10:1), slow 1.2 s brightness pulse, bell icon, kicker "TIME'S UP", huge "Now" + instruction. On tablet/laptop the browser tab title flashes "⏰ Buns: take out". | Bright 3-note bell, repeats every 5 s; escalates in volume after 30 s | 400-200-400 ms pattern, repeats with the sound | **I'm on it** (bottom half, 104 px). Secondary: "Not ready yet: 2 more minutes" (timers only, re-arms the timer). |
| **3 Interrupt** | Somebody else's time-critical task needs you | **Full-screen takeover**, red (#B0101C, white text 7.2:1) with a **yellow/black hazard-striped border** (shape cue, not colour alone), kicker "QUICK! CAN YOU?", big countdown "in 0:45", what pauses, auto-forward countdown "No answer in 15 s? Then we ask Anna." Red pulses at 1 Hz (well below 3 flashes/s). | Distinct two-tone alarm (different pitch pattern from level 2), continuous until answered | Continuous long pulses (800 on / 200 off) | **I'm on it** (one tap). Optional "I can't right now". Auto-forwards at 15 s. |

Rules:
- **Priority.** Level 3 > level 2 > level 1 > level 0. A higher-level takeover queues any lower one. Two level 2 events show as "2 things are due" with the first one on top and **I'm on it** for each in turn.
- **Takeovers block underlying input** (`aria-hidden` on the page beneath, `role="alertdialog"`), so a stray tap with a floury knuckle can't press the Done button underneath. Takeover buttons ignore taps in the first 400 ms to avoid accidental acknowledgement by a touch already in progress.
- **Sound and vibration** can be turned off in Me & display. Level 3 then still flashes. A one-time "Test the alarm" button runs on the Waiting screen, because browsers need a user gesture before they will play sound. That first tap unlocks audio.
- **Screen off / app in background.** The app sends a system notification, where permitted, with the same words: "Time's up: take the buns out". The prototype does not show this.
- **Reduced motion.** Pulses are replaced by a static high-contrast state. The border stripes remain.

## 8. Visual language

### Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #FBF8F3 | #11110F | page |
| `--surface` / `--surface-2` | #FFFFFF / #F1ECE3 | #1C1B18 / #282723 | cards / quiet fills |
| `--ink` / `--ink-2` | #16140F / #4B463D | #F6F3EC / #CBC5B8 | text / secondary text (≥8.8:1) |
| `--line` | #D6CEBF | #403D36 | borders (always paired with fill change) |
| `--accent` / `--on-accent` | #17603F / #FFFFFF | #7FDCAE / #06231A | primary action, "on time" |
| `--change` / `--on-change` / `--change-line` | #FFE6A8 / #382600 / #9A6A00 | #4A3500 / #FFE6A8 / #E0A526 | plan change (level 1) |
| `--due` / `--on-due` | #FFB21F / #1A1100 | same | time's up (level 2), same in dark to be seen across a room |
| `--urgent` / `--on-urgent` | #B0101C / #FFFFFF | same | interrupt (level 3) only; also "on the dot" outline |
| `--help` / `--on-help` / `--help-line` | #DCE6FF / #0B214D / #3557A8 | #1A2B55 / #DCE6FF / #8FB0FF | help requests |
| `--late` | #A3261A | #FF8A7A | late dish text (always with ⚠ icon + "3 min late") |
| Dish colours | buns #A86A12, soup #C0392B | #E2A64B, #FF7B6B | identity swatch + side stripe. **Always with the dish name.** Assigned from a fixed 6-colour list in dish order. |

Green means "go / fine" and red means "act now". Warnings use amber and help uses blue. Red is never used for ordinary lateness in the cooking view.

### Typography
- System UI font stack (no download, best hinting, respects platform accessibility settings). Tabular numerals for all times.
- Near-reading scale (setup and reports): 15 / 17 / 18.4 / 21.6 / 24 / 35–51 px (hero). The minimum is 15 px, used only for captions.
- Distance scale: see §6.
- Weights: 600 body on the Now screen (heavier than usual, for distance), 800–900 for titles.

### Spacing and shape
- 4 px base, mostly 8 / 12 / 16 / 24 px. 16 px side gutter on phones.
- Radii: 12 px (small), 18 px (cards, buttons), 24–28 px (task card, takeover buttons).
- Hit areas: 48 px absolute minimum (links), 56 px normal, 64 px secondary actions, 96–120 px primary.

### Iconography
24 px stroke icons, 2.2 px stroke, round caps. **Always with a word next to them.** Each icon has one meaning only:

| Icon | Meaning |
|---|---|
| ✓ | done |
| ✋ | help |
| bell | time's up |
| ⚠ | change or warning |
| clock | timer or wait |
| ⇤ | get from |
| ⇥ | give to |
| ‖ | pause |

### Motion
- New task: 200 ms slide-up.
- Undo strip: 200 ms fade-down.
- Takeover alerts pulse slowly, at 1 Hz or less.
- Nothing else moves: no confetti physics, no parallax.
- Everything respects `prefers-reduced-motion`.

## 9. Copy guidelines

- Write as a friendly person in the kitchen would speak. Use short imperative titles ("Chop the onions"). Say "you" and use first names.
- Put numbers first, in the form people use: "starts in 4 min", "5 of 16", "×1¼".
- Always say **why** when the app changes something. Never blame anyone: "because the oven is running late", not "because Anna is late".
- Lateness is "No rush"; idle time is "Nothing for you right now. Fancy helping Chloe?".

| Spec term | Shown to people as |
|---|---|
| Session | "Cooking" / "this cook-along"; link "flowrecipe.app/s/basil-otter-42" |
| Host | "Host" (shown only as a label, e.g. "Anna · Host") |
| Cook / Spectator | "Cook" / "Watch(ing)" |
| Expected participant | "A spot for someone · Not here yet"; action "Save a spot" |
| Lane | "My list", "Anna's list" |
| Plan (draft) | "Forecast", "Your list may still change" |
| Diagnostics | "Notes" |
| Severity error / warning / info | ⚠ bold first line / ⚠ normal / plain line |
| Fairness % | "Work is shared evenly (92%)" / "Anna has a lot more to do than Ben" |
| Activity switches | "Switches between jobs" (in More numbers) |
| Interrupt risk | "Chance someone is asked to step in: Low" |
| Appointment | "On the dot" (badge); alert "Time's up" / "In 1 minute: …" |
| Urgency critical / timed / relaxed | "On the dot" / "Within a few minutes" / (nothing) |
| Check | "Quick look" |
| Setup task | "Get things out" / "Gather …" |
| Cleaning | "Wash …" (dish label "Cleaning up") |
| Resume | "Finish: Shape the buns · 11 left" |
| Blocked (input) | "Waiting for Anna: half the bun dough" → button "I've got the dough" |
| Blocked (tool) | "Waiting for bowl 1 (Chloe has it)" → "It's free now" |
| Hand-off input / output | "Get from Anna: …" / "Then give to Chloe: …" |
| Interrupt | "Quick! Can you …?" |
| Acknowledge | "I'm on it" |
| Paused | "Pause" / "Paused. The rest is saved for later." |
| Plan change | "Your plan changed" |
| Help request | "Ask for help" / "Help asked" / "Chloe needs a hand" |
| Kitchen inventory | "Kitchen equipment" |
| Appliance slots / station count / tool capacity | "Oven: sheets at once" / "Sinks", "Counter spaces" / "Baking sheet holds 16 buns" |
| Policy | "How we cook" |
| Cleaning shared / dedicated / deferred | "Everyone (whoever used it)" / "Cleaners only" / "Only when needed again" |
| Clean up at the end | "Tidy up everything at the end" |
| Mise en place | "Get everything ready first (weigh and set out all ingredients before cooking)" |
| Priority weights | "What matters most": Share the work evenly · Keep everyone busy · Fewer switches between jobs · Finish as early as possible |
| Speed 0.5–1.5 | Pace: Much slower · Slower · Usual · Quicker · Much quicker (0.5/0.75/1/1.25/1.5) |
| Share 0.25–2 | How much to do: A little · Less · Normal · More · Lots (0.25/0.5/1/1.5/2) |
| Role cleaner | "Cleaner (does the washing up)" |
| Capabilities knife / hot-pan / oven | "Can safely use: Sharp knives · Hot pans · The oven" |
| Scale | "Amount ×1½ (48 buns)" |
| Early / late tolerance | "OK if it's 5 min early to 5 min late" |
| Dependency graph | "Step map" |
| Simulation | "Rehearsal" |
| Demo mode | "Try it out (sample cooking — nothing is shared)" |

**Key moments:**
- Start: "Let's cook!"
- Plan change: "Wash bowl 1 moved to 18:52 (was 18:40), because the oven is running late."
- Long task: "Still chopping? No rush — just tell us when it's done."
- Interrupt: "Quick! Can you take the onion pan off the heat? Your shaping pauses (11 buns left)."
- Forwarded: "We asked Anna instead. Nothing to do."
- Personal finish: "Nice work, Ben! Your part is done."
- Group finish: "Dinner is ready! Thanks for cooking together, Anna, Ben and Chloe."
- Error: "We can't reach the kitchen right now. Keep cooking — we'll catch up when we're back."
- Recipe failure: "We couldn't load Tomato soup. [Try again] [OK]".

## 10. Coverage map: PRODUCT.spec.md → design

| Spec | Capability | Where it lives | Prototype state |
|---|---|---|---|
| §1 Goals 1–5 | On time, fair, now/next only, never miss critical, relaxed | Now screen (P1), alerts (§7), Whole plan › Dishes, calm palette and copy | 5, 11, 14, H6 |
| §2 | Wet hands, distance, noise, shared kitchen, novices, partial attendance, long sessions | §6 distance rules, §7 alerts, P5/P6, Kitchen view, Watch role, Keep screen on | 5, 19 |
| §3 Session/link | Unique id, join by link | Invite (QR + link), Join | H5, 1 |
| §4 See dishes/participants/policy (all) | Read-only | Waiting summary, Whole plan › Dishes (+ "How we cook" summary line), people list | 3, H6 |
| §4 Change dishes/inventory/policy (host) | Edit | Get ready; Host controls (running: inventory, policy) | H1, H3, H4, H11 |
| §4 Add/remove expected | Edit | Get ready › Save a spot / Person details › Remove spot | H1, H2 |
| §4 Edit own name & profile | Self | Menu › Me & display (+ More about me) | 20 (sheet "Me") |
| §4 Edit others' profile/participation (host) | Host | Person details | H2 |
| §4 Switch cook/watch | Self | Me & display chips; Watching › Join in cooking | W1 |
| §4 Start / restart (host) | Host | Get ready › Start cooking; Host controls › Start over (undo countdown) | H1, H12 |
| §4 See full plan & reports | All | Menu › Whole plan | H6–H9 |
| §4 Own tasks in detail | Cook | Now, My list, All steps | 5, 21 |
| §4 Every cook's tasks (host, spectator) | Host, watcher | Who does what → task sheet; Watching feed; Host controls | H7, W1, H11 |
| §4 Report own / anyone's progress | Cook / host | Now actions; "Done for Ben" etc. | 5–9, H11 |
| §4 Receive timers/appointments/interrupts | Cooks | Timers row, level 2/3 takeovers | 10, 11, 14 |
| §4 Raise help (non-host) / see who | Cook, watcher / all | Top bar button; blue strip; People list | 16, 17 |
| §4 Invite | All | Menu › Invite; Waiting › Invite; Get ready › Invite | H5 |
| §4 Shopping list | All | Whole plan › Shopping; Menu › Shopping list | H9 |
| §4 Dependency graph (host) | Host | Whole plan › Step map (host-only tab) + standalone address | H10 |
| §5 Draft | Forecast recomputed, readable, host-only progress | Waiting ("list may still change"), Forecast strip, "This is a forecast" label | 3, H1 |
| §5 Running | Start time, expected dropped, dishes locked | "Let's cook!", Start footnote about Cook 4, dish cards become read-only with "Dishes can't change once cooking has started" | 4 |
| §5 Done | Congratulate | Dinner is ready! | 23 |
| §5 Restart | Back to draft | Start over (10-s undo), level 1 notice to all | H12 |
| §5 Everyone told at start | Sync | Level 2-style green takeover "Let's cook!" | 4 |
| §6.1 Create session / via recipe link / same recipe again | Host | Opening app → Join → Get ready; recipe link preselects dish; "Cook this again" on Dinner is ready! and in Host controls | H1, 23 |
| §6.1 Join link + QR + copy | All | Invite | H5 |
| §6.1 Name + cook/spectate required | Join | Join disabled until both | 1 |
| §6.1 Remember identity; last name default | Device | Returning skips Join; name prefilled | 1 |
| §6.1 Connection status | All | Green/grey dot **plus** "offline" text in people lists and Host controls | 3, H11 |
| §6.2 Dishes: recipe, scale 0.25 steps, serve time, early/late tolerance, ≥1 dish, add/remove draft, distinct recipe default | Host | Dish cards in Get ready | H1 |
| §6.3 Profile fields: name, participation, speed, share, role, capabilities; markers host/expected/offline | Host (self for own) | Person details; roster labels | H2 |
| §6.4 Inventory: appliance slots, station counts, tool counts + capacity | Host | Kitchen equipment | H3 |
| §6.5 Policy: cleaning ×3, end clean, mise en place, priorities 0–20 | Host (visible to all) | How we cook (+ advanced "What matters most") | H4 |
| §7 "Plan is being prepared" | All | Working out who does what… | 2 |
| §7 Time span | All | Whole plan › Dishes › More numbers ("Cooking time 18:10–19:33"); Waiting summary | H6 |
| §7 Per dish target/projected/on-time-early-late, portion spread, keep-waiting | All | Whole plan › Dishes cards ("Waits after baking", "Portions finish within 2 min") | H6 |
| §7 Per cook work vs fair share, switches, timers | All | Sharing the work bars + More numbers | H6 |
| §7 Fairness %, switches, interrupt risk | All | Sharing the work / More numbers | H6 |
| §7 Diagnostics with severity & dish | All | Notes tab; count on tab; Forecast strip "1 note" | H8 |
| §7 Shopping list | All | Shopping tab | H9 |
| §7 Dependencies | Host | Step map | H10 |
| §7 Full plan with now indicator | All | Who does what (vertical timeline with now line) | H7 |
| §8.1 Kinds: work, appointment, check, cleaning, setup, resume, blocked, idle | Cook | Now variants (§5 table); badges "On the dot", "Quick look", "Waiting"; resume title "Finish: … · 11 left"; idle message | 5–9 |
| §8.2 Contents: title, instruction, dish, planned times/window, status, station, tools, pieces, inputs, outputs, timer, urgency, pausability, blocked reason | Cook | Task card fields (dish, title, time, hand-off, key line, Where, Use), All steps sheet (full text, planned times, can stop halfway?), Pause shown only when pausable | 5, 6, 8, 9, "All steps" |
| §8.3 Current & next | Cook | Now + Next strip + My list | 5, 21 |
| §8.4 Started | Cook | "Start now" (tasks not yet due or with a timer; otherwise Done infers start) | 7 |
| §8.4 Done / Paused / Resumed / Pieces / Acknowledged / Input arrived | Cook | Done · Pause · "Finish: …" + Start · Sheet N is full (per-piece counts are not asked for; a full sheet is reported as the task's progress) · I'm on it · I've got the dough / It's free now | 5–9, 11, 14 |
| §8.5 Cook finished / all finished | Cook / all | Your part is done / Dinner is ready! | 22, 23 |
| §9 Re-plan, stability | System | Invisible; only effects shown | — |
| §9 Running long flag | Cook | "Still chopping?" level 1 | 13 |
| §9 What changed and why, dismissable | Cook | Plan-change notice (+ list of all changes) | 12 |
| §9 Dish can't be on time | All | Dishes card "3 min late", Notes, Forecast strip, watcher/host dish status | H6, W1 |
| §10 Timers: relevance window, remaining, to task, sound+vibration, clear, ≥2 concurrent | Cook | Timers row; level 2 takeover; "Not ready yet" | 10, 11 |
| §11 Interrupt: pick cook, content, override, single ack, 15 s forward, pause & re-plan | Cook | Level 3 takeover; forwarded notice; paused strip | 14, 15 |
| §12 Help raise/lower, everyone sees by name, hard to miss | Cook, watcher / all | Top bar button, blue strip on all screens, People list | 16, 17, H11 |
| §13 Plan report + task details | All | Whole plan tabs, task sheet | H6–H8 |
| §13 Dependency graph (host + standalone address) | Host | Step map tab; `/s/<id>/steps` | H10 |
| §14 Demo mode | Anyone | `/demo` entry "Try it out", persistent small "Demo — nothing is shared" label in the top bar | (described) |
| §14 Simulation | Power users / developers | Separate **Rehearsal** tool at `/rehearse`. It is linked only from Whole plan › Notes › "Rehearse this plan" for the host, and is out of the cooking navigation. Layout: setup column (recipes + serve times, number of cooks, equipment, washing-up option, seed) · Play / Step / Reset · simulated clock · per-cook current task cards (reusing the watcher card) · dish status · numbers · event log. | (described) |
| §15 Real-time | All | Level 0 "Plan updated"; live people dots | — |
| §15 Resilience | All | Offline banner; identity remembered | 18 |
| §15 Local time | All | All times shown as device-local `HH:MM` | — |
| §15 Errors in plain language, dismissable | All | Level 1 error banner with OK | 18 |

## 11. Open questions and trade-offs

1. **Undo for reports.** The spec has no "un-done" report. The design shows **Undo** for 8 s after Done, Pause and piece counts. Option A: delay sending the report by about 5 s (simple, but it conflicts with "shared immediately" and with the 90 s deviation logic). Option B (recommended): add an "undo last report" operation to the spec. Pieces already support counting down.
2. **Start vs Done.** To halve the number of taps, plain work tasks show only **Done**, and the start is inferred (spec §8.4). **Start now** appears only when the start matters: tasks with a timer or waiting phase, tasks before their planned time, and resumed tasks. *Trade-off:* inferred starts make the actual start times less accurate. Should the app auto-start a task when the previous one is done?
3. **"I can't right now" on an interrupt.** It is not in the spec (only acknowledge or time out). It is shown as a secondary button because waiting 15 s for something you already know you can't do wastes precious time. Needs a decision.
4. **"Not ready yet: 2 more minutes" on a finished timer** (e.g. buns need longer). The spec has no "extend timer" report. It could be mapped to "Done later" with re-planning. Needs a decision.
5. **Offline queueing.** The design says "Your taps are kept and sent when you're back". The spec only says progress is stored on the server. This needs client-side queueing and conflict rules, for example when the host already marked the task done.
6. **Hand-off confirmation.** The spec models outputs as task information, not a report. The design folds it into **Done & handed over**. If the receiver's "Input arrived" is the real confirmation, the giver gets no feedback. Should the giver's Done unblock the receiver automatically?
7. **Tool-blocked "It's free now".** The spec lists "Input arrived" only for inputs. Does the same report apply to tool waits?
8. **Taking someone else's task.** §9 mentions "someone takes a task assigned to someone else", but §4 lets cooks report only on their own tasks. The design gives this only to the host (Done for X). Should cooks be able to "Take this over" from the plan? That would be natural when helping someone who asked for help.
9. **Help has no "on my way" response.** People can see a help request but cannot answer it. Suggest adding "I'll help" so the requester knows someone is coming, and so not everyone goes.
10. **Host can't raise help** (spec §12). That is fine socially, but a host who is also cooking might genuinely need help. Consider allowing it.
11. **Who gets level 2 for an appointment due in about 1 min when the assigned cook is free?** The spec defines alerts for timers and interrupts but not "your turn" pre-alerts. The design adds them, because the goal says critical moments are never missed.
12. **Restart undo window** is client-side only. This is acceptable, but other people see nothing for 10 s.
13. **Dish edits while running are forbidden.** The host may want to change only a serve time ("guests are late"). The spec forbids it. Worth revisiting.
14. **Sound on the web.** Browsers block audio until there is a user gesture, and phones in silent mode block vibration on iOS. The design relies on a "Test the alarm" tap on the Waiting screen and on Keep screen on. A native wrapper or a companion device (tablet or laptop on the counter running Kitchen view) is the robust answer.
15. **Hand-off and pieces on the same task.** Showing get-from, pieces and give-to together makes the card tall. The design shows the most imminent one on the card and the rest in All steps.
16. **Multiple dishes with similar colours.** Dish colours come from a fixed 6-colour list, and the dish name always appears. Beyond 6 dishes, colours repeat, so names carry the meaning.
17. **Spec gaps noticed:**
    - No explicit report for "skip / can't do this task" (for example, a missing ingredient).
    - No defined behaviour when the host leaves or goes offline mid-session (who can restart?).
    - No way to transfer the host role.
    - The meaning of "how far apart the portions of the dish finish" needs a plain label. The design uses "Portions finish within N min".
    - Progress on repetitive work: the spec lets cooks report a count of pieces done. The design asks only for whole carriers ("Sheet 2 is full"), since that is what unblocks the next step. The spec should allow progress per carrier (or batch) and drop per-piece counting from the cook's view.
