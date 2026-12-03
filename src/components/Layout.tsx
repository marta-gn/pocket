import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/context";
import { ThemeButton, ThemeToggle } from "../theme/ThemeToggle";
import { Icon } from "./Icon";
import { PocketLogo, PocketWordmark } from "./PocketLogo";
import { UserCard } from "./UserCard";
import type { IconName } from "./iconFont";

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: IconName;
}

const NAV: NavItem[] = [
  { to: "/", label: "Resumen mensual", short: "Inicio", icon: "dashboard" },
  { to: "/movimientos", label: "Movimientos", short: "Movim.", icon: "receipt_long" },
  { to: "/resumen", label: "Resumen anual", short: "Anual", icon: "calendar_month" },
  { to: "/carteras", label: "Carteras", short: "Carteras", icon: "account_balance_wallet" },
  { to: "/categorias", label: "Categorías", short: "Categorías", icon: "sell" },
  { to: "/presupuestos", label: "Presupuestos", short: "Presup.", icon: "savings" },
  { to: "/importar", label: "Importar", short: "Importar", icon: "upload_file" },
];
const MOBILE_MAIN = NAV.slice(0, 4);
const MOBILE_MORE = NAV.slice(4);

/** Whether the desktop sidebar shows labels; collapsed (icon rail) by default, remembered per browser. */
const SIDEBAR_KEY = "sidebar";
function readExpanded(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "expanded";
  } catch {
    return false;
  }
}

const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors ${
    isActive ? "bg-slate-800 text-white font-medium" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
  }`;

const railLink = ({ isActive }: { isActive: boolean }) =>
  `flex size-11 items-center justify-center rounded-2xl transition-colors ${
    isActive ? "bg-slate-800 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
  }`;

const barLink = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-xs ${
    isActive ? "text-slate-900 font-semibold" : "text-slate-500"
  }`;

export function Layout() {
  const { session, signOut } = useAuth();
  const email = session?.user.email;
  const [moreOpen, setMoreOpen] = useState(false);
  const [expanded, setExpanded] = useState(readExpanded);

  function toggleSidebar() {
    setExpanded((e) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, e ? "collapsed" : "expanded");
      } catch {
        /* private mode: the choice just won't persist */
      }
      return !e;
    });
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 md:flex">
      {/* Desktop sidebar: an icon rail that expands to show the labels. */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white py-5 md:sticky md:top-0 md:flex md:h-dvh dark:bg-[#111113] ${
          expanded ? "w-60 px-4" : "w-20 items-center px-2"
        }`}
      >
        <div className={`mb-8 flex h-9 items-center ${expanded ? "px-1" : "justify-center"}`}>
          {expanded ? (
            <PocketWordmark className="text-3xl" logoClassName="size-9" />
          ) : (
            <PocketLogo className="size-9 text-slate-900" />
          )}
        </div>

        {/* Collapse/expand handle: a small circle sitting on the sidebar's right border, level with the logo. */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-expanded={expanded}
          aria-label={expanded ? "Contraer menú" : "Expandir menú"}
          title={expanded ? "Contraer menú" : "Expandir menú"}
          className="absolute top-6.5 -right-3.5 z-10 flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-800 hover:text-white dark:bg-[#111113] dark:hover:bg-slate-800"
        >
          <Icon name={expanded ? "chevron_left" : "chevron_right"} className="text-lg" />
        </button>

        <nav aria-label="Principal" className={`flex flex-1 flex-col gap-2 ${expanded ? "" : "items-center"}`}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={expanded ? sideLink : railLink}
              aria-label={expanded ? undefined : item.label}
              title={expanded ? undefined : item.label}
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} filled={isActive} className="text-xl" />
                  {expanded && item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {expanded ? (
          <div className="space-y-2 pt-3">
            <div className="px-1">
              <ThemeToggle />
            </div>
            <UserCard email={email} onSignOut={() => void signOut()} />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 pt-3">
            <ThemeButton />
            <span
              title={email}
              className="flex size-10 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-white"
            >
              <span aria-hidden>{email?.trim().charAt(0).toUpperCase() || "?"}</span>
              <span className="sr-only" title={email}>{email}</span>
            </span>
            <button
              type="button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              onClick={() => void signOut()}
              className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <Icon name="logout" className="text-xl" />
            </button>
          </div>
        )}
      </aside>

      <main className="min-w-0 flex-1 p-4 pb-28 md:p-8">
        <Outlet />
      </main>

      {/* Mobile bottom bar: a floating pill. */}
      <nav
        aria-label="Móvil"
        className="fixed inset-x-3 bottom-3 z-20 flex rounded-full border border-slate-200 bg-white px-2 shadow-lg md:hidden"
      >
        {MOBILE_MAIN.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={barLink}
            onClick={() => setMoreOpen(false)}
          >
            {({ isActive }) => (
              <>
                <Icon name={item.icon} filled={isActive} className="text-2xl" />
                {item.short}
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          className="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs text-slate-500"
        >
          <Icon name="more_horiz" className="text-2xl" />
          Más
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-x-3 bottom-21 z-20 space-y-1 rounded-3xl border border-slate-200 bg-white p-3 shadow-lg md:hidden">
          {MOBILE_MORE.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={sideLink}
              onClick={() => setMoreOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} filled={isActive} className="text-xl" />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
          <div className="my-2 px-1">
            <ThemeToggle />
          </div>
          <UserCard email={email} onSignOut={() => void signOut()} />
        </div>
      )}
    </div>
  );
}
