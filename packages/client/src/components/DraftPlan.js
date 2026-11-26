// Team / plan overview: when each dish will be ready, who is doing what right now, the timeline lanes, how evenly the
// work is shared, and the planner's diagnostics. Used by the Team tab and the demo page.

import { Alert, Box, ButtonBase, Card, Chip, LinearProgress, Stack, Typography } from '@mui/material'
import PlanLanes from './PlanLanes'
import { fmtClock, fmtMinutes } from '../utils/time'
import { currentItem, diagnosticSeverity, dishColor, dishTitle, participantName } from '../utils/plan'
import { tokens } from '../theme'
import { Avatar } from './HostSettings'

export function LatenessChip({ late }) {
  const seconds = late || 0
  const sx = { height: 24, fontSize: 12, fontWeight: 700 }
  if (seconds > 60) return <Chip size="small" sx={{ ...sx, bgcolor: tokens.timerSoft, color: tokens.timerInk }} label={`${fmtMinutes(seconds)} late`} />
  if (seconds < -60) return <Chip size="small" sx={{ ...sx, bgcolor: tokens.handoffSoft, color: tokens.handoff }} label={`${fmtMinutes(-seconds)} early`} />
  return <Chip size="small" sx={{ ...sx, bgcolor: tokens.successSoft, color: tokens.successInk }} label="on time" />
}

function Section({ title, children, flush = false }) {
  return (
    <Card component="section" sx={{ p: flush ? 0 : 2, pt: 2, overflow: 'hidden' }}>
      <Typography variant="h6" component="h2" gutterBottom sx={{ px: flush ? 2 : 0 }}>
        {title}
      </Typography>
      {children}
    </Card>
  )
}

function WhoIsDoingWhat({ plan, session, ownParticipantId, helpRequests, onSelect, now }) {
  const lanes = plan.lanes || []
  if (lanes.length === 0) return null
  return (
    <Stack spacing={1}>
      <Typography variant="overline" component="h2" sx={{ px: 0.5 }}>
        Who's doing what
      </Typography>
      {lanes.map((lane, i) => {
        const item = currentItem(lane)
        const active = item && (item.status === 'started' || item.status === 'paused')
        const needsHelp = helpRequests.includes(lane.participantId)
        const what = !item
          ? 'All done'
          : active
          ? `${item.title}${item.end > now ? ` · ${fmtMinutes((item.end - now) / 1000)} left` : ''}`
          : item.start > now + 60_000
          ? `Free until ${fmtClock(item.start)}`
          : `Next: ${item.title}`
        return (
          <Card key={lane.participantId} sx={{ borderRadius: 3.5 }}>
            <ButtonBase
              disabled={!item || !onSelect}
              onClick={() => item && onSelect && onSelect(item, lane.participantId)}
              sx={{ width: '100%', display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'flex-start', textAlign: 'left', p: 1.5 }}
            >
              <Avatar name={participantName(session, lane.participantId)} index={i} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
                  {participantName(session, lane.participantId)}
                  {lane.participantId === ownParticipantId && <span style={{ color: tokens.muted, fontWeight: 500 }}> (you)</span>}
                </Typography>
                <Typography noWrap sx={{ fontSize: 14, color: tokens.inkSoft }}>
                  {what}
                </Typography>
              </Box>
              {needsHelp && <Chip size="small" label="Needs help" sx={{ bgcolor: tokens.timer, color: tokens.ink }} />}
            </ButtonBase>
          </Card>
        )
      })}
    </Stack>
  )
}

