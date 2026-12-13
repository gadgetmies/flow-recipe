// The kitchen's tools, editable by anyone cooking (spec §6.3.1). Tools that people are waiting for come first, so
// that whoever found another one (or knows one is missing) can fix the count in one tap; every other tool follows,
// with a filter. A tool the kitchen does not list yet can be added by name. Changes are sent as they are made and the
// plan is redone around them.

import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import { fmtMinutes } from '../utils/time'

export const toolLabel = (type) => String(type || '').replace(/-/g, ' ')

function ToolRow({ type, count, note, highlight, onChange }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ py: 0.5, px: 1, borderRadius: 1, bgcolor: highlight ? 'warning.light' : 'transparent' }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ textTransform: 'capitalize' }}>{toolLabel(type)}</Typography>
        {note && (
          <Typography variant="caption" color="text.secondary">
            {note}
          </Typography>
        )}
      </Box>
      <IconButton
        aria-label={`one ${toolLabel(type)} less`}
        disabled={count <= 0}
        onClick={() => onChange(Math.max(0, count - 1))}
      >
        <RemoveIcon />
      </IconButton>
      <Typography sx={{ width: 24, textAlign: 'center' }} aria-label={`${toolLabel(type)} count`}>
        {count}
      </Typography>
      <IconButton aria-label={`one more ${toolLabel(type)}`} onClick={() => onChange(count + 1)}>
        <AddIcon />
      </IconButton>
    </Stack>
  )
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {object|null} props.inventory session inventory ({ tools: [{ type, count }] })
 * @param {Array} props.shortages plan.report.toolShortages: [{ type, waits, minutes, count }]
 * @param {string|null} props.focusType the tool the opener is waiting for (listed first even if the plan has no wait)
 * @param {function} props.onChange ({ tools: [{ type, count }] }) → void
 * @param {function} props.onClose
 */
export default function ToolsDialog({ open, inventory, shortages = [], focusType = null, onChange, onClose }) {
  const [counts, setCounts] = useState({})
  const [filter, setFilter] = useState('')
  const [newType, setNewType] = useState('')
  useEffect(() => {
    if (open) setCounts(Object.fromEntries((inventory?.tools || []).map((t) => [t.type, t.count ?? 0])))
  }, [open, inventory])

  const missing = useMemo(() => {
    const list = [...shortages]
    if (focusType && !list.some((x) => x.type === focusType)) list.unshift({ type: focusType, waits: 0, minutes: 0 })
    else if (focusType) list.sort((a, b) => (a.type === focusType ? -1 : b.type === focusType ? 1 : 0))
    return list
  }, [shortages, focusType])
  const missingTypes = new Set(missing.map((x) => x.type))
  const others = Object.keys(counts)
    .filter((type) => !missingTypes.has(type))
    .filter((type) => !filter || toolLabel(type).toLowerCase().includes(filter.toLowerCase()))
    .sort()

  const set = (type, count) => {
    setCounts((c) => ({ ...c, [type]: count }))
    onChange && onChange({ tools: [{ type, count }] })
  }
  const add = () => {
    const type = newType.trim().toLowerCase().replace(/\s+/g, '-')
    if (!type) return
    set(type, (counts[type] ?? 0) + 1)
    setNewType('')
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle>Kitchen tools</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1}>
          {missing.length > 0 && (
            <>
              <Typography variant="subtitle2">Waited for</Typography>
              <Typography variant="body2" color="text.secondary">
                Found another one? Add it here and the plan is redone around it. If one is missing or broken, take it
                away.
              </Typography>
              {missing.map((x) => (
                <ToolRow
                  key={x.type}
                  type={x.type}
                  count={counts[x.type] ?? 0}
                  highlight
                  note={
                    x.waits > 0
                      ? `${x.waits} wait${x.waits > 1 ? 's' : ''}, ${fmtMinutes(x.minutes * 60)} in total`
                      : 'you are waiting for this'
                  }
                  onChange={(n) => set(x.type, n)}
                />
              ))}
              <Divider />
            </>
          )}
          <Typography variant="subtitle2">All tools</Typography>
          <TextField
            size="small"
            placeholder="Filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            inputProps={{ 'aria-label': 'filter tools' }}
          />
          {others.map((type) => (
            <ToolRow key={type} type={type} count={counts[type] ?? 0} onChange={(n) => set(type, n)} />
          ))}
          <Stack direction="row" spacing={1} alignItems="center" sx={{ pt: 1 }}>
            <TextField
              size="small"
              placeholder="Another tool, e.g. paring knife"
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              sx={{ flex: 1 }}
              inputProps={{ 'aria-label': 'new tool' }}
            />
            <Button startIcon={<AddIcon />} onClick={add} disabled={!newType.trim()}>
              Add
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        {missing.length > 0 && (
          <Chip
            size="small"
            label={`${missing.length} waited for`}
            color="warning"
            variant="outlined"
            sx={{ mr: 'auto' }}
          />
        )}
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  )
}
