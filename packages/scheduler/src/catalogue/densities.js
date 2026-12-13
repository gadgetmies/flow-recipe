// Densities of common ingredients (g per ml), for weighing an amount a recipe gives as a volume (spec §3.10). Matched
// against the ingredient's name and id, first match wins, so the specific names come before the general ones ("cream of
// tartar" before "cream"). A recipe may state the density of an ingredient itself with
// `<property name="density"><numeric-value number="1.03" unit="g/ml"/></property>`; that wins. An ingredient with no
// known density keeps its volume and is measured with a volume measure.
//
// Values are typical household figures (spooned, not packed, for powders); they decide grams to the nearest gram or so,
// which is as good as a kitchen scale reads.

export const DENSITIES = [
  [/cream of tartar/, 0.6],
  [/baking powder/, 0.8],
  [/bicarb|baking soda|sodium bicarbonate/, 0.92],
  [/cocoa/, 0.42],
  [/instant coffee|coffee granules/, 0.35],
  [/vanilla extract|vanilla essence/, 0.88],
  [/xanthan/, 0.6],
  [/yeast/, 0.6],
  [/icing sugar|powdered sugar|confectioners/, 0.56],
  [/brown sugar/, 0.9],
  [/pearl sugar/, 0.6],
  [/sugar/, 0.85],
  [/flour|starch/, 0.53],
  [/salt/, 1.2],
  [/cinnamon|cardamom|coriander|nutmeg|ginger|cumin|paprika|pepper|spice/, 0.5],
  [/honey|syrup|treacle|molasses/, 1.4],
  [/chocolate spread|nut butter|peanut butter/, 1.1],
  [/oil/, 0.92],
  [/butter|margarine/, 0.91],
  [/vinegar/, 1.01],
  [/yoghurt|yogurt|quark|sour cream|crème fraîche|creme fraiche/, 1.04],
  [/mascarpone|cream cheese/, 1.0],
  [/cream/, 1.0],
  [/milk|buttermilk/, 1.03],
  [/juice/, 1.04],
  [/vermouth|liqueur|campari|aperol/, 1.03],
  [/bitters/, 0.95],
  [/rum|gin|vodka|whisky|whiskey|brandy|cognac|tequila/, 0.94],
  [/wine|glogg|glögg|mulled/, 1.0],
  [/coffee|espresso|tea|stock|broth|water/, 1.0],
]

/**
 * Grams per millilitre for an ingredient (RecipeModel ingredient), or null when not known.
 * @param {{ id?: string, name?: string, properties?: object }} ingredient
 */
export function densityOf(ingredient) {
  const own = ingredient?.properties?.density
  const n = Number(own?.number ?? own?.value)
  if (Number.isFinite(n) && n > 0) return n
  const text = `${ingredient?.name ?? ''} ${ingredient?.id ?? ''}`.toLowerCase().replace(/-/g, ' ')
  for (const [re, d] of DENSITIES) if (re.test(text)) return d
  return null
}
