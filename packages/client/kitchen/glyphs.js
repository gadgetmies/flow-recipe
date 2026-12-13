// Tiny original glyphs for tool types, drawn in a ~20×20 box whose origin is the bottom centre. Used in the kitchen SVG
// and (as standalone <svg>) in the HTML chips.

const CATEGORY = {
  bowl: 'bowl',
  'large-bowl': 'bowl',
  cup: 'glass',
  jug: 'glass',
  'mixing-glass': 'glass',
  'rocks-glass': 'glass',
  plate: 'plate',
  'serving-plate': 'plate',
  'baking-sheet': 'tray',
  'baking-tin': 'tin',
  'cake-mould': 'tin',
  'square-dish': 'dish',
  'shallow-dish': 'dish',
  'cooling-rack': 'rack',
  pot: 'pot',
  pan: 'pan',
  knife: 'knife',
  whisk: 'whisk',
  spatula: 'spatula',
  'frosting-spatula': 'spatula',
  spoon: 'spoon',
  'bar-spoon': 'spoon',
  ladle: 'spoon',
  fork: 'fork',
  'pastry-brush': 'brush',
  grater: 'box',
  peeler: 'knife',
  sieve: 'sieve',
  strainer: 'sieve',
  'fruit-baller': 'spoon',
  blender: 'blender',
  'kitchen-scale': 'scale',
  'precision-scale': 'scale',
  towel: 'cloth',
  cover: 'cloth',
  'cling-film': 'roll',
  'parchment-paper': 'roll',
}

export const categoryOf = (type) => CATEGORY[type] || 'box'

const SHAPES = {
  bowl: '<path d="M-9 -9 H9 A9 8 0 0 1 -9 -9 Z" fill="#fafafa" stroke="#5f7d8c" stroke-width="1.5"/><path d="M-9 -9 H9" stroke="#5f7d8c" stroke-width="1.5"/>',
  glass: '<path d="M-6 -16 H6 L5 0 H-5 Z" fill="#cfe8f7" fill-opacity=".85" stroke="#4f8fb3" stroke-width="1.4"/><path d="M-5 -6 H5" stroke="#d9534f" stroke-width="3" stroke-opacity=".6"/>',
  plate: '<ellipse cx="0" cy="-3" rx="11" ry="4.5" fill="#fff" stroke="#8a9aa5" stroke-width="1.4"/><ellipse cx="0" cy="-3" rx="6" ry="2.2" fill="none" stroke="#c9d2d8"/>',
  tray: '<path d="M0 -10 L13 -4 L0 2 L-13 -4 Z" fill="#b8c3ca" stroke="#5e6b73" stroke-width="1.4"/>',
  tin: '<path d="M-9 -10 H9 V-1 H-9 Z" fill="#a9b4bb" stroke="#56626a" stroke-width="1.4"/>',
  dish: '<path d="M-11 -8 H11 L9 0 H-9 Z" fill="#f3e7d3" stroke="#a5805a" stroke-width="1.4"/>',
  rack: '<path d="M0 -10 L13 -4 L0 2 L-13 -4 Z" fill="none" stroke="#5e6b73" stroke-width="1.4"/><path d="M-6 -7 L7 -1 M-3 -9 L10 -3 M-10 -5 L3 1" stroke="#5e6b73" stroke-width="1"/>',
  pot: '<rect x="-9" y="-13" width="18" height="13" rx="2" fill="#56606a" stroke="#2f363c" stroke-width="1.2"/><path d="M-12 -11 H-9 M9 -11 H12" stroke="#2f363c" stroke-width="2.5"/>',
  pan: '<ellipse cx="-2" cy="-4" rx="9" ry="4" fill="#3d444a"/><path d="M6 -5 L15 -9" stroke="#2f363c" stroke-width="2.5"/>',
  knife: '<path d="M-10 -2 L6 -14 L8 -12 L-6 -0 Z" fill="#d7dde1" stroke="#6b767d"/><path d="M-10 -2 L-14 1" stroke="#3a2a1d" stroke-width="3.2" stroke-linecap="round"/>',
  whisk: '<path d="M-10 0 L-3 -6" stroke="#3a2a1d" stroke-width="2.6" stroke-linecap="round"/><path d="M-3 -6 C2 -16 12 -14 8 -8 C4 -2 -2 -4 -3 -6 Z" fill="none" stroke="#7b868d" stroke-width="1.3"/>',
  spatula: '<path d="M-10 0 L0 -8" stroke="#3a2a1d" stroke-width="2.6" stroke-linecap="round"/><path d="M0 -8 L8 -15 L11 -11 L3 -5 Z" fill="#e57373" stroke="#9c3d3d"/>',
  spoon: '<path d="M-10 0 L2 -9" stroke="#8d6e4f" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="6" cy="-12" rx="4.5" ry="3" fill="#c9a27b" stroke="#8d6e4f" transform="rotate(-35 6 -12)"/>',
  fork: '<path d="M-10 0 L2 -9 M2 -9 L5 -15 M2 -9 L7 -13 M2 -9 L8 -10" stroke="#7b868d" stroke-width="1.8" stroke-linecap="round"/>',
  brush: '<path d="M-10 0 L1 -8" stroke="#8d6e4f" stroke-width="2.6" stroke-linecap="round"/><path d="M1 -8 L8 -14 L10 -10 L4 -6 Z" fill="#f2c14e" stroke="#a37c16"/>',
  sieve: '<circle cx="2" cy="-9" r="6" fill="#e9eef1" stroke="#6b767d" stroke-width="1.4"/><path d="M-1 -12 L5 -6 M-1 -6 L5 -12" stroke="#a5b0b7"/><path d="M-3 -6 L-11 0" stroke="#6b767d" stroke-width="2"/>',
  blender: '<path d="M-6 -20 H6 L5 -7 H-5 Z" fill="#cfe8f7" stroke="#4f8fb3"/><rect x="-7" y="-7" width="14" height="7" rx="1.5" fill="#455a64"/>',
  scale: '<path d="M0 -9 L11 -4 L0 1 L-11 -4 Z" fill="#eceff1" stroke="#607d8b" stroke-width="1.3"/><path d="M-11 -4 V-1 L0 4 L11 -1 V-4" fill="#b0bec5" stroke="#607d8b"/>',
  cloth: '<path d="M-10 -10 Q-4 -13 0 -10 T10 -10 V-1 Q4 2 0 -1 T-10 -1 Z" fill="#f7d26a" stroke="#b58e1f"/><path d="M-10 -6 H10" stroke="#d9534f" stroke-width="1.5"/>',
  roll: '<rect x="-10" y="-9" width="20" height="8" rx="4" fill="#f1f1f1" stroke="#9e9e9e"/><ellipse cx="-10" cy="-5" rx="2" ry="4" fill="#bdbdbd"/>',
  box: '<rect x="-8" y="-12" width="16" height="12" rx="2" fill="#d7ccc8" stroke="#6d4c41"/>',
}

