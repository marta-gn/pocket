import { MONTHS_ES } from './dates'
import type { Pivot } from './pivot'
import type { Category, MonthlyTotal } from './types'

export interface MonthPoint { month0: number; label: string; ingresos: number; gastos: number; ahorro: number; ahorroAcumulado: number }

export function monthlySeries(pivot: Pivot): MonthPoint[] {
  let acc = 0
  return pivot.incomeByMonth.map((ingresos, month0) => {
    const gastos = pivot.expenseByMonth[month0]
    const ahorro = ingresos - gastos
    acc += ahorro
    return { month0, label: MONTHS_ES[month0].slice(0, 3), ingresos, gastos, ahorro, ahorroAcumulado: acc }
  })
}

export interface Slice { categoryId: string | null; name: string; emoji: string | null; cents: number }

const inMonth = (month: string) => (t: MonthlyTotal) => t.month.startsWith(month)

/** Expense slices for a 'YYYY-MM' month, desc; anything beyond topN is merged into "Otros". */
export function expensesByCategory(month: string, categories: Category[], totals: MonthlyTotal[], topN = 8): Slice[] {
  const catById = new Map(categories.map((c) => [c.id, c]))
  const byCategory = new Map<string, number>()
  for (const t of totals.filter(inMonth(month))) {
    if (t.type !== 'expense') continue
    byCategory.set(t.category_id, (byCategory.get(t.category_id) ?? 0) + t.total_cents)
  }
  const slices: Slice[] = [...byCategory]
    .filter(([, cents]) => cents > 0)
    .map(([id, cents]) => {
      const c = catById.get(id)
      return { categoryId: id, name: c?.name ?? '—', emoji: c?.emoji ?? null, cents }
    })
    .sort((a, b) => b.cents - a.cents)
  if (slices.length <= topN) return slices
  const rest = slices.slice(topN).reduce((s, x) => s + x.cents, 0)
  return [...slices.slice(0, topN), { categoryId: null, name: 'Otros', emoji: null, cents: rest }]
}

export function monthKpis(month: string, totals: MonthlyTotal[]) {
  let ingresos = 0
  let gastos = 0
  for (const t of totals.filter(inMonth(month))) {
    if (t.type === 'income') ingresos += t.total_cents
    else gastos += t.total_cents
  }
  const ahorro = ingresos - gastos
  return { ingresos, gastos, ahorro, tasaAhorro: ingresos > 0 ? ahorro / ingresos : null }
}
