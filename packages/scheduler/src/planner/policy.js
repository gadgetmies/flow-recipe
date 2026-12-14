// Session policy defaults (spec §11) and merge helper.

export const DEFAULT_POLICY = Object.freeze({
  weights: { fair: 10, idle: 8, switch: 3, interrupt: 5, robust: 2, span: 1, stable: 4, fresh: 2, late: 10, violation: 1000 }, // late: per second past the serve window; violation: per hard-constraint violation (spec §5.6)
  switchMatrix: { sameContext: 0, any: 10, otherTool: 15, otherStation: 30, afterCleaning: 30, measuring: 10 },
  minChunkSeconds: 180,
  maxIdleStretchSeconds: 480,
  slackBufferFraction: 0.1,
  slackBufferMinSeconds: 120,
  hotHoldSeconds: 600,
  coldHoldSeconds: 1200,
  cleaning: 'shared',
  endOfSessionCleaning: true,
  miseEnPlace: false,
  // Floating work that would tie something up by starting early (a container of its own, an appliance or a timer) starts
  // no earlier than this before its latest start; other work whose result keeps starts as soon as its inputs are ready
  // and someone is free (dispatch.js). A hold (the result spoils) delays any start (release times, spec §5.3).
  floatWindowSeconds: 3600,
  // Measuring (spec §3.7, §5.5): one person measures, for any number of dishes. Another person takes over only a whole
  // dish nobody has started (when they would otherwise be idle) or when the measurer is over their fair share by more
  // than the tolerance. The measurer is waited for when free within the handoff wait, and is nudged away from other
  // work while measuring is pending.
  measuringHandoffWaitSeconds: 180,
  measuringFairnessTolerance: 0.25,
  measuringOwnerFocus: 90,
  // Default time an ingredient may stay out of the fridge / freezer (recipes override per ingredient).
  storageHoldSeconds: { fridge: 3600, freezer: 600 },
  // With mise en place, fridge and freezer items are taken out at most this long before their latest start.
  gatherLeadSeconds: 900,
  gatherSplit: 'auto',
  setUpBy: 'auto',
  // Cold ingredients go back to the fridge or freezer at most this long after their last use (mise en place).
  putBackSeconds: 60,
  // Amounts in instructions (spec §3.10): 'grams' (weigh everything that has a known density), 'metric', 'imperial'.
  units: 'grams',
  minAppointmentPassiveSeconds: 180,
  leadSeconds: 30,
  preheatMarginSeconds: 120, // an oven (or other preheated appliance) is planned hot this long before its first use (spec §5.5)
  reactionSeconds: 30,
  ackTimeoutSeconds: 15,
  replanThresholdSeconds: 90,
  replanDebounceSeconds: 10,
  stabilityHorizonSeconds: 900,
  searchBudgetMs: 1500, // safety cap only: searchIterations normally ends the search, which keeps plans deterministic per seed
  replanBudgetMs: 600,
  searchIterations: 100, // Phase F stops at this many moves or at the wall-clock budget, whichever comes first (the plan is deterministic when the cap is what stops it)
  replanIterations: 30,
  seed: 1,
})

/** Deep-merge a partial policy over the defaults. */
export function mergePolicy(partial = {}) {
  const out = { ...DEFAULT_POLICY, weights: { ...DEFAULT_POLICY.weights }, switchMatrix: { ...DEFAULT_POLICY.switchMatrix }, storageHoldSeconds: { ...DEFAULT_POLICY.storageHoldSeconds } }
  for (const [k, v] of Object.entries(partial || {})) {
    if (v === undefined || v === null) continue
    if (k === 'weights' || k === 'switchMatrix' || k === 'storageHoldSeconds') out[k] = { ...out[k], ...v }
    else out[k] = v
  }
  return out
}

export const DEFAULT_PARTICIPANT = Object.freeze({
  speed: 1,
  capabilities: null,
  role: 'cook',
  targetShare: 1,
  maxConcurrentTimers: 2,
  availability: null,
  placeholder: false,
})

export function normaliseParticipant(p) {
  const out = { ...DEFAULT_PARTICIPANT, ...p }
  if (!(out.speed > 0)) out.speed = 1
  if (!(out.targetShare >= 0)) out.targetShare = 1
  if (!(out.maxConcurrentTimers >= 1)) out.maxConcurrentTimers = 2
  return out
}
