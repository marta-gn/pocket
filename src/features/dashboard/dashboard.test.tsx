import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { KpiCards } from './KpiCards'
import { BudgetWarnings } from './BudgetWarnings'
import { ExpensesDonut, ExpensesLegend } from './ExpensesDonut'
import { MonthPicker } from '../../components/MonthPicker'
import { fxTotals } from '../../test/fixtures'
import type { BudgetLine } from '../../domain/budget'
import { budgetStatus } from '../../domain/budget'

const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

describe('KpiCards', () => {
  it('valores del mes y diferencia con el anterior', () => {
    render(<KpiCards month="2026-02" totals={fxTotals} />)
    const card = (name: string) => n(screen.getByRole('group', { name }).textContent)
    expect(card('Ingresos')).toContain('2.100,00 €')
    expect(card('Ingresos')).toContain('+100,00 € vs mes anterior')
    expect(card('Gastos')).toContain('905,00 €')
    expect(card('Gastos')).toContain('+45,00 € vs mes anterior')
    expect(card('Ahorro')).toContain('1.195,00 €')
    expect(card('Tasa de ahorro')).toContain('57 %')
  })

  it('sin mes anterior no muestra diferencia', () => {
    render(<KpiCards month="2026-01" totals={fxTotals} />)
    expect(n(screen.getByRole('group', { name: 'Ingresos' }).textContent)).not.toContain('vs mes anterior')
  })

  it('tasa sin ingresos: guion', () => {
    render(<KpiCards month="2026-05" totals={fxTotals} />)
    expect(n(screen.getByRole('group', { name: 'Tasa de ahorro' }).textContent)).toContain('—')
  })
})

describe('BudgetWarnings', () => {
  const line = (id: string, name: string, icon: string | null, limit: number, spent: number): BudgetLine => ({
    category: { id, group_id: 'g', name, icon, archived: false, sort_order: 0 }, limit, spent, status: budgetStatus(limit, spent),
  })

  it('lista solo avisos y excesos con enlace a presupuestos', () => {
    render(<MemoryRouter><BudgetWarnings lines={[
      line('a', 'Supermercado', 'shopping_cart', 40000, 41200),
      line('b', 'Luz', 'lightbulb', 10000, 8500),
      line('c', 'Ropa', 'checkroom', 10000, 1000),
      { ...line('d', 'Sin', null, 0, 0), limit: null, status: null },
    ]} /></MemoryRouter>)
    const items = screen.getAllByRole('listitem').map((li) => n(li.textContent))
    expect(items).toEqual([
      expect.stringContaining('Supermercado: 412,00 € de 400,00 € (103 %)'),
      expect.stringContaining('Luz: 85,00 € de 100,00 € (85 %)'),
    ])
    expect(screen.getByRole('link', { name: 'Ver presupuestos' })).toHaveAttribute('href', '/presupuestos')
  })

  it('no renderiza nada si no hay avisos', () => {
    const { container } = render(<MemoryRouter><BudgetWarnings lines={[line('c', 'Ropa', null, 10000, 1000)]} /></MemoryRouter>)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('ExpensesLegend', () => {
  it('lista categorías con importe y porcentaje; clic filtra (excepto Otros)', async () => {
    const onSelect = vi.fn()
    render(<ExpensesLegend onSelect={onSelect} slices={[
      { categoryId: 'alq', name: 'Alquiler', icon: 'home', cents: 80000, color: '#257de0' },
      { categoryId: null, name: 'Otros', icon: null, cents: 20000, color: '#9ca3af' },
    ]} />)
    const rows = screen.getAllByRole('listitem').map((li) => n(li.textContent))
    expect(rows[0]).toContain('Alquiler')
    expect(rows[0]).toContain('800,00 €')
    expect(rows[0]).toContain('80 %')
    await userEvent.click(screen.getByRole('button', { name: /Alquiler/ }))
    expect(onSelect).toHaveBeenCalledWith('alq')
    expect(within(screen.getAllByRole('listitem')[1]).queryByRole('button')).toBeNull()
  })
})

describe('ExpensesDonut', () => {
  it('el centro muestra el total y, al pasar por una categoría, esa categoría', async () => {
    render(<ExpensesDonut onSelect={vi.fn()} slices={[
      { categoryId: 'alq', name: 'Alquiler', icon: 'home', cents: 80000 },
      { categoryId: 'biz', name: 'Bizums', icon: null, cents: 20000 },
    ]} />)
    const center = screen.getByTestId('donut-center')
    expect(n(center.textContent)).toBe('Total1.000,00 €')
    await userEvent.hover(screen.getByRole('button', { name: /Bizums/ }))
    expect(n(center.textContent)).toBe('Bizums200,00 € · 20 %')
    await userEvent.unhover(screen.getByRole('button', { name: /Bizums/ }))
    expect(n(center.textContent)).toBe('Total1.000,00 €')
  })
})

describe('MonthPicker', () => {
  it('navega entre meses cruzando año', async () => {
    const onChange = vi.fn()
    render(<MonthPicker month="2026-01" onChange={onChange} />)
    expect(screen.getByText('Enero 2026')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(onChange).toHaveBeenCalledWith('2025-12')
    await userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(onChange).toHaveBeenCalledWith('2026-02')
  })

  it('al pulsar el mes abre el calendario de meses y salta a otro año', async () => {
    const onChange = vi.fn()
    render(<MonthPicker month="2026-02" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Febrero 2026, elegir mes' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Elegir mes' }))
    expect(dialog.getAllByRole('gridcell')).toHaveLength(12)
    expect(dialog.getByRole('gridcell', { name: 'Febrero 2026' })).toHaveAttribute('aria-selected', 'true')
    expect(dialog.getByRole('gridcell', { name: 'Febrero 2026' })).toHaveFocus()
    await userEvent.click(dialog.getByRole('button', { name: 'Ver año anterior' }))
    await userEvent.click(dialog.getByRole('gridcell', { name: 'Octubre 2025' }))
    expect(onChange).toHaveBeenLastCalledWith('2025-10')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('con min/max desactiva los meses fuera de rango y el teclado no sale de él', async () => {
    const onChange = vi.fn()
    render(<MonthPicker month="2026-02" min="2026-01" max="2026-03" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /elegir mes/ }))
    const dialog = within(screen.getByRole('dialog', { name: 'Elegir mes' }))
    expect(dialog.getByRole('gridcell', { name: 'Abril 2026' })).toBeDisabled()
    expect(dialog.getByRole('button', { name: 'Ver año siguiente' })).toBeDisabled()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-03')
  })

  it('teclado y Escape', async () => {
    const onChange = vi.fn()
    render(<MonthPicker month="2026-02" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /elegir mes/ }))
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-05')
    await userEvent.click(screen.getByRole('button', { name: /elegir mes/ }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /elegir mes/ })).toHaveFocus()
  })
})
