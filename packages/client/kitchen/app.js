// Kitchen simulation page: an isometric view of a simulated cooking session next to its progress, with playback
// controls. Self-contained: recipes, the operation catalogue and a few pre-computed sessions are embedded in the page;
// other sessions are simulated in the browser with the bundled scheduler (deterministic for a given seed).

import { runSession, progressAt, sharesAt, cookAt, estimateParts, baseTaskId, stagesAt } from '../../scheduler/src/viz/index.js'
import { TOOL_TYPES } from '../../scheduler/src/inventory.js'
import { createKitchen, DISH_COLOURS, shortTitle, fmtTimer as dur } from './iso.js'
import { glyphSvg, materialIcon } from './glyphs.js'

const data = JSON.parse(document.getElementById('kitchen-data').textContent)
const $ = (id) => document.getElementById(id)
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const pad = (n) => String(n).padStart(2, '0')
const clock = (t, secs = true) => {
  const d = new Date(t)
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${secs ? `:${pad(d.getUTCSeconds())}` : ''}`
}
const SPEEDS = [1, 10, 60, 300]
// tools the session can change (consumables like cling film are left as they are)
const TOOLS = TOOL_TYPES.filter((t) => !t.consumable)
const DEFAULT_COUNT = Object.fromEntries(TOOLS.map((t) => [t.type, t.count]))
/** Only the counts that differ from the default kitchen, as 'knife:1,bowl:2'. */
const toolsKey = (tools = {}) => Object.entries(tools).filter(([type, n]) => DEFAULT_COUNT[type] !== undefined && n !== DEFAULT_COUNT[type]).sort(([a], [b]) => a.localeCompare(b)).map(([type, n]) => `${type}:${n}`).join(',')
const parseTools = (str) => {
  const out = {}
  for (const part of String(str || '').split(',')) {
    const [type, n] = part.split(':')
    if (DEFAULT_COUNT[type] !== undefined && Number.isFinite(Number(n))) out[type] = Math.max(0, Math.min(20, Math.floor(Number(n))))
  }
  return out
}
const keyOf = (c) => `${c.recipes.join(',')}|${c.cooks}|${c.mise ? 1 : 0}|${c.seed}|${toolsKey(c.tools)}|${(c.serve || []).join(',')}`
// serve times (UTC 'HH:MM' per dish): a preset may set them (the five-course menu serves course by course); the same
// recipes chosen again keep them, otherwise the simulation's default applies (18:00, then 10 min apart)
const SERVE_RE = /^\d{1,2}:\d{2}$/
function serveFor(recipes, prev) {
  const same = (c) => c && c.serve && c.recipes.join(',') === recipes.join(',')
  if (same(prev)) return prev.serve
  const p = data.presets.find((x) => same(x.config))
  return p ? p.config.serve : undefined
}

const app = {
  result: null,
  scene: null,
  kitchen: null,
  t: 0,
  playing: false,
  speed: 60,
  cache: new Map(data.presets.map((p) => [keyOf(p.config), p.result])),
  lastUi: 0,
  lastHash: 0,
  snap: true,
}

// ---------- session selection ----------

function parseHash() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ''))
  if (!h.get('recipes')) return null
  const known = new Set(data.recipeList.map((r) => r.id))
  const recipes = h.get('recipes').split(',').filter((id) => known.has(id))
  if (!recipes.length) return null
  const cooks = Math.min(4, Math.max(1, Number(h.get('cooks')) || 2))
  const seed = Math.max(1, Math.floor(Number(h.get('seed')) || 1))
  const serve = (h.get('serve') || '').split(',').filter((x) => SERVE_RE.test(x))
  return { config: { recipes, cooks, mise: h.get('mise') === '1', seed, tools: parseTools(h.get('tools')), serve: serve.length ? serve : serveFor(recipes) }, t: Number(h.get('t')) || 0, speed: Number(h.get('speed')) || null }
}

function writeHash(force = false) {
  const now = performance.now()
  if (!force && now - app.lastHash < 1000) return
  app.lastHash = now
  const c = app.result.config
  const params = new URLSearchParams({ recipes: c.recipes.join(','), cooks: c.cooks, mise: c.mise ? 1 : 0, seed: c.seed, ...(toolsKey(c.tools) ? { tools: toolsKey(c.tools) } : {}), ...(c.serve && c.serve.length ? { serve: c.serve.join(',') } : {}), t: Math.round((app.t - app.scene.start) / 1000), speed: app.speed })
  history.replaceState(null, '', `#${params.toString()}`)
}

