import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Wallet, WalletTotals } from '../domain/types'
import { DbError, PG_FK_VIOLATION } from '../api/errors'

const wallets: Wallet[] = [
  { id: 'w1', name: 'Banco', icon: 'account_balance', initial_balance_cents: 100000, archived: false, sort_order: 0 },
  { id: 'w2', name: 'Efectivo', icon: 'euro', initial_balance_cents: 5000, archived: false, sort_order: 1 },
  { id: 'w3', name: 'Antigua', icon: null, initial_balance_cents: 99900, archived: true, sort_order: 2 },
]
const totals: WalletTotals[] = [
  { wallet_id: 'w1', income_cents: 20000, expense_cents: 5000, transfer_out_cents: 1000, transfer_in_cents: 0 },
  { wallet_id: 'w2', income_cents: 0, expense_cents: 0, transfer_out_cents: 0, transfer_in_cents: 1000 },
]

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  del: vi.fn(),
  transfer: vi.fn(),
}))

vi.mock('../api/wallets', () => ({
  useWallets: () => ({ data: wallets, isLoading: false }),
  useWalletTotals: () => ({ data: totals, isLoading: false }),
  useUpsertWallet: () => ({ mutateAsync: mocks.upsert, isPending: false }),
  useDeleteWallet: () => ({ mutateAsync: mocks.del, isPending: false }),
  useCreateTransfer: () => ({ mutateAsync: mocks.transfer, isPending: false }),
}))

const { default: CarterasPage } = await import('./CarterasPage')
const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

beforeEach(() => {
  mocks.upsert.mockReset().mockResolvedValue(undefined)
  mocks.del.mockReset().mockResolvedValue(undefined)
  mocks.transfer.mockReset().mockResolvedValue(undefined)
})

describe('CarterasPage', () => {
  it('muestra patrimonio sin archivadas y el saldo de cada cartera', () => {
    render(<CarterasPage />)
    // Banco 1000 + 200 - 50 - 10 = 1140 ; Efectivo 50 + 10 = 60 ; total 1200
    expect(n(screen.getByTestId('patrimonio').textContent)).toBe('1.200,00 €')
    const banco = screen.getByRole('article', { name: 'Banco' })
    expect(n(within(banco).getByTestId('balance').textContent)).toBe('1.140,00 €')
    expect(screen.queryByRole('article', { name: 'Antigua' })).not.toBeInTheDocument()
  })

  it('crea una cartera desde el modal', async () => {
    render(<CarterasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Nueva cartera' }))
    await userEvent.type(screen.getByLabelText('Nombre'), 'Revolut')
    await userEvent.type(screen.getByLabelText('Saldo inicial'), '250,5')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(mocks.upsert).toHaveBeenCalledWith({ name: 'Revolut', icon: null, initial_balance_cents: 25050 })
  })

  it('cuadra la cartera con el saldo actual ajustando solo el saldo inicial', async () => {
    render(<CarterasPage />)
    const banco = screen.getByRole('article', { name: 'Banco' })
    await userEvent.click(within(banco).getByRole('button', { name: 'Editar' }))
    const actual = screen.getByLabelText('Saldo actual')
    expect(actual).toHaveValue('1140,00')
    await userEvent.clear(actual)
    await userEvent.type(actual, '1200')
    // movimientos netos = +140 → saldo inicial = 1200 - 140 = 1060
    expect(screen.getByLabelText('Saldo inicial')).toHaveValue('1060,00')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(mocks.upsert).toHaveBeenCalledWith({ id: 'w1', name: 'Banco', icon: 'account_balance', initial_balance_cents: 106000 })
    expect(mocks.transfer).not.toHaveBeenCalled()
  })

  it('al crear una cartera no pide saldo actual', async () => {
    render(<CarterasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Nueva cartera' }))
    expect(screen.queryByLabelText('Saldo actual')).not.toBeInTheDocument()
  })

  it('el modal ofrece los iconos de carteras y guarda el elegido', async () => {
    render(<CarterasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Nueva cartera' }))
    await userEvent.type(screen.getByLabelText('Nombre'), 'Binance')
    expect(screen.queryByRole('option', { name: 'Supermercado' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('option', { name: 'Cripto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(mocks.upsert).toHaveBeenCalledWith({ name: 'Binance', icon: 'currency_bitcoin', initial_balance_cents: 0 })
  })

  it('al borrar una cartera con movimientos sugiere archivarla', async () => {
    mocks.del.mockRejectedValue(new DbError('fk', PG_FK_VIOLATION))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<CarterasPage />)
    const banco = screen.getByRole('article', { name: 'Banco' })
    await userEvent.click(within(banco).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Tiene movimientos: archívala en su lugar')).toBeInTheDocument()
  })

  it('crea una transferencia', async () => {
    render(<CarterasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Transferir' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(dialog.getByLabelText('Origen'), 'w1')
    await userEvent.selectOptions(dialog.getByLabelText('Destino'), 'w2')
    await userEvent.type(dialog.getByLabelText('Importe'), '30')
    await userEvent.clear(dialog.getByLabelText('Fecha'))
    await userEvent.type(dialog.getByLabelText('Fecha'), '2026-03-10')
    await userEvent.click(dialog.getByRole('button', { name: 'Transferir' }))
    expect(mocks.transfer).toHaveBeenCalledWith({
      fromWalletId: 'w1', toWalletId: 'w2', amountCents: 3000, date: '2026-03-10', note: '',
    })
  })

  it('no permite transferir a la misma cartera', async () => {
    render(<CarterasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Transferir' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(dialog.getByLabelText('Origen'), 'w1')
    await userEvent.selectOptions(dialog.getByLabelText('Destino'), 'w1')
    await userEvent.type(dialog.getByLabelText('Importe'), '30')
    await userEvent.click(dialog.getByRole('button', { name: 'Transferir' }))
    expect(dialog.getByText('Origen y destino deben ser distintos')).toBeInTheDocument()
    expect(mocks.transfer).not.toHaveBeenCalled()
  })
})
