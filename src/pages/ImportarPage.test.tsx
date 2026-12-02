import * as XLSX from 'xlsx'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { Category, Group, Wallet } from '../domain/types'

const groups: Group[] = [
  { id: 'gi', name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: 'gv', name: 'Gastos vitales', kind: 'expense', sort_order: 1 },
  { id: 'go', name: 'Ocio y estilo de vida', kind: 'expense', sort_order: 2 },
]
const c = (id: string, group_id: string, name: string): Category => ({ id, group_id, name, icon: null, archived: false, sort_order: 0 })
const categories: Category[] = [c('nomina', 'gi', 'Nómina'), c('alquiler', 'gv', 'Alquiler'), c('casa', 'go', 'Casa')]
const wallets: Wallet[] = [
  { id: 'w1', name: 'Banco', icon: 'account_balance', initial_balance_cents: 0, archived: false, sort_order: 0 },
  { id: 'w2', name: 'Efectivo', icon: null, initial_balance_cents: 0, archived: false, sort_order: 1 },
]

const m = vi.hoisted(() => ({ run: vi.fn(), undo: vi.fn(), existing: 0 }))
vi.mock('../api/import', () => ({
  useRunImport: () => ({ mutateAsync: m.run, isPending: false }),
  useUndoImport: () => ({ mutateAsync: m.undo, isPending: false }),
  useExistingImportCount: () => ({ data: m.existing }),
}))
vi.mock('../api/categories', () => ({ useGroups: () => ({ data: groups }), useCategories: () => ({ data: categories }) }))
vi.mock('../api/wallets', () => ({ useWallets: () => ({ data: wallets }) }))

const { default: ImportarPage } = await import('./ImportarPage')

const HEADER = [null, 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
function xlsxFile(sheets: Record<string, unknown[][]>, name = 'Finanzas.xlsx') {
  const wb = XLSX.utils.book_new()
  for (const [sheet, aoa] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), sheet)
  return new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], name)
}
const sheet2026 = [
  HEADER,
  ['💰 Nómina', 1000, 1000],
  ['🏡 Alquiler', 400, 400, 400],
  ['🏡 Casa', 10],
  ['🏋🏻 Gimnasio', 30, 30],
]

beforeEach(() => {
  m.run.mockReset().mockResolvedValue({ batchId: 'batch-1', created: 8, newCategories: 1, newGroups: 0 })
  m.undo.mockReset().mockResolvedValue(8)
  m.existing = 0
})

function renderPage() {
  const router = createMemoryRouter([{ path: '/importar', element: <ImportarPage /> }], { initialEntries: ['/importar'] })
  render(<RouterProvider router={router} />)
}
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

async function uploadAndContinue(file = xlsxFile({ '2025': [HEADER, ['x', 1]], '2026': sheet2026 })) {
  await userEvent.upload(screen.getByLabelText('Fichero'), file)
  await screen.findByText(/4 filas detectadas/)
  await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
}

describe('ImportarPage', () => {
  it('paso fichero: hoja, año y cartera por defecto', async () => {
    renderPage()
    await userEvent.upload(screen.getByLabelText('Fichero'), xlsxFile({ '2025': [HEADER, ['x', 1]], '2026': sheet2026 }))
    expect(await screen.findByText(/4 filas detectadas/)).toBeInTheDocument()
    expect(screen.getByLabelText('Hoja')).toHaveValue('2026')
    expect(screen.getByLabelText('Año')).toHaveValue(2026)
    expect(screen.getByLabelText('Cartera')).toHaveValue('w1')
  })

  it('error si la hoja no tiene fila de meses', async () => {
    renderPage()
    await userEvent.upload(screen.getByLabelText('Fichero'), xlsxFile({ Hoja1: [['nada']] }))
    expect(await screen.findByText('No se encontró la fila de meses')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled()
  })

  it('paso revisión: asignación automática y resumen', async () => {
    renderPage()
    await uploadAndContinue()
    expect(screen.getByLabelText('Acción para 💰 Nómina')).toHaveValue('cat:nomina')
    expect(screen.getByLabelText('Acción para 🏋🏻 Gimnasio')).toHaveValue('new')
    expect(screen.getByLabelText('Grupo para 🏋🏻 Gimnasio')).toHaveValue('g:go')
    expect(n(screen.getByTestId('import-summary').textContent)).toBe(
      'Se crearán 8 movimientos (Ingresos 2.000,00 €, Gastos 1.270,00 €), 1 categorías nuevas, 0 grupos nuevos')
  })

  it('ignorar una fila actualiza el resumen', async () => {
    renderPage()
    await uploadAndContinue()
    await userEvent.selectOptions(screen.getByLabelText('Acción para 🏡 Alquiler'), 'skip')
    expect(n(screen.getByTestId('import-summary').textContent)).toContain('Se crearán 5 movimientos')
  })

  it('aviso si ya hay importaciones ese año en la cartera', async () => {
    m.existing = 12
    renderPage()
    await uploadAndContinue()
    expect(screen.getByText('Ya hay movimientos importados en 2026 para esta cartera')).toBeInTheDocument()
  })

  it('importa, muestra el resultado y permite deshacer', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderPage()
    await uploadAndContinue()
    await userEvent.click(screen.getByRole('button', { name: 'Importar' }))
    expect(m.run).toHaveBeenCalledWith(expect.objectContaining({ year: 2026, walletId: 'w1', groups, categories }))
    const mappings = m.run.mock.lastCall![0].mappings
    expect(Object.values(mappings)).toContainEqual({ action: 'new', name: 'Gimnasio', icon: 'fitness_center', groupId: 'go', kind: 'expense' })
    expect(await screen.findByText('Importados 8 movimientos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver Resumen anual 2026' })).toHaveAttribute('href', '/resumen?year=2026')
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer importación' }))
    expect(m.undo).toHaveBeenCalledWith('batch-1')
    await waitFor(() => expect(screen.getByText('Importación deshecha (8 movimientos eliminados)')).toBeInTheDocument())
  })

  it('cambiar a otra categoría existente', async () => {
    renderPage()
    await uploadAndContinue()
    const row = screen.getByLabelText('Acción para 🏋🏻 Gimnasio')
    await userEvent.selectOptions(row, 'cat:casa')
    expect(within(row.closest('tr')!).queryByLabelText('Grupo para 🏋🏻 Gimnasio')).toBeNull()
    expect(n(screen.getByTestId('import-summary').textContent)).toContain('0 categorías nuevas')
  })
})

it('no deja importar una categoría nueva sin nombre', async () => {
  renderPage()
  await uploadAndContinue()
  await userEvent.clear(screen.getByLabelText('Nombre para 🏋🏻 Gimnasio'))
  expect(screen.getByText('Hay categorías nuevas sin nombre')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Importar' })).toBeDisabled()
})
