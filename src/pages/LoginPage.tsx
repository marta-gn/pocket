import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../auth/context'
import { Icon } from '../components/Icon'
import { PocketWordmark } from '../components/PocketLogo'
import type { IconName } from '../components/iconFont'
import { ThemeToggle } from '../theme/ThemeToggle'

type Mode = 'login' | 'signup'

const COPY: Record<Mode, { title: string; submit: string; busy: string }> = {
  login: { title: 'Inicia sesión', submit: 'Entrar', busy: 'Entrando…' },
  signup: { title: 'Crear cuenta', submit: 'Crear cuenta', busy: 'Creando cuenta…' },
}

export default function LoginPage() {
  const { session, signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [mode, setMode] = useState<Mode>('login')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const ids = useId()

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

  const copy = COPY[mode]

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-slate-50 px-4 py-10 text-slate-900">
      <h1>
        <PocketWordmark className="text-5xl" logoClassName="size-14" />
      </h1>

      <form onSubmit={onSubmit}
        className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-semibold">{copy.title}</h2>

        <Field id={`${ids}-email`} label="Email" icon="mail">
          <input id={`${ids}-email`} type="email" required autoComplete="email" placeholder="tu@email.com"
            className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>

        <Field id={`${ids}-password`} label="Contraseña" icon="lock"
          trailing={
            <button type="button" onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex items-center rounded-r-md px-3 text-slate-400 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-slate-500">
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-xl" />
            </button>
          }>
          <input id={`${ids}-password`} type={showPassword ? 'text' : 'password'} required minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder={mode === 'signup' ? 'Mínimo 6 caracteres' : undefined}
            className={`${inputClass} pr-11`} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            <Icon name="error" className="text-lg leading-5" />
            {error}
          </p>
        )}

        <button type="submit" disabled={busy}
          className="w-full rounded-md bg-slate-800 py-2.5 font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 disabled:opacity-50">
          {busy ? copy.busy : copy.submit}
        </button>

        {import.meta.env.DEV && (
          <p className="text-center text-sm text-slate-500">
            {mode === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
            <button type="button" className="font-medium text-slate-800 underline-offset-2 hover:underline"
              onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null) }}>
              {mode === 'login' ? 'Crear cuenta' : 'Inicia sesión'}
            </button>
          </p>
        )}
      </form>

      <div className="w-48">
        <ThemeToggle />
      </div>
    </main>
  )
}

const inputClass =
  'w-full rounded-md border border-slate-300 bg-white py-2 pl-10 pr-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200'

/** Labelled input with a leading icon; `trailing` sits inside the input's right edge. */
function Field({ id, label, icon, trailing, children }: {
  id: string; label: string; icon: IconName; trailing?: ReactNode; children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <Icon name={icon} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xl text-slate-400" />
        {children}
        {trailing}
      </div>
    </div>
  )
}
