// Shopping list with tick-off checkboxes (remembered per session on this device) and a copy-to-clipboard button.

import { useState } from 'react'
import { Box, Button, Card, Stack, Typography } from '@mui/material'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import { tokens } from '../theme'

const storageKey = (sessionId) => `shopping-${sessionId}`

function loadTicked(sessionId) {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(sessionId))) || []
  } catch (e) {
    return []
  }
}

const label = ({ amount, unit, name }) => `${amount ?? ''} ${unit ?? ''} ${name}`.replace(/\s+/g, ' ').trim()

function Row({ item, ticked, onToggle }) {
  return (
    <li>
      <Box
        component="label"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.75,
          minHeight: 56,
          px: 1.75,
          borderRadius: 3.5,
          cursor: 'pointer',
          bgcolor: ticked ? 'transparent' : tokens.surface,
          border: `1px solid ${tokens.border}`,
          color: ticked ? tokens.muted : tokens.ink,
        }}
      >
        <input type="checkbox" checked={ticked} onChange={onToggle} style={{ width: 24, height: 24, accentColor: tokens.success, flex: 'none' }} />
        <Typography sx={{ flex: 1, fontSize: 17, textDecoration: ticked ? 'line-through' : 'none' }}>{item.name}</Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>{`${item.amount ?? ''} ${item.unit ?? ''}`.trim()}</Typography>
      </Box>
    </li>
  )
}

export default function ShoppingList({ shoppingList, sessionId = 'default' }) {
  const items = (shoppingList || []).map((item, i) => ({ ...item, key: `${item.name}-${i}` }))
  const [ticked, setTicked] = useState(() => loadTicked(sessionId))
  const [copied, setCopied] = useState(false)

  const toggle = (key) => {
    const next = ticked.includes(key) ? ticked.filter((k) => k !== key) : [...ticked, key]
    setTicked(next)
    try {
      window.localStorage.setItem(storageKey(sessionId), JSON.stringify(next))
    } catch (e) {
      // storage unavailable
    }
  }
  const copy = () => {
    try {
      navigator.clipboard.writeText(items.filter((i) => !ticked.includes(i.key)).map(label).join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      // clipboard unavailable
    }
  }

  const open = items.filter((i) => !ticked.includes(i.key))
  const inBasket = items.filter((i) => ticked.includes(i.key))

  return (
    <Box sx={{ px: 2, pt: 1.75 }}>
      <Stack direction="row" alignItems="flex-end" spacing={1.5} sx={{ pb: 1.5 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" component="h1">
            Shopping list
          </Typography>
          {items.length > 0 && (
            <Typography variant="body2" sx={{ color: tokens.inkSoft }}>
              {inBasket.length} of {items.length} in the basket
            </Typography>
          )}
        </Box>
        {items.length > 0 && (
          <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={copy}>
            {copied ? 'Copied!' : 'Copy list'}
          </Button>
        )}
      </Stack>
      {items.length === 0 ? (
        <Card sx={{ p: 3 }}>
          <Typography color="text.secondary">The shopping list appears once the plan is ready.</Typography>
        </Card>
      ) : (
        <Stack component="ul" spacing={0.75} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {open.map((item) => (
            <Row key={item.key} item={item} ticked={false} onToggle={() => toggle(item.key)} />
          ))}
          {inBasket.length > 0 && (
            <li>
              <Typography variant="overline" sx={{ display: 'block', px: 0.5, pt: 1 }}>
                In the basket
              </Typography>
            </li>
          )}
          {inBasket.map((item) => (
            <Row key={item.key} item={item} ticked onToggle={() => toggle(item.key)} />
          ))}
        </Stack>
      )}
    </Box>
  )
}
