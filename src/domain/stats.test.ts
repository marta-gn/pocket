import { describe, expect, it } from 'vitest'
import { buildPivot } from './pivot'
import { expensesByCategory, monthKpis, monthlySeries } from './stats'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'
import type { Category, MonthlyTotal } from './types'

describe('monthlySeries', () => {
  it('12 puntos con etiqueta y ahorro acumulado', () => {
    const s = monthlySeries(buildPivot(2026, fxGroups, fxCategories, fxTotals))
    expect(s).toHaveLength(12)
    expect(s[0]).toEqual({ month0: 0, label: 'Ene', ingresos: 200000, gastos: 86000, ahorro: 114000, ahorroAcumulado: 114000 })
    expect(s[1].ahorro).toBe(210000 - 90500)
    expect(s[1].ahorroAcumulado).toBe(114000 + 119500)
    expect(s[11].ahorroAcumulado).toBe(233500)
    expect(s[11].label).toBe('Dic')
  })
})

describe('expensesByCategory', () => {
  const cats: Category[] = Array.from({ length: 10 }, (_, i) => ({
    id: `c${i}`, group_id: 'g', name: `Cat ${i}`, emoji: null, archived: false, sort_order: i,
  }))
  const totals: MonthlyTotal[] = cats.map((c, i) => ({ month: '2026-03-01', category_id: c.id, type: 'expense', total_cents: (i + 1) * 100, tx_count: 1 }))

  it('ordena desc y agrupa el resto en "Otros"', () => {
    const s = expensesByCategory('2026-03', cats, [
      ...totals,
      { month: '2026-03-01', category_id: 'c0', type: 'income', total_cents: 99999, tx_count: 1 },
      { month: '2026-04-01', category_id: 'c0', type: 'expense', total_cents: 99999, tx_count: 1 },
    ], 8)
    expect(s).toHaveLength(9)
    expect(s[0]).toEqual({ categoryId: 'c9', name: 'Cat 9', emoji: null, cents: 1000 })
    expect(s[8]).toEqual({ categoryId: null, name: 'Otros', emoji: null, cents: 100 + 200 })
  })

  it('sin "Otros" si caben todas', () => {
    expect(expensesByCategory('2026-03', cats, totals.slice(0, 3))).toHaveLength(3)
  })
})

describe('monthKpis', () => {
  it('calcula ingresos, gastos, ahorro y tasa', () => {
    expect(monthKpis('2026-01', fxTotals)).toEqual({ ingresos: 200000, gastos: 86000, ahorro: 114000, tasaAhorro: 0.57 })
  })
  it('tasa null sin ingresos', () => {
    expect(monthKpis('2026-05', fxTotals)).toEqual({ ingresos: 0, gastos: 0, ahorro: 0, tasaAhorro: null })
  })
})
