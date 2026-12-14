#!/usr/bin/env node
// Build the self-contained kitchen simulation page (a development tool, not part of the app):
// packages/client/kitchen/dist/kitchen.html, a single file that opens from disk or any static host.
//
//   node packages/client/scripts/build-kitchen.mjs [--out path]
//
// Bundles kitchen/app.js (with the scheduler) with esbuild, inlines the CSS, embeds the recipes, the operation
// catalogue and a few pre-computed sessions (so the first view needs no computation). Other sessions are simulated in
// the browser. esbuild is taken from node_modules when installed, else run through npx.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const clientDir = path.resolve(here, '..')
const srcDir = path.join(clientDir, 'kitchen')
const schedulerDir = path.resolve(clientDir, '../scheduler')
const recipesDir = path.resolve(clientDir, '../server/src/recipes')
const outArg = process.argv.indexOf('--out')
const out = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : path.join(srcDir, 'dist/kitchen.html')

const requireFromScheduler = createRequire(path.join(schedulerDir, 'package.json'))
const { DOMParser } = requireFromScheduler('@xmldom/xmldom')
const { runSession } = await import(pathToFileURL(path.join(schedulerDir, 'src/viz/index.js')).href)
const { parseRecipe } = await import(pathToFileURL(path.join(schedulerDir, 'src/recipe/index.js')).href)

// recipes that make a sensible demo (debug-cake is a test fixture)
const RECIPES = ['buns', 'tiramisu', 'negroni', 'tomato-soup', 'sandwich', 'cheese-cake', 'layer-cake', 'bday-cake',
  // the five-course menu (docs/five-course-menu.md)
  'gougeres', 'leeks-vinaigrette', 'scallops-beurre-blanc', 'coq-au-vin', 'pommes-puree', 'chocolate-fondant']
const PRESETS = [
  // the first preset is what the page opens with: the five-course menu (docs/five-course-menu.md)
  { label: 'Five-course dinner · 3 cooks · no mise en place', config: { recipes: ['gougeres', 'leeks-vinaigrette', 'scallops-beurre-blanc', 'coq-au-vin', 'pommes-puree', 'chocolate-fondant'], cooks: 3, mise: false, seed: 1, serve: ['18:00', '18:20', '18:45', '19:10', '19:10', '19:35'] } },
  { label: 'Buns + Rum Negroni · 2 cooks · mise en place', config: { recipes: ['buns', 'negroni'], cooks: 2, mise: true, seed: 1 } },
  { label: 'Buns + Rum Negroni · 2 cooks · no mise en place', config: { recipes: ['buns', 'negroni'], cooks: 2, mise: false, seed: 1 } },
  { label: 'Buns + Tiramisu + Rum Negroni · 3 cooks · mise en place', config: { recipes: ['buns', 'tiramisu', 'negroni'], cooks: 3, mise: true, seed: 1 } },
  { label: 'Tomato soup + Sandwich · 3 cooks · mise en place', config: { recipes: ['tomato-soup', 'sandwich'], cooks: 3, mise: true, seed: 1 } },
]

const read = (id) => fs.readFileSync(path.join(recipesDir, `${id}.xml`), 'utf8')
const operationsXml = read('operations')
const recipes = {}
const recipeList = []
for (const id of RECIPES) {
  if (!fs.existsSync(path.join(recipesDir, `${id}.xml`))) continue
  recipes[id] = read(id)
  recipeList.push({ id, title: parseRecipe(recipes[id], { DOMParser, id }).title })
}

const presets = PRESETS.map((p) => {
  const t = Date.now()
  const res = runSession({ recipes, operationsXml, DOMParser, config: p.config })
  console.log(`preset ${p.label}: ${res.status} in ${Date.now() - t} ms`)
  return { label: p.label, config: res.config, result: { config: res.config, scene: res.scene, status: res.status, error: res.error } }
})

// ---- bundle ----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-'))
const bundle = path.join(tmp, 'app.js')
const args = [path.join(srcDir, 'app.js'), '--bundle', '--format=iife', '--minify', '--target=es2019', '--legal-comments=none', `--outfile=${bundle}`]
let esbuildBin = null
try {
  esbuildBin = createRequire(path.join(clientDir, 'package.json')).resolve('esbuild/bin/esbuild')
} catch {
  /* not installed */
}
const r = esbuildBin ? spawnSync(process.execPath, [esbuildBin, ...args], { stdio: 'inherit' }) : spawnSync('npx', ['--yes', 'esbuild@0.24.2', ...args], { stdio: 'inherit' })
if (r.status !== 0) {
  console.error('esbuild failed')
  process.exit(1)
}

const json = JSON.stringify({ recipes, operationsXml, recipeList, presets }).replace(/</g, '\\u003c')
const html = fs
  .readFileSync(path.join(srcDir, 'index.html'), 'utf8')
  .replace('/*__CSS__*/', () => fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8'))
  .replace('__DATA__', () => json)
  .replace('/*__JS__*/', () => fs.readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script'))
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, html)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`wrote ${path.relative(process.cwd(), out)} (${Math.round(html.length / 1024)} KB)`)