/** SVG group for a tool type at screen point (x, y). */
export function glyph(type, x, y, scale = 1, extra = '') {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})" ${extra}>${SHAPES[categoryOf(type)]}</g>`
}

/** Standalone inline <svg> of a tool type, for HTML chips. */
export function glyphSvg(type, size = 18) {
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="-14 -20 28 24" aria-hidden="true">${SHAPES[categoryOf(type)]}</svg>`
}

const hue = (name) => {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}
const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/**
 * Icon for an ingredient (a round "fresh produce" token) or a product made in the session (a bowl with contents),
 * coloured from its name, with its initial and a tooltip.
 */
export function materialIcon(m, size = 20, tipSuffix = '') {
  const c = `hsl(${hue(m.name)} 62% 46%)`
  const letter = escAttr(String(m.name).trim().charAt(0).toUpperCase())
  const shape =
    m.kind === 'ingredient'
      ? `<circle cx="10" cy="10" r="8.5" fill="${c}" stroke="#0003"/>`
      : `<path d="M2 8 H18 A8 8 0 0 1 2 8 Z" fill="#fafafa" stroke="#5f7d8c" stroke-width="1.3"/><ellipse cx="10" cy="8" rx="8" ry="3.2" fill="${c}"/>`
  const ty = m.kind === 'ingredient' ? 13.8 : 8.6
  const fs = m.kind === 'ingredient' ? 10.5 : 7
  return `<span class="ic ${m.kind}" title="${escAttr(m.name)} (${m.kind})${escAttr(tipSuffix)}"><svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-label="${escAttr(m.name)}">${shape}<text x="10" y="${ty}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${letter}</text></svg></span>`
}