export default function DraftPlan({ plan, session, ownParticipantId, selectedUuid, onSelect, now = null, helpRequests = [], showPeople = false }) {
  if (!plan) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="text.secondary">Waiting for the plan…</Typography>
      </Box>
    )
  }
  const clock = now ?? Date.now()
  const loads = plan.report?.loads || {}
  const maxLoad = Math.max(1, ...Object.values(loads).flatMap((l) => [l.load || 0, l.expected || 0]))
  const dishes = plan.dishes || []
  const lateDishes = dishes.filter((d) => (d.late ?? (d.plannedServe - d.serveTarget) / 1000) > 60)

  return (
    <Box>
      <Stack spacing={1.5}>
        <Box sx={{ px: 0.5 }}>
          <Typography variant="h5" component="h1">
            {plan.status === 'draft' ? 'Draft plan' : 'Plan'}
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.inkSoft }}>
            {fmtClock(plan.startTime)} → {fmtClock(plan.endTime)} · {lateDishes.length === 0 ? 'everything on track' : `${lateDishes.length} dish${lateDishes.length > 1 ? 'es' : ''} running late`}
          </Typography>
        </Box>

        <Section title="Dishes">
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1 }}>
            {dishes.map((d) => (
              <Box key={d.dishId} sx={{ borderRadius: 3, bgcolor: tokens.ground, p: 1.5 }}>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Box sx={{ width: 8, height: 8, borderRadius: 4, bgcolor: dishColor(session, d.dishId), flex: 'none' }} />
                  <Typography sx={{ fontWeight: 700, fontSize: 14 }} noWrap>
                    {dishTitle(session, d.dishId)}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: 13, color: tokens.inkSoft, mt: 0.5 }}>
                  Ready {fmtClock(d.plannedServe)} · target {fmtClock(d.serveTarget)}
                </Typography>
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                  <LatenessChip late={d.late ?? (d.plannedServe - d.serveTarget) / 1000} />
                  {d.holdUsed > 0 && <Chip size="small" variant="outlined" sx={{ height: 24, fontSize: 12 }} label={`held ${fmtMinutes(d.holdUsed)}`} />}
                </Stack>
              </Box>
            ))}
          </Box>
        </Section>

        {showPeople && <WhoIsDoingWhat plan={plan} session={session} ownParticipantId={ownParticipantId} helpRequests={helpRequests} onSelect={onSelect} now={clock} />}

        <Section title="Lanes" flush>
          <Box sx={{ px: 1, pb: 1.5 }}>
            <PlanLanes plan={plan} session={session} ownParticipantId={ownParticipantId} selectedUuid={selectedUuid} onSelect={onSelect} fixed={false} now={now} />
          </Box>
        </Section>

        <Section title="Fairness">
          <Stack spacing={1.5}>
            {(plan.lanes || []).map((lane) => {
              const l = loads[lane.participantId] || { load: lane.report?.load || 0, expected: lane.report?.expectedLoad || 0 }
              const own = lane.participantId === ownParticipantId
              return (
                <Box key={lane.participantId}>
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Typography variant="body2" sx={{ fontWeight: own ? 700 : 500 }}>
                      {participantName(session, lane.participantId)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {fmtMinutes(l.load)} of {fmtMinutes(l.expected)} expected
                    </Typography>
                  </Stack>
                  <LinearProgress variant="determinate" color="primary" value={((l.load || 0) / maxLoad) * 100} sx={{ height: 8, borderRadius: 4, mt: 0.5, bgcolor: tokens.sunken }} />
                </Box>
              )
            })}
            {plan.report && (
              <Typography variant="body2" color="text.secondary">
                Balance {Math.round((plan.report.fairness || 0) * 100)}%
                {plan.report.switches !== undefined && ` · ${plan.report.switches} task switches`}
                {plan.report.interruptsRisk !== undefined && ` · interrupt risk ${plan.report.interruptsRisk}`}
              </Typography>
            )}
          </Stack>
        </Section>

        {(plan.diagnostics || []).length > 0 && (
          <Section title="Diagnostics">
            <Stack spacing={1}>
              {plan.diagnostics.map((d, i) => (
                <Alert key={`${d.code}-${i}`} severity={diagnosticSeverity(d)}>
                  <b>{d.code}</b> {d.message}
                  {d.dish && ` (${dishTitle(session, d.dish)})`}
                </Alert>
              ))}
            </Stack>
          </Section>
        )}
      </Stack>
    </Box>
  )
}
