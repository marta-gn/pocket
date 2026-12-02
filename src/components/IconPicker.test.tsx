import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IconPicker } from './IconPicker'

describe('IconPicker', () => {
  it('marca el icono actual y permite elegir otro o quitarlo', async () => {
    const onChange = vi.fn()
    render(<IconPicker value="home" onChange={onChange} />)
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Icono: Casa')
    expect(screen.getByRole('option', { name: 'Casa' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('option', { name: 'Supermercado' }))
    expect(onChange).toHaveBeenLastCalledWith('shopping_cart')
    await userEvent.click(screen.getByRole('button', { name: 'Sin icono' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('sin icono, el botón de quitarlo está desactivado', () => {
    render(<IconPicker value={null} onChange={() => {}} />)
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Icono: sin icono')
    expect(screen.getByRole('button', { name: 'Sin icono' })).toBeDisabled()
  })
})
