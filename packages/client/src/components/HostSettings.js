// The Session tab. For the host it is the setup flow: what are we making (dishes, amounts, serve times), invite people,
// who is in the kitchen, a plan preview and one big "Start cooking" button; the scheduler's knobs (skills, planning
// weights, kitchen equipment) live under "Advanced". Everyone else sees the invite, the people and their own profile.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Slider,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import CloseIcon from '@mui/icons-material/Close'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { getDefaultInventory, getRecipes } from '../api'
import { fmtClock, fmtMinutes, msToTimeInput, timeInputToMs } from '../utils/time'
import { DISH_COLORS, diagnosticSeverity, dishTitle, initial } from '../utils/plan'
import { HOST_ID } from '../config'
import { tokens } from '../theme'
import Invite from './Invite'
import { NAV_HEIGHT } from './CookView'

const CAPABILITIES = ['knife', 'hot-pan', 'oven']
const CAPABILITY_LABELS = { knife: 'Knife work', 'hot-pan': 'Hot pans', oven: 'Oven' }
const ROLES = ['cook', 'cleaner', 'spectator']
const WEIGHTS = ['fair', 'idle', 'switch', 'span']
const WEIGHT_LABELS = { fair: 'Share work evenly', idle: 'Avoid waiting around', switch: 'Fewer task switches', span: 'Finish sooner' }
const CLEANING_LABELS = { shared: 'Everyone cleans as they go', dedicated: 'One person cleans', deferred: 'Clean up at the end' }
const AVATAR_TINTS = [
  ['#FDEBDD', '#9A3412'],
  ['#EDE9FE', '#5B21B6'],
  ['#E0F2FE', '#075985'],
  ['#DCFCE7', '#166534'],
  ['#FCE7F3', '#9D174D'],
]

/** Debounce a callback: the last call within `ms` wins. */
function useDebounced(fn, ms = 400) {
  const timer = useRef(null)
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => () => timer.current && clearTimeout(timer.current), [])
  return (...args) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => fnRef.current(...args), ms)
  }
}

export function Avatar({ name, index = 0, size = 40 }) {
  const [bg, fg] = AVATAR_TINTS[index % AVATAR_TINTS.length]
  return (
    <Box aria-hidden="true" sx={{ width: size, height: size, borderRadius: size / 2, flex: 'none', bgcolor: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
      {initial(name)}
    </Box>
  )
}

function SectionTitle({ children, hint }) {
  return (
    <Box sx={{ px: 0.5, pt: 1 }}>
      <Typography variant="overline" component="h2">
        {children}
      </Typography>
      {hint && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: -0.5 }}>
          {hint}
        </Typography>
      )}
    </Box>
  )
}

// ---------- dishes ----------

