// One plan item. Expanded, it is the big "do this now" card: dish, title, instructions in large type, what you need,
// hand-offs, per-unit progress and its timer. Collapsed, it is a compact row for step lists. The action buttons live in
// `TaskActions`, which the cooking view pins to the bottom of the screen (within thumb reach) and the card renders
// inline otherwise. Buttons emit events (taskStarted / taskDone / taskPaused / taskProgress / appointmentAcknowledged).
// `readOnly` hides the buttons (the demo), `now` replaces the wall clock for countdowns (the demo's simulated clock).

import { useEffect, useState } from 'react'
import { Box, Button, ButtonBase, Card, LinearProgress, Stack, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import AlarmIcon from '@mui/icons-material/AlarmOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import EastIcon from '@mui/icons-material/East'
import WestIcon from '@mui/icons-material/West'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActiveOutlined'
import { fmtClock, fmtCountdown, fmtMinutes } from '../utils/time'
import { dishColor, dishTitle, kindLabel, participantName, unitsLeft } from '../utils/plan'
import { tokens } from '../theme'

/** "rolled-buns#s1" → "rolled buns" */
export function prettyOutput(id) {
  return String(id || '')
    .replace(/#.*$/, '')
    .replace(/^.*:/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
}

const prettyTool = (tool) => prettyOutput(tool.instanceId || tool.type)

/** When an item's timer fires: from the actual start once started, else the planned time. */
export function timerFiresAt(item) {
  if (!item?.timer) return null
  return item.actualStart && item.kind !== 'appointment' ? item.actualStart + item.timer.durationSeconds * 1000 : item.timer.firesAt
}

function unitNoun(item, session) {
  const tool = item.context?.tool
  if (tool && /bun|cake|drink/.test(tool)) return tool
  if (item.dishId) return dishTitle(session, item.dishId).toLowerCase()
  return 'pieces'
}

function StatusLabel({ item, now }) {
  const minutes = fmtMinutes((item.end - item.start) / 1000)
  if (item.status === 'done') return <span style={{ color: tokens.success }}>DONE</span>
  if (item.status === 'started') {
    const left = (item.end - now) / 1000
    return <span style={{ color: tokens.success }}>IN PROGRESS{left > 0 ? ` · ${fmtMinutes(left)} left` : ''}</span>
  }
  if (item.status === 'paused') return <span style={{ color: tokens.timerInk }}>PAUSED</span>
  return (
    <span>
      {fmtClock(item.start)} · {minutes}
    </span>
  )
}

function Callout({ tone = 'handoff', icon, children }) {
  const palette =
    tone === 'timer'
      ? { bg: tokens.timerSoft, fg: tokens.timerInk, border: tokens.timerBorder }
      : tone === 'due'
      ? { bg: tokens.timer, fg: tokens.ink, border: '#B45309' }
      : tone === 'muted'
      ? { bg: tokens.sunken, fg: tokens.inkSoft, border: 'transparent' }
      : { bg: tokens.handoffSoft, fg: tokens.handoff, border: 'transparent' }
  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="flex-start"
      sx={{ p: 1.5, borderRadius: 3, bgcolor: palette.bg, color: palette.fg, border: `1px solid ${palette.border}`, fontSize: 15, lineHeight: 1.4 }}
    >
      <Box sx={{ flex: 'none', display: 'flex', mt: '1px', '& svg': { fontSize: 20 } }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Stack>
  )
}

export function DishTag({ session, dishId }) {
  if (!dishId) return null
  const color = dishColor(session, dishId)
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 26, px: 1.25, borderRadius: 13, bgcolor: tokens.sunken, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
    >
      <Box component="span" sx={{ width: 8, height: 8, borderRadius: 4, bgcolor: color }} />
      {dishTitle(session, dishId)}
    </Box>
  )
}

/** Big, clearly labelled buttons for one item. `layout="bar"` is the sticky bottom bar of the cooking view. */
export function TaskActions({ item, session, canAct, actAs = null, onEvent, layout = 'inline' }) {
  if (!item || !canAct || item.status === 'done') return null
  const isStarted = item.status === 'started'
  const isPaused = item.status === 'paused'
  const extra = actAs ? { actAs } : {}
  const emit = (type, more = {}) => onEvent && onEvent(type, item.uuid, { ...extra, ...more })
  const forWhom = actAs ? ` for ${participantName(session, actAs)}` : ''
  const size = layout === 'bar' ? 'large' : 'medium'
  const secondarySx = layout === 'bar' ? { flex: '0 0 auto', minWidth: 112 } : {}
  const primarySx = { flex: 1 }
  const total = item.units ? item.units.to - item.units.from + 1 : 0

  let buttons
  if (item.kind === 'appointment') {
    buttons = !isStarted ? (
      <>
        <Button size={size} variant="outlined" sx={secondarySx} onClick={() => emit('taskDone')}>
          Done
        </Button>
        <Button size={size} variant="contained" sx={primarySx} startIcon={<NotificationsActiveIcon />} onClick={() => emit('appointmentAcknowledged')}>
          I'm on it{forWhom}
        </Button>
      </>
    ) : (
      <Button size={size} variant="contained" sx={primarySx} startIcon={<CheckIcon />} onClick={() => emit('taskDone')}>
        Done{forWhom}
      </Button>
    )
  } else if (item.kind === 'blocked') {
    buttons = (
      <Button size={size} variant="contained" color="secondary" sx={primarySx} onClick={() => emit('taskDone')}>
        It's here — continue
      </Button>
    )
  } else if (!isStarted) {
    buttons = (
      <>
        <Button size={size} variant="outlined" sx={secondarySx} startIcon={<CheckIcon />} onClick={() => emit('taskDone')}>
          {actAs ? 'Mark done' : 'Already done'}
        </Button>
        <Button size={size} variant="contained" sx={primarySx} startIcon={<PlayArrowIcon />} onClick={() => emit('taskStarted')}>
          {isPaused ? 'Resume' : 'Start'}
          {forWhom}
        </Button>
      </>
    )
  } else {
    buttons = (
      <>
        {item.preemptible !== 'never' && (
          <Button size={size} variant="outlined" sx={secondarySx} startIcon={<PauseIcon />} onClick={() => emit('taskPaused')}>
            Pause
          </Button>
        )}
        <Button size={size} variant="contained" sx={primarySx} startIcon={<CheckIcon />} onClick={() => emit('taskDone')}>
          {actAs ? `Mark done${forWhom}` : total > 0 ? `All ${total} done — next` : 'Done — next task'}
        </Button>
      </>
    )
  }

  return (
    <Stack direction="row" spacing={1.25} sx={{ width: '100%' }}>
      {buttons}
    </Stack>
  )
}

function UnitsProgress({ item, session, canAct, onEvent, actAs }) {
  const total = item.units.to - item.units.from + 1
  const progress = Math.min(total, item.progress || 0)
  const noun = unitNoun(item, session)
  const extra = actAs ? { actAs } : {}
  const set = (units) => onEvent && onEvent('taskProgress', item.uuid, { ...extra, units })
  const active = canAct && item.status !== 'done' && (item.status === 'started' || item.status === 'paused')
  const step = Math.max(2, Math.min(8, Math.round(total / 4)))
  return (
    <Box sx={{ borderRadius: 4, bgcolor: tokens.ground, p: 1.75 }}>
      <Stack direction="row" alignItems="baseline" spacing={1}>
        <Typography component="span" sx={{ fontFamily: tokens.display, fontSize: 40, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
          {progress}
        </Typography>
        <Typography component="span" sx={{ fontSize: 18, color: tokens.inkSoft }}>
          of {total} {noun}
        </Typography>
      </Stack>
      {item.units.of > total && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Your share: {item.units.from}–{item.units.to} of {item.units.of}
        </Typography>
      )}
      <LinearProgress
        variant="determinate"
        color="success"
        value={total ? (progress / total) * 100 : 0}
        sx={{ mt: 1.25, height: 10, borderRadius: 5, bgcolor: tokens.border }}
        aria-label={`${progress} of ${total} done`}
      />
      {active && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1, mt: 1.5 }}>
          <Button variant="outlined" sx={{ minHeight: 56, fontSize: 20, fontWeight: 700 }} aria-label="One less" disabled={progress <= 0} onClick={() => set(progress - 1)}>
            −1
          </Button>
          <Button variant="contained" color="secondary" sx={{ minHeight: 56, fontSize: 20, fontWeight: 700 }} disabled={progress >= total} onClick={() => set(progress + 1)}>
            +1
          </Button>
          <Button variant="outlined" sx={{ minHeight: 56, fontSize: 20, fontWeight: 700 }} disabled={progress >= total} onClick={() => set(Math.min(total, progress + step))}>
            +{step}
          </Button>
        </Box>
      )}
    </Box>
  )
}

