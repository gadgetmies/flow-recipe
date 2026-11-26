// Full-screen alert when an `interrupt` arrives for me (spec §6.3): what to do, a big deadline countdown, which task
// will be paused, and one "I'm on it" button that emits appointmentAcknowledged.

import { useEffect, useState } from 'react'
import { Box, Button, Dialog, Stack, Typography } from '@mui/material'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActiveOutlined'
import { fmtCountdown } from '../utils/time'
import { findItem, unitsLeft } from '../utils/plan'
import { beep, vibrate } from './Timers'
import { tokens } from '../theme'

export default function InterruptAlert({ interrupt, plan, onAcknowledge }) {
  const [now, setNow] = useState(Date.now())
  const open = !!interrupt
  const key = interrupt ? interrupt.appointmentUuid : null

  useEffect(() => {
    if (!open) return undefined
    beep()
    vibrate([300, 100, 300, 100, 300])
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [open, key])

  if (!interrupt) return null

  const paused = interrupt.preempts ? findItem(plan, interrupt.preempts) : null
  const left = paused ? unitsLeft(paused) : null
  const overdue = interrupt.deadline <= now

  return (
    <Dialog open fullScreen aria-labelledby="interrupt-title" PaperProps={{ sx: { bgcolor: tokens.danger, color: '#fff', borderRadius: 0 } }}>
      <Stack spacing={2.5} sx={{ minHeight: '100%', boxSizing: 'border-box', px: 3, pt: 6, pb: 4, maxWidth: 560, mx: 'auto', width: '100%' }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ fontWeight: 700, letterSpacing: '0.06em', fontSize: 15 }}>
          <NotificationsActiveIcon className="wiggle" />
          <span>NEEDS YOU NOW</span>
        </Stack>
        <Typography id="interrupt-title" variant="h3" component="h1" sx={{ fontSize: { xs: 38, sm: 48 }, lineHeight: 1.05 }}>
          {interrupt.title}
        </Typography>
        {interrupt.instructions && <Typography sx={{ fontSize: 20, lineHeight: 1.45 }}>{interrupt.instructions}</Typography>}
        <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ flex: 1, py: 2 }}>
          {!overdue && <Typography sx={{ fontWeight: 600, opacity: 0.9 }}>within</Typography>}
          <Typography component="div" sx={{ fontFamily: tokens.display, fontWeight: 700, fontSize: { xs: 88, sm: 112 }, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
            {overdue ? 'NOW' : fmtCountdown(interrupt.deadline, now)}
          </Typography>
        </Stack>
        <Box sx={{ borderRadius: 3.5, bgcolor: 'rgba(0,0,0,.18)', px: 2, py: 1.75, fontSize: 16, lineHeight: 1.4 }}>
          {paused ? (
            <>
              We'll pause <b>{paused.title}</b> for you{left !== null ? ` — ${left} left when you come back` : ''}.
            </>
          ) : (
            'Nothing to pause — go now.'
          )}
        </Box>
        <Button
          size="large"
          variant="contained"
          onClick={() => onAcknowledge && onAcknowledge(interrupt)}
          sx={{ minHeight: 72, fontSize: 22, fontWeight: 800, borderRadius: 4.5, bgcolor: '#fff', color: tokens.danger, '&:hover': { bgcolor: '#FDE2E2' } }}
        >
          I'm on it
        </Button>
      </Stack>
    </Dialog>
  )
}