function compute(config) {
  const key = keyOf(config)
  if (app.cache.has(key)) return app.cache.get(key)
  const res = runSession({ recipes: data.recipes, operationsXml: data.operationsXml, DOMParser: window.DOMParser, config })
  const slim = { config: res.config, scene: res.scene, status: res.status, error: res.error }
  app.cache.set(key, slim)
  return slim
}

function load(config, { t = null } = {}) {
  const busy = $('busy')
  busy.hidden = false
  setTimeout(() => {
    try {
      const res = compute(config)
      show(res, t)
    } catch (e) {
      $('form-error').textContent = `Could not simulate: ${e.message}`
      $('session').showModal?.()
    } finally {
      busy.hidden = true
    }
  }, 30)
}

function show(res, tOffsetSeconds) {
  app.result = res
  app.scene = res.scene
  app.kitchen = createKitchen($('kitchen'), app.scene)
  app.t = tOffsetSeconds ? Math.min(app.scene.end, app.scene.start + tOffsetSeconds * 1000) : app.scene.start
  app.snap = true
  const slider = $('scrub')
  slider.min = 0
  slider.max = Math.round((app.scene.end - app.scene.start) / 1000)
  const c = res.config
  const titles = c.recipes.map((id) => (data.recipeList.find((r) => r.id === id) || { title: id }).title)
  const tk = toolsKey(c.tools)
  $('summary').textContent = `${titles.join(' + ')} · ${c.cooks} cook${c.cooks > 1 ? 's' : ''} · mise en place ${c.mise ? 'on' : 'off'} · seed ${c.seed}${tk ? ` · tools: ${tk.replace(/,/g, ', ').replace(/:/g, ' ×')}` : ''}`
  const banner = $('banner')
  banner.hidden = !app.scene.truncatedAt
  banner.textContent = app.scene.truncatedAt ? `${app.scene.reason} The view ends at ${clock(app.scene.truncatedAt, false)}; try another seed for a full session.` : ''
  $('legend').innerHTML =
    app.scene.dishes.map((d, i) => `<span><i style="background:${DISH_COLOURS[i % DISH_COLOURS.length]}"></i>${esc(d.title)}</span>`).join('') +
    `<span><i style="background:#9e9e9e"></i>Mise en place</span><span><i style="background:#26a69a"></i>Cleaning</span><span><i style="background:#e53935"></i>Timer due</span>`
  fillForm(c)
  updateUi(true)
  writeHash(true)
}

// ---------- form ----------

function fillForm(c) {
  $('recipes').innerHTML = data.recipeList
    .map((r) => `<label class="check"><input type="checkbox" name="recipe" value="${esc(r.id)}" ${c.recipes.includes(r.id) ? 'checked' : ''}/> ${esc(r.title)}</label>`)
    .join('')
  for (const el of document.querySelectorAll('input[name=cooks]')) el.checked = Number(el.value) === c.cooks
  $('mise').checked = !!c.mise
  $('seed').value = c.seed
  const kept = (t) => t.kept.replace(/-/g, ' ')
  $('tools').innerHTML = TOOLS.map((t) => {
    const n = c.tools && c.tools[t.type] !== undefined ? c.tools[t.type] : t.count
    return `<label class="tool-row${n !== t.count ? ' changed' : ''}" title="${esc(t.type)}: kept in the ${esc(kept(t))}; default ${t.count}">${glyphSvg(t.type, 18)}<span>${esc(t.type.replace(/-/g, ' '))}</span><input type="number" min="0" max="20" step="1" inputmode="numeric" name="tool" data-type="${esc(t.type)}" value="${n}" /></label>`
  }).join('')
  updateToolSummary()
  $('form-error').textContent = ''
}

