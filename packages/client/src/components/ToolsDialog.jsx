// The kitchen's tools and stations, editable by anyone cooking (spec §6.3.1). Tools that people are waiting for come
// first, so that whoever found another one (or knows one is missing) can fix the count in one tap; every other tool
// follows, with a filter. Stations (a second sink, another stretch of counter) come last. A tool or station the kitchen
// does not list yet can be added by name. Changes are sent as they are made and the plan is redone around them.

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

const slug = (name) => name.trim().toLowerCase().replace(/\s+/g, '-')

function AddRow({ placeholder, label, onAdd }) {
  const [name, setName] = useState('')
  const add = () => {
    if (!slug(name)) return
    onAdd(slug(name))
    setName('')
  }
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'center',
        pt: 1
      }}>
      <TextField
        size="small"
        placeholder={placeholder}
        value={name}
        onChange={(e) => setName(e.target.value)}
        sx={{ flex: 1 }}
        slotProps={{
          htmlInput: { 'aria-label': label }
        }}
      />
      <Button startIcon={<AddIcon />} onClick={add} disabled={!name.trim()} aria-label={`add ${label.replace(/^new /, '')}`}>
        Add
      </Button>
    </Stack>
  )
}

function ToolRow({ type, count, note, highlight, onChange }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'center',
        py: 0.5,
        px: 1,
        borderRadius: 1,
        bgcolor: highlight ? 'warning.light' : 'transparent'
      }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ textTransform: 'capitalize' }}>{toolLabel(type)}</Typography>
        {note && (
          <Typography variant="caption" sx={{
            color: 'text.secondary'
          }}>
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
 * @param {object|null} props.inventory session inventory ({ tools: [{ type, count }], stations: [{ type, count }] })
 * @param {Array} props.shortages plan.report.toolShortages: [{ type, waits, minutes, count }]
 * @param {string|null} props.focusType the tool or station the opener is waiting for (listed first)
 * @param {function} props.onChange ({ tools: [{ type, count }] } or { stations: [{ type, count }] }) → void
 * @param {function} props.onClose
 */
export default function ToolsDialog({ open, inventory, shortages = [], focusType = null, onChange, onClose }) {
  const [counts, setCounts] = useState({})
  const [stationCounts, setStationCounts] = useState({})
  const [filter, setFilter] = useState('')
  useEffect(() => {
    if (!open) return
    setCounts(Object.fromEntries((inventory?.tools || []).map((t) => [t.type, t.count ?? 0])))
    setStationCounts(Object.fromEntries((inventory?.stations || []).map((t) => [t.type, t.count ?? 0])))
  }, [open, inventory])
  const focusIsStation = !!focusType && (inventory?.stations || []).some((x) => x.type === focusType)

  const missing = useMemo(() => {
    const list = [...shortages]
    if (focusIsStation) return list
    if (focusType && !list.some((x) => x.type === focusType)) list.unshift({ type: focusType, waits: 0, minutes: 0 })
    else if (focusType) list.sort((a, b) => (a.type === focusType ? -1 : b.type === focusType ? 1 : 0))
    return list
  }, [shortages, focusType, focusIsStation])
  const missingTypes = new Set(missing.map((x) => x.type))
  const others = Object.keys(counts)
    .filter((type) => !missingTypes.has(type))
    .filter((type) => !filter || toolLabel(type).toLowerCase().includes(filter.toLowerCase()))
    .sort()

  const set = (type, count) => {
    setCounts((c) => ({ ...c, [type]: count }))
    onChange && onChange({ tools: [{ type, count }] })
  }
  const setStation = (type, count) => {
    setStationCounts((c) => ({ ...c, [type]: count }))
    onChange && onChange({ stations: [{ type, count }] })
  }
  const stations = Object.keys(stationCounts).sort((a, b) => (a === focusType ? -1 : b === focusType ? 1 : a.localeCompare(b)))

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      <DialogTitle>Kitchen</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1}>
          {missing.length > 0 && (
            <>
              <Typography variant="subtitle2">Waited for</Typography>
              <Typography variant="body2" sx={{
                color: 'text.secondary'
              }}>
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
            slotProps={{
              htmlInput: { 'aria-label': 'filter tools' }
            }}
          />
          {others.map((type) => (
            <ToolRow key={type} type={type} count={counts[type] ?? 0} onChange={(n) => set(type, n)} />
          ))}
          <AddRow placeholder="Another tool, e.g. paring knife" label="new tool" onAdd={(type) => set(type, (counts[type] ?? 0) + 1)} />
          <Divider />
          <Typography variant="subtitle2">Stations</Typography>
          <Typography variant="body2" sx={{
            color: 'text.secondary'
          }}>
            Places to work at the same time, such as a second sink.
          </Typography>
          {stations.map((type) => (
            <ToolRow
              key={type}
              type={type}
              count={stationCounts[type] ?? 0}
              highlight={type === focusType}
              note={type === focusType ? 'you are waiting for this' : null}
              onChange={(n) => setStation(type, n)}
            />
          ))}
          <AddRow placeholder="Another station, e.g. kitchen island" label="new station" onAdd={(type) => setStation(type, (stationCounts[type] ?? 0) + 1)} />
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
