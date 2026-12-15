import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { planSession } from '../src/index.js'
import { defaultInventory, mergeInventory } from '../src/inventory.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.resolve(here, '../../server/src/recipes')
const read = (id) => fs.readFileSync(path.join(dir, `${id}.xml`), 'utf8')
const SERVE = Date.UTC(2026, 9, 12, 18, 0, 0)

function run(inventory) {
  const ids = ['bday-cake', 'layer-cake']
  const session = {
    id: 't',
    dishes: ids.map((id, i) => ({ recipeId: id, serveTime: SERVE + i * 600_000 })),
    participants: ['Ada', 'Bea', 'Cal'].map((name) => ({ id: name, name })),
    inventory,
    policy: { searchIterations: 0 },
  }
  return planSession({ recipes: Object.fromEntries(ids.map((id) => [id, read(id)])), operationsXml: read('operations'), session, DOMParser }).plan
}

test('a wait for a tool names the tool, and the plan lists the shortages, longest first', () => {
  const plan = run(defaultInventory())
  const blocked = plan.lanes.flatMap((l) => l.items).filter((it) => it.kind === 'blocked')
  assert.ok(blocked.length > 0)
  for (const it of blocked) assert.ok(it.waitedFor?.type && it.waitedFor.resource, `${it.uuid} has no waitedFor`)
  const shortages = plan.report.toolShortages
  assert.ok(shortages.length > 0)
  for (let i = 1; i < shortages.length; i++) assert.ok(shortages[i - 1].minutes >= shortages[i].minutes)
  const mould = shortages.find((x) => x.type === 'cake-mould')
  assert.ok(mould, JSON.stringify(shortages.map((x) => x.type)))
  assert.equal(mould.count, 1)
  for (const uuid of mould.items) assert.ok(blocked.some((it) => it.uuid === uuid))
})

test('finding another unit of the missing tool removes the wait for it', () => {
  const before = run(defaultInventory()).report.toolShortages.find((x) => x.type === 'cake-mould')
  const after = run(mergeInventory(defaultInventory(), { tools: [{ type: 'cake-mould', count: 2 }] })).report.toolShortages.find((x) => x.type === 'cake-mould')
  assert.ok(!after || after.minutes < before.minutes, `cake mould wait ${before.minutes} → ${after?.minutes}`)
})
