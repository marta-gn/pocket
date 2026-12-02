import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../auth/context'

export default function LoginPage() {
  const { session, signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = mode === 'login' ? await signIn(email, password) : await signUp(email, password)
    setBusy(false)
    if (error) {
      setError(mode === 'login' ? 'Email o contraseña incorrectos' : `No se pudo crear la cuenta: ${error.message}`)
    }
  }

  const input = 'w-full rounded-md border border-slate-300 px-3 py-2 focus:border-slate-500 focus:outline-none'

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">{mode === 'login' ? 'Finanzas' : 'Crear cuenta'}</h1>
        <label className="block space-y-1">
          <span className="text-sm text-slate-600">Email</span>
          <input type="email" required autoComplete="email" className={input}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-slate-600">Contraseña</span>
          <input type="password" required minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={input}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy}
          className="w-full rounded-md bg-slate-800 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-50">
          {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
        </button>
        {import.meta.env.DEV && (
          <button type="button" className="w-full text-sm text-slate-600 underline"
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null) }}>
            {mode === 'login' ? 'Crear cuenta' : 'Ya tengo cuenta'}
          </button>
        )}
      </form>
    </main>
  )
}
