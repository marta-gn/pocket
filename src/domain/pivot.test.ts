import { describe, expect, it } from 'vitest'
import { buildPivot } from './pivot'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'

const pivot = buildPivot(2026, fxGroups, fxCategories, fxTotals)
const section = (id: string) => pivot.sections.find((s) => s.group.id === id)!
const row = (sid: string, cid: string) => section(sid).rows.find((r) => r.category.id === cid)

describe('buildPivot', () => {
  it('ordena grupos y categorías por sort_order', () => {
    expect(pivot.sections.map((s) => s.group.name)).toEqual(['Ingresos', 'Gastos vitales', 'Ocio'])
    expect(section('gv').rows.map((r) => r.category.name)).toEqual(['Alquiler', 'Luz', 'Gimnasio'])
  })

  it('importes por mes y total de una categoría (ignora otros años)', () => {
    const alquiler = row('gv', 'alquiler')!
    expect(alquiler.months).toHaveLength(12)
    expect(alquiler.months[0]).toBe(80000)
    expect(alquiler.months[2]).toBe(0)
    expect(alquiler.total).toBe(160000)
  })

  it('subtotales por grupo', () => {
    expect(section('gv').subtotal[1]).toBe(80000 + 7500 + 3000)
    expect(section('gv').subtotalTotal).toBe(80000 * 2 + 6000 + 7500 + 3000)
  })

  it('ingresos, gastos y ahorro por mes y totales', () => {
    expect(pivot.incomeByMonth[0]).toBe(200000)
    expect(pivot.expenseByMonth[0]).toBe(86000)
    expect(pivot.savingsByMonth[0]).toBe(200000 - 86000)
    expect(pivot.incomeTotal).toBe(410000)
    expect(pivot.expenseTotal).toBe(176500)
    expect(pivot.savingsTotal).toBe(410000 - 176500)
  })

  it('archivadas: solo aparecen si tienen datos ese año', () => {
    expect(row('gv', 'viejo')).toBeUndefined()
    expect(row('gv', 'gimnasio')?.total).toBe(3000)
  })

  it('grupos sin filas se muestran vacíos', () => {
    expect(section('go').rows).toEqual([])
    expect(section('go').subtotal).toEqual(Array(12).fill(0))
  })

  it('usa la fila cuyo tipo coincide con el del grupo', () => {
    const p = buildPivot(2026, fxGroups, fxCategories, [
      { month: '2026-03-01', category_id: 'luz', type: 'expense', total_cents: 5000, tx_count: 1 },
      { month: '2026-03-01', category_id: 'luz', type: 'income', total_cents: 999, tx_count: 1 }, // reembolso mal tipado
    ])
    expect(p.sections.find((s) => s.group.id === 'gv')!.rows.find((r) => r.category.id === 'luz')!.months[2]).toBe(5000)
    expect(p.incomeByMonth[2]).toBe(0)
  })
})
