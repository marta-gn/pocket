import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { RequireAuth } from './RequireAuth'
import { WithAuth, fakeSession, makeAuth } from '../test/authContext'
import type { AuthValue } from './context'

function renderAt(auth: AuthValue) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <p>pantalla login</p> },
      { path: '/', element: <RequireAuth><p>contenido privado</p></RequireAuth> },
    ],
    { initialEntries: ['/'] },
  )
  render(<WithAuth value={auth}><RouterProvider router={router} /></WithAuth>)
}

describe('RequireAuth', () => {
  it('muestra un spinner mientras carga', () => {
    renderAt(makeAuth({ loading: true }))
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
  })

  it('redirige a /login sin sesión', () => {
    renderAt(makeAuth())
    expect(screen.getByText('pantalla login')).toBeInTheDocument()
  })

  it('muestra el contenido con sesión', () => {
    renderAt(makeAuth({ session: fakeSession }))
    expect(screen.getByText('contenido privado')).toBeInTheDocument()
  })
})