function readForm() {
  const recipes = [...document.querySelectorAll('input[name=recipe]:checked')].map((el) => el.value)
  const cooks = Number((document.querySelector('input[name=cooks]:checked') || { value: 2 }).value)
  const tools = {}
  for (const el of document.querySelectorAll('input[name=tool]')) {
    const n = Math.max(0, Math.min(20, Math.floor(Number(el.value) || 0)))
    if (n !== DEFAULT_COUNT[el.dataset.type]) tools[el.dataset.type] = n
  }
  return { recipes, cooks, mise: $('mise').checked, seed: Math.max(1, Math.floor(Number($('seed').value) || 1)), tools, serve: serveFor(recipes, app.result && app.result.config) }
}

function updateToolSummary() {
  const changed = [...document.querySelectorAll('input[name=tool]')].filter((el) => Number(el.value) !== DEFAULT_COUNT[el.dataset.type])
  for (const el of document.querySelectorAll('input[name=tool]')) el.closest('.tool-row').classList.toggle('changed', Number(el.value) !== DEFAULT_COUNT[el.dataset.type])
  $('tools-summary').textContent = changed.length ? `${changed.length} changed from the default kitchen` : 'the default kitchen'
}
$('tools').addEventListener('input', updateToolSummary)
$('tools-reset').addEventListener('click', () => {
  for (const el of document.querySelectorAll('input[name=tool]')) el.value = DEFAULT_COUNT[el.dataset.type]
  updateToolSummary()
})

$('presets').innerHTML = data.presets.map((p, i) => `<button type="button" class="preset" data-i="${i}">${esc(p.label)}</button>`).join('')
$('presets').addEventListener('click', (e) => {
  const b = e.target.closest('.preset')
  if (!b) return
  const p = data.presets[Number(b.dataset.i)]
  $('session').close()
  load(p.config)
})
$('change').addEventListener('click', () => {
  fillForm(app.result.config)
  $('session').showModal()
})
$('dice').addEventListener('click', () => {
  $('seed').value = 1 + Math.floor(Math.random() * 999)
})
$('cancel').addEventListener('click', () => $('session').close())
$('session-form').addEventListener('submit', (e) => {
  e.preventDefault()
  const cfg = readForm()
  if (!cfg.recipes.length) {
    $('form-error').textContent = 'Pick at least one recipe.'
    return
  }
  $('session').close()
  app.playing = false
  load(cfg)
})

// ---------- playback ----------

function setPlaying(p) {
  app.playing = p
  if (p && app.t >= app.scene.end) app.t = app.scene.start
  $('play').setAttribute('aria-label', p ? 'Pause' : 'Play')
  $('play').innerHTML = p ? '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>'
}
$('play').addEventListener('click', () => setPlaying(!app.playing))
$('speeds').innerHTML = SPEEDS.map((s) => `<button type="button" data-s="${s}">${s}×</button>`).join('')
$('speeds').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  app.speed = Number(b.dataset.s)
  updateUi(true)
})
$('scrub').addEventListener('input', (e) => {
  app.t = app.scene.start + Number(e.target.value) * 1000
  app.snap = true
  updateUi(true)
})
$('back').addEventListener('click', () => seek(app.t - 5 * 60000))
$('fwd').addEventListener('click', () => seek(app.t + 5 * 60000))
function seek(t) {
  app.t = Math.max(app.scene.start, Math.min(app.scene.end, t))
  app.snap = true
  updateUi(true)
}
document.addEventListener('keydown', (e) => {
  if (e.target.closest('dialog')) return
  if (e.key === ' ') { e.preventDefault(); setPlaying(!app.playing) }
  if (e.key === 'ArrowRight') seek(app.t + 60000)
  if (e.key === 'ArrowLeft') seek(app.t - 60000)
})

// lanes: tap or drag to seek
const lanes = $('lanes')
let dragging = false
const laneSeek = (e) => {
  const r = lanes.getBoundingClientRect()
  const x = e.clientX - r.left
  const { x0, w } = laneGeom(r.width)
  seek(app.scene.start + ((x - x0) / w) * (app.scene.end - app.scene.start))
}
lanes.addEventListener('pointerdown', (e) => { dragging = true; lanes.setPointerCapture(e.pointerId); laneSeek(e) })
lanes.addEventListener('pointermove', (e) => { if (dragging) laneSeek(e) })
lanes.addEventListener('pointerup', () => { dragging = false })
lanes.addEventListener('pointercancel', () => { dragging = false })

