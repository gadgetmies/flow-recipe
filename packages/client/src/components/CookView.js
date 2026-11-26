// The cooking view. "Now" shows one task at a time in large type with its actions pinned to the bottom of the screen
// (thumb reach, messy hands), what comes next, timers along the top and banners for plan changes and help requests.
// "All steps" lists the whole lane; the host and spectators can switch between people and the host can act for them.

import { useEffect, useMemo, useState } from 'react'
import { Box, Button, ButtonBase, Card, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import WavingHandIcon from '@mui/icons-material/WavingHandOutlined'
import CheckIcon from '@mui/icons-material/Check'
import SyncIcon from '@mui/icons-material/Sync'
import CoffeeIcon from '@mui/icons-material/CoffeeOutlined'
import TaskCard, { TaskActions } from './TaskCard'
import Timers from './Timers'
import { currentItem, describeChange, dishTitle, laneFor, laneItems, participantName, stepInfo } from '../utils/plan'
import { fmtClock, fmtMinutes } from '../utils/time'
import { tokens } from '../theme'

export const NAV_HEIGHT = 64

function Banner({ tone = 'info', icon, children, onClose, action }) {
  const palette =
    tone === 'help'
      ? { bg: tokens.timer, fg: tokens.ink }
      : tone === 'neutral'
      ? { bg: tokens.surface, fg: tokens.ink, border: tokens.border }
      : { bg: tokens.handoffSoft, fg: tokens.handoff }
  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="center"
      role="status"
      sx={{ px: 1.5, py: 1.25, borderRadius: 3, bgcolor: palette.bg, color: palette.fg, border: palette.border ? `1px solid ${palette.border}` : 'none', fontSize: 14, lineHeight: 1.4 }}
    >
      {icon && <Box sx={{ display: 'flex', flex: 'none', '& svg': { fontSize: 20 } }}>{icon}</Box>}
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
      {action}
      {onClose && (
        <ButtonBase aria-label="Dismiss" onClick={onClose} sx={{ width: 36, height: 36, borderRadius: 2, fontSize: 22, color: 'inherit', flex: 'none' }}>
          ×
        </ButtonBase>
      )}
    </Stack>
  )
}

function BreakRow({ from, to }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1.75, py: 1.25, borderRadius: 3.5, border: `1px dashed ${tokens.borderStrong}`, color: tokens.muted }}>
      <CoffeeIcon sx={{ fontSize: 20, width: 28 }} />
      <Typography sx={{ flex: 1, fontSize: 14 }}>Free for {fmtMinutes((to - from) / 1000)} — take a breather</Typography>
      <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {fmtClock(from)}
      </Typography>
    </Stack>
  )
}

/** Steps of a lane with a "break" row between items separated by ≥ 5 minutes. */
function withBreaks(items) {
  const out = []
  items.forEach((item, i) => {
    const prev = items[i - 1]
    if (prev && item.start - prev.end >= 5 * 60_000 && item.status !== 'done') out.push({ break: true, from: prev.end, to: item.start, key: `break-${item.uuid}` })
    out.push(item)
  })
  return out
}