function Stepper({ value, onChange, min = 0.5, step = 0.5, label }) {
  return (
    <Stack direction="row" alignItems="center" sx={{ height: 48, borderRadius: 3, border: `1px solid ${tokens.borderStrong}`, overflow: 'hidden', bgcolor: tokens.surface }}>
      <ButtonBase aria-label={`Less ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))} sx={{ width: 48, height: 48, bgcolor: tokens.sunken, opacity: value <= min ? 0.4 : 1 }}>
        <RemoveIcon />
      </ButtonBase>
      <Typography sx={{ flex: 1, textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }} aria-live="polite">
        × {value}
      </Typography>
      <ButtonBase aria-label={`More ${label}`} onClick={() => onChange(+(value + step).toFixed(2))} sx={{ width: 48, height: 48, bgcolor: tokens.sunken }}>
        <AddIcon />
      </ButtonBase>
    </Stack>
  )
}

function DishesEditor({ dishes, recipes, onChange, readOnly }) {
  const [local, setLocal] = useState(dishes)
  const [adding, setAdding] = useState(false)
  useEffect(() => setLocal(dishes), [dishes])
  const emit = useDebounced((next) => onChange(next.map(({ title, ...d }) => d)))
  const update = (i, patch) => {
    const next = local.map((d, j) => (j === i ? { ...d, ...patch } : d))
    setLocal(next)
    emit(next)
  }
  const remove = (i) => {
    const next = local.filter((_, j) => j !== i)
    setLocal(next)
    onChange(next.map(({ title, ...d }) => d))
  }
  const add = (recipe) => {
    if (!recipe) return
    const next = [...local, { recipeId: recipe.id, title: recipe.title, scale: 1, serveTime: Date.now() + 90 * 60_000, earlyTolerance: 0, lateTolerance: 300_000 }]
    setLocal(next)
    setAdding(false)
    onChange(next.map(({ title, ...d }) => d))
  }

  if (readOnly) {
    return (
      <Stack spacing={1}>
        {dishes.map((d, i) => (
          <Card key={d.id || d.recipeId} sx={{ p: 1.75, borderRadius: 4 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box sx={{ width: 10, height: 10, borderRadius: 5, bgcolor: DISH_COLORS[i % DISH_COLORS.length] }} />
              <Typography sx={{ flex: 1, fontWeight: 700, fontSize: 17 }}>{d.title || d.recipeId}</Typography>
              <Typography color="text.secondary">
                × {d.scale} · serve {fmtClock(d.serveTime)}
              </Typography>
            </Stack>
          </Card>
        ))}
      </Stack>
    )
  }

  const unused = recipes.filter((r) => !local.some((d) => d.recipeId === r.id))

  return (
    <Stack spacing={1}>
      {local.map((d, i) => (
        <Card key={d.id || `${d.recipeId}-${i}`} sx={{ p: 1.75, borderRadius: 4 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box sx={{ width: 10, height: 10, borderRadius: 5, bgcolor: DISH_COLORS[i % DISH_COLORS.length], flex: 'none' }} />
              <FormControl size="small" sx={{ flex: 1 }}>
                <InputLabel id={`dish-${i}-label`}>Recipe</InputLabel>
                <Select
                  labelId={`dish-${i}-label`}
                  label="Recipe"
                  value={d.recipeId}
                  onChange={(e) => {
                    const r = recipes.find((x) => x.id === e.target.value)
                    update(i, { recipeId: e.target.value, title: r?.title || e.target.value })
                  }}
                  sx={{ fontWeight: 700 }}
                >
                  {(recipes.some((r) => r.id === d.recipeId) ? recipes : [...recipes, { id: d.recipeId, title: d.title || d.recipeId }]).map((r) => (
                    <MenuItem key={r.id} value={r.id}>
                      {r.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <IconButton aria-label={`Remove ${d.title || d.recipeId}`} onClick={() => remove(i)} disabled={local.length <= 1}>
                <CloseIcon />
              </IconButton>
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.25 }}>
              <Stack spacing={0.5}>
                <Typography component="span" sx={{ fontSize: 13, fontWeight: 600, color: tokens.inkSoft }}>
                  Amount
                </Typography>
                <Stepper label="amount" value={d.scale} onChange={(v) => update(i, { scale: v })} min={0.5} step={0.5} />
              </Stack>
              <Stack spacing={0.5}>
                <Typography component="label" htmlFor={`serve-${i}`} sx={{ fontSize: 13, fontWeight: 600, color: tokens.inkSoft }}>
                  Serve at
                </Typography>
                <TextField
                  id={`serve-${i}`}
                  size="small"
                  type="time"
                  value={msToTimeInput(d.serveTime)}
                  onChange={(e) => {
                    const ms = timeInputToMs(e.target.value, d.serveTime || Date.now())
                    if (ms) update(i, { serveTime: ms })
                  }}
                  inputProps={{ 'aria-label': `Serve ${d.title || d.recipeId} at`, style: { height: 31, fontWeight: 600 } }}
                />
              </Stack>
            </Box>
            <Box component="details" sx={{ '& summary': { cursor: 'pointer', fontSize: 14, color: tokens.inkSoft, minHeight: 32, display: 'flex', alignItems: 'center' } }}>
              <summary>Timing flexibility</summary>
              <Stack direction="row" spacing={1.25} sx={{ pt: 1 }}>
                <TextField
                  size="small"
                  label="Can be early (min)"
                  type="number"
                  inputProps={{ min: 0 }}
                  value={Math.round((d.earlyTolerance || 0) / 60_000)}
                  onChange={(e) => update(i, { earlyTolerance: Math.max(0, parseInt(e.target.value, 10) || 0) * 60_000 })}
                />
                <TextField
                  size="small"
                  label="Can be late (min)"
                  type="number"
                  inputProps={{ min: 0 }}
                  value={Math.round((d.lateTolerance || 0) / 60_000)}
                  onChange={(e) => update(i, { lateTolerance: Math.max(0, parseInt(e.target.value, 10) || 0) * 60_000 })}
                />
              </Stack>
            </Box>
          </Stack>
        </Card>
      ))}
      {adding ? (
        <Card sx={{ p: 1.5, borderRadius: 4 }}>
          <Stack spacing={1}>
            <Typography sx={{ fontWeight: 600, px: 0.5 }}>Pick a recipe</Typography>
            {(unused.length ? unused : recipes).map((r) => (
              <Button key={r.id} variant="outlined" onClick={() => add(r)} sx={{ justifyContent: 'flex-start' }}>
                {r.title}
              </Button>
            ))}
            <Button onClick={() => setAdding(false)}>Cancel</Button>
          </Stack>
        </Card>
      ) : (
        <Button
          startIcon={<AddIcon />}
          onClick={() => setAdding(true)}
          disabled={recipes.length === 0}
          sx={{ minHeight: 52, border: `2px dashed ${tokens.borderStrong}`, color: tokens.ink, borderRadius: 3.5 }}
        >
          Add a dish
        </Button>
      )}
    </Stack>
  )
}

// ---------- participants ----------

function ProfileEditor({ participant, onChange, canEdit }) {
  const profile = participant.profile || {}
  const [speed, setSpeed] = useState(profile.speed ?? 1)
  const [share, setShare] = useState(profile.targetShare ?? 1)
  useEffect(() => setSpeed(profile.speed ?? 1), [profile.speed])
  useEffect(() => setShare(profile.targetShare ?? 1), [profile.targetShare])
  const caps = profile.capabilities === null || profile.capabilities === undefined ? CAPABILITIES : profile.capabilities

  if (!canEdit) {
    return (
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Chip size="small" variant="outlined" label={`speed ${profile.speed ?? 1}`} />
        <Chip size="small" variant="outlined" label={profile.role || 'cook'} />
        {caps.map((c) => (
          <Chip key={c} size="small" label={CAPABILITY_LABELS[c] || c} />
        ))}
      </Stack>
    )
  }

  return (
    <Stack spacing={1.25} sx={{ width: '100%' }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="body2" sx={{ width: 110 }}>
          Pace {speed < 0.9 ? '(relaxed)' : speed > 1.1 ? '(quick)' : '(normal)'}
        </Typography>
        <Slider size="small" min={0.5} max={1.5} step={0.05} value={speed} onChange={(_, v) => setSpeed(v)} onChangeCommitted={(_, v) => onChange({ speed: v })} sx={{ flex: 1 }} aria-label="speed" />
      </Stack>
      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="body2" sx={{ width: 110 }}>
          Share of work ×{share.toFixed(2)}
        </Typography>
        <Slider size="small" min={0.25} max={2} step={0.25} value={share} onChange={(_, v) => setShare(v)} onChangeCommitted={(_, v) => onChange({ targetShare: v })} sx={{ flex: 1 }} aria-label="target share" />
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel id={`role-${participant.id}`}>Role</InputLabel>
          <Select labelId={`role-${participant.id}`} label="Role" value={profile.role || 'cook'} onChange={(e) => onChange({ role: e.target.value })}>
            {ROLES.map((r) => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {CAPABILITIES.map((c) => {
          const on = caps.includes(c)
          return (
            <Chip
              key={c}
              label={CAPABILITY_LABELS[c] || c}
              color={on ? 'secondary' : 'default'}
              variant={on ? 'filled' : 'outlined'}
              aria-pressed={on}
              onClick={() => onChange({ capabilities: on ? caps.filter((x) => x !== c) : [...caps, c] })}
            />
          )
        })}
      </Stack>
    </Stack>
  )
}

function PeopleList({ session, ownParticipantId, isHost, onAddPlaceholder, onRemovePlaceholder }) {
  const participants = session?.participants || []
  const cooks = participants.filter((p) => !p.isSpectator)
  const joined = cooks.filter((p) => !p.placeholder)
  return (
    <Stack spacing={1}>
      <SectionTitle>
        In the kitchen · {joined.length} of {cooks.length}
      </SectionTitle>
      {participants.map((p, i) => {
        const own = p.id === ownParticipantId
        const status = p.placeholder ? 'waiting to join' : p.isSpectator ? 'watching' : !p.connected ? 'offline' : 'ready'
        return (
          <Card
            key={p.id}
            sx={{ px: 1.5, py: 1.25, borderRadius: 3.5, borderStyle: p.placeholder ? 'dashed' : 'solid', borderColor: p.placeholder ? tokens.borderStrong : tokens.border, bgcolor: p.placeholder ? 'transparent' : tokens.surface }}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              {p.placeholder ? <Box sx={{ width: 40, height: 40, borderRadius: 20, border: `2px dashed ${tokens.borderStrong}`, boxSizing: 'border-box' }} /> : <Avatar name={p.name || p.id} index={i} />}
              <Typography sx={{ flex: 1, fontSize: 16, fontWeight: 600, color: p.placeholder ? tokens.muted : tokens.ink }}>
                {p.name || p.id}
                {p.id === HOST_ID && <span style={{ color: tokens.muted, fontWeight: 500 }}> · host</span>}
                {own && <span style={{ color: tokens.muted, fontWeight: 500 }}> (you)</span>}
              </Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: status === 'ready' ? tokens.success : tokens.muted }}>{status === 'ready' ? 'Ready' : status[0].toUpperCase() + status.slice(1)}</Typography>
              {isHost && p.placeholder && (
                <IconButton aria-label={`Remove ${p.name || 'expected participant'}`} onClick={() => onRemovePlaceholder(p.id)}>
                  <CloseIcon />
                </IconButton>
              )}
            </Stack>
          </Card>
        )
      })}
      {isHost && (
        <Button startIcon={<AddIcon />} onClick={() => onAddPlaceholder({})} sx={{ alignSelf: 'flex-start' }}>
          Save a spot for someone
        </Button>
      )}
    </Stack>
  )
}

function YourProfile({ me, name, onNameChange, onUpdateParticipant }) {
  if (!me) return null
  return (
    <Card sx={{ p: 2 }}>
      <Stack spacing={1.75}>
        <Typography variant="h6" component="h2">
          You
        </Typography>
        <TextField label="Your name" value={name} onChange={(e) => onNameChange(e.target.value)} />
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={me.isSpectator ? 'watch' : 'cook'}
          onChange={(_, v) => v && onUpdateParticipant(me.id, { isSpectator: v === 'watch' })}
          aria-label="Participation"
          sx={{ '& .MuiToggleButton-root': { minHeight: 48, textTransform: 'none', fontWeight: 600, fontSize: 15 } }}
        >
          <ToggleButton value="cook">I'm cooking</ToggleButton>
          <ToggleButton value="watch">Just watching</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
    </Card>
  )
}

// ---------- plan preview ----------

function PlanPreview({ plan, session }) {
  if (!plan) return null
  const diagnostics = (plan.diagnostics || []).filter((d) => diagnosticSeverity(d) !== 'info')
  return (
    <Card sx={{ p: 2 }}>
      <Stack spacing={1.25}>
        <Typography variant="h6" component="h2">
          Plan preview
        </Typography>
        <Stack direction="row" justifyContent="space-between">
          <span>Cooking starts</span>
          <b>{fmtClock(plan.startTime)}</b>
        </Stack>
        {(plan.dishes || []).map((d) => {
          const late = d.late ?? (d.plannedServe - d.serveTarget) / 1000
          return (
            <Stack key={d.dishId} direction="row" justifyContent="space-between" spacing={1}>
              <span>{dishTitle(session, d.dishId)} ready</span>
              <span>
                <b>{fmtClock(d.plannedServe)}</b>
                {late > 60 && <span style={{ color: tokens.timerInk, fontWeight: 600 }}> · {fmtMinutes(late)} late</span>}
              </span>
            </Stack>
          )
        })}
        {diagnostics.map((d, i) => (
          <Alert key={`${d.code}-${i}`} severity={diagnosticSeverity(d)} variant="outlined" sx={{ bgcolor: tokens.timerSoft, borderColor: tokens.timerBorder, color: tokens.timerInk }}>
            {d.message}
            {d.dish && ` (${dishTitle(session, d.dish)})`}
          </Alert>
        ))}
      </Stack>
    </Card>
  )
}

// ---------- inventory ----------

function InventoryEditor({ inventory, onChange }) {
  const [local, setLocal] = useState(inventory)
  useEffect(() => setLocal(inventory), [inventory])
  const emit = useDebounced(onChange)
  if (!local) return <Typography color="text.secondary">Loading inventory…</Typography>

  const updateTool = (type, patch) => {
    const tools = local.tools.map((t) => (t.type === type ? { ...t, ...patch } : t))
    setLocal({ ...local, tools })
    emit({ tools: [tools.find((t) => t.type === type)] })
  }
  const updateAppliance = (type, patch) => {
    const appliances = local.appliances.map((a) => (a.type === type ? { ...a, ...patch } : a))
    setLocal({ ...local, appliances })
    emit({ appliances: [appliances.find((a) => a.type === type)] })
  }
  const updateStation = (type, patch) => {
    const stations = local.stations.map((s) => (s.type === type ? { ...s, ...patch } : s))
    setLocal({ ...local, stations })
    emit({ stations: [stations.find((s) => s.type === type)] })
  }
  const num = (v, fallback = 0) => {
    const n = parseInt(v, 10)
    return Number.isNaN(n) ? fallback : Math.max(0, n)
  }
  const pretty = (t) => t.replace(/-/g, ' ')

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Appliances</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Type</TableCell>
            <TableCell align="right">Slots</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(local.appliances || []).map((a) => (
            <TableRow key={a.type}>
              <TableCell>{pretty(a.type)}</TableCell>
              <TableCell align="right">
                <TextField size="small" type="number" inputProps={{ min: 0, 'aria-label': `${a.type} slots` }} value={a.slots} onChange={(e) => updateAppliance(a.type, { slots: num(e.target.value) })} sx={{ width: 80 }} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="subtitle2">Stations</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Type</TableCell>
            <TableCell align="right">Count</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(local.stations || []).map((s) => (
            <TableRow key={s.type}>
              <TableCell>{pretty(s.type)}</TableCell>
              <TableCell align="right">
                <TextField size="small" type="number" inputProps={{ min: 0, 'aria-label': `${s.type} count` }} value={s.count} onChange={(e) => updateStation(s.type, { count: num(e.target.value) })} sx={{ width: 80 }} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="subtitle2">Tools</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Type</TableCell>
            <TableCell align="right">Count</TableCell>
            <TableCell align="right">Holds</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {(local.tools || []).map((t) => (
            <TableRow key={t.type}>
              <TableCell>{pretty(t.type)}</TableCell>
              <TableCell align="right">
                <TextField size="small" type="number" inputProps={{ min: 0, 'aria-label': `${t.type} count` }} value={t.count} onChange={(e) => updateTool(t.type, { count: num(e.target.value) })} sx={{ width: 72 }} />
              </TableCell>
              <TableCell align="right">
                {t.capacity ? (
                  <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ min: 0, step: 'any', 'aria-label': `${t.type} capacity` }}
                      value={t.capacity.number}
                      onChange={(e) => {
                        const n = parseFloat(e.target.value)
                        if (!Number.isNaN(n)) updateTool(t.type, { capacity: { ...t.capacity, number: n } })
                      }}
                      sx={{ width: 72 }}
                    />
                    <Typography variant="body2">{t.capacity.unit}</Typography>
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    –
                  </Typography>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Stack>
  )
}

// ---------- policy ----------

function PolicyEditor({ policy, onChange, readOnly }) {
  const [weights, setWeights] = useState(policy?.weights || {})
  useEffect(() => setWeights(policy?.weights || {}), [policy])
  if (!policy) return null
  if (readOnly) {
    return (
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Chip size="small" variant="outlined" label={CLEANING_LABELS[policy.cleaning] || policy.cleaning} />
        <Chip size="small" variant="outlined" label={`Final clean-up ${policy.endOfSessionCleaning ? 'on' : 'off'}`} />
        <Chip size="small" variant="outlined" label={`Mise en place ${policy.miseEnPlace ? 'on' : 'off'}`} />
      </Stack>
    )
  }
  return (
    <Stack spacing={2}>
      <FormControl size="small" sx={{ maxWidth: 320 }}>
        <InputLabel id="cleaning-label">Washing up</InputLabel>
        <Select labelId="cleaning-label" label="Washing up" value={policy.cleaning || 'shared'} onChange={(e) => onChange({ cleaning: e.target.value })}>
          {Object.entries(CLEANING_LABELS).map(([value, text]) => (
            <MenuItem key={value} value={value}>
              {text}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControlLabel
        control={<Switch checked={!!policy.endOfSessionCleaning} onChange={(e) => onChange({ endOfSessionCleaning: e.target.checked })} />}
        label="Clean up together at the end"
      />
      <FormControlLabel
        control={<Switch checked={!!policy.miseEnPlace} onChange={(e) => onChange({ miseEnPlace: e.target.checked })} />}
        label="Mise en place: gather and measure everything first (fridge items just in time)"
      />
      <Typography variant="subtitle2">What matters most</Typography>
      {WEIGHTS.map((w) => (
        <Stack key={w} direction="row" spacing={2} alignItems="center">
          <Typography variant="body2" sx={{ width: 150 }}>
            {WEIGHT_LABELS[w]}
          </Typography>
          <Slider
            size="small"
            min={0}
            max={20}
            step={1}
            value={weights[w] ?? 0}
            onChange={(_, v) => setWeights({ ...weights, [w]: v })}
            onChangeCommitted={(_, v) => onChange({ weights: { ...weights, [w]: v } })}
            sx={{ flex: 1 }}
            aria-label={`weight ${w}`}
          />
        </Stack>
      ))}
    </Stack>
  )
}

function Advanced({ title, children, defaultExpanded = false }) {
  return (
    <Accordion defaultExpanded={defaultExpanded}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ minHeight: 56, px: 2 }}>
        <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2, pb: 2 }}>{children}</AccordionDetails>
    </Accordion>
  )
}

// ---------- the tab ----------

export default function HostSettings({
  session,
  plan,
  ownParticipantId,
  isHost,
  mock,
  name,
  onNameChange,
  baseUrl,
  joinSessionLink,
  onUpdateParticipant,
  onAddPlaceholder,
  onRemovePlaceholder,
  onUpdateDishes,
  onUpdateInventory,
  onUpdatePolicy,
  onStart,
  onRestart,
}) {
  const [recipes, setRecipes] = useState([])
  const [defaultInventory, setDefaultInventory] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [confirmRestart, setConfirmRestart] = useState(false)

  useEffect(() => {
    let cancelled = false
    getRecipes(mock)
      .then((r) => !cancelled && setRecipes(r))
      .catch((e) => !cancelled && setLoadError(e.message))
    getDefaultInventory(mock)
      .then((i) => !cancelled && setDefaultInventory(i))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [mock])

  const inventory = useMemo(() => session?.inventory || defaultInventory, [session, defaultInventory])
  const isDraft = !session || session.status === 'draft'
  const participants = session?.participants || []
  const cooks = participants.filter((p) => !p.isSpectator)
  const me = participants.find((p) => p.id === ownParticipantId)
  const title = (session?.dishes || []).map((d) => d.title || d.recipeId).join(' + ') || 'Flow Recipe'
  const stateLine = !session ? 'Connecting…' : isDraft ? 'Getting ready' : session.status === 'done' ? 'Finished' : 'Cooking in progress'
  const showStartBar = isHost && isDraft

  return (
    <Box sx={{ px: 2, pt: 1.75, pb: `${NAV_HEIGHT + (showStartBar ? 110 : 24)}px` }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="overline" component="p">
            {stateLine}
          </Typography>
          <Typography variant="h5" component="h1">
            {isHost && isDraft ? 'What are we making?' : title}
          </Typography>
        </Box>
        {loadError && <Alert severity="error">{loadError}</Alert>}

        {session ? (
          <DishesEditor dishes={session.dishes} recipes={recipes} onChange={onUpdateDishes} readOnly={!isHost || !isDraft} />
        ) : (
          <Typography color="text.secondary">Connecting…</Typography>
        )}

        {isHost && isDraft && <PlanPreview plan={plan} session={session} />}

        {joinSessionLink && <Invite joinSessionLink={joinSessionLink} title={isHost ? 'Invite your cooks' : 'Invite a friend'} />}

        {session && <PeopleList session={session} ownParticipantId={ownParticipantId} isHost={isHost} onAddPlaceholder={onAddPlaceholder} onRemovePlaceholder={onRemovePlaceholder} />}

        <YourProfile me={me} name={name} onNameChange={onNameChange} onUpdateParticipant={onUpdateParticipant} />

        {isHost && !isDraft && (
          <Card sx={{ p: 2 }}>
            <Stack spacing={1.25}>
              <Typography variant="h6" component="h2">
                Cooking in progress
              </Typography>
              <Typography color="text.secondary">Started at {fmtClock(session?.startTime)}. Restarting resets everyone's progress.</Typography>
              {confirmRestart ? (
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" onClick={() => setConfirmRestart(false)}>
                    Keep cooking
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<RestartAltIcon />}
                    onClick={() => {
                      setConfirmRestart(false)
                      onRestart()
                    }}
                  >
                    Yes, restart
                  </Button>
                </Stack>
              ) : (
                <Button variant="outlined" startIcon={<RestartAltIcon />} onClick={() => setConfirmRestart(true)} sx={{ alignSelf: 'flex-start' }}>
                  Restart session
                </Button>
              )}
            </Stack>
          </Card>
        )}

        <SectionTitle hint={isHost ? 'Fine-tune how the plan is made. The defaults work well.' : null}>Advanced</SectionTitle>
        <Advanced title="Cooks' skills and pace">
          <Stack spacing={2.5}>
            {participants
              .filter((p) => !p.isSpectator)
              .map((p) => (
                <Stack key={p.id} spacing={1}>
                  <Typography sx={{ fontWeight: 700 }}>{p.name || p.id}</Typography>
                  <ProfileEditor participant={p} canEdit={isHost || p.id === ownParticipantId} onChange={(profile) => onUpdateParticipant(p.id, { profile })} />
                </Stack>
              ))}
          </Stack>
        </Advanced>
        <Advanced title="How the plan is made">
          <PolicyEditor policy={session?.policy} onChange={onUpdatePolicy} readOnly={!isHost} />
        </Advanced>
        {isHost && (
          <Advanced title="Kitchen equipment">
            <InventoryEditor inventory={inventory} onChange={onUpdateInventory} />
          </Advanced>
        )}
        {isHost && (
          <Stack spacing={0.75} sx={{ px: 0.5, pt: 1 }}>
            {session?.dishes?.[0] && (
              <Link href={`${baseUrl}?recipe=${session.dishes[0].recipeId}`}>New session with {session.dishes[0].title || session.dishes[0].recipeId}</Link>
            )}
            <Link component={RouterLink} to="/demo">
              Open the demo (simulated cooks, no server needed)
            </Link>
            {isDraft && (
              <Link component="button" onClick={onRestart} sx={{ textAlign: 'left', alignSelf: 'flex-start' }}>
                Reset the draft
              </Link>
            )}
          </Stack>
        )}
      </Stack>

      {showStartBar && (
        <Box sx={{ position: 'fixed', left: 0, right: 0, bottom: `calc(${NAV_HEIGHT}px + env(safe-area-inset-bottom, 0px))`, zIndex: 3, px: 2, pt: 2, pb: 1.25, background: `linear-gradient(rgba(244,244,240,0), ${tokens.ground} 28%)` }}>
          <Box sx={{ maxWidth: 720, mx: 'auto' }}>
            <Button fullWidth size="large" variant="contained" startIcon={<PlayArrowIcon />} disabled={cooks.length < 1} onClick={onStart}>
              Start cooking
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', pt: 0.75 }}>
              {cooks.some((p) => p.placeholder) ? 'The plan adjusts if someone joins late.' : `${cooks.length} cook${cooks.length === 1 ? '' : 's'} ready`}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  )
}