// ---------- progress UI ----------

const LABEL_W = 40
const laneGeom = (width) => ({ x0: LABEL_W, w: Math.max(10, width - LABEL_W - 6) })

function drawLanes() {
  const scene = app.scene
  const wrap = $('lanes-wrap')
  const width = wrap.clientWidth
  const rowH = 20
  const axisH = 16
  const height = scene.cooks.length * rowH + axisH + 4
  const dpr = window.devicePixelRatio || 1
  if (lanes.width !== Math.round(width * dpr) || lanes.height !== Math.round(height * dpr)) {
    lanes.width = Math.round(width * dpr)
    lanes.height = Math.round(height * dpr)
    lanes.style.height = `${height}px`
  }
  const g = lanes.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, width, height)
  const { x0, w } = laneGeom(width)
  const span = scene.end - scene.start
  const X = (t) => x0 + ((t - scene.start) / span) * w
  const dishIdx = Object.fromEntries(scene.dishes.map((d, i) => [d.id, i]))
  const css = getComputedStyle(document.documentElement)
  const ink = css.getPropertyValue('--ink').trim() || '#222'
  const muted = css.getPropertyValue('--muted').trim() || '#777'
  const line = css.getPropertyValue('--line').trim() || '#ddd'
  // axis ticks
  const step = span > 4 * 3600e3 ? 3600e3 : span > 90 * 60e3 ? 30 * 60e3 : 15 * 60e3
  g.font = '10px system-ui, sans-serif'
  g.textAlign = 'center'
  for (let t = Math.ceil(scene.start / step) * step; t <= scene.end; t += step) {
    g.fillStyle = line
    g.fillRect(X(t), 0, 1, height - axisH)
    g.fillStyle = muted
    g.fillText(clock(t, false), Math.min(width - 14, Math.max(x0 + 14, X(t))), height - 4)
  }
  scene.cooks.forEach((c, r) => {
    const y = r * rowH + 3
    g.fillStyle = c.color
    g.fillRect(2, y + 3, 4, rowH - 8)
    g.fillStyle = ink
    g.textAlign = 'left'
    g.fillText(c.name, 9, y + rowH / 2 + 3)
    for (const it of scene.items) {
      if (it.participantId !== c.id) continue
      const future = it.start > app.t
      g.globalAlpha = future ? 0.35 : 1
      let col = it.kind === 'cleaning' ? '#26a69a' : it.kind === 'appointment' ? '#e53935' : it.dishId && dishIdx[it.dishId] !== undefined ? DISH_COLOURS[dishIdx[it.dishId] % DISH_COLOURS.length] : '#9e9e9e'
      if (it.kind === 'blocked') col = '#bdbdbd'
      const a = X(it.start)
      const b = Math.max(a + 1.2, X(it.end))
      g.fillStyle = col
      g.fillRect(a, y + 2, b - a, rowH - 6)
      if (it.passiveUntil && it.passiveUntil > it.end) {
        g.fillRect(b, y + rowH / 2 - 1, Math.max(0, X(it.passiveUntil) - b), 2)
      }
    }
    g.globalAlpha = 1
  })
  const nx = X(app.t)
  g.fillStyle = '#e53935'
  g.fillRect(nx - 1, 0, 2, height - axisH)
}

function statusOf(late) {
  if (late === null || late === undefined) return { cls: '', text: '' }
  const m = Math.round(late / 60)
  if (late <= 60) return { cls: 'ok', text: late < -60 ? `${-m} min early` : 'on time' }
  if (late <= 300) return { cls: 'warn', text: `+${m} min (within 5)` }
  return { cls: 'late', text: `late +${m} min` }
}

/** "Go when Bea has finished at the pantry": the app cannot see when someone walks away from a storage place. */
function handoverNote(x, small = false) {
  if (!x || !x.handover || !x.handover.length) return ''
  // the step's instructions already say "When Ada has finished at the fridge, …" (from the planner); add the time
  const parts = x.handover.map((h) => `<b>${esc(h.cook)}</b> should be done at the ${esc(h.label)} by ${clock(h.until, false)}.`)
  return `<div class="cc-handover${small ? ' small' : ''}">${parts.join(' ')}</div>`
}