export default function CookView({
  plan,
  session,
  participantId,
  name,
  isHost,
  isSpectator,
  isRunning,
  helpRequests = [],
  onAskForHelp,
  onEvent,
  selected,
  onSelect,
  diff,
  onDismissDiff,
  onGoToSession,
}) {
  const [mode, setMode] = useState('now')
  const seesAllLanes = isHost || isSpectator
  const ownLane = laneFor(plan, participantId)
  const lanesWithItems = (plan?.lanes || []).filter((l) => laneItems(l).length > 0)
  const defaultViewed = ownLane && laneItems(ownLane).length > 0 ? participantId : lanesWithItems[0]?.participantId || participantId
  const [viewedLaneId, setViewedLaneId] = useState(defaultViewed)
  useEffect(() => {
    if (selected?.participantId && seesAllLanes) setViewedLaneId(selected.participantId)
  }, [selected, seesAllLanes])
  const laneId = seesAllLanes && (plan?.lanes || []).some((l) => l.participantId === viewedLaneId) ? viewedLaneId : defaultViewed
  const lane = laneFor(plan, laneId)
  const items = useMemo(() => laneItems(lane), [lane])
  const current = currentItem(lane)
  const isOwnLane = laneId === participantId
  const selectedItem = selected?.uuid ? items.find((i) => i.uuid === selected.uuid) : null
  const focus = selectedItem || current
  const browsing = focus && current && focus.uuid !== current.uuid
  const step = focus ? stepInfo(lane, focus.uuid) : null
  const doneCount = items.filter((i) => i.status === 'done').length
  const allMineDone = items.length > 0 && doneCount === items.length
  const upNext = current ? items.filter((i) => i.status !== 'done' && i.uuid !== current.uuid && i.start >= current.start).slice(0, 2) : []
  const canActOn = (item) => !!item && (isHost || (isOwnLane && isRunning && !isSpectator))
  const actAs = isHost && !isOwnLane ? laneId : null
  const helpRequested = helpRequests.includes(participantId)
  const othersNeedHelp = helpRequests.filter((id) => id !== participantId)
  const dishes = (session?.dishes || []).map((d) => d.title || d.recipeId).join(' + ')
  const showBar = mode === 'now' && focus && focus.status !== 'done' && canActOn(focus)
  const laneName = participantName(session, laneId)

  const emit = (type, uuid, extra) => {
    onEvent(type, uuid, extra)
    if (type === 'taskDone' && selected?.uuid === uuid) onSelect(null)
  }

  const select = (item) => {
    onSelect({ uuid: item.uuid, participantId: laneId })
    setMode('now')
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  return (
    <Box sx={{ pb: showBar ? `${NAV_HEIGHT + 96}px` : `${NAV_HEIGHT + 24}px` }}>
      {/* header */}
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, pt: 1.75, pb: 1.25 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 13, color: tokens.muted, fontWeight: 500 }}>
            {dishes || 'Flow Recipe'}
          </Typography>
          <Typography component="h1" sx={{ fontFamily: tokens.display, fontSize: 20, fontWeight: 700 }} noWrap>
            {isOwnLane ? `Hi ${name || 'chef'}` : laneName}
            {items.length > 0 && (
              <Box component="span" sx={{ color: tokens.muted, fontWeight: 600 }}>
                {' '}
                · {allMineDone ? 'all done' : `step ${Math.min(doneCount + 1, items.length)} of ${items.length}`}
              </Box>
            )}
          </Typography>
        </Box>
        {!isHost && !isSpectator && onAskForHelp && (
          <Button
            variant={helpRequested ? 'contained' : 'outlined'}
            color={helpRequested ? 'warning' : 'inherit'}
            className={helpRequested ? 'wiggle' : ''}
            startIcon={<WavingHandIcon />}
            aria-pressed={helpRequested}
            onClick={(e) => {
              e.currentTarget.blur()
              onAskForHelp(!helpRequested)
            }}
            sx={{ borderRadius: 22, flex: 'none', bgcolor: helpRequested ? undefined : tokens.surface, borderColor: tokens.borderStrong }}
          >
            {helpRequested ? 'Help is coming' : 'Help'}
          </Button>
        )}
      </Stack>

      {isOwnLane && isRunning && (
        <Timers
          lane={ownLane}
          onScrollTo={(uuid) => {
            onSelect({ uuid, participantId })
            setMode('now')
          }}
        />
      )}

      <Stack spacing={1} sx={{ px: 2, pb: 1.25 }}>
        {othersNeedHelp.map((id) => (
          <Banner key={`help-${id}`} tone="help" icon={<WavingHandIcon className="wiggle" />}>
            <b>{participantName(session, id)}</b> asked for a hand
          </Banner>
        ))}
        {diff && diff.changes?.length > 0 && (
          <Banner icon={<SyncIcon />} onClose={onDismissDiff}>
            <b>Plan updated.</b>{' '}
            {diff.changes.map((c, i) => (
              <span key={`${c.uuid}-${c.field}-${i}`}>{describeChange(c)}. </span>
            ))}
          </Banner>
        )}
        {plan && !isRunning && (
          <Banner
            tone="neutral"
            action={
              isHost && onGoToSession ? (
                <Button size="small" variant="contained" onClick={onGoToSession} sx={{ flex: 'none' }}>
                  Start
                </Button>
              ) : null
            }
          >
            {isHost ? (
              <>
                <b>Preview.</b> Start cooking from the Session tab when everyone is here.
              </>
            ) : (
              <>
                <b>Not started yet.</b> Read through your steps while {participantName(session, '0')} gets everyone ready.
              </>
            )}
          </Banner>
        )}
      </Stack>

      {seesAllLanes && lanesWithItems.length > 1 && (
        <Stack direction="row" spacing={1} className="hide-scrollbar" sx={{ px: 2, pb: 1.25, overflowX: 'auto' }} role="group" aria-label="Whose steps">
          {lanesWithItems.map((l) => {
            const on = l.participantId === laneId
            const c = currentItem(l)
            return (
              <ButtonBase
                key={l.participantId}
                aria-pressed={on}
                onClick={() => {
                  setViewedLaneId(l.participantId)
                  onSelect(null)
                }}
                sx={{
                  flex: 'none',
                  minHeight: 44,
                  px: 1.75,
                  borderRadius: 22,
                  border: `1px solid ${on ? tokens.ink : tokens.borderStrong}`,
                  bgcolor: on ? tokens.ink : tokens.surface,
                  color: on ? '#fff' : tokens.ink,
                  fontWeight: 600,
                  fontSize: 14,
                  gap: 0.75,
                }}
              >
                {participantName(session, l.participantId)}
                {l.participantId === participantId && ' (you)'}
                {!c && <CheckIcon sx={{ fontSize: 16 }} />}
              </ButtonBase>
            )
          })}
        </Stack>
      )}

      <Box sx={{ px: 2, pb: 1.5 }}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={mode}
          onChange={(_, v) => v && setMode(v)}
          aria-label="View"
          sx={{
            bgcolor: '#E7E8E2',
            borderRadius: 3,
            p: 0.5,
            '& .MuiToggleButton-root': { border: 0, borderRadius: '10px !important', minHeight: 40, textTransform: 'none', fontWeight: 600, fontSize: 15, color: tokens.inkSoft },
            '& .Mui-selected': { bgcolor: `${tokens.surface} !important`, color: `${tokens.ink} !important`, boxShadow: '0 1px 2px rgba(0,0,0,.08)' },
          }}
        >
          <ToggleButton value="now">Now</ToggleButton>
          <ToggleButton value="all">All steps</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {!plan && (
        <Box sx={{ px: 2 }}>
          <Card sx={{ p: 3 }}>
            <Typography>Getting the plan ready…</Typography>
          </Card>
        </Box>
      )}

      {plan && items.length === 0 && (
        <Box sx={{ px: 2 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              No steps for {isOwnLane ? 'you' : laneName} yet
            </Typography>
            <Typography color="text.secondary">{isSpectator ? "You're watching. Pick someone above to follow their steps." : 'Steps appear here as soon as the plan includes you.'}</Typography>
          </Card>
        </Box>
      )}

      {plan && items.length > 0 && mode === 'now' && (
        <Stack spacing={1.5} sx={{ px: 2 }}>
          {allMineDone && !browsing && (
            <Card sx={{ p: 2.5, bgcolor: tokens.success, color: '#fff', borderColor: tokens.success }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <CheckIcon sx={{ fontSize: 40 }} />
                <Box>
                  <Typography variant="h5" component="p">
                    {isOwnLane ? "You've finished all your steps!" : `${laneName} has finished.`}
                  </Typography>
                  <Typography sx={{ opacity: 0.9 }}>Lend someone a hand, or start tidying up.</Typography>
                </Box>
              </Stack>
            </Card>
          )}
          {browsing && (
            <Button variant="text" onClick={() => onSelect(null)} sx={{ alignSelf: 'flex-start', px: 1 }}>
              ← Back to the current step
            </Button>
          )}
          {focus && (
            <TaskCard
              key={focus.uuid}
              item={focus}
              session={session}
              ownParticipantId={participantId}
              laneParticipantId={laneId}
              isCurrent={current?.uuid === focus.uuid}
              expanded
              canAct={canActOn(focus)}
              actAs={actAs}
              onEvent={emit}
              hideActions
            />
          )}
          {step && browsing && (
            <Typography variant="body2" color="text.secondary" sx={{ px: 0.5 }}>
              Step {step.index} of {step.total}
            </Typography>
          )}
          {!browsing && upNext.length > 0 && (
            <Stack spacing={0.75} component="section" aria-label="Up next">
              <Typography variant="overline" sx={{ px: 0.5 }}>
                Up next
              </Typography>
              {withBreaks([current, ...upNext])
                .slice(1)
                .map((entry) =>
                  entry.break ? (
                    <BreakRow key={entry.key} from={entry.from} to={entry.to} />
                  ) : (
                    <TaskCard
                      key={entry.uuid}
                      item={entry}
                      session={session}
                      ownParticipantId={participantId}
                      laneParticipantId={laneId}
                      expanded={false}
                      stepNumber={stepInfo(lane, entry.uuid).index}
                      onToggle={() => select(entry)}
                    />
                  )
                )}
            </Stack>
          )}
        </Stack>
      )}

      {plan && items.length > 0 && mode === 'all' && (
        <Stack spacing={1} sx={{ px: 2 }} component="ol" style={{ listStyle: 'none', margin: 0 }}>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ pb: 0.5 }}>
            <Box sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: tokens.border, overflow: 'hidden' }}>
              <Box sx={{ width: `${(doneCount / items.length) * 100}%`, height: 8, bgcolor: tokens.success }} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600, color: tokens.inkSoft }}>
              {doneCount} of {items.length} done
            </Typography>
          </Stack>
          {withBreaks(items).map((entry) =>
            entry.break ? (
              <li key={entry.key}>
                <BreakRow from={entry.from} to={entry.to} />
              </li>
            ) : (
              <li key={entry.uuid}>
                <TaskCard
                  item={entry}
                  session={session}
                  ownParticipantId={participantId}
                  laneParticipantId={laneId}
                  isCurrent={current?.uuid === entry.uuid}
                  expanded={false}
                  stepNumber={stepInfo(lane, entry.uuid).index}
                  onToggle={() => select(entry)}
                />
              </li>
            )
          )}
        </Stack>
      )}

      {showBar && (
        <Box
          sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: `calc(${NAV_HEIGHT}px + env(safe-area-inset-bottom, 0px))`,
            zIndex: 3,
            px: 2,
            pt: 2,
            pb: 1.25,
            background: `linear-gradient(rgba(244,244,240,0), ${tokens.ground} 28%)`,
          }}
        >
          <Box sx={{ maxWidth: 720, mx: 'auto' }}>
            {focus.dishId && actAs && (
              <Typography variant="body2" color="text.secondary" sx={{ pb: 0.75, textAlign: 'center' }}>
                Acting for {laneName} · {dishTitle(session, focus.dishId)}
              </Typography>
            )}
            <TaskActions item={focus} session={session} canAct actAs={actAs} onEvent={emit} layout="bar" />
          </Box>
        </Box>
      )}
    </Box>
  )
}
