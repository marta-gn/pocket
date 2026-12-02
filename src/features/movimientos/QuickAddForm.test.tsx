import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QuickAddForm } from './QuickAddForm'
import type { Category, Group, Wallet } from '../../domain/types'

const groups: Group[] = [
  { id: 'gi', name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: 'ge', name: 'Gastos', kind: 'expense', sort_order: 1 },
]
const categories: Category[] = [
  { id: 'nomina', group_id: 'gi', name: 'Nómina', icon: 'work', archived: false, sort_order: 0 },
  { id: 'super', group_id: 'ge', name: 'Super', icon: 'shopping_cart', archived: false, sort_order: 0 },
]
const wallets: Wallet[] = [
  { id: 'banco', name: 'Banco', icon: 'account_balance', initial_balance_cents: 0, archived: false, sort_order: 0 },
  { id: 'cash', name: 'Efectivo', icon: 'euro', initial_balance_cents: 0, archived: false, sort_order: 1 },
]

function setup(props: Partial<Parameters<typeof QuickAddForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<QuickAddForm groups={groups} categories={categories} wallets={wallets} today="2026-03-10" onSubmit={onSubmit} {...props} />)
  return { onSubmit }
}

describe('QuickAddForm', () => {
  it('guarda un gasto con Enter, limpia importe y vuelve a enfocarlo', async () => {
    const { onSubmit } = setup()
    const importe = screen.getByLabelText('Importe')
    expect(importe).toHaveFocus()
    await userEvent.type(importe, '12,5')
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'super')
    await userEvent.type(screen.getByLabelText('Nota'), 'pan{Enter}')
    expect(onSubmit).toHaveBeenCalledWith({
      date: '2026-03-10', amount_cents: 1250, type: 'expense', wallet_id: 'banco',
      transfer_wallet_id: null, category_id: 'super', note: 'pan',
    })
    await waitFor(() => expect(importe).toHaveValue(''))
    expect(importe).toHaveFocus()
    expect(screen.getByLabelText('Nota')).toHaveValue('')
    expect(screen.getByLabelText('Categoría')).toHaveValue('super') // se mantiene
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
  })

  it('sin importe muestra error y no envía', async () => {
    const { onSubmit } = setup()
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'super')
    await userEvent.type(screen.getByLabelText('Nota'), '{Enter}')
    expect(screen.getByText('Introduce un importe')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('sin categoría muestra error', async () => {
    const { onSubmit } = setup()
    await userEvent.type(screen.getByLabelText('Importe'), '5{Enter}')
    expect(screen.getByText('Elige una categoría')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('Alt+I cambia a ingreso y filtra categorías', async () => {
    setup()
    await userEvent.keyboard('{Alt>}i{/Alt}')
    expect(screen.getByRole('radio', { name: 'Ingreso' })).toBeChecked()
    expect(screen.getByRole('option', { name: 'Nómina' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Super' })).not.toBeInTheDocument()
  })

  it('transferencia: pide cartera destino distinta', async () => {
    const { onSubmit } = setup()
    await userEvent.keyboard('{Alt>}t{/Alt}')
    expect(screen.queryByLabelText('Categoría')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Importe'), '20')
    await userEvent.selectOptions(screen.getByLabelText('A cartera'), 'banco')
    await userEvent.type(screen.getByLabelText('Importe'), '{Enter}')
    expect(screen.getByText('Elige una cartera distinta')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('A cartera'), 'cash')
    await userEvent.type(screen.getByLabelText('Importe'), '{Enter}')
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      type: 'transfer', amount_cents: 2000, wallet_id: 'banco', transfer_wallet_id: 'cash', category_id: null,
    }))
  })

  it('modo edición: precarga valores', async () => {
    const { onSubmit } = setup({
      initial: { date: '2026-01-02', amount_cents: 4550, type: 'expense', wallet_id: 'cash', transfer_wallet_id: null, category_id: 'super', note: 'x' },
      submitLabel: 'Guardar cambios',
    })
    expect(screen.getByLabelText('Importe')).toHaveValue('45,50')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(onSubmit).toHaveBeenCalledWith({
      date: '2026-01-02', amount_cents: 4550, type: 'expense', wallet_id: 'cash', transfer_wallet_id: null, category_id: 'super', note: 'x',
    })
  })

  it('la tecla n enfoca el importe y Esc limpia', async () => {
    setup({ globalShortcut: true })
    await userEvent.type(screen.getByLabelText('Importe'), '7')
    screen.getByLabelText('Importe').blur()
    await userEvent.keyboard('n')
    expect(screen.getByLabelText('Importe')).toHaveFocus()
    expect(screen.getByLabelText('Importe')).toHaveValue('7')
    await userEvent.keyboard('{Escape}')
    expect(screen.getByLabelText('Importe')).toHaveValue('')
  })
})
