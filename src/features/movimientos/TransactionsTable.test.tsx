import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TransactionsTable } from './TransactionsTable'
import { TxSummary } from './TxSummary'
import type { Category, Transaction, Wallet } from '../../domain/types'

const wallets: Wallet[] = [
  { id: 'banco', name: 'Banco', icon: 'account_balance', initial_balance_cents: 0, archived: false, sort_order: 0 },
  { id: 'cash', name: 'Efectivo', icon: 'euro', initial_balance_cents: 0, archived: false, sort_order: 1 },
]
const categories: Category[] = [
  { id: 'super', group_id: 'ge', name: 'Super', icon: 'shopping_cart', archived: false, sort_order: 0 },
]
const tx = (p: Partial<Transaction>): Transaction => ({
  id: 't', date: '2026-03-05', amount_cents: 1250, type: 'expense', wallet_id: 'banco', transfer_wallet_id: null,
  category_id: 'super', note: '', recurring_rule_id: null, import_batch_id: null, created_at: '', ...p,
})
const rows = [
  tx({ id: 't1', note: 'pan' }),
  tx({ id: 't2', type: 'transfer', category_id: null, transfer_wallet_id: 'cash', amount_cents: 5000, import_batch_id: 'b1' }),
]
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

function setup(extra: Partial<Parameters<typeof TransactionsTable>[0]> = {}) {
  const props = {
    rows, wallets, categories, today: '2026-03-05',
    hasNextPage: false, onLoadMore: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), ...extra,
  }
  render(<TransactionsTable {...props} />)
  return props
}

describe('TransactionsTable', () => {
  it('muestra fecha, categoría con la nota, cartera e importe', () => {
    setup()
    const [, first, second] = screen.getAllByRole('row')
    const cells = within(first).getAllByRole('cell').map((c) => n(c.textContent))
    expect(cells.slice(0, 4)).toEqual(['05/03/2026', 'Superpan', 'Banco', '-12,50 €'])
    expect(n(second.textContent)).toContain('Banco → Efectivo')
    expect(within(second).getByTitle('Importado')).toBeInTheDocument()
  })

  it('resumen con totales filtrados', () => {
    render(<TxSummary sums={{ income: 100000, expense: 1250, balance: 98750 }} />)
    const footer = n(screen.getByTestId('tx-sums').textContent)
    expect(footer).toContain('Ingresos1.000,00 €')
    expect(footer).toContain('Gastos-12,50 €')
    expect(footer).toContain('Balance987,50 €')
  })

  it('clic en fila edita; papelera borra tras confirmar', async () => {
    const props = setup()
    await userEvent.click(screen.getByText('pan'))
    expect(props.onEdit).toHaveBeenCalledWith(rows[0])
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const del = screen.getAllByRole('button', { name: 'Eliminar movimiento' })[0]
    await userEvent.click(del)
    expect(props.onDelete).not.toHaveBeenCalled()
    await userEvent.click(del)
    expect(props.onDelete).toHaveBeenCalledWith('t1')
    expect(props.onEdit).toHaveBeenCalledTimes(1)
  })

  it('cargar más', async () => {
    const props = setup({ hasNextPage: true })
    await userEvent.click(screen.getByRole('button', { name: 'Cargar más' }))
    expect(props.onLoadMore).toHaveBeenCalled()
  })

  it('marca como programados los movimientos posteriores a hoy', () => {
    setup({ rows: [tx({ id: 'f', date: '2026-03-06' }), tx({ id: 'h' })] })
    const [, future, current] = screen.getAllByRole('row')
    expect(future).toHaveAttribute('data-future', 'true')
    expect(current).not.toHaveAttribute('data-future')
  })

  it('vacío', () => {
    setup({ rows: [] })
    expect(screen.getByText('No hay movimientos con estos filtros')).toBeInTheDocument()
  })
})
