import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'
import type { Budget } from '../domain/types'
import type { Slice, MonthPoint } from '../domain/stats'

const budgets: Budget[] = [{ id: 'b', category_id: 'luz', amount_cents: 7000, effective_from: '2026-01-01' }]
const m = vi.hoisted(() => ({ useMonthlyTotals: vi.fn(), donut: vi.fn(), bars: vi.fn(), line: vi.fn() }))

vi.mock('../api/totals', () => ({ useMonthlyTotals: m.useMonthlyTotals }))
vi.mock('../api/budgets', () => ({ useBudgets: () => ({ data: budgets }) }))
vi.mock('../api/categories', () => ({ useGroups: () => ({ data: fxGroups }), useCategories: () => ({ data: fxCategories }) }))
vi.mock('../domain/dates', async (orig) => ({ ...(await orig<object>()), todayMadrid: () => '2026-02-15' }))
vi.mock('../features/dashboard/ExpensesDonut', () => ({
  ExpensesDonut: (p: { slices: Slice[]; onSelect: (id: string) => void }) => {
    m.donut(p)
    return <button type="button" onClick={() => p.onSelect(p.slices[0].categoryId!)}>donut</button>
  },
}))
vi.mock('../features/dashboard/IncomeExpenseBars', () => ({ IncomeExpenseBars: (p: { series: MonthPoint[] }) => { m.bars(p); return null } }))
vi.mock('../features/dashboard/SavingsLine', () => ({ SavingsLine: (p: { series: MonthPoint[]; lastMonth0: number }) => { m.line(p); return null } }))

const { default: DashboardPage } = await import('./DashboardPage')

beforeEach(() => {
  Object.values(m).forEach((f) => f.mockReset())
  m.useMonthlyTotals.mockImplementation((year: number) => ({ data: fxTotals.filter((t) => t.month.startsWith(String(year))) }))
})

function renderAt(url: string) {
  const router = createMemoryRouter([
    { path: '/', element: <DashboardPage /> },
    { path: '/movimientos', element: <p>mov</p> },
  ], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
  return router
}
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

describe('DashboardPage', () => {
  it('por defecto el mes actual, con KPIs y avisos de presupuesto', () => {
    renderAt('/')
    expect(screen.getByText('Febrero 2026')).toBeInTheDocument()
    expect(n(screen.getByRole('group', { name: 'Gastos' }).textContent)).toContain('905,00 €')
    expect(n(screen.getByRole('progressbar', { name: /^Luz:/ }).closest('li')!.textContent)).toContain('Luz: 75,00 € de 70,00 € (107 %)')
  })

  it('pasa al donut los gastos del mes y a los gráficos la serie del año', () => {
    renderAt('/?month=2026-01')
    expect(m.donut).toHaveBeenLastCalledWith(expect.objectContaining({
      slices: [
        { categoryId: 'alquiler', name: 'Alquiler', icon: 'home', cents: 80000 },
        { categoryId: 'luz', name: 'Luz', icon: 'lightbulb', cents: 6000 },
      ],
    }))
    expect(m.bars.mock.lastCall![0].series[1].gastos).toBe(90500)
    expect(m.line.mock.lastCall![0].lastMonth0).toBe(1) // año en curso: hasta febrero
  })

  it('en enero también pide el año anterior (para la comparación)', () => {
    renderAt('/?month=2026-01')
    expect(m.useMonthlyTotals).toHaveBeenCalledWith(2025)
  })

  it('clic en el donut abre Movimientos filtrado por categoría y mes', async () => {
    const router = renderAt('/?month=2026-01')
    await userEvent.click(screen.getByRole('button', { name: 'donut' }))
    expect(router.state.location.pathname).toBe('/movimientos')
    expect(router.state.location.search).toBe('?from=2026-01-01&to=2026-01-31&category=alquiler')
  })
})
