// What each task handles besides tools, named for people: the ingredients and intermediate products it takes, the
// products it makes, and for gathering trips the ingredients they fetch. Names come from the recipes; generated ids
// without a name (an appliance's 'bake-buns.oven' state) are left out.

/**
 * @param {object} graph  { tasks, edges }
 * @param {Array} dishes  session dishes with their parsed `recipe`
 * @returns {{ [taskId]: { ins: [{ kind: 'ingredient'|'product', id, name }], outs: [{ kind: 'product', id, name }], gathered: [{ kind: 'ingredient', id, name }] } }}
 */
export function taskMaterials(graph, dishes) {
  const names = {} // dishId → { ingredients: {id: name}, products: {id: name} }
  for (const d of dishes) {
    const ingredients = {}
    const products = {}
    for (const i of (d.recipe && d.recipe.ingredients) || []) ingredients[i.id] = i.name || i.id
    const walk = (tasks) => {
      for (const t of tasks || []) {
        for (const o of t.outputs || []) if (o.name) products[o.id] = o.name
        walk(t.steps)
      }
    }
    walk(d.recipe && d.recipe.tasks)
    names[d.id] = { ingredients, products }
  }
  const out = {}
  for (const [id, t] of Object.entries(graph.tasks)) {
    const n = names[t.dishId] || { ingredients: {}, products: {} }
    const ins = []
    for (const i of t.inputs || []) {
      if (n.ingredients[i.ref]) ins.push({ kind: 'ingredient', id: i.ref, name: n.ingredients[i.ref] })
      else if (n.products[i.ref]) ins.push({ kind: 'product', id: i.ref, name: n.products[i.ref] })
    }
    const outs = (t.outputs || []).filter((o) => n.products[o.id]).map((o) => ({ kind: 'product', id: o.id, name: n.products[o.id] }))
    out[id] = { ins: dedupe(ins), outs: dedupe(outs), gathered: [] }
  }
  // gathering trips fetch the ingredients of the steps they feed
  for (const e of graph.edges || []) {
    const from = graph.tasks[e.from]
    if (!from || !from.gather || e.kind !== 'fs' || !out[e.to]) continue
    out[e.from].gathered = dedupe([...out[e.from].gathered, ...out[e.to].ins.filter((x) => x.kind === 'ingredient')])
  }
  return out
}

function dedupe(list) {
  const seen = new Set()
  return list.filter((x) => (seen.has(x.name) ? false : seen.add(x.name)))
}