function updateUi(force = false) {
  const now = performance.now()
  if (!force && now - app.lastUi < 120) return
  app.lastUi = now
  const scene = app.scene
  const t = app.t
  $('clock').textContent = clock(t)
  $('tnow').textContent = clock(t, false)
  $('scrub').value = Math.round((t - scene.start) / 1000)
  $('scrub').style.setProperty('--p', `${((t - scene.start) / (scene.end - scene.start)) * 100}%`)
  for (const b of $('speeds').children) b.classList.toggle('on', Number(b.dataset.s) === app.speed)
  const pr = progressAt(scene, t)
  // a chip per stage in progress (station setup, mise en place, cooking, …) with a dot for each cook on it
  const stages = stagesAt(scene, t)
  const stageTip = (s) => [`${s.label}: ${s.hint}`, ...s.cooks.map((c) => `${c.name}: ${c.heading ? 'heading to ' : ''}${c.title}`), ...s.timers.map((x) => `timer running: ${x}`)].join('\n')
  const stageChip = (s, dots) => `<span class="stage-chip sc-${s.id}" title="${esc(stageTip(s))}">${dots ? s.cooks.map((c) => `<i style="background:${c.color}"></i>`).join('') : ''}${esc(s.label)}${dots && s.timers.length ? ` <span class="stage-timer" aria-label="timer running">⏲</span>` : ''}</span>`
  const stagesHtml = stages.map((s) => stageChip(s, true)).join('')
  if ($('stages').dataset.html !== stagesHtml) { $('stages').innerHTML = stagesHtml || '<span class="muted">Nothing in progress</span>'; $('stages').dataset.html = stagesHtml }
  $('counts').innerHTML = `<b>${pr.done}</b> done · <b>${pr.remaining}</b> to go <span class="muted">of ${pr.total} tasks</span>`
  $('dishes').innerHTML = pr.dishes
    .map((d, i) => {
      const s = statusOf(d.late)
      const pct = d.total ? Math.round((d.done / d.total) * 100) : 0
      const when = d.ready ? `ready ${clock(d.eta, false)}` : d.eta ? `ETA ${clock(d.eta, false)}` : ''
      return `<div class="dish"><div class="dish-head"><i style="background:${DISH_COLOURS[i % DISH_COLOURS.length]}"></i><b>${esc(d.title)}</b><span class="serve">serve ${clock(d.serveTarget, false)}</span></div>
        <div class="bar"><div style="width:${pct}%;background:${DISH_COLOURS[i % DISH_COLOURS.length]}"></div></div>
        <div class="dish-foot"><span>${d.done}/${d.total} tasks${d.ready ? ' ✓' : ''}</span><span>${when} <em class="${s.cls}">${s.text}</em></span></div></div>`
    })
    .join('')
  // each cook's share of the hands-on work so far (the plan's share for the whole session before anything is done)
  const sh = sharesAt(scene, t)
  const pctOf = (x) => `${Math.round(x * 100)}%`
  const started = sh.doneMs > 0
  $('shares').innerHTML =
    `<div class="share-bar${started ? '' : ' planned'}" role="img" aria-label="${esc(sh.cooks.map((c) => `${c.name} ${pctOf(started ? c.share : c.plannedShare)}`).join(', '))}">` +
    sh.cooks.map((c) => `<i style="width:${((started ? c.share : c.plannedShare) * 100).toFixed(2)}%;background:${c.color}"></i>`).join('') +
    `</div><div class="share-list">` +
    sh.cooks
      .map((c) => `<span><i style="background:${c.color}"></i><b>${esc(c.name)}</b> ${started ? pctOf(c.share) : '–'} <span class="muted">· ${dur(c.doneMs)} done · plan ${pctOf(c.plannedShare)}</span></span>`)
      .join('') +
    `</div>`
  const shareOf = Object.fromEntries(sh.cooks.map((c) => [c.id, c]))
  $('mini').innerHTML =
    `<span><b>${pr.done}</b>/${pr.total}</span>` +
    pr.dishes
      .map((d, i) => {
        const s = statusOf(d.late)
        return `<span class="mini-dish"><i style="background:${DISH_COLOURS[i % DISH_COLOURS.length]}"></i>${esc(d.short)} <em class="${s.cls}">${d.ready ? '✓' : ''}${s.text.replace(' (within 5)', '')}</em></span>`
      })
      .join('') +
    stages.map((st) => stageChip(st, false)).join('')
  // cooks
  $('cooks').innerHTML = scene.cooks
    .map((c) => {
      const st = cookAt(c, t)
      const segItem = st.itemUuid ? scene.items.find((x) => x.uuid === st.itemUuid) : null
      // free or waiting (also while stepping aside): the step the gap leads up to is what comes next, shown once in
      // the next-step style, not as what they are doing; the step after it is left out
      const free = st.type === 'idle' || st.type === 'wait' || st.resting
      const it = free ? null : segItem
      const next = free
        ? (segItem && segItem.kind !== 'blocked' ? segItem : scene.items.find((x) => x.participantId === c.id && x.start > t && x.kind !== 'blocked'))
        : scene.items.find((x) => x.participantId === c.id && x.start > t && x.uuid !== st.itemUuid && x.kind !== 'blocked')
      const restVerb = /^waiting/.test(st.label || '') ? 'Waiting' : st.label === 'all done' ? 'Done' : 'Free'
      const verb = st.resting ? restVerb : { walk: 'Walking', fetch: 'Fetching', work: 'Working', clean: 'Washing up', appointment: 'Timer!', wait: 'Waiting', idle: 'Free', done: 'Done' }[st.type] || st.type
      const freeUntil = next ? `free until ${clock(next.start, false)}` : 'free'
      const doing = st.resting
        ? (restVerb === 'Free' ? `${freeUntil} · stepping aside` : restVerb === 'Done' ? 'all done · stepping aside' : st.label)
        : st.type === 'walk' ? `to: ${shortTitle(st.label)}` : st.type === 'idle' ? (st.label && st.label !== 'free' && st.label !== '' ? st.label : freeUntil) : st.label
      const dish = it && it.dishId ? scene.dishes.find((d) => d.id === it.dishId) : null
      const active = ['work', 'clean', 'appointment'].includes(st.type)
      // everything the task involves: tools (instances), ingredients and products in, products out
      const taskChips = (x, small = false) => {
        if (!x) return ''
        const sz = small ? 14 : 16
        const tools = x.kind === 'cleaning' ? [] : x.tools
        const fetches = (x.fetches || []).filter((f) => !tools.includes(f.id))
        const byStation = {}
        for (const f of fetches) (byStation[f.station] = byStation[f.station] || []).push(f.id)
        const parts = [
          ...tools.map((id) => `<span class="chip" title="${esc(id)} (tool)">${glyphSvg(id.split('#')[0], sz)}${esc(id)}</span>`),
          ...Object.entries(byStation).flatMap(([station, ids]) => [
            `<span class="chip-arrow">to the ${esc(station)}:</span>`,
            ...ids.map((id) => `<span class="chip" title="${esc(id)} (tool to bring to the ${esc(station)})">${glyphSvg(id.split('#')[0], sz)}${esc(id)}</span>`),
          ]),
          ...(x.uses.length && /^(Gather|Take out of)/.test(x.title) ? [`<span class="chip-arrow">gathers:</span>`] : []),
          ...x.uses.map((m) => `<span class="chip">${materialIcon(m, sz)}${esc(m.name)}</span>`),
          ...(x.makes.length ? [`<span class="chip-arrow">→</span>`, ...x.makes.map((m) => `<span class="chip made">${materialIcon(m, sz)}${esc(m.name)}</span>`)] : []),
        ]
        return parts.length ? `<div class="chips${small ? ' small' : ''}">${parts.join('')}</div>` : ''
      }
      // what is in their hands right now, when it differs from the task's own list (carrying to the next station)
      const carrying = !active && (st.holding.length || st.carry.length) ? `<div class="cc-carry muted">carrying: ${[...st.holding, ...st.carry.map((m) => m.name)].map(esc).join(', ')}</div>` : ''
      // time: the plan's estimate for the task against the time spent so far
      let timeRow = ''
      if (it && active) {
        const spent = Math.max(0, t - it.start)
        const est = it.estimate || it.end - it.start
        const over = spent > est
        const pct = Math.min(100, (spent / Math.max(1, est)) * 100)
        timeRow = `<div class="cc-time"><span>${dur(spent)} of ${estTag(it, `est. ${dur(est)}`)}</span><span class="tbar"><i class="${over ? 'over' : ''}" style="width:${pct.toFixed(1)}%"></i></span>${over ? `<span class="over">+${dur(spent - est)}</span>` : `<span class="muted">${dur(est - spent)} left</span>`}</div>`
      } else if (it && (st.type === 'walk' || st.type === 'fetch')) {
        timeRow = `<div class="cc-time muted">task ${estTag(it, `est. ${dur(it.estimate || it.end - it.start)}`)}</div>`
      }
      const last = scene.items.filter((x) => x.participantId === c.id && x.end <= t && x.kind !== 'blocked').pop()
      const lastRow = last ? (() => {
        const took = last.end - last.start
        const diff = took - (last.estimate || took)
        const cls = diff > 5000 ? 'over' : diff < -5000 ? 'under' : ''
        return `<div class="cc-next muted">last: ${esc(shortTitle(last.title))} took ${dur(took)} (${estTag(last, `est. ${dur(last.estimate || took)}`)}${cls ? `, <span class="${cls}">${diff > 0 ? '+' : '−'}${dur(Math.abs(diff))}</span>` : ''})</div>`
      })() : ''
      return `<div class="cook-card ${st.type}" style="--c:${c.color}"><div class="cc-head"><i></i><b>${esc(c.name)}</b><span class="share" title="Share of the hands-on work done so far (plan for the whole session: ${pctOf(shareOf[c.id].plannedShare)})">${started ? pctOf(shareOf[c.id].share) : '0%'}</span><span class="verb">${verb}</span>${dish ? `<span class="dishtag">${esc(dish.title)}</span>` : ''}</div>
        <div class="cc-doing">${esc(doing || '')}${st.type !== 'idle' && st.type !== 'done' && !st.resting && st.until ? ` <span class="muted">until ${clock(st.until, false)}</span>` : ''}</div>
        ${timeRow}
        ${it ? `${!active ? `<div class="cc-next muted">for: ${esc(it.title)}</div>` : ''}${handoverNote(it)}${it.instructions ? `<div class="cc-instr">${esc(it.instructions)}</div>` : ''}${taskChips(it)}` : ''}
        ${carrying}
        ${next ? `<div class="cc-next muted">next ${clock(next.start, false)}: ${esc(shortTitle(next.title))} · ${estTag(next, `est. ${dur(next.estimate || next.end - next.start)}`)}</div>${handoverNote(next, true)}${next.instructions ? `<div class="cc-instr small">${esc(next.instructions)}</div>` : ''}${taskChips(next, true)}` : ''}
        ${lastRow}</div>`
    })
    .join('')
  // log
  const entries = scene.entries.filter((e) => e.at <= t && !/ starts: | done: /.test(e.text)).slice(-4).reverse()
  $('log').innerHTML = entries.length ? entries.map((e) => `<li class="${/^INTERRUPT/.test(e.text) ? 'int' : /^replan/.test(e.text) ? 'rep' : ''}"><time>${clock(e.at, false)}</time> ${esc(e.text)}</li>`).join('') : '<li class="muted">Nothing unusual yet.</li>'
  drawLanes()
  if (!app.playing) writeHash()
}

