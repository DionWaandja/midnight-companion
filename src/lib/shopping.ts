export interface ShoppingLine {
  id: string
  label: string
  qty: number
  unit: string
  note: string
}

export interface ShoppingPlan {
  totalDrinks: number
  alcoholic: number
  nonAlcoholic: number
  lines: ShoppingLine[]
}

/**
 * Real arithmetic from the guest count.
 * total = guests x drinks per guest; non-alcoholic share is a percentage of that;
 * the alcoholic part is split 42% beer, 30% wine, 28% sparkling (bottles rounded up);
 * ice is 0.4 kg per guest.
 */
export function computeShopping(guests: number, drinksPerGuest: number, nonAlcPercent: number): ShoppingPlan {
  const g = Math.max(0, Math.floor(Number.isFinite(guests) ? guests : 0))
  const per = Math.max(0, Number.isFinite(drinksPerGuest) ? drinksPerGuest : 0)
  const share = Math.min(100, Math.max(0, Number.isFinite(nonAlcPercent) ? nonAlcPercent : 0))

  const totalDrinks = Math.round(g * per)
  const nonAlcoholic = Math.round((totalDrinks * share) / 100)
  const alcoholic = totalDrinks - nonAlcoholic

  const beer = Math.round(alcoholic * 0.42)
  const wineBottles = alcoholic > 0 ? Math.ceil((alcoholic * 0.3) / 5) : 0
  const sparklingBottles = alcoholic > 0 ? Math.ceil((alcoholic * 0.28) / 6) : 0
  const softDrinks = Math.round(nonAlcoholic * 0.6)
  const water = nonAlcoholic - softDrinks
  const iceKg = Math.ceil(g * 0.4)

  const lines: ShoppingLine[] = []
  if (beer > 0) {
    lines.push({
      id: 'beer',
      label: 'Beer',
      qty: beer,
      unit: beer === 1 ? 'bottle' : 'bottles',
      note: `${Math.ceil(beer / 6)} six-pack${Math.ceil(beer / 6) === 1 ? '' : 's'} · about 42% of alcoholic drinks`,
    })
  }
  if (wineBottles > 0) {
    lines.push({
      id: 'wine',
      label: 'Wine',
      qty: wineBottles,
      unit: wineBottles === 1 ? 'bottle' : 'bottles',
      note: '5 glasses per bottle · about 30% of alcoholic drinks',
    })
  }
  if (sparklingBottles > 0) {
    lines.push({
      id: 'sparkling',
      label: 'Sparkling wine or cava',
      qty: sparklingBottles,
      unit: sparklingBottles === 1 ? 'bottle' : 'bottles',
      note: '6 flutes per bottle · about 28% of alcoholic drinks',
    })
  }
  if (softDrinks > 0) {
    lines.push({
      id: 'soft',
      label: 'Soft drinks',
      qty: softDrinks,
      unit: 'glasses',
      note: `${Math.ceil(softDrinks / 4)} × 2 L bottles · 60% of non-alcoholic drinks`,
    })
  }
  if (water > 0) {
    lines.push({
      id: 'water',
      label: 'Water',
      qty: water,
      unit: 'glasses',
      note: `${Math.ceil(water / 4)} × 2 L bottles · 40% of non-alcoholic drinks`,
    })
  }
  if (iceKg > 0) {
    lines.push({
      id: 'ice',
      label: 'Ice',
      qty: iceKg,
      unit: 'kg',
      note: '0.4 kg per guest',
    })
  }
  return { totalDrinks, alcoholic, nonAlcoholic, lines }
}
