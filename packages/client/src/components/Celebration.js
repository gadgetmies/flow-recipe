// The "dinner is served" screen, the food particle animation and the "Let's cook!" popup shown when cooking starts.

import { useEffect, useRef } from 'react'
import { Box, Button, Dialog, Stack, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import confetti from 'canvas-confetti'
import { tokens } from '../theme'

const foodEmojis = ['🍰', '🍪', '🎂', '🍕', '🌮', '🍔', '🥐', '🍓', '🍇', '🍎', '🥑', '🍉', '🍌', '🥝', '🍑', '🥨', '🧁', '🥧']

export function FoodParticleAnimation({ active, restartKey }) {
  const canvasRef = useRef(null)
  const confettiInstanceRef = useRef(null)

  useEffect(() => {
    if (!active) {
      if (canvasRef.current && canvasRef.current.parentNode) {
        canvasRef.current.parentNode.removeChild(canvasRef.current)
        canvasRef.current = null
        confettiInstanceRef.current = null
      }
      return
    }

    if (!canvasRef.current) {
      const canvas = document.createElement('canvas')
      canvas.style.position = 'fixed'
      canvas.style.top = '0'
      canvas.style.left = '0'
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.style.pointerEvents = 'none'
      canvas.style.zIndex = '1600'
      document.body.appendChild(canvas)
      canvasRef.current = canvas
      try {
        confettiInstanceRef.current = confetti.create(canvas, { resize: true, useWorker: false })
      } catch (e) {
        confettiInstanceRef.current = null
      }
    }

    const scalar = 6
    if (confettiInstanceRef.current) {
      try {
        confettiInstanceRef.current({
          spread: 360,
          ticks: 50,
          gravity: 2,
          decay: 0.96,
          flat: true,
          startVelocity: 25,
          shapes: foodEmojis.map((emoji) => confetti.shapeFromText({ text: emoji, scalar })),
          scalar,
        })
      } catch (e) {
        // canvas unavailable (tests)
      }
    }
  }, [active, restartKey])

  return null
}

export function CelebrationPopup({ open, onClose, onRestartAnimation, summary = null }) {
  const handleClose = (event, reason) => {
    if (reason === 'backdropClick') return
    onClose()
  }
  return (
    <Dialog open={open} onClose={handleClose} fullScreen aria-labelledby="celebration-title" PaperProps={{ sx: { bgcolor: tokens.success, color: '#fff', borderRadius: 0, zIndex: 1500 } }}>
      <Stack spacing={2.5} sx={{ minHeight: '100%', boxSizing: 'border-box', px: 3, pt: 9, pb: 4, maxWidth: 560, mx: 'auto', width: '100%' }}>
        <Box sx={{ width: 88, height: 88, borderRadius: 44, bgcolor: '#fff', color: tokens.success, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CheckIcon sx={{ fontSize: 52 }} />
        </Box>
        <Typography id="celebration-title" variant="h3" component="h1" sx={{ fontSize: { xs: 44, sm: 52 }, lineHeight: 1.05 }}>
          Dinner is served.
        </Typography>
        <Typography sx={{ fontSize: 19, lineHeight: 1.45 }}>
          {summary?.dishes ? `${summary.dishes}, ` : 'Every step is done, '}
          {summary?.cooks ? `cooked by ${summary.cooks}.` : 'great teamwork!'}
        </Typography>
        {summary?.stats?.length > 0 && (
          <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${summary.stats.length}, minmax(0, 1fr))`, gap: 1 }}>
            {summary.stats.map((s) => (
              <Box key={s.label} sx={{ bgcolor: 'rgba(255,255,255,.14)', borderRadius: 3.5, p: 1.5 }}>
                <Typography sx={{ fontSize: 26, fontWeight: 700 }}>{s.value}</Typography>
                <Typography sx={{ fontSize: 13 }}>{s.label}</Typography>
              </Box>
            ))}
          </Box>
        )}
        <Box sx={{ flex: 1 }} />
        <Button size="large" variant="contained" onClick={() => onRestartAnimation && onRestartAnimation()} sx={{ bgcolor: '#fff', color: tokens.success, '&:hover': { bgcolor: tokens.successSoft } }}>
          Celebrate!
        </Button>
        <Button size="large" variant="outlined" onClick={handleClose} sx={{ bgcolor: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.7)', borderWidth: 2, '&:hover': { borderWidth: 2, borderColor: '#fff' } }}>
          Back to the plan
        </Button>
      </Stack>
    </Dialog>
  )
}

export function GoPopup({ open }) {
  return (
    <Dialog
      open={open}
      maxWidth="xs"
      fullWidth
      disableEscapeKeyDown
      PaperProps={{
        sx: {
          borderRadius: 6,
          textAlign: 'center',
          p: 4,
          zIndex: 1500,
          bgcolor: tokens.accent,
          color: '#fff',
          animation: open ? 'goBounce 0.6s ease-out' : 'none',
          '@keyframes goBounce': {
            '0%': { transform: 'scale(0.3)', opacity: 0 },
            '50%': { transform: 'scale(1.1)' },
            '70%': { transform: 'scale(0.95)' },
            '100%': { transform: 'scale(1)', opacity: 1 },
          },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
      }}
    >
      <Typography component="div" sx={{ fontFamily: tokens.display, fontWeight: 700, fontSize: { xs: '3.5rem', sm: '4.5rem' }, lineHeight: 1 }}>
        Let's cook!
      </Typography>
      <Typography sx={{ mt: 1.5, fontSize: 18 }}>Your first step is on screen.</Typography>
    </Dialog>
  )
}
