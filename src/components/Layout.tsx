import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/context";

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: string;
}

const NAV: NavItem[] = [
  { to: "/", label: "Resumen del mes", short: "Inicio", icon: "📊" },
  { to: "/movimientos", label: "Movimientos", short: "Movim.", icon: "💸" },
  { to: "/resumen", label: "Resumen anual", short: "Anual", icon: "📅" },
  { to: "/carteras", label: "Carteras", short: "Carteras", icon: "👛" },
  { to: "/categorias", label: "Categorías", short: "Categorías", icon: "🏷️" },
  { to: "/presupuestos", label: "Presupuestos", short: "Presup.", icon: "🎯" },
  { to: "/importar", label: "Importar", short: "Importar", icon: "📥" },
];
const MOBILE_MAIN = NAV.slice(0, 4);
const MOBILE_MORE = NAV.slice(4);

const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
    isActive ? "bg-slate-800 text-white" : "text-slate-700 hover:bg-slate-100"
  }`;

const barLink = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? "text-slate-900 font-semibold" : "text-slate-500"}`;

export function Layout() {
  const { session, signOut } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex md:h-dvh md:sticky md:top-0">
        <p className="mb-6 px-3 text-xl font-bold">Finanzas</p>
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={sideLink}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-3">
          <p className="truncate px-3 text-xs text-slate-500">
            {session?.user.email}
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 pb-24 md:p-8">
        <Outlet />
      </main>

      {/* Mobile bottom bar */}
      <nav
        aria-label="Móvil"
        className="fixed inset-x-0 bottom-0 flex border-t border-slate-200 bg-white md:hidden"
      >
        {MOBILE_MAIN.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={barLink}
            onClick={() => setMoreOpen(false)}
          >
            <span aria-hidden className="text-lg">
              {item.icon}
            </span>
            {item.short}
          </NavLink>
        ))}
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          className="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs text-slate-500"
        >
          <span aria-hidden className="text-lg">
            ⋯
          </span>
          Más
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-x-0 bottom-14 z-10 border-t border-slate-200 bg-white p-2 shadow-lg md:hidden">
          {MOBILE_MORE.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={sideLink}
              onClick={() => setMoreOpen(false)}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
