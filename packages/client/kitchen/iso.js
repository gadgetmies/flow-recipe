// Isometric kitchen renderer: inline SVG for the room, fixtures, tools and cooks, plus an HTML overlay for text
// (labels, speech bubbles, timers) so that text stays legible when the SVG is scaled down to phone width.

import { cookAt, slotsAt, stationItemsAt, toolsAt } from '../../scheduler/src/viz/index.js'
import { glyph, glyphSvg, materialIcon } from './glyphs.js'

const TW = 64 // tile width (px in the SVG's own units)
const TH = 32
const ZH = 30 // one height unit
const WALL_H = 2.7

export const iso = (x, y, z = 0) => [(x - y) * (TW / 2), (x + y) * (TH / 2) - z * ZH]
const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(pt).join(' ')}" fill="${fill}" ${extra}/>`

/** A box: top, +y face (front-left on screen) and +x face (front-right). */
function box(x, y, w, d, z0, h, c) {
  const z1 = z0 + h
  const top = [iso(x, y, z1), iso(x + w, y, z1), iso(x + w, y + d, z1), iso(x, y + d, z1)]
  const fy = [iso(x, y + d, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x, y + d, z1)]
  const fx = [iso(x + w, y, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x + w, y, z1)]
  const s = 'stroke="#00000030" stroke-width="1" stroke-linejoin="round"'
  return poly(fy, c.left, s) + poly(fx, c.right, s) + poly(top, c.top, s)
}

/** Point on the face of a fixture that looks into the room: u along the front, v up. */
function front(f, u, v, z0 = 0) {
  if (f.wall === 'left') return iso(f.x + f.w, f.y + u, z0 + v)
  return iso(f.x + u, f.y + f.d, z0 + v) // back wall (and right wall: its room side is hidden, draw on the +y end)
}
const frontLen = (f) => (f.wall === 'left' ? f.d : f.w)
const frontRect = (f, u0, u1, v0, v1, fill, extra = '') => poly([front(f, u0, v0), front(f, u1, v0), front(f, u1, v1), front(f, u0, v1)], fill, extra)

/** Point on the top of a fixture, (a, b) ∈ [0,1]² along (x, y). */
const topAt = (f, a, b, z = f.h) => iso(f.x + a * f.w, f.y + b * f.d, z)

function isoEllipse(cx, cy, z, r, fill, extra = '') {
  const pts = []
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    pts.push(iso(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z))
  }
  return poly(pts, fill, extra)
}

const WOOD = { top: '#e9d8b9', left: '#c99b68', right: '#a87c50' }
const COLORS = {
  counter: WOOD,
  corner: WOOD,
  drawers: WOOD,
  hob: { top: '#2f3337', left: '#c99b68', right: '#a87c50' },
  oven: { top: '#d5d9dc', left: '#b9c0c5', right: '#98a1a7' },
  sink: { top: '#cfd8dc', left: '#c99b68', right: '#a87c50' },
  fridge: { top: '#f7f9fa', left: '#e6ebee', right: '#c9d1d6' },
  freezer: { top: '#eef6fc', left: '#d9e9f5', right: '#b9cfe0' },
  cupboard: { top: '#d7b88f', left: '#b98a5a', right: '#966c42' },
  'spice-rack': { top: '#d7b88f', left: '#b98a5a', right: '#966c42' },
  bar: { top: '#8d6e63', left: '#6d4c41', right: '#4e342e' },
}

