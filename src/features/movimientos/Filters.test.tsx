import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Filters } from './Filters'
import type { TxFilters } from '../../domain/txFilters'
import type { Category, Group, Wallet } from '../../domain/types'

const G1 = '00000000-0000-0000-0000-0000000000a1'
const G2 = '00000000-0000-0000-0000-0000000000a2'
const C1 = '00000000-0000-0000-0000-0000000000c1'
const C2 = '00000000-0000-0000-0000-0000000000c2'
const groups: Group[] = [
  { id: G1, name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: G2, name: 'Gastos', kind: 'expense', sort_order: 1 },
]
const categories: Category[] = [
  { id: C1, group_id: G1, name: 'Nómina', emoji: null, archived: false, sort_order: 0 },
  { id: C2, group_id: G2, name: 'Luz', emoji: null, archived: false, sort_order: 0 },
]
const wallets: Wallet[] = [
  { id: '00000000-0000-0000-0000-0000000000b1', name: 'Banco', emoji: null, initial_balance_cents: 0, archived: false, sort_order: 0 },
]

function setup(initial: TxFilters = {}) {
  const onChange = vi.fn()
  function Harness() {
    const [f, setF] = useState<TxFilters>(initial)
    return <Filters filters={f} today="2026-03-10" wallets={wallets} groups={groups} categories={categories}
      onChange={(patch) => { onChange(patch); setF((prev) => ({ ...prev, ...patch })) }} />
  }
  render(<Harness />)
  return onChange
}

describe('Filters', () => {
  it('presets de fecha', async () => {
    const onChange = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(onChange).toHaveBeenLastCalledWith({ from: '2026-02-01', to: '2026-02-28', all: undefined })
    await userEvent.click(screen.getByRole('button', { name: 'Todo' }))
    expect(onChange).toHaveBeenLastCalledWith({ from: undefined, to: undefined, all: true })
  })

  it('muestra el rango efectivo (mes actual por defecto)', () => {
    setup()
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-03-01')
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-03-31')
    expect(screen.getByRole('button', { name: 'Este mes' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('al elegir grupo se limpia la categoría y se filtran sus categorías', async () => {
    const onChange = setup({ category: C2 })
    await userEvent.selectOptions(screen.getByLabelText('Grupo'), G1)
    expect(onChange).toHaveBeenLastCalledWith({ group: G1, category: undefined })
    expect(screen.getByRole('option', { name: 'Nómina' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Luz' })).not.toBeInTheDocument()
  })

  it('búsqueda con debounce', async () => {
    const onChange = setup()
    await userEvent.type(screen.getByLabelText('Buscar en notas'), 'pan')
    expect(onChange).not.toHaveBeenCalledWith({ q: 'pan' })
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ q: 'pan' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('limpiar', async () => {
    const onChange = setup({ type: 'expense', q: 'x' })
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(onChange).toHaveBeenLastCalledWith({
      from: undefined, to: undefined, all: undefined, wallet: undefined, group: undefined, category: undefined, type: undefined, q: undefined,
    })
  })
})
