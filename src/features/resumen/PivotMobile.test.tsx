import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PivotMobile } from './PivotMobile'
import { buildPivot } from '../../domain/pivot'
import { fxCategories, fxGroups, fxTotals } from '../../test/fixtures'

const pivot = buildPivot(2026, fxGroups, fxCategories, fxTotals)
const n = (s: string | null) => (s ?? '').replace(/\s/g, ' ').trim()

function setup(today = '2026-02-15') {
  const onCellClick = vi.fn()
  render(<PivotMobile pivot={pivot} year={2026} today={today} onCellClick={onCellClick} />)
  return onCellClick
}
const stat = (label: string) => n(screen.getByRole('group', { name: label }).textContent)

describe('PivotMobile', () => {
  it('empieza en el mes actual con sus totales', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Febrero' })).toHaveAttribute('aria-pressed', 'true')
    expect(stat('Gastos')).toContain('905,00 €')
  })

  it('en un año pasado empieza en el año completo, con media mensual', () => {
    setup('2027-03-01')
    expect(screen.getByRole('button', { name: 'Año completo' })).toHaveAttribute('aria-pressed', 'true')
    const alquiler = screen.getByRole('button', { name: /Alquiler/ })
    expect(n(alquiler.textContent)).toContain('1.600,00 €')
    expect(n(alquiler.textContent)).toContain('/mes')
  })

  it('al cambiar de mes oculta las categorías sin importe', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Enero' }))
    expect(stat('Ingresos')).toContain('2.000,00 €')
    expect(stat('% ahorro')).toContain('57 %')
    await userEvent.click(screen.getByRole('button', { name: 'Marzo' }))
    expect(screen.queryByRole('button', { name: /Alquiler/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Sin movimientos en marzo 2026/)).toBeInTheDocument()
  })

  it('tocar una categoría o un grupo abre Movimientos del periodo', async () => {
    const onCellClick = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Enero' }))
    await userEvent.click(screen.getByRole('button', { name: /Alquiler/ }))
    expect(onCellClick).toHaveBeenLastCalledWith({ categoryId: 'alquiler', from: '2026-01-01', to: '2026-01-31' })
    const group = within(screen.getByRole('region', { name: 'Gastos vitales' }))
    await userEvent.click(group.getAllByRole('button')[0])
    expect(onCellClick).toHaveBeenLastCalledWith({ groupId: 'gv', from: '2026-01-01', to: '2026-01-31' })
    await userEvent.click(screen.getByRole('button', { name: 'Año completo' }))
    await userEvent.click(screen.getByRole('button', { name: /Alquiler/ }))
    expect(onCellClick).toHaveBeenLastCalledWith({ categoryId: 'alquiler', from: '2026-01-01', to: '2026-12-31' })
  })
})