// ---------- loop ----------

let last = performance.now()
function frame(now) {
  const dt = Math.min(100, now - last)
  last = now
  if (app.scene) {
    if (app.playing) {
      app.t += dt * app.speed
      if (app.t >= app.scene.end) {
        app.t = app.scene.end
        setPlaying(false)
      }
      writeHash()
    }
    app.kitchen.render(app.t, { snap: app.snap, realNow: now, dtReal: dt })
    app.snap = false
    updateUi()
  }
  requestAnimationFrame(frame)
}

window.addEventListener('resize', () => app.scene && updateUi(true))

const fromHash = parseHash()
if (fromHash && fromHash.speed && SPEEDS.includes(fromHash.speed)) app.speed = fromHash.speed
setPlaying(false)
if (fromHash) load(fromHash.config, { t: fromHash.t })
else show(data.presets[0].result, 0)
requestAnimationFrame(frame)
window.__kitchen = app

// ---------- estimate breakdown ----------
// An estimate on a cook card is marked with data-est (the item's uuid); hovering it shows how the plan got there.
function estTag(x, text) {
  return x && x.uuid ? `<span class="est" data-est="${esc(x.uuid)}">${text}</span>` : text
}
function estimateHtml(uuid) {
  const scene = app.scene
  const x = scene && scene.items.find((i) => i.uuid === uuid)
  if (!x) return ''
  const cook = scene.cooks.find((c) => c.id === x.participantId)
  const parts = estimateParts(x, (scene.timings || {})[baseTaskId(x.taskId)], { speed: cook ? cook.speed || 1 : 1, cleaning: scene.cleaning })
  if (!parts) return ''
  const sign = (ms) => (ms < 0 ? '−' : '')
  const row = (r) => `<tr class="${r.kind}"><td><b>${esc(r.label)}</b>${r.detail ? `<div class="d">${esc(r.detail)}</div>` : ''}</td><td class="n">${r.kind === 'adjust' && r.ms > 0 ? '+' : sign(r.ms)}${dur(Math.abs(r.ms))}</td></tr>`
  const side = (r) => `<tr class="side"><td>${esc(r.label)}</td><td class="n">${dur(r.ms)}</td></tr>`
  return `<div class="et-h">${esc(shortTitle(x.title))}</div>
    <table>${parts.rows.map(row).join('')}
    <tr class="sum"><td>Estimate</td><td class="n">${dur(parts.estimate)}</td></tr>
    ${parts.before.length || parts.after.length ? `<tr><td colspan="2" class="et-note">Not in the estimate</td></tr>${parts.before.map(side).join('')}${parts.after.map(side).join('')}` : ''}</table>`
}

