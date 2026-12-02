import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'
import type { Budget } from '../domain/types'

const m = vi.hoisted(() => ({ budgets: [] as Budget[], set: vi.fn(), del: vi.fn() }))
vi.mock('../api/budgets', () => ({
  useBudgets: () => ({ data: m.budgets }),
  useSetBudget: () => ({ mutateAsync: m.set }),
  useDeleteBudget: () => ({ mutateAsync: m.del }),
}))
vi.mock('../api/totals', () => ({
  useMonthlyTotals: (year: number) => ({ data: fxTotals.filter((t) => t.month.startsWith(String(year))) }),
}))
vi.mock('../api/categories', () => ({ useGroups: () => ({ data: fxGroups }), useCategories: () => ({ data: fxCategories }) }))
vi.mock('../domain/dates', async (orig) => ({ ...(await orig<object>()), todayMadrid: () => '2026-02-15' }))

const { default: PresupuestosPage } = await import('./PresupuestosPage')

beforeEach(() => {
  m.budgets = [
    { id: 'b-luz-ene', category_id: 'luz', amount_cents: 10000, effective_from: '2026-01-01' },
    { id: 'b-alq-feb', category_id: 'alquiler', amount_cents: 80000, effective_from: '2026-02-01' },
  ]
  m.set.mockReset().mockResolvedValue(undefined)
  m.del.mockReset().mockResolvedValue(undefined)
})

function renderAt(url = '/presupuestos') {
  const router = createMemoryRouter([{ path: '/presupuestos', element: <PresupuestosPage /> }], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
}
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')
const row = (name: string) => screen.getByRole('rowheader', { name }).closest('tr')!
const input = (name: string) => within(row(name)).getByLabelText(`Presupuesto de ${name.replace(/^\S+ /, '')}`)

describe('PresupuestosPage', () => {
  it('agrupa por grupo de gasto con gastado, restante y estado', () => {
    renderAt()
    expect(screen.getByRole('rowheader', { name: 'Gastos vitales' })).toBeInTheDocument()
    expect(screen.queryByRole('rowheader', { name: 'Ingresos' })).not.toBeInTheDocument()
    const luz = n(row('💡 Luz').textContent)
    expect(luz).toContain('75,00 €') // gastado feb
    expect(luz).toContain('25,00 €') // restante
    expect(input('💡 Luz')).toHaveValue('100,00')
    expect(within(row('💡 Luz')).getByText('desde enero 2026')).toBeInTheDocument()
    expect(within(row('💡 Luz')).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75')
  })

  it('cabecera con totales y aviso de vigencia', () => {
    renderAt()
    const totals = n(screen.getByTestId('budget-totals').textContent)
    expect(totals).toContain('Presupuestado 900,00 €')
    expect(totals).toContain('Gastado 875,00 €') // presupuestadas: alquiler 800 + luz 75
    expect(screen.getByText('Los cambios aplican desde febrero 2026 en adelante')).toBeInTheDocument()
  })

  it('Enter guarda desde el mes seleccionado', async () => {
    renderAt('/presupuestos?month=2026-03')
    await userEvent.clear(input('💡 Luz'))
    await userEvent.type(input('💡 Luz'), '300{Enter}')
    expect(m.set).toHaveBeenCalledWith({ categoryId: 'luz', amountCents: 30000, effectiveFrom: '2026-03-01' })
  })

  it('al salir del campo guarda; sin cambios no guarda', async () => {
    renderAt()
    await userEvent.click(input('🏠 Alquiler'))
    await userEvent.tab()
    expect(m.set).not.toHaveBeenCalled()
    await userEvent.clear(input('🏠 Alquiler'))
    await userEvent.type(input('🏠 Alquiler'), '850')
    await userEvent.tab()
    expect(m.set).toHaveBeenCalledWith({ categoryId: 'alquiler', amountCents: 85000, effectiveFrom: '2026-02-01' })
  })

  it('vaciar el campo borra el presupuesto que empieza este mes', async () => {
    renderAt()
    await userEvent.clear(input('🏠 Alquiler'))
    await userEvent.tab()
    expect(m.del).toHaveBeenCalledWith('b-alq-feb')
    expect(m.set).not.toHaveBeenCalled()
  })

  it('importe inválido no guarda', async () => {
    renderAt()
    await userEvent.clear(input('💡 Luz'))
    await userEvent.type(input('💡 Luz'), 'abc{Enter}')
    expect(m.set).not.toHaveBeenCalled()
    expect(m.del).not.toHaveBeenCalled()
  })
})
