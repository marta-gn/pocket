import { bySortOrder } from './order'
import type { Budget, Category, Group, MonthlyTotal } from './types'

export type BudgetLevel = 'ok' | 'warning' | 'over'

const WARNING_RATIO = 0.8

/** The budget in force for a 'YYYY-MM' month: latest effective_from <= that month. */
export function budgetForMonth(budgets: Budget[], categoryId: string, month: string): Budget | null {
  const monthStart = `${month}-01`
  let best: Budget | null = null
  for (const b of budgets) {
    if (b.category_id !== categoryId || b.effective_from > monthStart) continue
    if (!best || b.effective_from > best.effective_from) best = b
  }
  return best
}

/** over: spent above the limit; warning: at or above 80 %. */
export function budgetStatus(limitCents: number, spentCents: number): { ratio: number; level: BudgetLevel; remaining: number } {
  const remaining = limitCents - spentCents
  if (limitCents <= 0) {
    return { ratio: spentCents > 0 ? Infinity : 0, level: spentCents > 0 ? 'over' : 'ok', remaining }
  }
  const ratio = spentCents / limitCents
  const level: BudgetLevel = spentCents > limitCents ? 'over' : ratio >= WARNING_RATIO ? 'warning' : 'ok'
  return { ratio, level, remaining }
}

export interface BudgetLine { category: Category; limit: number | null; spent: number; status: ReturnType<typeof budgetStatus> | null }

/** One line per active expense category (group order, then category order). */
export function budgetLines(month: string, categories: Category[], groups: Group[], budgets: Budget[], totals: MonthlyTotal[]): BudgetLine[] {
  const spentByCategory = new Map<string, number>()
  for (const t of totals) {
    if (t.type !== 'expense' || !t.month.startsWith(month)) continue
    spentByCategory.set(t.category_id, (spentByCategory.get(t.category_id) ?? 0) + t.total_cents)
  }
  return [...groups].filter((g) => g.kind === 'expense').sort(bySortOrder).flatMap((g) =>
    categories
      .filter((c) => c.group_id === g.id && !c.archived)
      .sort(bySortOrder)
      .map((category) => {
        const spent = spentByCategory.get(category.id) ?? 0
        const limit = budgetForMonth(budgets, category.id, month)?.amount_cents ?? null
        return { category, limit, spent, status: limit == null ? null : budgetStatus(limit, spent) }
      }),
  )
}
