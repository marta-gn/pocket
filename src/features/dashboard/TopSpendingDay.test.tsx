import { render, screen } from '@testing-library/react'
import { TopSpendingDay } from './TopSpendingDay'

const n = (s: string | null) => (s ?? '').replace(/[  ]/g, ' ')

describe('TopSpendingDay', () => {
  it('muestra como máximo 3 categorías y resume el resto', () => {
    const categories = [70, 60, 50, 40, 30, 20, 10].map((e, i) => ({ categoryId: `c${i}`, name: `Cat ${i}`, icon: null, cents: e * 100 }))
    render(<TopSpendingDay day={{ date: '2026-02-03', cents: 28000, categories }} onSelect={() => {}} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('Cat 3')).not.toBeInTheDocument()
    expect(n(screen.getByText(/categorías más/).textContent)).toBe('y 4 categorías más · 100,00 €')
  })

  it('sin pasar del máximo no añade resumen', () => {
    render(<TopSpendingDay day={{ date: '2026-02-03', cents: 1000, categories: [{ categoryId: 'a', name: 'A', icon: null, cents: 1000 }] }} onSelect={() => {}} />)
    expect(screen.queryByText(/más ·/)).not.toBeInTheDocument()
  })
})
