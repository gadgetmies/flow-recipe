#!/usr/bin/env node
// Run plan-audit.mjs over the review's session list, a few at a time, and write one JSON-lines file per session to
// --out (default ./audit-out). `--group singles|pairs|five|five-drop|noise` picks a part; `--summary` only prints the
// table of what is in --out (sessions × checks).
//
//   node scripts/plan-audit-sweep.mjs --group pairs --out /tmp/audit --jobs 4
//   node scripts/plan-audit-sweep.mjs --summary --out /tmp/audit

import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, createWriteStream, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt }
const outDir = opt('out', 'audit-out')
const here = dirname(fileURLToPath(import.meta.url))
const SINGLES = ['bday-cake', 'buns', 'cheese-cake', 'chocolate-fondant', 'coq-au-vin', 'debug-cake', 'gougeres', 'layer-cake', 'leeks-vinaigrette', 'negroni', 'pommes-puree', 'sandwich', 'scallops-beurre-blanc', 'tiramisu', 'tomato-soup']
const COURSES = ['gougeres', 'leeks-vinaigrette', 'scallops-beurre-blanc', 'coq-au-vin', 'pommes-puree', 'chocolate-fondant']
const SIM = ['--sim-seeds', '1,2,3,4,5,6']
const NOISY = ['--sim-seeds', '1,2,3,4,5,6', '--noise', '0.4', '--late', '0.25']

/** [name, args] per job. Planner seed 1 gets the simulated runs; seeds 2 and 3 are drafts only. */
function jobs(group) {
  const list = []
  const add = (name, base, { sims = true, noisy = false } = {}) => {
    for (const mise of [true, false]) for (const seed of [1, 2, 3]) {
      const a = [...base, '--seed', String(seed), ...(mise ? [] : ['--no-mise']), ...(seed === 1 && sims ? SIM : [])]
      list.push([`${name}-${mise ? 'mise' : 'nomise'}-s${seed}`, a])
    }
    if (noisy) list.push([`${name}-mise-s1-noisy`, [...base, '--seed', '1', ...NOISY]])
  }
  if (group === 'singles') for (const r of SINGLES) for (const c of [1, 2]) add(`single-${r}-c${c}`, ['--recipes', r, '--cooks', String(c)])
  if (group === 'pairs') {
    for (const c of [1, 2, 3, 4]) add(`pair-buns+negroni-c${c}`, ['--recipes', 'buns,negroni', '--cooks', String(c)], { noisy: true })
    for (const c of [2, 3]) add(`pair-tomato-soup+sandwich-c${c}`, ['--recipes', 'tomato-soup,sandwich', '--cooks', String(c)], { noisy: c === 2 })
    for (const c of [2, 3]) add(`pair-cheese-cake+tiramisu-c${c}`, ['--recipes', 'cheese-cake,tiramisu', '--cooks', String(c)], { noisy: c === 2 })
  }
  if (group === 'five') for (const c of [2, 3, 4]) add(`five-c${c}`, ['--menu', 'five', '--cooks', String(c)], { noisy: true })
  if (group === 'five-drop') for (const drop of COURSES) for (const c of [2, 3, 4]) for (const mise of [true, false]) {
    list.push([`fivedrop-${drop}-c${c}-${mise ? 'mise' : 'nomise'}-s1`, ['--menu', 'five', '--drop', drop, '--cooks', String(c), '--seed', '1', ...(mise ? [] : ['--no-mise']), '--sim-seeds', '1,2']])
  }
  return list
}

function runJob([name, a]) {
  return new Promise((resolve) => {
    const file = join(outDir, `${name}.jsonl`)
    if (existsSync(file) && !args.includes('--force') && readFileSync(file, 'utf8').includes('"_RUN"')) return resolve()
    const t0 = Date.now()
    const child = spawn(process.execPath, [join(here, 'plan-audit.mjs'), ...a, '--json'], { stdio: ['ignore', 'pipe', 'pipe'] })
    child.stdout.pipe(createWriteStream(file))
    let err = ''
    child.stderr.on('data', (d) => { err += d })
    const timer = setTimeout(() => { child.kill('SIGKILL') }, Number(opt('timeout', 1500)) * 1000)
    child.on('close', (code) => {
      clearTimeout(timer)
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${name} ${Math.round((Date.now() - t0) / 1000)} s${err ? ` ${err.trim().split('\n').pop()}` : ''}`)
      resolve()
    })
  })
}

function summary() {
  const rows = new Map() // session group → check → { draft, sim, sessions }
  for (const f of readdirSync(outDir).filter((x) => x.endsWith('.jsonl')).sort()) {
    const group = f.replace(/-(mise|nomise)-s\d(-noisy)?\.jsonl$/, '')
    if (!rows.has(group)) rows.set(group, { files: 0, drafts: 0, sims: 0, stuck: 0, checks: new Map() })
    const row = rows.get(group)
    row.files++
    for (const line of readFileSync(join(outDir, f), 'utf8').split('\n').filter(Boolean)) {
      const v = JSON.parse(line)
      if (v.check === '_RUN') { row.drafts++; row.sims += v.runs.length; row.stuck += v.runs.filter((r) => !r.finished).length; continue }
      const c = row.checks.get(v.check) || { n: 0, where: new Set() }
      c.n++
      c.where.add(`${f}|${v.phase}`)
      row.checks.set(v.check, c)
    }
    if (!readFileSync(join(outDir, f), 'utf8').includes('"_RUN"')) row.failed = (row.failed || 0) + 1
  }
  const checks = [...new Set([...rows.values()].flatMap((r) => [...r.checks.keys()]))].sort()
  console.log(['session', 'drafts', 'sims', 'stuck', 'failed', ...checks].join('\t'))
  for (const [g, r] of rows) console.log([g, r.drafts, r.sims, r.stuck, r.failed || 0, ...checks.map((c) => (r.checks.get(c) ? `${r.checks.get(c).where.size}` : '.'))].join('\t'))
  console.log('(per check: number of plans, draft or simulated, with at least one violation)')
}

if (args.includes('--summary')) summary()
else {
  mkdirSync(outDir, { recursive: true })
  const queue = (opt('group', 'pairs')).split(',').flatMap(jobs)
  const n = Number(opt('jobs', 3))
  console.log(`${queue.length} job(s), ${n} at a time, into ${outDir}`)
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await runJob(queue.shift()) }))
}