function StepBubble({ item, number, highlighted }) {
  const base = { width: 28, height: 28, borderRadius: 14, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, boxSizing: 'border-box' }
  if (item.status === 'done') {
    return (
      <Box sx={{ ...base, bgcolor: tokens.successSoft, color: tokens.success }}>
        <CheckIcon sx={{ fontSize: 16 }} />
      </Box>
    )
  }
  if (item.timer || item.kind === 'appointment') {
    return (
      <Box sx={{ ...base, bgcolor: highlighted ? tokens.accent : tokens.timerSoft, color: highlighted ? '#fff' : tokens.timerInk }}>
        <AlarmIcon sx={{ fontSize: 16 }} />
      </Box>
    )
  }
  if (highlighted) return <Box sx={{ ...base, bgcolor: tokens.accent, color: '#fff' }}>{number ?? ''}</Box>
  return <Box sx={{ ...base, border: `2px solid ${tokens.borderStrong}`, color: tokens.muted }}>{number ?? ''}</Box>
}

export default function TaskCard({
  item,
  session,
  ownParticipantId,
  laneParticipantId,
  isCurrent = false,
  expanded = true,
  canAct: canActProp = false,
  actAs = null,
  onToggle,
  onEvent,
  timerDue = null,
  readOnly = false,
  now: nowProp = null,
  hideActions = false,
  stepNumber = null,
}) {
  const [wallClock, setWallClock] = useState(Date.now())
  const now = nowProp ?? wallClock
  const ticking = expanded && nowProp === null && (!!item.timer || !!item.passiveUntil || item.status === 'started')
  useEffect(() => {
    if (!ticking) return undefined
    const id = setInterval(() => setWallClock(Date.now()), 1000)
    return () => clearInterval(id)
  }, [ticking])

  const canAct = canActProp && !readOnly
  const isDone = item.status === 'done'
  const left = unitsLeft(item)
  const laneName = laneParticipantId && laneParticipantId !== ownParticipantId ? participantName(session, laneParticipantId) : null
  const firesAt = timerFiresAt(item)
  const timerOverdue = firesAt !== null && firesAt <= now
  const title = item.kind === 'resume' && left !== null ? `${item.title}: ${left} left` : item.title
  const inputs = item.inputsFrom.filter((h) => h.participantId !== laneParticipantId)
  const outputs = item.outputsTo.filter((h) => h.participantId !== laneParticipantId)

  if (!expanded) {
    return (
      <Card id={`task-${item.uuid}`} sx={{ borderRadius: 3.5, scrollMarginTop: 72, borderColor: isCurrent ? tokens.accent : tokens.border, borderWidth: isCurrent ? 2 : 1, bgcolor: isDone ? 'transparent' : tokens.surface }}>
        <ButtonBase
          onClick={onToggle}
          disabled={!onToggle}
          sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: 1.75, py: 1.5, minHeight: 56, textAlign: 'left', justifyContent: 'flex-start' }}
        >
          <StepBubble item={item} number={stepNumber} highlighted={isCurrent} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: isCurrent ? 17 : 15, fontWeight: isCurrent ? 700 : 500, color: isDone ? tokens.muted : tokens.ink, textDecoration: isDone ? 'line-through' : 'none' }}>
              {title}
            </Typography>
            {(laneName || item.dishId) && !isDone && (
              <Typography variant="body2" color="text.secondary" noWrap>
                {[laneName, item.dishId ? dishTitle(session, item.dishId) : null, kindLabel(item)].filter(Boolean).join(' · ')}
              </Typography>
            )}
          </Box>
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: isCurrent ? tokens.accentDark : tokens.muted, fontWeight: isCurrent ? 700 : 500 }}>
            {isCurrent && !isDone ? 'NOW' : fmtClock(item.start)}
          </Typography>
        </ButtonBase>
      </Card>
    )
  }

  return (
    <Card
      id={`task-${item.uuid}`}
      sx={{ scrollMarginTop: 72, p: { xs: 2.25, sm: 3 }, boxShadow: '0 1px 2px rgba(20,25,22,.06)', borderColor: isCurrent ? tokens.borderStrong : tokens.border, opacity: isDone ? 0.75 : 1 }}
    >
      <Stack spacing={1.75}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <DishTag session={session} dishId={item.dishId} />
          <Box component="span" sx={{ height: 26, display: 'inline-flex', alignItems: 'center', px: 1.25, borderRadius: 13, bgcolor: tokens.sunken, color: tokens.inkSoft, fontSize: 13, fontWeight: 500 }}>
            {kindLabel(item)}
            {item.context?.station ? ` · ${item.context.station}` : ''}
          </Box>
          {laneName && (
            <Box component="span" sx={{ height: 26, display: 'inline-flex', alignItems: 'center', px: 1.25, borderRadius: 13, bgcolor: tokens.ink, color: '#fff', fontSize: 13, fontWeight: 600 }}>
              {laneName}
            </Box>
          )}
          <Typography component="span" sx={{ ml: 'auto', fontSize: 13, fontWeight: 700, color: tokens.muted, letterSpacing: '0.02em' }}>
            <StatusLabel item={item} now={now} />
          </Typography>
        </Stack>

        <Typography variant="h4" component="h2" sx={{ fontSize: { xs: 30, sm: 34 } }}>
          {title}
          {isDone && <CheckIcon sx={{ verticalAlign: 'middle', ml: 1, color: tokens.success, fontSize: 30 }} />}
        </Typography>

        {item.kind === 'blocked' && (
          <Callout tone="muted" icon={<HourglassEmptyIcon />}>
            Waiting for {item.context?.tool ? `a free ${prettyOutput(item.context.tool)}` : 'an ingredient'}
            {item.inputsFrom.length > 0 && ` from ${item.inputsFrom.map((h) => participantName(session, h.participantId)).join(', ')}`}
          </Callout>
        )}

        {item.instructions && <Typography sx={{ fontSize: { xs: 18, sm: 20 }, lineHeight: 1.5, whiteSpace: 'pre-line', color: '#252B27' }}>{item.instructions}</Typography>}

        {item.tools.length > 0 && (
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
            <Typography component="span" sx={{ fontSize: 13, fontWeight: 600, color: tokens.muted, mr: 0.25 }}>
              You need
            </Typography>
            {item.tools.map((tool, i) => (
              <Box key={`${tool.instanceId}-${i}`} component="span" sx={{ px: 1.25, py: 0.6, borderRadius: 2, bgcolor: tokens.sunken, fontSize: 14 }}>
                {prettyTool(tool)}
              </Box>
            ))}
          </Stack>
        )}

        {inputs.map((h, i) => (
          <Callout key={`in-${h.outputId}-${i}`} icon={<WestIcon />}>
            <b>
              Get the {prettyOutput(h.outputId)} from {participantName(session, h.participantId)}
            </b>
            {h.byTime && <> · by {fmtClock(h.byTime)}</>}
          </Callout>
        ))}
        {outputs.map((h, i) => (
          <Callout key={`out-${h.outputId}-${i}`} icon={<EastIcon />}>
            <b>
              Hand the {prettyOutput(h.outputId)} to {participantName(session, h.participantId)}
            </b>
            {h.byTime && <> · by {fmtClock(h.byTime)}</>}
          </Callout>
        ))}

        {item.units && <UnitsProgress item={item} session={session} canAct={canAct} onEvent={onEvent} actAs={actAs} />}

        {item.timer && !isDone && (
          <Callout tone={timerOverdue || timerDue ? 'due' : 'timer'} icon={<AlarmIcon />}>
            <Typography component="span" sx={{ fontWeight: 700, fontSize: 18 }}>
              {item.timer.title}:{' '}
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{timerOverdue ? 'now!' : fmtCountdown(firesAt, now)}</span>
            </Typography>
            {!timerOverdue && <Box sx={{ fontSize: 14 }}>at {fmtClock(firesAt)} — we'll beep when it's time</Box>}
          </Callout>
        )}
        {item.passiveUntil && item.status === 'started' && !item.timer && (
          <Typography variant="body2" color="text.secondary">
            Hands-free until {fmtClock(item.passiveUntil)}
          </Typography>
        )}

        {item.window && !isDone && (
          <Typography variant="body2" color="text.secondary">
            Do this between {fmtClock(item.window.earliest)} and {fmtClock(item.window.latest)}
          </Typography>
        )}

        {!hideActions && canAct && !isDone && (
          <Box sx={{ pt: 0.5 }}>
            <TaskActions item={item} session={session} canAct={canAct} actAs={actAs} onEvent={onEvent} />
          </Box>
        )}
      </Stack>
    </Card>
  )
}