/** Static drawing of one fixture (no state). */
function drawFixture(f) {
  const c = COLORS[f.kind] || WOOD
  let s = ''
  const L = frontLen(f)
  switch (f.kind) {
    case 'fruit-bowl': {
      const [cx, cy] = [f.x + 0.5, f.y + 0.5]
      s += isoEllipse(cx, cy, f.h + 0.02, 0.32, '#f4efe6', 'stroke="#9b8466"')
      s += `<circle cx="${iso(cx - 0.08, cy, f.h + 0.15)[0]}" cy="${iso(cx - 0.08, cy, f.h + 0.15)[1]}" r="5" fill="#e53935"/>`
      s += `<circle cx="${iso(cx + 0.1, cy - 0.05, f.h + 0.15)[0]}" cy="${iso(cx + 0.1, cy - 0.05, f.h + 0.15)[1]}" r="5" fill="#fbc02d"/>`
      s += `<circle cx="${iso(cx, cy + 0.12, f.h + 0.15)[0]}" cy="${iso(cx, cy + 0.12, f.h + 0.15)[1]}" r="5" fill="#7cb342"/>`
      s += box(f.x + 0.15, f.y + 0.05 + (f.wall === 'left' ? 0 : 0), 0.3, 0.22, f.h, 0.18, { top: '#d8a35d', left: '#b97f3a', right: '#9c6628' })
      return s
    }
    case 'microwave':
      s += box(f.x + 0.1, f.y + 0.1, 0.8, 0.6, f.h, 0.45, { top: '#eceff1', left: '#cfd8dc', right: '#b0bec5' })
      s += poly([iso(f.x + 0.2, f.y + 0.7, f.h + 0.08), iso(f.x + 0.65, f.y + 0.7, f.h + 0.08), iso(f.x + 0.65, f.y + 0.7, f.h + 0.37), iso(f.x + 0.2, f.y + 0.7, f.h + 0.37)], '#37474f')
      return s
    default:
      s += box(f.x, f.y, f.w, f.d, 0, f.h, c)
  }
  // front details
  if (['counter', 'corner', 'sink', 'hob'].includes(f.kind)) {
    for (let u = 0; u < L; u += 1) {
      s += frontRect(f, u + 0.08, u + 0.92, 0.08, 0.72, 'none', 'stroke="#00000028" stroke-width="1"')
      const h = front(f, u + 0.5, 0.62)
      s += `<circle cx="${h[0]}" cy="${h[1]}" r="1.8" fill="#6d4c41"/>`
    }
    s += frontRect(f, 0, L, 0.78, f.h, '#ffffff18')
  }
  if (f.kind === 'drawers') {
    for (const v of [0.1, 0.36, 0.62]) {
      s += frontRect(f, 0.08, L - 0.08, v, v + 0.22, 'none', 'stroke="#00000030"')
      const h = front(f, L / 2, v + 0.11)
      s += `<rect x="${h[0] - 6}" y="${h[1] - 1}" width="12" height="2.4" rx="1" fill="#6d4c41"/>`
    }
    s += box(f.x + 0.55, f.y + 0.2, 0.25, 0.3, f.h, 0.3, { top: '#3e2723', left: '#4e342e', right: '#3e2723' }) // knife block
  }
  if (f.kind === 'cupboard') {
    s += frontRect(f, 0.06, L / 2 - 0.03, 0.08, f.h - 0.1, 'none', 'stroke="#00000030"')
    s += frontRect(f, L / 2 + 0.03, L - 0.06, 0.08, f.h - 0.1, 'none', 'stroke="#00000030"')
  }
  if (f.kind === 'spice-rack') {
    const jars = ['#c62828', '#ef6c00', '#f9a825', '#6d4c41', '#2e7d32', '#ad1457']
    jars.forEach((col, i) => {
      const a = 0.15 + (i % 3) * 0.3
      const b = 0.25 + Math.floor(i / 3) * 0.4
      s += box(f.x + b * f.w, f.y + a * f.d, 0.14, 0.14, f.h, 0.22, { top: col, left: col, right: '#00000055' })
    })
  }
  if (f.kind === 'fridge' || f.kind === 'freezer') {
    s += frontRect(f, 0.05, L - 0.05, f.kind === 'fridge' ? 1.45 : 0.9, f.kind === 'fridge' ? 1.5 : 0.95, '#00000025')
    const h1 = front(f, L - 0.18, 1.0)
    const h2 = front(f, L - 0.18, 1.85)
    s += `<line x1="${h1[0]}" y1="${h1[1] - 12}" x2="${h1[0]}" y2="${h1[1] + 12}" stroke="#90a4ae" stroke-width="3" stroke-linecap="round"/>`
    s += `<line x1="${h2[0]}" y1="${h2[1] - 6}" x2="${h2[0]}" y2="${h2[1] + 6}" stroke="#90a4ae" stroke-width="3" stroke-linecap="round"/>`
    if (f.kind === 'freezer') {
      const p = front(f, L / 2, 1.7)
      s += `<text x="${p[0]}" y="${p[1]}" font-size="14" text-anchor="middle" fill="#64b5f6">❄</text>`
    }
  }
  if (f.kind === 'sink') {
    s += isoEllipse(f.x + 0.5 * f.w - 0.05 + (f.wall === 'left' ? 0 : 0.05), f.y + 0.5, f.h + 0.01, 0.38, '#90a4ae', 'stroke="#607d8b"')
    const a = iso(f.x + 0.5 * f.w, f.y + 0.12, f.h)
    s += `<path d="M${a[0]} ${a[1]} v-20 q0 -6 8 -6 h4 v6" fill="none" stroke="#78909c" stroke-width="3" stroke-linecap="round"/>`
  }
  if (f.kind === 'bar') {
    const bottles = ['#2e7d32', '#c62828', '#ff8f00', '#4e342e', '#00838f']
    bottles.forEach((col, i) => {
      const b = 0.15 + (i / bottles.length) * 0.75
      s += box(f.x + 0.35, f.y + b * f.d, 0.12, 0.12, f.h, 0.55 + (i % 2) * 0.15, { top: col, left: col, right: '#00000066' })
    })
  }
  return s
}

