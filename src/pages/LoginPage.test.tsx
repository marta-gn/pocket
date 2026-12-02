import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import LoginPage from './LoginPage'
import { WithAuth, fakeSession, makeAuth } from '../test/authContext'
import type { AuthValue } from '../auth/context'

function renderLogin(auth: AuthValue) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      { path: '/', element: <p>inicio</p> },
    ],
    { initialEntries: ['/login'] },
  )
  render(<WithAuth value={auth}><RouterProvider router={router} /></WithAuth>)
}

describe('LoginPage', () => {
  it('llama a signIn con email y contraseña', async () => {
    const auth = makeAuth()
    renderLogin(auth)
    await userEvent.type(screen.getByLabelText('Email'), 'a@test.local')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.signIn).toHaveBeenCalledWith('a@test.local', 'secreto123')
  })

  it('muestra error en español si las credenciales fallan', async () => {
    const auth = makeAuth({ signIn: vi.fn().mockResolvedValue({ error: new Error('Invalid login credentials') }) })
    renderLogin(auth)
    await userEvent.type(screen.getByLabelText('Email'), 'a@test.local')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mal')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Email o contraseña incorrectos')).toBeInTheDocument()
  })

  it('redirige a / si ya hay sesión', () => {
    renderLogin(makeAuth({ session: fakeSession }))
    expect(screen.getByText('inicio')).toBeInTheDocument()
  })
})
