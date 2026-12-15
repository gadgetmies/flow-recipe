# Five-course menu

Six recipes for a dinner for six, written to exercise the scheduler together: one recipe per course, plus the side to
the main. They live in `packages/server/src/recipes/`, use the operations added to `operations.xml` for them, and are
covered by `packages/scheduler/test/five-course.test.js`.

Quantities, times and temperatures come from the sources below. All instruction text is our own.

## The menu

| Course | Recipe (`id`) | Serve | Source |
| --- | --- | --- | --- |
| Amuse-bouche | Gougères (`gougeres`) | 18:00 | [King Arthur Baking, Gougères](https://www.kingarthurbaking.com/recipes/gougeres-recipe) |
| Starter | Leeks vinaigrette (`leeks-vinaigrette`) | 18:20 | [Not Quite Nigella, Leeks in Vinaigrette](https://www.notquitenigella.com/2023/07/12/leek-recipe-vinaigrette/) |
| Fish | Seared scallops with lemon beurre blanc (`scallops-beurre-blanc`) | 18:45 | [Williams Sonoma, Sautéed Scallops with Lemon Beurre Blanc](https://www.williams-sonoma.com/recipe/sauteed-scallops-with-lemon-beurre-blanc.html) |
| Main | Coq au vin (`coq-au-vin`) | 19:10 | [Once Upon a Chef, Coq au Vin](https://www.onceuponachef.com/recipes/coq-au-vin.html) |
| Side | Pommes purée (`pommes-puree`) | 19:10 | [PBS SoCal / Cook's Illustrated, French-Style Mashed Potatoes](https://www.pbssocal.org/food/weekend-recipe-french-style-mashed-potatoes-pommes-puree) |
| Dessert | Chocolate fondants (`chocolate-fondant`) | 19:35 | [BBC Good Food Middle East, Chocolate fondant](https://www.bbcgoodfoodme.com/recipes/chocolate-fondant/) |

Source caveats:

- **Gougères.** The King Arthur page gives the cheese, the shaping and the bake, and links to a separate choux paste
  recipe that was not fetched. The paste amounts in the XML are the standard proportions (225 ml water, 113 g butter,
  150 g flour, 4 eggs), from memory.
- **Scallops.** The page was read through a summarising fetch that cut the page short. Check the amounts against the
  live page before cooking from it.
- Two first-choice sources (David Lebovitz for the gougères, Saveur for the leeks) refused the fetch, so the recipes
  above were used instead.

## What the menu exercises

| Wanted | Where |
| --- | --- |
| Oven dish on several trays | Gougères: 32 puffs on two sheets, both shelves at once |
| Hob dish with a long simmer | Coq au vin: 15 min reduction, 30 min covered braise, 10 min finish, all in one casserole. Pommes purée: 35 min simmer |
| Chill or rest of an hour or more | Leeks marinate 1 h in the fridge. Filled fondant moulds chill 1 h |
| À la minute (hold of 5 min or less) | Scallops (3 min) and fondants (3 min); coq au vin plates 5 min |
| Cold dish | Leeks vinaigrette |
| Dishes competing for an appliance or tool | Oven: gougères and fondants. Hob: every recipe. The one whisk: vinaigrette, beurre blanc, purée, fondant batter. Frying pans: scallops and the coq au vin's mushrooms. Baking sheets: gougères and the fondants' tray |

The main's braise is 30 minutes because the source says so. It is the shortest of the "long" steps; the casserole is
on the hob for about 1 h 40 min in all.

## Per recipe

Task counts are recipe tasks; the graph has a few more (oven steps, rounds).

| Recipe | Tasks | New operations used | Appliances | Serving | Short holds (5 min or less) |
| --- | --- | --- | --- | --- | --- |
| `gougeres` | 18 | cook-stirring, rest, beat-in, pipe | hob, oven 200 °C (2 sheets) | hot, 10 min | boiling butter and water 2, flour paste 1, cooked paste 5, baked puffs 5 |
| `leeks-vinaigrette` | 21 | rinse, drain, rest, whisk-emulsion, plate | hob, fridge | cold, 15 min | cooked leeks 3 |
| `scallops-beurre-blanc` | 15 | reduce, mount-butter, pat-dry, sear, plate | hob (saucepan and pan) | hot, 3 min | reduction 5, unseasoned sauce 5, seared scallops 3, plated 3, sauced 3 |
| `coq-au-vin` | 29 | saute, brown, deglaze, reduce, simmer, trim, plate | hob (casserole and pan) | hot, 5 min | pancetta 2, onion 2, onion and garlic 1, deglazed base 5, braising liquid 5, sauce with paste 2, portions 5 |
| `pommes-puree` | 15 | rinse, simmer, drain, mill, whisk | hob | hot, 10 min | melted butter and milk 5, tender potatoes 5, drained potatoes 5, cooking liquid 5, milled potatoes 3, purée 5 |
| `chocolate-fondant` | 25 | melt-over-water, rest, whisk, unmould | hob, fridge, oven 200 °C | hot, 3 min | baked fondants 1, rested 2, turned out 3 |

## New operations

Twenty-one, in the "Savoury cooking" section of `operations.xml`, each with an instruction template in
`packages/scheduler/src/catalogue/instructions.js`. None needed an expansion rule.

| Operation | Station | Time | Attention | Notes |
| --- | --- | --- | --- | --- |
| `rinse` | sink | 30 s + 30 s × √units | attended | soil none |
| `drain` | sink | 45 s | attended | never interrupted |
| `trim` | counter | 15 s per piece | attended | divisible by units |
| `pat-dry` | counter | 20 s + 4 s per piece | attended | divisible by units |
| `sear` | hob | 60 s + 10 s per piece | attended, never interrupted | a pan capacity makes the rounds |
| `brown` | hob | 60 s + duration | monitored, check every 2 min | completion critical |
| `saute` | hob | 30 s + duration | monitored, check every 90 s | completion critical |
| `deglaze` | hob | 60 s | attended | |
| `reduce` | hob | 30 s + duration | monitored, check every 3 min | completion critical |
| `simmer` | hob | 120 s + duration | monitored, check every 10 min | completion timed, 5 min late allowed |
| `cook-stirring` | hob | 150 s | attended, never interrupted | |
| `melt-over-water` | hob | 60 s + 6 min | monitored, check every 90 s | completion timed |
| `mount-butter` | hob | 300 s | attended, never interrupted | tedium 1.2 |
| `whisk-emulsion` | counter | 120 s | attended, never interrupted | |
| `whisk` | counter | 30 s + 90 s × √units | attended, interruptible | |
| `beat-in` | counter | 240 s | attended, interruptible | |
| `mill` | counter | 60 s + 180 s × √units | attended, interruptible | |
| `pipe` | counter | 8 s per mound | attended | divisible by units |
| `rest` | counter | duration | unattended | completion timed |
| `unmould` | counter | 20 s per mould | attended | divisible by units |
| `plate` | counter | 20 s per plate | attended | divisible by units, soil none |

Added to the default inventory (`packages/scheduler/src/inventory.js`): casserole (1), saucepan (2), tray (3),
ramekin (6), side plate, dinner plate and dessert plate (6 each), colander, food mill, tongs, kitchen paper.

## Registration

- The server lists recipes by scanning the recipes directory, so the six appear in `GET /api/recipes` without a change.
- The kitchen view's build (`packages/client/scripts/build-kitchen.mjs`) has them in its recipe list, plus a preset
  "Five-course dinner · 3 cooks · no mise en place" with the serve times above.
- Not added to `packages/client/scripts/bundle-recipes.js`: that is the four-recipe offline demo bundle, a generated
  file with its own tests.

## Results

- Each recipe plans for 2 cooks, with and without mise en place, on time and with no `DEADLOCK`, `INCOMPLETE` or
  `INVARIANT`.
- The whole menu plans for 3 cooks without mise en place: 140 graph tasks, every course on time, start 15:59.
- A simulated run of the whole menu (3 cooks, seeds 1 and 2, with and without mise en place) finishes with every
  course on time.
- The whole menu for 3 cooks **with** mise en place is on time but reports `INVARIANT`. This is the one `todo` in the
  test. See the first scheduler problem below.

## Modelling decisions

1. **One oven temperature per bake.** The gougères source starts at 220 °C and finishes at 175 °C. `bake-in-oven`
   has one temperature and the oven's mode is that temperature, so the bake is 28 minutes at 200 °C.
2. **Gougères are counted in "bun".** The inventory's baking sheet states its capacity as 16 `bun`, and an inventory
   capacity overrides the recipe's. A recipe that names its own unit (`gougere`) gets no carrier and no oven rounds.
3. **Fondants bake as one tray.** Ramekins are counted as units while they are buttered and filled, then the "stand on
   a tray" step drops the unit. With ramekins as carriers each one would take an oven shelf.
4. **Different plates per course.** A plated course keeps its plates until it is served, and the kitchen had six
   plates in all. The inventory now has side, dinner and dessert plates as well, and each course uses its own. Whether
   four courses could share the six plates was not tried.
5. **Plates are reserved on every step from plating to the last.** A reserved tool is freed, and then washed, when the
   output it carries is consumed by the next step, so a plate named only on the plating step was rinsed before the
   garnish.
6. **The casserole is `soil="none"` on every step that leaves something in it** and is returned only at plating.
   Otherwise it is washed between browning and the onions.
7. **After the braise the chicken is counted in `piece`, not `thigh`.** The casserole's capacity (4 thighs) is what
   makes the three browning rounds; any later per-unit step on the same unit is split into rounds of four as well.
8. **The purée goes to the table in a bowl.** Two recipes cannot share a plate, so main and side are two dishes with
   the same serve time.
9. **No water ingredient.** Water is named in the instruction text. As an ingredient it would get a storage place
   and a gathering trip.
10. **Amounts.** Weighed and poured amounts are `measure` tasks; counted and "to taste" amounts are in the text and in
    a `quantity` property on the ingredient. An `amount` on an input inside `<instructions>` is printed in the
    sentence ("the 3 vinaigrette"), so shares of an intermediate are stated in `<inputs>` instead.
11. **Scaling.** Scallops: 18 instead of the source's 30 (a fish course, not a main). Coq au vin × 1.5. Fondants
    × 0.75. Leeks: 3 instead of 2.
12. **Simplifications against the sources.** Fondant moulds are buttered once, not twice with a chill between. The
    scallops go from the pan to the plates instead of waiting in a low oven. Fondant batter chills for 1 h (the
    source says 20 min to overnight); the leeks marinate for 1 h (the source says a few hours improves them).
13. **Attended hob work has a fixed length.** Passive time is always hands-free, so an attended step cannot take its
    length from a `duration` option. `sear`, `cook-stirring` and `mount-butter` carry their time in the catalogue.

## Scheduler problems

Not fixed, as agreed. The first is the only one that fails an assertion.

1. **`INVARIANT`: two items overlap in one lane.** Whole menu, 3 cooks, mise en place on, seed 1:
   `lane Bea: 'coq-au-vin:soften-onions' and 'scallops-beurre-blanc:build-reduction' overlap; lane Bea:
   'coq-au-vin:lift-out-chicken' and 'coq-au-vin:fry-mushrooms@check…' overlap`. Also seen with 2 cooks:
   `'coq-au-vin:soften-onions' and 'chocolate-fondant:cool-chocolate' overlap` (no mise) and
   `'pommes-puree:drain-potatoes' and 'coq-au-vin:return-chicken' overlap` (mise). In each case one of the pair is a
   step pinned to the end of a passive phase or a periodic check. Moving every course after the first 5 minutes
   later (18:25, 18:50, 19:15, 19:40) makes the 3-cook plan clean, so it depends on how the appointments fall.
2. **`NO_APPOINTMENT_HOLDER`** for the end of "Melt over simmering water" in the 2-cook whole-menu plan: nobody is
   free, so it becomes an interrupt.
3. **Planning time.** The whole menu takes about 20 s to plan for 2 cooks and 5–7 s for 3.
4. **A hold that is exceeded without a diagnostic.** Coq au vin, 2 cooks: the braising liquid (hold 5 min) waits
   6 min between lifting the chicken out and stirring in the paste. The scallops' first pan-load (hold 3 min) waits
   4 min for its plates. Nothing is reported.
5. **`REPAIR_START` "start 0 min earlier" and `CRITICAL_PATH`** are reported for coq au vin alone with 2 cooks,
   although the dish is planned on time.
6. **A tool still in use is washed.** Gougères, 2 cooks: the plate of grated cheese is rinsed by one cook while the
   other is still topping the second sheet from it. The step is split in two by sheet and the plate is freed when
   the first half ends.
7. **Measuring picks a container that is not one.** With no tool named on the `measure` step, the fondant flour was
   weighed "into the spatula" and the mould butter "into the ramekin" (the consumer's reserved tools). Naming a cup on
   those two steps avoids it.
8. **Inventory capacity overrides the recipe's, and its unit belongs to one recipe.** See decision 2. `recipe.xsd`
   says the recipe states how many units a carrier holds.
9. **Unit-change warning.** `validate-recipes.js` warns when a step consumes one unit and produces another
   (18 scallops onto 6 plates; mounds onto sheets, as in `buns.xml`). The recipes are valid; these two warnings remain.