/** Where tool glyphs sit on the top of a fixture: a grid of cells (top-face fractions). */
function cells(f, n) {
  const out = []
  const along = Math.max(1, frontLen(f)) * 3
  for (let i = 0; i < n; i++) {
    const col = i % along
    const row = Math.floor(i / along)
    const a = (col + 0.5) / along
    const b = 0.3 + row * 0.35
    out.push(f.wall === 'left' ? [b, a] : [a, b])
  }
  return out
}

/** Time left on a timer, written so it cannot be mistaken for a clock time: 3h58m, 12m05s, 40s. */
export const fmtTimer = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s >= 3600) return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`
  if (s >= 60) return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`
  return `${s}s`
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export const DISH_COLOURS = ['#4e79a7', '#f28e2b', '#59a14f', '#b07aa1', '#9c755f', '#edc948']

/**
 * Mount the kitchen into `container`.
 * @returns {{ render(t, opts), positions }}
 */
export function createKitchen(container, scene) {
  const { width: W, depth: D, fixtures } = scene.layout
  const xs = [iso(0, D)[0], iso(W, 0)[0]]
  const minX = xs[0] - 16
  const maxX = xs[1] + 16
  const minY = iso(0, 0, WALL_H)[1] - 46
  const maxY = iso(W, D)[1] + 14
  const vb = { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
  const fixtureById = Object.fromEntries(fixtures.map((f) => [f.id, f]))
  const dishColour = Object.fromEntries(scene.dishes.map((d, i) => [d.id, DISH_COLOURS[i % DISH_COLOURS.length]]))
  const itemById = Object.fromEntries(scene.items.map((it) => [it.uuid, it]))

  // ---- static room ----
  let room = ''
  for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) room += poly([iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], (x + y) % 2 ? '#d8cab6' : '#cfbfa9')
  room += poly([iso(0, 0), iso(W, 0), iso(W, 0, WALL_H), iso(0, 0, WALL_H)], '#efe5d6', 'stroke="#c9b89f"')
  room += poly([iso(0, 0), iso(0, D), iso(0, D, WALL_H), iso(0, 0, WALL_H)], '#e3d5c1', 'stroke="#c9b89f"')
  // tiled splash-back
  room += poly([iso(0, 0, 0.9), iso(W, 0, 0.9), iso(W, 0, 1.6), iso(0, 0, 1.6)], '#dfe9ee')
  room += poly([iso(0, 0, 0.9), iso(0, D, 0.9), iso(0, D, 1.6), iso(0, 0, 1.6)], '#d3dfe5')
  for (let x = 0; x <= W; x += 0.5) room += `<line x1="${iso(x, 0, 0.9)[0]}" y1="${iso(x, 0, 0.9)[1]}" x2="${iso(x, 0, 1.6)[0]}" y2="${iso(x, 0, 1.6)[1]}" stroke="#c4d3da" stroke-width=".8"/>`
  // window on the back wall
  const wx = Math.max(2, Math.floor(W / 2) - 1)
  room += poly([iso(wx, 0, 1.75), iso(wx + 2, 0, 1.75), iso(wx + 2, 0, 2.5), iso(wx, 0, 2.5)], '#bfe3f5', 'stroke="#ffffff" stroke-width="4"')
  // door mat at the front
  room += poly([iso(W / 2 - 1, D - 0.9), iso(W / 2 + 1, D - 0.9), iso(W / 2 + 1, D - 0.1), iso(W / 2 - 1, D - 0.1)], '#a1887f', 'opacity=".55"')

  const fixtureSvg = Object.fromEntries(fixtures.map((f) => [f.id, drawFixture(f)]))
  const depthOf = (f) => (f.on ? 0.05 : 0) + f.x + f.w / 2 + f.y + f.d / 2

  container.innerHTML = `<div class="zoom" role="group" aria-label="Zoom"><span class="muted">Zoom</span><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="1" aria-label="Zoom in">+</button></div><div class="scroller"><div class="stage"><svg class="kitchen-svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" role="img" aria-label="Isometric view of the kitchen">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffcc80"/><stop offset="1" stop-color="#ff7043"/></radialGradient></defs>
    <g>${room}</g><g class="dyn"></g></svg><div class="overlay"></div></div></div>`
  const svg = container.querySelector('svg')
  const dyn = container.querySelector('.dyn')
  // fixture labels (HTML): anchored low on the front
  const fixtureLabels = fixtures
    .filter((f) => f.label && f.kind !== 'microwave')
    .map((f) => ({ f, p: f.kind === 'fruit-bowl' ? topAt(f, 0.5, 0.5, f.h + 0.3) : f.wall === 'left' ? iso(f.x + f.w, f.y + f.d / 2, 0.3) : iso(f.x + f.w / 2, f.y + f.d, 0.3) }))
  const overlay = container.querySelector('.overlay')
  overlay.innerHTML = `<div class="labels">${fixtureLabels.map(({ f, p }) => `<div class="flabel" style="${posStyle(p)}">${esc(f.label)}</div>`).join('')}</div><div class="trays"></div><div class="timers"></div><div class="bubbles"></div>`
  const timersEl = overlay.querySelector('.timers')
  const bubblesEl = overlay.querySelector('.bubbles')
  const bubbleEls = new Map()
  const bubblePos = new Map()
  const traysEl = overlay.querySelector('.trays')
  const trayEls = new Map()
  const trayContent = new Map()
  const trayEl = (f) => {
    if (!trayEls.has(f.id)) {
      const el = document.createElement('div')
      el.className = `tray ${f.wall}`
      const p = f.kind === 'sink' ? topAt(f, 0.82, 0.5) : topAt(f, 0.5, 0.5)
      el.setAttribute('style', posStyle(p))
      el.style.maxWidth = `${Math.max(2, frontLen(f)) * 62}px`
      el.hidden = true
      traysEl.appendChild(el)
      trayEls.set(f.id, el)
    }
    return trayEls.get(f.id)
  }
  const cookName = (id) => (scene.cooks.find((c) => c.id === id) || {}).name || id
  const STATE = { out: 'ready', 'in-use': 'in use', resting: 'resting', clean: 'clean, drying', dirty: 'dirty, waiting to be washed', 'in-appliance': 'inside' }
  const toolTip = (x) => `${x.id} (tool): ${STATE[x.state] || x.state}${x.state === 'in-use' && x.cook ? ` by ${cookName(x.cook)}` : ''}`
  const dedupeFood = (list) => {
    const m = new Map()
    for (const x of list) {
      const k = `${x.kind}/${x.name}`
      if (m.has(k)) m.get(k).n++
      else m.set(k, { ...x, n: 1 })
    }
    return [...m.values()]
  }
  const bubbleEl = (cook) => {
    if (!bubbleEls.has(cook.id)) {
      const el = document.createElement('div')
      el.style.setProperty('--c', cook.color)
      bubblesEl.appendChild(el)
      bubbleEls.set(cook.id, el)
    }
    return bubbleEls.get(cook.id)
  }
  const stage = container.querySelector('.stage')
  const scroller = container.querySelector('.scroller')
  const ZOOMS = [1, 1.5, 2, 2.6]
  let zoom = 0
  let touchedAt = -1e9
  const markTouched = () => { touchedAt = performance.now() }
  scroller.addEventListener('pointerdown', markTouched)
  scroller.addEventListener('wheel', markTouched, { passive: true })
  scroller.addEventListener('touchstart', markTouched, { passive: true })
  container.querySelector('.zoom').addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    zoom = Math.max(0, Math.min(ZOOMS.length - 1, zoom + Number(b.dataset.z)))
    stage.style.width = `${ZOOMS[zoom] * 100}%`
    touchedAt = -1e9
    follow(true)
  })
  let focus = null
  /** When zoomed in, keep the cooks in view (unless the user panned in the last few seconds). */
  function follow(force = false) {
    if (zoom === 0 || !focus) return
    if (!force && performance.now() - touchedAt < 4000) return
    const r = stage.getBoundingClientRect()
    const s = r.width / vb.w
    const tx = (focus[0] - vb.x) * s - scroller.clientWidth / 2
    const ty = (focus[1] - vb.y) * s - scroller.clientHeight / 2
    scroller.scrollLeft += (tx - scroller.scrollLeft) * (force ? 1 : 0.08)
    scroller.scrollTop += (ty - scroller.scrollTop) * (force ? 1 : 0.08)
  }



  function posStyle(p) {
    return `left:${(((p[0] - vb.x) / vb.w) * 100).toFixed(2)}%;top:${(((p[1] - vb.y) / vb.h) * 100).toFixed(2)}%`
  }

  // smoothed cook positions (display only)
  const shown = new Map()

  function render(t, { snap = false, realNow = performance.now(), dtReal = 16 } = {}) {
    const tools = toolsAt(scene, t)
    const slots = slotsAt(scene, t)
    const parts = [] // [depth, svg]
    const labels = []

    // fixtures with their contents
    const byFixture = {}
    for (const tl of tools) {
      if (tl.state === 'stored' || tl.state === 'carried' || !tl.at) continue
      ;(byFixture[tl.at] = byFixture[tl.at] || []).push(tl)
    }
    const slotTools = new Set(slots.flatMap((s) => s.tools))
    for (const f of fixtures) {
      let s = fixtureSvg[f.id]
      const own = slots.filter((x) => x.fixtureId === f.id)
      if (f.kind === 'hob') {
        for (let i = 0; i < f.slots; i++) {
          const a = (i % 2) * 0.5 + 0.25
          const b = Math.floor(i / 2) * 0.45 + 0.3
          const busy = own.find((x) => x.slot === i)
          const cx = f.x + a * f.w
          const cy = f.y + b * f.d
          s += isoEllipse(cx, cy, f.h + 0.01, 0.2, busy ? 'url(#glow)' : '#4a4f54', busy ? 'class="burner-on"' : 'stroke="#62686e"')
          if (busy) {
            const p = iso(cx, cy, f.h)
            for (const id of busy.tools.slice(0, 1)) s += glyph(id.split('#')[0], p[0], p[1] + 2, 1.1)
            const when = busy.timerEnd && busy.timerEnd > t ? fmtTimer(busy.timerEnd - t) : busy.timerEnd ? 'ready' : ''
            labels.push({ cls: `timer${busy.timerEnd && busy.timerEnd <= t ? ' due' : ''}`, p: iso(cx, cy, f.h + 0.9), html: `${esc(shortTitle(busy.label))}${when ? ` · ${when}` : ''}` })
          }
        }
      }
      if (f.kind === 'oven') {
        const pre = own.find((x) => x.kind === 'preheat')
        const food = own.filter((x) => x.kind === 'food')
        const on = pre || food.length
        const L = frontLen(f)
        s += frontRect(f, 0.12, L - 0.12, 0.25, 1.15, on ? 'url(#glow)' : '#263238', on ? 'class="oven-on"' : '')
        s += frontRect(f, 0.08, L - 0.08, 1.25, 1.5, '#37474f')
        food.forEach((x, k) => {
          const v = 0.4 + (x.slot % Math.max(1, f.slots)) * 0.4
          const p = front(f, L / 2, v)
          s += `<path d="M${p[0] - 20} ${p[1]} l20 9 l20 -9" fill="none" stroke="#5d4037" stroke-width="3"/>`
          for (let b = 0; b < 3; b++) s += `<circle cx="${p[0] - 8 + b * 8}" cy="${p[1] + 1 - (b % 2) * 2}" r="3.2" fill="#d7a05b"/>`
          const when = x.timerEnd && x.timerEnd > t ? fmtTimer(x.timerEnd - t) : 'done!'
          labels.push({ cls: `timer${x.timerEnd && x.timerEnd <= t ? ' due' : ''}`, p: iso(f.x + f.w / 2, f.y + f.d, f.h + 0.55 + k * 0.62), html: `shelf ${x.slot + 1} · ${when}` })
        })
        if (pre) {
          const temp = pre.mode ? pre.mode.replace(/c$/i, '°C') : ''
          const ready = !pre.timerEnd || pre.timerEnd <= t
          labels.push({ cls: 'timer oven', p: iso(f.x + f.w / 2, f.y + f.d, f.h + 0.55 + food.length * 0.62), html: ready ? `hot ${temp}` : `preheating ${temp} · ${fmtTimer(pre.timerEnd - t)}` })
        }
      }
      if (f.kind === 'fridge' && own.length) {
        own.forEach((x, k) => labels.push({ cls: 'timer cold', p: iso(f.x + f.w / 2, f.y + f.d, f.h - 0.5 - k * 0.55), html: `${esc(shortTitle(x.label))} · ${x.timerEnd && x.timerEnd > t ? fmtTimer(x.timerEnd - t) : 'ready'}` }))
      }
      // what sits on the top: drawn as an HTML tray of icons (with tooltips) below; the sink shows the washing-up
      const here = (byFixture[f.id] || []).filter((tl) => !(slotTools.has(tl.id) && tl.state === 'in-appliance' && (f.kind === 'hob' || f.kind === 'oven' || f.kind === 'fridge')))
      if (f.kind === 'sink') {
        for (const tl of here.filter((x) => x.state === 'washing')) {
          const p = topAt(f, 0.47, 0.5)
          s += glyph(tl.type, p[0], p[1], 0.9)
          s += `<g class="suds"><circle cx="${p[0] - 8}" cy="${p[1] - 14}" r="3.5"/><circle cx="${p[0] + 6}" cy="${p[1] - 20}" r="2.5"/><circle cx="${p[0] + 1}" cy="${p[1] - 26}" r="2"/></g>`
        }
      }
      trayContent.set(f.id, here.filter((x) => x.state !== 'washing'))
      parts.push([depthOf(f), s])
    }

    // trays: tools, ingredients and products at each station
    const foodAt = {}
    for (const m of stationItemsAt(scene, t)) (foodAt[m.fixtureId] = foodAt[m.fixtureId] || []).push(m)
    for (const f of fixtures) {
      if (f.kind === 'microwave') continue
      const tl = trayContent.get(f.id) || []
      const food = foodAt[f.id] || []
      const icons = [
        ...tl.map((x) => ({ key: `${x.id}/${x.state}/${x.cook || ''}`, html: `<span class="ic t ${x.state}" title="${esc(toolTip(x))}">${glyphSvg(x.type, 18)}</span>` })),
        ...dedupeFood(food).map((m) => ({ key: `${m.kind}/${m.name}/${m.n}`, html: materialIcon(m, 18, m.n > 1 ? ` ×${m.n}` : '') })),
      ]
      const el = trayEl(f)
      const max = Math.max(5, frontLen(f) * 5)
      const key = icons.map((i) => i.key).join('|')
      if (el.dataset.key !== key) {
        el.dataset.key = key
        const extra = icons.length > max ? icons.length - (max - 1) : 0
        const shownIcons = extra ? icons.slice(0, max - 1) : icons
        const rest = extra ? [...tl.map(toolTip), ...dedupeFood(food).map((m) => `${m.name} (${m.kind})`)].slice(max - 1) : []
        el.innerHTML = shownIcons.map((i) => i.html).join('') + (extra ? `<span class="ic more" title="${esc(rest.join('\n'))}">+${extra}</span>` : '')
        el.hidden = icons.length === 0
      }
    }

    // cooks
    const bubbles = []
    scene.cooks.forEach((c, ci) => {
      const st = cookAt(c, t)
      if (!st) return
      const prev = shown.get(c.id)
      let x = st.x
      let y = st.y
      if (prev && !snap) {
        const k = 1 - Math.exp(-dtReal / 90)
        x = prev.x + (st.x - prev.x) * k
        y = prev.y + (st.y - prev.y) * k
        if (Math.hypot(st.x - x, st.y - y) < 0.01) [x, y] = [st.x, st.y]
      }
      const moving = prev && Math.hypot(x - prev.x, y - prev.y) > 0.002
      shown.set(c.id, { x, y })
      const p = iso(x, y)
      const facingViewer = st.walking ? st.dx + st.dy > 0 : false
      const swing = moving || st.walking ? Math.sin(realNow / 70 + ci) * 4 : 0
      const it = st.itemUuid ? itemById[st.itemUuid] : null
      let g = `<g class="cook ${st.type}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})">`
      g += `<ellipse cx="0" cy="0" rx="12" ry="5" fill="#00000030"/>`
      if (st.type === 'appointment') g += `<circle class="ring" cx="0" cy="-26" r="26" fill="none" stroke="#e53935" stroke-width="3"/>`
      g += `<rect x="${-6 + swing / 2}" y="-16" width="5" height="16" rx="2" fill="#37474f"/><rect x="${1 - swing / 2}" y="-16" width="5" height="16" rx="2" fill="#455a64"/>`
      g += `<rect x="-10" y="-42" width="20" height="28" rx="7" fill="${c.color}"/>`
      g += `<path d="M-6 -36 h12 v18 h-12 z" fill="#ffffff" opacity="${facingViewer ? 0.9 : 0.25}"/>`
      g += `<circle cx="0" cy="-50" r="8.5" fill="#f1c8a5"/>`
      if (facingViewer) g += `<circle cx="-3" cy="-51" r="1.2" fill="#333"/><circle cx="3" cy="-51" r="1.2" fill="#333"/>`
      else g += `<path d="M-8.5 -51 a8.5 8.5 0 0 1 17 0 v2 h-17 z" fill="#5d4037"/>`
      g += `<path d="M-8 -57 h16 v-5 a6 6 0 0 0 -4 -9 a6 6 0 0 0 -8 0 a6 6 0 0 0 -4 9 z" fill="#ffffff" stroke="#cfd8dc"/>`
      // what they carry or use
      const hold = st.holding || []
      hold.slice(0, 3).forEach((id, k) => {
        g += glyph(id.split('#')[0], 14 + k * 9, -24 - k * 5, 0.8)
      })
      if (st.type === 'wait') g += `<g transform="translate(14 -62)"><path d="M-4 -6 h8 l-4 6 l4 6 h-8 l4 -6 z" fill="#fff" stroke="#546e7a" stroke-width="1.5"/></g>`
      if (st.type === 'idle' && st.label) g += `<text x="12" y="-60" font-size="12" fill="#78909c" font-style="italic">z</text>`
      g += `</g>`
      parts.push([x + y + 0.001, g])
      bubbles.push({ cook: c, st, it, p })
    })

    parts.sort((a, b) => a[0] - b[0])
    dyn.innerHTML = parts.map((x) => x[1]).join('')

    // text in the kitchen (HTML). Fixture labels and timers stay where they belong; each cook's popup is a
    // persistent element that eases to its place above the cook, so it never jumps and its tooltips stay hoverable.
    const rect = stage.getBoundingClientRect()
    const scale = rect.width / vb.w || 1
    let html = ''
    for (const l of labels) html += `<div class="${l.cls}" style="${posStyle(l.p)}">${l.html}</div>`
    timersEl.innerHTML = html

    // trays on the stations are obstacles for the popups (they hardly move, so the popups stay steady)
    const stageBox = stage.getBoundingClientRect()
    const targets = []
    for (const el of trayEls.values()) {
      if (el.hidden) continue
      const r = el.getBoundingClientRect()
      targets.push({ x: r.left - stageBox.left + r.width / 2, y: r.bottom - stageBox.top, w: r.width, h: r.height })
    }
    const trayCount = targets.length
    for (const b of bubbles.slice().sort((p, q) => scene.cooks.indexOf(p.cook) - scene.cooks.indexOf(q.cook))) {
      const el = bubbleEl(b.cook)
      const content = bubbleHtml(b.st, b.it, b.cook)
      if (el.dataset.key !== content) {
        el.dataset.key = content
        el.innerHTML = content
        el.className = `bubble ${b.st.type}${b.it && b.it.kind === 'appointment' && b.st.type === 'appointment' ? ' appointment' : ''}`
      }
      const w = el.offsetWidth
      const h = el.offsetHeight
      // anchor: the bubble's bottom centre just above the cook's hat. Stack above anything it would cover; when that
      // would leave the view, try beside the cook, then below the feet; never place it outside the view.
      const x0 = (b.p[0] - vb.x) * scale
      const head = (b.p[1] - 74 - vb.y) * scale
      const feet = (b.p[1] - vb.y) * scale
      const clampX = (v) => Math.min(Math.max(v, w / 2 + 2), rect.width - w / 2 - 2)
      const collide = (cx, cy) => targets.find((q) => Math.abs(q.x - cx) < (q.w + w) / 2 + 4 && cy > q.y - q.h - 4 && cy - h < q.y + 4)
      const inView = (cy) => cy - h >= 2 && cy <= rect.height - 2
      const climb = (cx, cy) => {
        for (let guard = 0; guard <= targets.length; guard++) {
          const hit = collide(cx, cy)
          if (!hit) break
          cy = hit.y - hit.h - 6
        }
        return cy
      }
      let spot = null
      const tries = [
        [clampX(x0), head],
        [clampX(x0 + w / 2 + 24), head + 30 * scale],
        [clampX(x0 - w / 2 - 24), head + 30 * scale],
      ]
      for (const [cx, cy0] of tries) {
        const cy = climb(cx, cy0)
        if (!collide(cx, cy) && inView(cy)) { spot = [cx, cy]; break }
      }
      if (!spot) {
        // below the cook, pushed down past anything in the way
        let cy = feet + h + 8
        for (let guard = 0; guard <= targets.length; guard++) {
          const hit = collide(clampX(x0), cy)
          if (!hit) break
          cy = hit.y + h + 6
        }
        if (inView(cy)) spot = [clampX(x0), cy]
      }
      if (!spot) spot = [clampX(x0), Math.min(Math.max(head, h + 2), rect.height - 2)]
      const [x, y] = spot
      targets.push({ x, y, w, h })
      void trayCount
      const prev = bubblePos.get(b.cook.id)
      const k = snap || !prev ? 1 : 1 - Math.exp(-dtReal / 160)
      const nx = prev ? prev.x + (x - prev.x) * k : x
      const ny = prev ? prev.y + (y - prev.y) * k : y
      bubblePos.set(b.cook.id, { x: nx, y: ny })
      el.style.transform = `translate(${(nx - w / 2).toFixed(1)}px, ${(ny - h).toFixed(1)}px)`
    }
    if (bubbles.length) {
      const xs = bubbles.map((b) => b.p[0])
      const ys = bubbles.map((b) => b.p[1] - 30)
      focus = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
      follow()
    }
    void svg
  }

  const VERBS = { walk: 'walking', fetch: 'fetching', work: 'working', clean: 'washing up', appointment: 'timer!', wait: 'waiting', idle: 'free', done: 'done' }
  const hhmm = (t) => { const d = new Date(t); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}` }
  function bubbleHtml(st, it, cook) {
    // free, or stepping aside to wait: the item is the step coming up, so no dish tag and no instructions for it
    const free = st.type === 'idle' || st.resting
    const dish = !free && it && it.dishId ? scene.dishes.find((d) => d.id === it.dishId) : null
    let text
    let verb = VERBS[st.type] || st.type
    if (st.resting) {
      verb = /^waiting/.test(st.label || '') ? 'waiting' : st.label === 'all done' ? 'done' : 'free'
      text = verb === 'waiting' ? st.label : 'stepping aside'
    } else switch (st.type) {
      case 'walk':
        text = `→ ${st.label}`
        break
      case 'appointment':
        text = `⏰ ${st.label.replace(/^Finish: /, '')} is ready`
        break
      case 'idle':
        text = st.label && st.label !== 'free' ? st.label : it && it.start ? `until ${hhmm(it.start)}` : ''
        break
      default:
        text = st.label || ''
    }
    const active = ['work', 'clean', 'appointment'].includes(st.type)
    const tools = (st.holding || []).map((id) => `<span class="ic" title="${esc(id)} (tool)">${glyphSvg(id.split('#')[0], 20)}</span>`)
    const mats = (active ? st.uses : st.carry || []).map((m) => materialIcon(m))
    const makes = active && st.makes && st.makes.length ? [`<span class="arrow">→</span>`, ...st.makes.map((m) => materialIcon(m))] : []
    const icons = [...tools, ...mats, ...makes]
    return `<div class="bh"><b>${esc(cook.name)}</b><span class="verb">${verb}</span>${dish ? `<span class="dish">${esc(dish.short)}</span>` : ''}</div>${text ? `<div class="bt">${esc(text)}</div>` : ''}${active && it && it.instructions && it.instructions !== it.title ? `<div class="bx">${esc(it.instructions)}</div>` : ''}${it && it.handover && !free && (st.type === 'wait' || st.type === 'walk') ? `<div class="bh2">after ${esc(it.handover.map((h) => `${h.cook} at the ${h.label}`).join(', '))}</div>` : ''}${icons.length ? `<div class="bi">${icons.join('')}</div>` : ''}`
  }

  return { render, viewBox: vb, dishColour, fixtureById }
}

export function shortTitle(s) {
  const t = String(s || '')
  return t.length > 26 ? `${t.slice(0, 25)}…` : t
}
