import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PivotTable } from './PivotTable'
import { buildPivot } from '../../domain/pivot'
import { fxCategories, fxGroups, fxTotals } from '../../test/fixtures'

const pivot = buildPivot(2026, fxGroups, fxCategories, fxTotals)
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ').trim()
const MONTH_COL = { Enero: 1, Febrero: 2, Marzo: 3 } as const // column 0 = Categoría

function setup(today = '2026-02-15') {
  const onCellClick = vi.fn()
  render(<PivotTable pivot={pivot} year={2026} today={today} onCellClick={onCellClick} />)
  return onCellClick
}
const rowByHeader = (name: string) => screen.getByRole('rowheader', { name }).closest('tr')!
const cells = (tr: HTMLElement) => within(tr).getAllByRole('cell')
// cells(): month cells start at index 0 (the rowheader is a <th>)
const cell = (name: string, month: keyof typeof MONTH_COL) => cells(rowByHeader(name))[MONTH_COL[month] - 1]

describe('PivotTable', () => {
  it('cabecera con meses, Total y Media', () => {
    setup()
    const headers = screen.getAllByRole('columnheader')
    expect(headers[0]).toHaveTextContent('Categoría')
    expect(headers[1]).toHaveTextContent('Ene')
    expect(headers[1]).toHaveAccessibleName('Enero')
    expect(headers.slice(-2).map((h) => h.textContent)).toEqual(['Total', 'Media'])
  })

  it('filas de grupo, categorías y "Total {grupo}"', () => {
    setup()
    expect(screen.getByRole('rowheader', { name: 'Total Gastos vitales' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Alquiler' })).toBeInTheDocument()
  })

  it('importes en euros enteros (exactos en el tooltip) y celdas vacías en blanco', () => {
    setup()
    expect(n(cell('Alquiler', 'Febrero').textContent)).toBe('800 €')
    expect(n(cell('Luz', 'Febrero').getAttribute('title'))).toBe('75,00 €')
    expect(n(cell('Alquiler', 'Marzo').textContent)).toBe('')
  })

  it('total y media (meses transcurridos)', () => {
    setup('2026-02-15')
    const c = cells(rowByHeader('Alquiler'))
    expect(n(c[12].textContent)).toBe('1.600 €')
    expect(n(c[13].textContent)).toBe('800 €') // 1600 / 2 meses
  })

  it('pie: ingresos, gastos, ahorro y % ahorro', () => {
    setup()
    expect(n(cells(rowByHeader('Total ingresos'))[0].textContent)).toBe('2.000 €')
    expect(n(cells(rowByHeader('Total gastos'))[0].textContent)).toBe('860 €')
    expect(n(cells(rowByHeader('Ahorro'))[0].textContent)).toBe('1.140 €')
    expect(n(cells(rowByHeader('% ahorro'))[0].textContent)).toBe('57 %')
  })

  it('ahorro negativo en rojo', () => {
    const neg = buildPivot(2026, fxGroups, fxCategories, [
      { month: '2026-01-01', category_id: 'luz', type: 'expense', total_cents: 5000, tx_count: 1 },
    ])
    render(<PivotTable pivot={neg} year={2026} today="2026-02-15" onCellClick={() => {}} />)
    const c = cells(rowByHeader('Ahorro'))[0]
    expect(n(c.textContent)).toBe('-50 €')
    expect(c.querySelector('.text-red-600')).not.toBeNull()
  })

  it('resalta la columna del mes actual', () => {
    setup('2026-02-15')
    expect(screen.getByRole('columnheader', { name: 'Febrero' })).toHaveAttribute('aria-current', 'date')
    expect(screen.getByRole('columnheader', { name: 'Marzo' })).toHaveClass('text-slate-300') // aún no ha llegado
  })

  it('clic en celda de categoría -> categoría + mes', async () => {
    const onCellClick = setup()
    await userEvent.click(cell('Alquiler', 'Enero'))
    expect(onCellClick).toHaveBeenCalledWith({ categoryId: 'alquiler', from: '2026-01-01', to: '2026-01-31' })
  })

  it('clic en subtotal -> grupo + mes; clic en Total -> año entero', async () => {
    const onCellClick = setup()
    await userEvent.click(cell('Total Gastos vitales', 'Febrero'))
    expect(onCellClick).toHaveBeenLastCalledWith({ groupId: 'gv', from: '2026-02-01', to: '2026-02-28' })
    await userEvent.click(cells(rowByHeader('Alquiler'))[12])
    expect(onCellClick).toHaveBeenLastCalledWith({ categoryId: 'alquiler', from: '2026-01-01', to: '2026-12-31' })
  })
})
