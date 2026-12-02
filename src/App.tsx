import { createBrowserRouter, Navigate } from 'react-router'
import { RequireAuth } from './auth/RequireAuth'
import { Layout } from './components/Layout'
import LoginPage from './pages/LoginPage'

// Pages load on demand: keeps charts (Recharts) and the importer out of the initial bundle.
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <RequireAuth><Layout /></RequireAuth>,
    children: [
      { index: true, lazy: page(() => import('./pages/DashboardPage')) },
      { path: 'movimientos', lazy: page(() => import('./pages/MovimientosPage')) },
      { path: 'resumen', lazy: page(() => import('./pages/ResumenPage')) },
      { path: 'carteras', lazy: page(() => import('./pages/CarterasPage')) },
      { path: 'categorias', lazy: page(() => import('./pages/CategoriasPage')) },
      { path: 'presupuestos', lazy: page(() => import('./pages/PresupuestosPage')) },
      { path: 'importar', lazy: page(() => import('./pages/ImportarPage')) },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
