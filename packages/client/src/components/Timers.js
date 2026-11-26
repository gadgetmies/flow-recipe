// The timer strip at the top of the cooking view: one chip per running or upcoming timer on the own lane, counting
// down; when a timer is due it turns solid amber, beeps and vibrates, and stays until "Got it" is tapped. Tapping a
// running timer opens its task.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, ButtonBase, Stack } from '@mui/material'
import AlarmIcon from '@mui/icons-material/AlarmOutlined'
import { fmtDuration } from '../utils/time'
import { laneItems } from '../utils/plan'
import { timerFiresAt } from './TaskCard'
import { tokens } from '../theme'

const LOOKAHEAD_MS = 30 * 60_000

export function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.value = 0.2
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.35)
    osc.onended = () => ctx.close && ctx.close()
  } catch (e) {
    // audio unavailable
  }
}

export function vibrate(pattern = [200, 100, 200]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern)
  } catch (e) {
    // ignore
  }
}

/** Timers derived from a lane: { uuid, title, end, item }, only for items that are not done. */
export function timersForLane(lane, now) {
  return laneItems(lane)
    .filter((item) => item.timer && item.status !== 'done')
    .map((item) => ({ uuid: item.uuid, title: item.timer.title, end: timerFiresAt(item), item }))
    .filter((t) => t.item.status === 'started' || t.item.status === 'paused' || t.end - now < LOOKAHEAD_MS)
    .sort((a, b) => a.end - b.end)
}

export default function Timers({ lane, onScrollTo, onTimerDue }) {
  const [now, setNow] = useState(Date.now())
  const [dismissed, setDismissed] = useState([])
  const firedRef = useRef(new Set())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const timers = useMemo(() => timersForLane(lane, now).filter((t) => !dismissed.includes(t.uuid)), [lane, now, dismissed])

  useEffect(() => {
    for (const t of timers) {
      if (t.end <= now && !firedRef.current.has(t.uuid)) {
        firedRef.current.add(t.uuid)
        beep()
        vibrate()
        if (onTimerDue) onTimerDue(t.item)
      }
    }
  }, [timers, now, onTimerDue])

  const dismiss = useCallback((uuid) => setDismissed((d) => [...d, uuid]), [])

  if (timers.length === 0) return null

  return (
    <Stack
      direction="row"
      spacing={1}
      aria-label="Timers"
      className="hide-scrollbar"
      sx={{ overflowX: 'auto', px: 2, pb: 1.25, mx: { sm: 0 }, scrollSnapType: 'x proximity' }}
    >
      {timers.map(({ title, end, uuid }) => {
        const timeLeft = Math.max(0, (end - now) / 1000)
        const due = timeLeft === 0
        const running = end - now < LOOKAHEAD_MS
        return (
          <ButtonBase
            key={`timer-${uuid}`}
            className={due ? 'wiggle' : ''}
            onClick={() => (due ? dismiss(uuid) : onScrollTo && onScrollTo(uuid))}
            aria-label={due ? `${title} is ready. Tap to clear.` : `${title}, ${fmtDuration(timeLeft)} left`}
            sx={{
              flex: 'none',
              height: due ? 52 : 44,
              px: 1.75,
              gap: 1,
              borderRadius: 3,
              scrollSnapAlign: 'start',
              border: `${due ? 2 : 1}px solid ${due ? '#B45309' : running ? tokens.timerBorder : tokens.border}`,
              bgcolor: due ? tokens.timer : running ? tokens.timerSoft : tokens.surface,
              color: due ? tokens.ink : tokens.timerInk,
              fontSize: due ? 16 : 14,
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            <AlarmIcon sx={{ fontSize: 19 }} />
            {title}
            <Box component="span" sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {due ? 'ready!' : fmtDuration(timeLeft)}
            </Box>
            {due && (
              <Box component="span" sx={{ ml: 0.5, px: 1, py: 0.25, borderRadius: 2, bgcolor: 'rgba(255,255,255,.55)', fontSize: 13 }}>
                Got it
              </Box>
            )}
          </ButtonBase>
        )
      })}
    </Stack>
  )
}
