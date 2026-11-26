import { fmtClock } from './time'

// Pure helpers over the Plan / SessionView shapes (scheduler README §6, server API.md).

export const ACTIONABLE_KINDS = ['work', 'cleaning', 'appointment', 'check', 'setup', 'resume', 'blocked']

export function isIdle(item) {
  return item.kind === 'idle'
}

export function laneFor(plan, participantId) {
  return plan?.lanes?.find((l) => l.participantId === participantId) || null
}

/** Lane items in time order, idle items dropped. */
export function laneItems(lane) {
  return (lane?.items || [])
    .filter((i) => !isIdle(i))
    .slice()
    .sort((a, b) => a.start - b.start)
}

/** All non-idle items across lanes with their lane's participantId attached, sorted by start. */
export function allItems(plan) {
  return (plan?.lanes || [])
    .flatMap((lane) => laneItems(lane).map((item) => ({ ...item, participantId: lane.participantId })))
    .sort((a, b) => a.start - b.start)
}

export function findItem(plan, uuid) {
  for (const lane of plan?.lanes || []) {
    const item = lane.items.find((i) => i.uuid === uuid)
    if (item) return { ...item, participantId: lane.participantId }
  }
  return null
}

/** The first item on a lane that is not done: started/paused beats planned. */
export function currentItem(lane) {
  const items = laneItems(lane)
  return (
    items.find((i) => i.status === 'started' || i.status === 'paused') || items.find((i) => i.status !== 'done') || null
  )
}

export function allDone(plan) {
  const items = allItems(plan)
  return items.length > 0 && items.every((i) => i.status === 'done')
}

export function participantName(session, participantId) {
  const p = session?.participants?.find((x) => x.id === participantId)
  return p?.name || (participantId === '0' ? 'Host' : participantId)
}

export function dishTitle(session, dishId) {
  return session?.dishes?.find((d) => d.id === dishId)?.title || dishId
}

/** Units left for a per-unit item, taking reported progress into account. */
export function unitsLeft(item) {
  if (!item?.units) return null
  const total = item.units.to - item.units.from + 1
  return Math.max(0, total - (item.progress || 0))
}

export function unitsLabel(item, stream = 'units') {
  if (!item?.units) return null
  return `${stream} ${item.units.from}–${item.units.to} of ${item.units.of}`
}

/** Diff entry for one participant, or null. */
export function diffFor(plan, participantId) {
  return plan?.diff?.find((d) => d.participantId === participantId) || null
}

export function describeChange(change) {
  const { field, from, to, reason } = change
  const why = reason ? `: ${reason}` : ''
  if (field === 'next' || field === 'nextTask' || field === 'title')
    return `Your next task changed from ${from} to ${to}${why}`
  if (field === 'start' || field === 'end') {
    const f = typeof from === 'number' ? fmtClock(from) : from
    const t = typeof to === 'number' ? fmtClock(to) : to
    return `${field === 'start' ? 'Start' : 'End'} moved from ${f} to ${t}${why}`
  }
  if (field === 'participantId' || field === 'holder') return `Reassigned from ${from} to ${to}${why}`
  return `${field}: ${from} → ${to}${why}`
}

export function diagnosticSeverity(diag) {
  const code = String(diag?.code || '').toUpperCase()
  if (/LATE|INFEAS|MISS|ERROR|FAIL|OVER|CONFLICT/.test(code)) return 'error'
  if (/WARN|RISK|INTERRUPT|TIGHT|BLOCK|REMOVED|REDISTRIB/.test(code)) return 'warning'
  return 'info'
}

export const KIND_COLORS = {
  work: '#C2410C',
  cleaning: '#64748B',
  check: '#0F766E',
  resume: '#7C3AED',
  setup: '#1D4ED8',
  blocked: '#9CA3AF',
  idle: 'transparent',
  appointment: '#F59E0B',
  appointmentCritical: '#B91C1C',
  appointmentTimed: '#F59E0B',
  done: '#15803D',
}

/** Stable colours for dishes, by their position in the session's dish list. */
export const DISH_COLORS = ['#C2410C', '#7C3AED', '#0F766E', '#1D4ED8', '#BE185D', '#A16207']

export function dishColor(session, dishId) {
  const i = (session?.dishes || []).findIndex((d) => d.id === dishId)
  return i < 0 ? '#64748B' : DISH_COLORS[i % DISH_COLORS.length]
}

/** Human label for an item kind, as shown on task cards. */
export const KIND_LABELS = {
  work: 'Cook',
  cleaning: 'Clean up',
  check: 'Check',
  resume: 'Continue',
  setup: 'Set up',
  blocked: 'Waiting',
  appointment: 'Timed step',
}

export function itemColor(item) {
  if (item.kind === 'appointment') {
    return item.urgency === 'critical' ? KIND_COLORS.appointmentCritical : KIND_COLORS.appointmentTimed
  }
  return KIND_COLORS[item.kind] || KIND_COLORS.work
}

export function kindLabel(item) {
  if (item.kind === 'appointment') return item.urgency === 'critical' ? 'Urgent timed step' : 'Timed step'
  return KIND_LABELS[item.kind] || item.kind
}

/** First letter of a participant's name, for avatars. */
export function initial(name) {
  return (String(name || '?').trim()[0] || '?').toUpperCase()
}

/** Ordered, non-idle items of a lane with their 1-based step number and the lane's total. */
export function stepInfo(lane, uuid) {
  const items = laneItems(lane)
  const index = items.findIndex((i) => i.uuid === uuid)
  return { index: index + 1, total: items.length, done: items.filter((i) => i.status === 'done').length }
}
