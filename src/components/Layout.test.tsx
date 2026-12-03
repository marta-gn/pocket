import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { Layout } from './Layout'
import { WithAuth, fakeSession, makeAuth } from '../test/authContext'

function renderLayout(auth = makeAuth({ session: fakeSession })) {
  const router = createMemoryRouter(
    [{ path: '/', element: <Layout />, children: [
      { index: true, element: <p>página inicio</p> },
      { path: 'carteras', element: <p>página carteras</p> },
    ] }],
    { initialEntries: ['/'] },
  )
  render(<WithAuth value={auth}><RouterProvider router={router} /></WithAuth>)
  return auth
}

describe('Layout', () => {
  it('muestra la navegación de escritorio sin Recurrentes', () => {
    renderLayout()
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    for (const label of ['Resumen mensual', 'Movimientos', 'Resumen anual', 'Carteras', 'Categorías', 'Presupuestos', 'Importar']) {
      expect(nav.getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(nav.queryByRole('link', { name: 'Recurrentes' })).not.toBeInTheDocument()
  })

  it('renderiza la página hija y navega', async () => {
    renderLayout()
    expect(screen.getByText('página inicio')).toBeInTheDocument()
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    await userEvent.click(nav.getByRole('link', { name: 'Carteras' }))
    expect(screen.getByText('página carteras')).toBeInTheDocument()
  })

  it('muestra el usuario con su inicial', () => {
    renderLayout()
    expect(screen.getAllByText('a@test.local')[0]).toHaveAttribute('title', 'a@test.local')
    expect(screen.getAllByText('A')[0]).toBeInTheDocument()
  })

  it('cierra sesión', async () => {
    const auth = renderLayout()
    await userEvent.click(screen.getAllByRole('button', { name: 'Cerrar sesión' })[0])
    expect(auth.signOut).toHaveBeenCalled()
  })
})