// ---------- instant tooltips ----------
// The browser's own title tooltips appear after a delay; this one shows at once. Any element with a title (icons,
// chips, tray items) gets it: the title moves to data-tip on first hover so the native tooltip never competes.
{
  const tip = document.createElement('div')
  tip.className = 'tip'
  tip.hidden = true
  document.body.appendChild(tip)
  let current = null
  const place = (e) => {
    const pad = 12
    const r = tip.getBoundingClientRect()
    let x = e.clientX + pad
    let y = e.clientY + pad
    if (x + r.width > window.innerWidth - 4) x = e.clientX - r.width - pad
    if (y + r.height > window.innerHeight - 4) y = e.clientY - r.height - pad
    tip.style.transform = `translate(${Math.max(4, x)}px, ${Math.max(4, y)}px)`
  }
  const SEL = '[data-est], [title], [data-tip]'
  const fill = (el) => {
    if (el.hasAttribute('title')) { el.dataset.tip = el.getAttribute('title'); el.removeAttribute('title') }
    current = el
    const html = el.dataset.est ? estimateHtml(el.dataset.est) : ''
    tip.classList.toggle('rich', !!html)
    if (html) tip.innerHTML = html
    else tip.textContent = el.dataset.tip || ''
    tip.hidden = !html && !el.dataset.tip
  }
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest(SEL)
    if (!el || el.closest('dialog')) { tip.hidden = true; current = null; return }
    fill(el)
    place(e)
  })
  // touch: tapping an estimate shows its breakdown below it; tapping elsewhere hides it
  const showAt = (el) => {
    fill(el)
    const r = el.getBoundingClientRect()
    place({ clientX: r.left, clientY: r.bottom })
  }
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return
    const el = e.target.closest && e.target.closest('[data-est]')
    if (el) showAt(el)
    else if (current && current.dataset.est) { tip.hidden = true; current = null }
  })
  document.addEventListener('mousemove', (e) => {
    if (!current) return
    if (!current.isConnected || !current.contains(e.target)) {
      // the element under the pointer was re-rendered: pick up its replacement, else hide
      const el = e.target.closest && e.target.closest(SEL)
      if (!el) { tip.hidden = true; current = null; return }
      fill(el)
    }
    place(e)
  })
  document.addEventListener('mouseleave', () => { tip.hidden = true; current = null })
}
