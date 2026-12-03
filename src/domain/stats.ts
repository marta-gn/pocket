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

export interface Slice { categoryId: string | null; name: string; icon: string | null; cents: number }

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
      return { categoryId: id, name: c?.name ?? '—', icon: c?.icon ?? null, cents }
    })
    .sort((a, b) => b.cents - a.cents)
  if (slices.length <= topN) return slices
  const rest = slices.slice(topN).reduce((s, x) => s + x.cents, 0)
  return [...slices.slice(0, topN), { categoryId: null, name: 'Otros', icon: null, cents: rest }]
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

export interface DayExpense { date: string; amount_cents: number; category_id: string | null }
export interface TopDay { date: string; cents: number; /** That day's expenses by category, desc. */ categories: Slice[] }

/** The day with the highest total expense (earliest on ties) and its categories, or null when nothing was spent. */
export function topSpendingDay(expenses: DayExpense[], categories: Category[]): TopDay | null {
  const byDay = new Map<string, number>()
  for (const e of expenses) byDay.set(e.date, (byDay.get(e.date) ?? 0) + e.amount_cents)
  let best: { date: string; cents: number } | null = null
  for (const [date, cents] of [...byDay].sort(([a], [b]) => a.localeCompare(b))) {
    if (cents > 0 && (!best || cents > best.cents)) best = { date, cents }
  }
  if (!best) return null

  const catById = new Map(categories.map((c) => [c.id, c]))
  const byCategory = new Map<string | null, number>()
  for (const e of expenses) {
    if (e.date === best.date) byCategory.set(e.category_id, (byCategory.get(e.category_id) ?? 0) + e.amount_cents)
  }
  const slices: Slice[] = [...byCategory]
    .filter(([, cents]) => cents > 0)
    .map(([id, cents]) => {
      const c = id ? catById.get(id) : undefined
      return { categoryId: c ? id : null, name: c?.name ?? 'Sin categoría', icon: c?.icon ?? null, cents }
    })
    .sort((a, b) => b.cents - a.cents)
  return { ...best, categories: slices }
}
