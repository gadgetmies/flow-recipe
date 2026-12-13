// Switching cost (spec §3.7) and assignment cost (spec §5.5 step 4c).

/** True for the measuring activity (measuring ingredients, for any dish). Gathering is a separate activity. */
export function isMeasuringContext(c) {
  return !!c && c.activity === 'measure'
}

/** True when both contexts are the same activity (measuring, gathering or setting up), whatever the dish. */
function sameActivity(a, b) {
  return !!a && !!b && !!a.activity && a.activity === b.activity
}

/** Setup seconds for a participant moving from context a to context b. */
export function switchSeconds(a, b, matrix) {
  if (!b) return 0
  if (!a) return matrix.any
  if (a.task && a.task === b.task) return matrix.sameContext
  // measuring after measuring, one trip after another, one station set-up after another: one continuous activity
  // (spec §3.7)
  if (sameActivity(a, b)) return matrix.measuring ?? matrix.any
  // The dish plays no part: what costs time is what changes for the person (station, tool), not which dish the step
  // belongs to (spec §1.1, §3.7).
  // same station and tool: only reading the next instruction
  if (a.station === b.station && (a.tool || null) === (b.tool || null)) return matrix.any
  let s = matrix.any
  if (a.station === b.station) s += matrix.otherTool ?? 15
  else s += matrix.otherStation ?? 30
  if (a.station === 'sink' || a.soil === 'wash') s += matrix.afterCleaning
  return s
}

/** True when two contexts count as the same for the switch count in the objective. */
export function sameContext(a, b) {
  if (!a || !b) return false
  if (sameActivity(a, b)) return true
  return a.station === b.station && (a.tool || null) === (b.tool || null)
}

/**
 * Cost of giving task `task` to participant `p` at time t. Lower is better.
 * loads: { [id]: tedium-weighted active seconds so far }, meanLoad: average over cooks.
 */
export function assignmentCost({ p, task, setup, loads, expected, policy, isCleaning, continuesChain }) {
  const w = policy.weights
  const exp = Math.max(1, expected[p.id] || 1)
  const rel = ((loads[p.id] || 0) - exp) / exp // >0 overloaded relative to their fair share
  let cost = setup
  cost += w.fair * 60 * rel
  cost += 30 * (1 / p.speed - 1) * (task.active || 0) / 60
  if (isCleaning && policy.cleaning === 'dedicated' && p.role !== 'cleaner') cost += 600
  if (!isCleaning && policy.cleaning === 'dedicated' && p.role === 'cleaner') cost += 120
  if (continuesChain) cost -= 20
  cost += 10 * (p.timers ? p.timers.length : 0)
  return cost
}
