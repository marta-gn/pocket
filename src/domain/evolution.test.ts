import { buildEvolution, MAX_YEARS } from './evolution'
import type { MonthlyTotal } from './types'

const t = (month: string, total_cents: number, type: MonthlyTotal['type'] = 'expense'): MonthlyTotal =>
  ({ month, category_id: 'alquiler', type, total_cents, tx_count: 1 })

describe('buildEvolution', () => {
  it('una serie por año, meses sin datos a 0 y meses futuros a null', () => {
    const evo = buildEvolution([t('2025-01-01', 75000), t('2026-01-01', 80000), t('2026-03-01', 80000)], 'expense', '2026-03-10')
    expect(evo.years).toEqual([2025, 2026])
    expect(evo.points[0]).toMatchObject({ label: 'Ene', 2025: 75000, 2026: 80000 })
    expect(evo.points[1]).toMatchObject({ 2025: 0, 2026: 0 })
    expect(evo.points[2]).toMatchObject({ 2026: 80000 })
    expect(evo.points[3]).toMatchObject({ 2025: 0, 2026: null })
    expect(evo.totals).toEqual({ 2025: 75000, 2026: 160000 })
  })

  it('ignora totales de otro tipo', () => {
    const evo = buildEvolution([t('2026-01-01', 5000, 'income')], 'expense', '2026-03-10')
    expect(evo.years).toEqual([])
  })

  it(`se queda con los ${MAX_YEARS} años más recientes`, () => {
    const totals = Array.from({ length: 10 }, (_, i) => t(`${2015 + i}-01-01`, 100))
    expect(buildEvolution(totals, 'expense', '2026-01-01').years).toEqual([2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024])
  })
})
