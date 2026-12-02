import { describe, expect, it } from 'vitest'
import { budgetForMonth, budgetLines, budgetStatus } from './budget'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'
import type { Budget } from './types'

const budgets: Budget[] = [
  { id: 'b1', category_id: 'luz', amount_cents: 10000, effective_from: '2026-01-01' },
  { id: 'b2', category_id: 'luz', amount_cents: 15000, effective_from: '2026-06-01' },
  { id: 'b3', category_id: 'alquiler', amount_cents: 80000, effective_from: '2026-01-01' },
]

describe('budgetForMonth', () => {
  it('usa el último effective_from <= mes', () => {
    expect(budgetForMonth(budgets, 'luz', '2026-03')?.amount_cents).toBe(10000)
    expect(budgetForMonth(budgets, 'luz', '2026-06')?.amount_cents).toBe(15000)
    expect(budgetForMonth(budgets, 'luz', '2026-07')?.amount_cents).toBe(15000)
    expect(budgetForMonth(budgets, 'luz', '2025-12')).toBeNull()
    expect(budgetForMonth(budgets, 'nomina', '2026-03')).toBeNull()
  })
})

describe('budgetStatus', () => {
  it.each([
    [10000, 7999, 'ok'],
    [10000, 8000, 'warning'],
    [10000, 10000, 'warning'],
    [10000, 10001, 'over'],
    [0, 1, 'over'],
    [0, 0, 'ok'],
  ] as const)('límite %i, gastado %i -> %s', (limit, spent, level) => {
    expect(budgetStatus(limit, spent).level).toBe(level)
  })
  it('ratio y restante', () => {
    expect(budgetStatus(10000, 2500)).toEqual({ ratio: 0.25, level: 'ok', remaining: 7500 })
    expect(budgetStatus(10000, 12000).remaining).toBe(-2000)
  })
})

describe('budgetLines', () => {
  it('solo categorías de gasto no archivadas, en orden, con gasto y estado', () => {
    const lines = budgetLines('2026-02', fxCategories, fxGroups, budgets, fxTotals)
    expect(lines.map((l) => l.category.id)).toEqual(['alquiler', 'luz'])
    expect(lines[0]).toMatchObject({ limit: 80000, spent: 80000, status: { level: 'warning' } })
    expect(lines[1]).toMatchObject({ limit: 10000, spent: 7500, status: { level: 'ok', remaining: 2500 } })
  })
  it('sin presupuesto: limit y status null', () => {
    const lines = budgetLines('2026-02', fxCategories, fxGroups, [], fxTotals)
    expect(lines[0]).toMatchObject({ limit: null, spent: 80000, status: null })
  })
})
