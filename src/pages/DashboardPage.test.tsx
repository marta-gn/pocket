import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'
import type { Budget } from '../domain/types'
import type { Slice, MonthPoint } from '../domain/stats'

const budgets: Budget[] = [{ id: 'b', category_id: 'luz', amount_cents: 7000, effective_from: '2026-01-01' }]
const m = vi.hoisted(() => ({ useMonthlyTotals: vi.fn(), donut: vi.fn(), bars: vi.fn(), line: vi.fn(), bounds: vi.fn(), recent: vi.fn() }))

vi.mock('../api/totals', () => ({ useMonthlyTotals: m.useMonthlyTotals }))
vi.mock('../api/transactions', () => ({ useTxMonthBounds: () => ({ data: m.bounds() }), useRecentTransactions: (...a: unknown[]) => ({ data: m.recent(...a) }), useMonthExpenses: (month: string) => ({ data: month === '2026-02' ? [
  { date: '2026-02-03', amount_cents: 2000, category_id: 'luz' }, { date: '2026-02-10', amount_cents: 5000, category_id: 'luz' },
  { date: '2026-02-03', amount_cents: 4000, category_id: 'alquiler' },
] : [] }) }))
vi.mock('../api/wallets', () => ({ useWallets: () => ({ data: [
  { id: 'w1', name: 'Banco', icon: null, initial_balance_cents: 0, archived: false, sort_order: 0 },
  { id: 'w2', name: 'Efectivo', icon: null, initial_balance_cents: 0, archived: false, sort_order: 1 },
] }) }))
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
  m.bounds.mockReturnValue({ first: '2025-11', last: '2026-03' })
  m.recent.mockReturnValue([])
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
    const day = within(screen.getByRole('region', { name: 'Día de más gasto del mes' }))
    expect(day.getByText('60,00 €')).toBeInTheDocument()
    expect(day.getByText('Martes 3 de febrero')).toBeInTheDocument()
    expect(day.getAllByRole('listitem').map((li) => n(li.textContent))).toEqual([
      expect.stringContaining('Alquiler40,00 €67 %'), expect.stringContaining('Luz20,00 €33 %'),
    ])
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

describe('DashboardPage · rango del selector de mes', () => {
  it('limita el selector a los meses con datos', async () => {
    renderAt('/?month=2025-11')
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /elegir mes/ }))
    const dialog = within(screen.getByRole('dialog', { name: 'Elegir mes' }))
    expect(dialog.getByRole('gridcell', { name: 'Octubre 2025' })).toBeDisabled()
    expect(dialog.getByRole('gridcell', { name: 'Noviembre 2025' })).toBeEnabled()
    expect(dialog.getByRole('button', { name: 'Ver año anterior' })).toBeDisabled()
  })

  it('un mes fuera de rango en la URL se ajusta al extremo', () => {
    renderAt('/?month=2030-11')
    expect(screen.getByText('Marzo 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
  })

  it('sin movimientos solo deja el mes actual', () => {
    m.bounds.mockReturnValue(null)
    renderAt('/?month=2020-01')
    expect(screen.getByText('Febrero 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
  })
})

describe('DashboardPage · día de más gasto', () => {
  it('clic en una categoría abre Movimientos de ese día y categoría', async () => {
    const router = renderAt('/?month=2026-02')
    const day = within(screen.getByRole('region', { name: 'Día de más gasto del mes' }))
    await userEvent.click(day.getByRole('button', { name: /Alquiler/ }))
    expect(router.state.location.search).toBe('?from=2026-02-03&to=2026-02-03&category=alquiler')
  })

  it('sin gastos en el mes', () => {
    renderAt('/?month=2026-03')
    expect(within(screen.getByRole('region', { name: 'Día de más gasto del mes' })).getByText('Sin gastos este mes')).toBeInTheDocument()
  })
})

describe('DashboardPage · últimos movimientos', () => {
  const tx = (id: string, date: string, extra: object) => ({
    id, date, amount_cents: 1000, wallet_id: 'w1', transfer_wallet_id: null, category_id: null, note: '',
    recurring_rule_id: null, import_batch_id: null, created_at: `${date}T10:00:00Z`, ...extra,
  })

  it('pide los del mes hasta hoy y los lista; clic abre Movimientos de ese día', async () => {
    m.recent.mockReturnValue([
      tx('a', '2026-02-14', { type: 'expense', category_id: 'luz', note: 'Factura' }),
      tx('b', '2026-02-10', { type: 'transfer', transfer_wallet_id: 'w2' }),
      tx('c', '2026-02-01', { type: 'income', category_id: 'alquiler' }),
    ])
    const router = renderAt('/?month=2026-02')
    expect(m.recent).toHaveBeenLastCalledWith('2026-02-01', '2026-02-15', 5)
    const panel = within(screen.getByRole('region', { name: 'Últimos movimientos' }))
    expect(panel.getAllByRole('listitem').map((li) => n(li.textContent))).toEqual([
      'Factura14 feb · Luz-10,00 €', 'Banco → Efectivo10 feb10,00 €', 'Alquiler1 feb10,00 €',
    ])
    await userEvent.click(panel.getByRole('button', { name: /Factura/ }))
    expect(router.state.location.search).toBe('?from=2026-02-14&to=2026-02-14')
  })

  it('en un mes pasado pide hasta fin de mes; sin movimientos lo dice', () => {
    renderAt('/?month=2026-01')
    expect(m.recent).toHaveBeenLastCalledWith('2026-01-01', '2026-01-31', 5)
    expect(within(screen.getByRole('region', { name: 'Últimos movimientos' })).getByText('Sin movimientos este mes')).toBeInTheDocument()
  })
})
