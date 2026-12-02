import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from './context'

export function Spinner() {
  return (
    <div role="status" aria-label="Cargando" className="flex h-dvh items-center justify-center">
      <div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-700" />
    </div>
  )
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace />
  return children
}
