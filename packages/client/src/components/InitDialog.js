// The join screen: your name and whether you are cooking or just watching. One clear button.

import { useState } from 'react'
import { Box, Button, Stack, TextField, Typography } from '@mui/material'
import { tokens } from '../theme'

function Choice({ checked, onSelect, title, hint, value }) {
  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-start',
        p: 2,
        borderRadius: 3.5,
        cursor: 'pointer',
        bgcolor: tokens.surface,
        border: checked ? `2px solid ${tokens.accent}` : `1px solid ${tokens.borderStrong}`,
        m: checked ? 0 : '1px',
      }}
    >
      <input type="radio" name="participation" value={value} checked={checked} onChange={onSelect} style={{ width: 22, height: 22, margin: '2px 0 0', accentColor: tokens.accent }} />
      <span>
        <Typography component="span" sx={{ display: 'block', fontSize: 17, fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography component="span" sx={{ display: 'block', fontSize: 14, color: tokens.inkSoft, mt: 0.25 }}>
          {hint}
        </Typography>
      </span>
    </Box>
  )
}

export default function InitDialog({ name, setName, isSpectator: defaultIsSpectator, onJoin, isHost = false, dishes = '', hostName = '' }) {
  const [isSpectator, setIsSpectator] = useState(defaultIsSpectator ?? false)
  const valid = name.trim() !== ''
  const submit = (e) => {
    e.preventDefault()
    if (valid) onJoin({ name: name.trim(), isSpectator })
  }
  return (
    <Box component="form" onSubmit={submit} sx={{ minHeight: '100vh', boxSizing: 'border-box', maxWidth: 520, mx: 'auto', px: 2.5, pt: { xs: 7, sm: 10 }, pb: 3.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Stack spacing={1.25}>
        <Typography sx={{ fontSize: 14, fontWeight: 700, color: tokens.accent, letterSpacing: '0.04em' }}>FLOW RECIPE</Typography>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 34, sm: 40 } }}>
          {isHost ? 'Cook together, without the chaos' : dishes ? `You're invited to cook ${dishes}` : "You're invited to cook together"}
        </Typography>
        <Typography sx={{ fontSize: 17, lineHeight: 1.5, color: tokens.inkSoft }}>
          {isHost
            ? 'Pick the dishes, invite your friends, and everyone gets their own steps in the right order.'
            : `${hostName ? `${hostName} is hosting. ` : ''}Everyone gets their own steps, in the right order — no recipe juggling.`}
        </Typography>
      </Stack>

      <Stack spacing={1}>
        <Typography component="label" htmlFor="join-name" sx={{ fontSize: 15, fontWeight: 600 }}>
          Your name
        </Typography>
        <TextField
          id="join-name"
          name="name"
          autoFocus
          autoComplete="given-name"
          placeholder="e.g. Alice"
          value={name}
          onChange={(e) => setName(e.target.value)}
          inputProps={{ style: { fontSize: 18, height: 26 } }}
        />
      </Stack>

      <Stack spacing={1} component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
        <Typography component="legend" sx={{ fontSize: 15, fontWeight: 600, p: 0, mb: 1 }}>
          How are you joining?
        </Typography>
        <Choice value="participate" checked={!isSpectator} onSelect={() => setIsSpectator(false)} title="I'm cooking" hint="Get your own steps and timers" />
        <Choice value="spectate" checked={isSpectator} onSelect={() => setIsSpectator(true)} title="Just watching" hint="Follow along without steps" />
      </Stack>

      <Box sx={{ flex: 1 }} />
      <Button type="submit" size="large" variant="contained" disabled={!valid}>
        {isHost ? 'Continue' : 'Join the kitchen'}
      </Button>
    </Box>
  )
}
