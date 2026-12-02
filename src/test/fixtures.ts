import type { Category, Group, MonthlyTotal } from '../domain/types'

/** Shared test fixtures for pivot/stats/budget. */
export const fxGroups: Group[] = [
  { id: 'gv', name: 'Gastos vitales', kind: 'expense', sort_order: 1 },
  { id: 'gi', name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: 'go', name: 'Ocio', kind: 'expense', sort_order: 2 },
]

export const fxCategories: Category[] = [
  { id: 'nomina', group_id: 'gi', name: 'Nómina', icon: 'work', archived: false, sort_order: 0 },
  { id: 'luz', group_id: 'gv', name: 'Luz', icon: 'lightbulb', archived: false, sort_order: 1 },
  { id: 'alquiler', group_id: 'gv', name: 'Alquiler', icon: 'home', archived: false, sort_order: 0 },
  { id: 'viejo', group_id: 'gv', name: 'Viejo', icon: null, archived: true, sort_order: 2 },
  { id: 'gimnasio', group_id: 'gv', name: 'Gimnasio', icon: null, archived: true, sort_order: 3 },
]

const t = (month: string, category_id: string, type: 'income' | 'expense', total_cents: number): MonthlyTotal =>
  ({ month, category_id, type, total_cents, tx_count: 1 })

export const fxTotals: MonthlyTotal[] = [
  t('2026-01-01', 'nomina', 'income', 200000),
  t('2026-02-01', 'nomina', 'income', 210000),
  t('2026-01-01', 'alquiler', 'expense', 80000),
  t('2026-02-01', 'alquiler', 'expense', 80000),
  t('2026-01-01', 'luz', 'expense', 6000),
  t('2026-02-01', 'luz', 'expense', 7500),
  t('2026-02-01', 'gimnasio', 'expense', 3000), // archived but has data
  t('2025-01-01', 'alquiler', 'expense', 75000), // other year
]
