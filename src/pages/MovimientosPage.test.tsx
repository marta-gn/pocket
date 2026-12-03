import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { Category, Group, Transaction, Wallet } from '../domain/types'

const G = '00000000-0000-0000-0000-0000000000a1'
const C = '00000000-0000-0000-0000-0000000000c1'
const C2 = '00000000-0000-0000-0000-0000000000c2'
const W = '00000000-0000-0000-0000-0000000000b1'
const groups: Group[] = [{ id: G, name: 'Gastos', kind: 'expense', sort_order: 0 }]
const categories: Category[] = [
  { id: C, group_id: G, name: 'Super', icon: 'shopping_cart', archived: false, sort_order: 0 },
  { id: C2, group_id: G, name: 'Luz', icon: 'lightbulb', archived: false, sort_order: 1 },
]
const wallets: Wallet[] = [{ id: W, name: 'Banco', icon: 'account_balance', initial_balance_cents: 0, archived: false, sort_order: 0 }]
const row: Transaction = {
  id: 't1', date: '2026-01-15', amount_cents: 1000, type: 'expense', wallet_id: W, transfer_wallet_id: null,
  category_id: C, note: 'pan', recurring_rule_id: null, import_batch_id: null, created_at: '',
}

const m = vi.hoisted(() => ({
  useTransactions: vi.fn(), useTxSums: vi.fn(), create: vi.fn(), update: vi.fn(), del: vi.fn(),
}))
vi.mock('../api/transactions', () => ({
  useTransactions: m.useTransactions,
  useTxSums: m.useTxSums,
  useCreateTransaction: () => ({ mutateAsync: m.create }),
  useUpdateTransaction: () => ({ mutateAsync: m.update }),
  useDeleteTransaction: () => ({ mutateAsync: m.del }),
}))
vi.mock('../api/categories', () => ({
  useGroups: () => ({ data: groups }),
  useCategories: () => ({ data: categories }),
}))
vi.mock('../api/wallets', () => ({ useWallets: () => ({ data: wallets }) }))

const { default: MovimientosPage } = await import('./MovimientosPage')

beforeEach(() => {
  m.useTransactions.mockReset().mockReturnValue({ data: { pages: [[row]] }, hasNextPage: false, isFetching: false, fetchNextPage: vi.fn() })
  m.useTxSums.mockReset().mockReturnValue({ data: { income: 0, expense: 1000, balance: -1000 } })
  m.create.mockReset().mockResolvedValue(undefined)
  m.update.mockReset().mockResolvedValue(undefined)
  m.del.mockReset().mockResolvedValue(undefined)
})

function renderAt(url: string) {
  const router = createMemoryRouter([{ path: '/movimientos', element: <MovimientosPage /> }], { initialEntries: [url] })
  render(<RouterProvider router={router} />)
}

describe('MovimientosPage', () => {
  it('aplica los filtros del deep-link', () => {
    renderAt(`/movimientos?category=${C}&from=2026-01-01&to=2026-01-31`)
    expect(m.useTransactions).toHaveBeenLastCalledWith({
      filters: { category: C, from: '2026-01-01', to: '2026-01-31' }, from: '2026-01-01', to: '2026-01-31', groupCategoryIds: undefined,
    })
    expect(screen.getByLabelText('Categoría', { selector: 'select[aria-label]' })).toHaveValue(C)
  })

  it('filtro por grupo pasa las categorías del grupo', () => {
    renderAt(`/movimientos?group=${G}&all=1`)
    expect(m.useTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ groupCategoryIds: [C, C2], from: undefined, to: undefined }))
  })

  it('el botón + abre el modal, crea el movimiento y lo cierra', async () => {
    renderAt('/movimientos')
    expect(screen.queryByRole('form', { name: 'Nuevo movimiento' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo movimiento' }))
    const form = within(screen.getByRole('form', { name: 'Nuevo movimiento' }))
    await userEvent.type(form.getByLabelText('Importe'), '3')
    await userEvent.selectOptions(form.getByLabelText('Categoría'), C2)
    await userEvent.type(form.getByLabelText('Importe'), '{Enter}')
    expect(m.create).toHaveBeenCalledWith(expect.objectContaining({ amount_cents: 300, category_id: C2, wallet_id: W }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('la tecla n abre el modal de nuevo movimiento con el importe enfocado', async () => {
    renderAt('/movimientos')
    await userEvent.keyboard('n')
    const form = within(screen.getByRole('form', { name: 'Nuevo movimiento' }))
    expect(form.getByLabelText('Importe')).toHaveFocus()
    expect(form.getByLabelText('Importe')).toHaveValue('')
  })

  it('editar una fila guarda cambios y cierra el modal', async () => {
    renderAt('/movimientos')
    await userEvent.click(screen.getByText('pan'))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.clear(dialog.getByLabelText('Importe'))
    await userEvent.type(dialog.getByLabelText('Importe'), '15')
    await userEvent.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(m.update).toHaveBeenCalledWith({ ...{
      date: '2026-01-15', amount_cents: 1500, type: 'expense', wallet_id: W, transfer_wallet_id: null, category_id: C, note: 'pan',
    }, id: 't1' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('borrar una fila', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAt('/movimientos')
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar movimiento' }))
    expect(m.del).toHaveBeenCalledWith('t1')
  })
})
