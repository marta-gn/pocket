import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Amount } from './Amount'
import { MoneyInput } from './MoneyInput'
import { CategorySelect } from './CategorySelect'
import { WalletSelect } from './WalletSelect'
import { Modal } from './Modal'
import type { Category, Group, Wallet } from '../domain/types'

const n = (s: string | null) => (s ?? '').replace(/ /g, ' ')

describe('Amount', () => {
  it('formatea y colorea según el tipo', () => {
    const { rerender } = render(<Amount cents={140250} type="income" />)
    expect(n(screen.getByText(/1\.402,50/).textContent)).toBe('1.402,50 €')
    expect(screen.getByText(/1\.402,50/)).toHaveClass('text-emerald-600')
    rerender(<Amount cents={1200} type="expense" />)
    expect(n(screen.getByText(/12,00/).textContent)).toBe('-12,00 €')
    expect(screen.getByText(/12,00/)).toHaveClass('text-red-600')
  })
})

describe('MoneyInput', () => {
  function Harness({ onCents, allowMath }: { onCents: (c: number | null) => void; allowMath?: boolean }) {
    const [v, setV] = useState<number | null>(null)
    return <MoneyInput aria-label="Importe" allowMath={allowMath} value={v} onChange={(c) => { setV(c); onCents(c) }} />
  }

  it('emite céntimos al escribir y marca inválido', async () => {
    const onCents = vi.fn()
    render(<Harness onCents={onCents} />)
    const input = screen.getByLabelText('Importe')
    await userEvent.type(input, '12,5')
    expect(onCents).toHaveBeenLastCalledWith(1250)
    expect(input).toHaveValue('12,5')
    expect(input).not.toHaveAttribute('aria-invalid', 'true')
    await userEvent.type(input, 'x')
    expect(onCents).toHaveBeenLastCalledWith(null)
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('con allowMath calcula si empieza por +, muestra el resultado y lo deja al salir', async () => {
    const onCents = vi.fn()
    render(<Harness onCents={onCents} allowMath />)
    const input = screen.getByLabelText('Importe')
    await userEvent.type(input, '+10+')
    expect(input).not.toHaveAttribute('aria-invalid', 'true')
    await userEvent.type(input, '5*2')
    expect(onCents).toHaveBeenLastCalledWith(2000)
    expect(n(screen.getByText(/^= /).textContent)).toBe('= 20,00 €')
    await userEvent.tab()
    expect(input).toHaveValue('20,00')
    expect(screen.queryByText(/^= /)).not.toBeInTheDocument()
  })

  it('sin allowMath una operación no es válida', async () => {
    const onCents = vi.fn()
    render(<Harness onCents={onCents} />)
    await userEvent.type(screen.getByLabelText('Importe'), '+10+5')
    expect(onCents).toHaveBeenLastCalledWith(null)
  })
})

const groups: Group[] = [
  { id: 'g2', name: 'Gastos', kind: 'expense', sort_order: 1 },
  { id: 'g1', name: 'Ingresos', kind: 'income', sort_order: 0 },
]
const cats: Category[] = [
  { id: 'c1', group_id: 'g1', name: 'Nómina', icon: 'work', archived: false, sort_order: 0 },
  { id: 'c2', group_id: 'g2', name: 'Luz', icon: 'lightbulb', archived: false, sort_order: 1 },
  { id: 'c3', group_id: 'g2', name: 'Alquiler', icon: 'home', archived: false, sort_order: 0 },
  { id: 'c4', group_id: 'g2', name: 'Viejo', icon: null, archived: true, sort_order: 2 },
]

describe('CategorySelect', () => {
  it('agrupa por grupo en orden y oculta archivadas', () => {
    render(<CategorySelect aria-label="Categoría" groups={groups} categories={cats} value="" onChange={() => {}} />)
    const optgroups = screen.getByLabelText('Categoría').querySelectorAll('optgroup')
    expect([...optgroups].map((g) => g.label)).toEqual(['Ingresos', 'Gastos'])
    expect([...optgroups[1].querySelectorAll('option')].map((o) => o.textContent)).toEqual(['Alquiler', 'Luz'])
    expect(screen.queryByText('Viejo')).not.toBeInTheDocument()
  })

  it('muestra la archivada si es el valor actual', () => {
    render(<CategorySelect aria-label="Categoría" groups={groups} categories={cats} value="c4" onChange={() => {}} />)
    expect(screen.getByRole('option', { name: /Viejo/ })).toBeInTheDocument()
  })

  it('filtra por kind', () => {
    render(<CategorySelect aria-label="Categoría" groups={groups} categories={cats} kind="income" value="" onChange={() => {}} />)
    expect(screen.getByRole('option', { name: 'Nómina' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Luz' })).not.toBeInTheDocument()
  })
})

describe('WalletSelect', () => {
  it('lista solo carteras activas', () => {
    const wallets: Wallet[] = [
      { id: 'w1', name: 'Banco', icon: 'account_balance', initial_balance_cents: 0, archived: false, sort_order: 0 },
      { id: 'w2', name: 'Vieja', icon: null, initial_balance_cents: 0, archived: true, sort_order: 1 },
    ]
    render(<WalletSelect aria-label="Cartera" wallets={wallets} value="" onChange={() => {}} />)
    expect(screen.getByRole('option', { name: 'Banco' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Vieja/ })).not.toBeInTheDocument()
  })
})

describe('Modal', () => {
  it('muestra título y contenido cuando está abierto y cierra con Esc', async () => {
    const onClose = vi.fn()
    const { rerender } = render(<Modal open={false} title="Nueva cartera" onClose={onClose}><p>cuerpo</p></Modal>)
    expect(screen.queryByText('cuerpo')).not.toBeInTheDocument()
    rerender(<Modal open title="Nueva cartera" onClose={onClose}><p>cuerpo</p></Modal>)
    expect(screen.getByRole('heading', { name: 'Nueva cartera' })).toBeInTheDocument()
    expect(screen.getByText('cuerpo')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
