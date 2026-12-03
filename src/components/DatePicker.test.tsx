import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { DatePicker } from './DatePicker'

vi.mock('../domain/dates', async (orig) => ({ ...(await orig<object>()), todayMadrid: () => '2026-03-18' }))

function setup(initial = '2026-03-05', clearable = false) {
  const onChange = vi.fn()
  function Harness() {
    const [v, setV] = useState(initial)
    return <DatePicker aria-label="Fecha" clearable={clearable} value={v} onChange={(d) => { setV(d); onChange(d) }} />
  }
  render(<Harness />)
  return onChange
}

const open = () => userEvent.click(screen.getByRole('button', { name: 'Abrir calendario' }))

describe('DatePicker', () => {
  it('abre en el mes del valor, empezando en lunes, y elige un día', async () => {
    const onChange = setup()
    await open()
    expect(screen.getByText('Marzo 2026')).toBeInTheDocument()
    const cells = screen.getAllByRole('gridcell')
    expect(cells).toHaveLength(42)
    expect(cells[0]).toHaveAccessibleName('lunes, 23 de febrero de 2026')
    expect(screen.getByRole('gridcell', { name: /^jueves, 5 de marzo/ })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('gridcell', { name: /^viernes, 13 de marzo/ }))
    expect(onChange).toHaveBeenLastCalledWith('2026-03-13')
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-03-13')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('navega entre meses y con el teclado', async () => {
    const onChange = setup()
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ver mes siguiente' }))
    expect(screen.getByText('Abril 2026')).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: /^miércoles, 1 de abril/ })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByText('Marzo 2026')).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('2026-03-31')
  })

  it('Hoy, Borrar y Escape', async () => {
    const onChange = setup('', true)
    await open()
    expect(screen.getByRole('gridcell', { name: /^miércoles, 18 de marzo/ })).toHaveAttribute('aria-current', 'date')
    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(onChange).toHaveBeenLastCalledWith('2026-03-18')
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Borrar' }))
    expect(onChange).toHaveBeenLastCalledWith('')
    await open()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('se puede escribir la fecha', async () => {
    const onChange = setup()
    await userEvent.clear(screen.getByLabelText('Fecha'))
    await userEvent.type(screen.getByLabelText('Fecha'), '2026-04-01')
    expect(onChange).toHaveBeenLastCalledWith('2026-04-01')
  })
})
