import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { fxCategories, fxGroups, fxTotals } from '../test/fixtures'

const m = vi.hoisted(() => ({ useMonthlyTotals: vi.fn(), useCategoryTotals: vi.fn() }))
vi.mock('../api/totals', () => ({ useMonthlyTotals: m.useMonthlyTotals, useCategoryTotals: m.useCategoryTotals }))
vi.mock('../api/categories', () => ({
  useGroups: () => ({ data: fxGroups }),
  useCategories: () => ({ data: fxCategories }),
}))
vi.mock('../domain/dates', async (orig) => ({ ...(await orig<object>()), todayMadrid: () => '2026-02-15' }))

const { default: ResumenPage } = await import('./ResumenPage')

beforeEach(() => {
  m.useMonthlyTotals.mockReset().mockImplementation((year: number) => ({
    data: fxTotals.filter((t) => t.month.startsWith(String(year))), isLoading: false,
  }))
  m.useCategoryTotals.mockReset().mockImplementation((id: string) => ({
    data: fxTotals.filter((t) => t.category_id === id), isLoading: false,
  }))
})

function renderAt(url: string) {
  const router = createMemoryRouter([
    { path: '/resumen', element: <ResumenPage /> },
    { path: '/movimientos', element: <p data-testid="mov">movimientos</p> },
  ], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
  return router
}

describe('ResumenPage', () => {
  it('por defecto el año actual', () => {
    renderAt('/resumen')
    expect(screen.getByRole('heading', { name: 'Resumen anual' })).toBeInTheDocument()
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(m.useMonthlyTotals).toHaveBeenLastCalledWith(2026)
  })

  it('cambia de año con el selector y lo guarda en la URL', async () => {
    const router = renderAt('/resumen')
    await userEvent.click(screen.getByRole('button', { name: 'Año anterior' }))
    expect(m.useMonthlyTotals).toHaveBeenLastCalledWith(2025)
    expect(router.state.location.search).toBe('?year=2025')
  })

  it('evolución por categoría: por defecto la primera de gastos, totales por año y cambio de categoría en la URL', async () => {
    const router = renderAt('/resumen?year=2026')
    const section = screen.getByRole('region', { name: 'Evolución por categoría' })
    expect(m.useCategoryTotals).toHaveBeenLastCalledWith('alquiler')
    const totals = within(section).getByRole('list', { name: 'Total por año' })
    expect(within(totals).getAllByRole('listitem').map((li) => li.textContent?.replace(/\s/g, ' '))).toEqual([
      '2026: 1.600,00 €', '2025: 750,00 €',
    ])
    await userEvent.selectOptions(within(section).getByRole('combobox', { name: 'Categoría' }), 'luz')
    expect(m.useCategoryTotals).toHaveBeenLastCalledWith('luz')
    expect(router.state.location.search).toBe('?year=2026&cat=luz')
  })

  it('clic en el nombre de una categoría la muestra en la evolución', async () => {
    const router = renderAt('/resumen?year=2026')
    await userEvent.click(within(screen.getByRole('rowheader', { name: 'Luz' })).getByRole('button'))
    expect(m.useCategoryTotals).toHaveBeenLastCalledWith('luz')
    expect(router.state.location.search).toBe('?year=2026&cat=luz')
  })

  it('clic en una celda navega a Movimientos filtrado', async () => {
    const router = renderAt('/resumen?year=2026')
    const row = screen.getByRole('rowheader', { name: 'Alquiler' }).closest('tr')!
    await userEvent.click(row.querySelectorAll('td')[1]) // Febrero
    expect(screen.getByTestId('mov')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?from=2026-02-01&to=2026-02-28&category=alquiler')
  })
})

describe('ResumenPage · móvil', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('en pantallas estrechas muestra tarjetas por periodo en lugar de la tabla', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    }))
    renderAt('/resumen?year=2026')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Periodo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Febrero' })).toHaveAttribute('aria-pressed', 'true')
  })
})
