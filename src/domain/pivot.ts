import { bySortOrder } from './order'
import type { Category, Group, MonthlyTotal } from './types'

export interface PivotRow { category: Category; months: number[]; total: number }
export interface PivotSection { group: Group; rows: PivotRow[]; subtotal: number[]; subtotalTotal: number }
export interface Pivot {
  sections: PivotSection[]
  incomeByMonth: number[]
  expenseByMonth: number[]
  savingsByMonth: number[]
  incomeTotal: number
  expenseTotal: number
  savingsTotal: number
}

const zeros = () => Array<number>(12).fill(0)
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const addInto = (target: number[], src: number[]) => src.forEach((v, i) => { target[i] += v })

/**
 * Category × month table for one year (the Excel view).
 * - totals outside `year` are ignored;
 * - a category only counts totals whose type matches its group's kind;
 * - archived categories appear only if they have data that year; empty groups are kept.
 */
export function buildPivot(year: number, groups: Group[], categories: Category[], totals: MonthlyTotal[]): Pivot {
  const kindByGroup = new Map(groups.map((g) => [g.id, g.kind]))
  const groupByCategory = new Map(categories.map((c) => [c.id, c.group_id]))
  const prefix = `${year}-`

  const monthsByCategory = new Map<string, number[]>()
  for (const t of totals) {
    if (!t.month.startsWith(prefix)) continue
    const groupId = groupByCategory.get(t.category_id)
    if (!groupId || kindByGroup.get(groupId) !== t.type) continue
    const months = monthsByCategory.get(t.category_id) ?? zeros()
    months[Number(t.month.slice(5, 7)) - 1] += t.total_cents
    monthsByCategory.set(t.category_id, months)
  }

  const incomeByMonth = zeros()
  const expenseByMonth = zeros()

  const sections = [...groups].sort(bySortOrder).map((group): PivotSection => {
    const rows = categories
      .filter((c) => c.group_id === group.id && (!c.archived || monthsByCategory.has(c.id)))
      .sort(bySortOrder)
      .map((category) => {
        const months = monthsByCategory.get(category.id) ?? zeros()
        return { category, months, total: sum(months) }
      })
    const subtotal = zeros()
    rows.forEach((r) => addInto(subtotal, r.months))
    addInto(group.kind === 'income' ? incomeByMonth : expenseByMonth, subtotal)
    return { group, rows, subtotal, subtotalTotal: sum(subtotal) }
  })

  const savingsByMonth = incomeByMonth.map((inc, i) => inc - expenseByMonth[i])
  const incomeTotal = sum(incomeByMonth)
  const expenseTotal = sum(expenseByMonth)
  return {
    sections, incomeByMonth, expenseByMonth, savingsByMonth,
    incomeTotal, expenseTotal, savingsTotal: incomeTotal - expenseTotal,
  }
}
