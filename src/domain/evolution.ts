import { MONTHS_ES } from './dates'
import type { MonthlyTotal } from './types'

/** One x-axis point: the month plus one value per year (key = year as string). null = not happened yet. */
export type EvolutionPoint = { month0: number; label: string } & Record<string, number | string | null>
export interface Evolution { years: number[]; points: EvolutionPoint[]; totals: Record<number, number> }

/** At most this many years are drawn (one categorical slot each); older years are dropped. */
export const MAX_YEARS = 8

/**
 * Month-by-month amounts of one category, one series per year with data.
 * - only totals of `type` count (the category's group kind);
 * - months after `today` are null so the current year's line stops there;
 * - keeps the `MAX_YEARS` most recent years.
 */
export function buildEvolution(totals: MonthlyTotal[], type: MonthlyTotal['type'], today: string): Evolution {
  const byYear = new Map<number, number[]>()
  for (const t of totals) {
    if (t.type !== type) continue
    const year = Number(t.month.slice(0, 4))
    const months = byYear.get(year) ?? Array<number>(12).fill(0)
    months[Number(t.month.slice(5, 7)) - 1] += t.total_cents
    byYear.set(year, months)
  }
  const years = [...byYear.keys()].sort((a, b) => a - b).slice(-MAX_YEARS)
  const currentMonth = today.slice(0, 7)

  const points = MONTHS_ES.map((name, month0) => {
    const point: EvolutionPoint = { month0, label: name.slice(0, 3) }
    for (const y of years) {
      const future = `${y}-${String(month0 + 1).padStart(2, '0')}` > currentMonth
      point[String(y)] = future ? null : byYear.get(y)![month0]
    }
    return point
  })
  const yearTotals = Object.fromEntries(years.map((y) => [y, byYear.get(y)!.reduce((a, b) => a + b, 0)]))
  return { years, points, totals: yearTotals }
}
