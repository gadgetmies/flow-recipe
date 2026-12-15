// Render every mermaid block of a markdown file with a given mermaid.min.js (Playwright) and print the failures:
//   node docs/tools/check-mermaid.cjs docs/scheduling-diagrams.md path/to/mermaid.min.js
// (get mermaid with: npm pack mermaid@11.4.1 && tar xzf mermaid-11.4.1.tgz → package/dist/mermaid.min.js)
const fs = require('fs'); const { chromium } = require('playwright')
const md = fs.readFileSync(process.argv[2], 'utf8')
const blocks = [...md.matchAll(/### (D\d+)[^\n]*\n[\s\S]*?```mermaid\n([\s\S]*?)```/g)].map((m) => ({ id: m[1], code: m[2] }))
;(async () => {
  const b = await chromium.launch(); const pg = await b.newPage()
  await pg.setContent('<html><body></body></html>'); await pg.addScriptTag({ path: process.argv[3] })
  const res = await pg.evaluate(async (blocks) => { mermaid.initialize({ startOnLoad: false }); const out = []
    for (const bl of blocks) { try { await mermaid.render('m' + bl.id, bl.code); out.push([bl.id, 'ok']) } catch (e) { out.push([bl.id, 'ERR ' + String(e.message || e).slice(0, 200)]) } } return out }, blocks)
  for (const r of res) if (r[1] !== 'ok') console.log(r.join(' '))
  console.log(blocks.length, 'blocks,', res.filter((r) => r[1] === 'ok').length, 'ok'); await b.close() })()
