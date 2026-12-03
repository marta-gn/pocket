import { Icon } from "./Icon";

/** Signed-in user (avatar with the email's initial + email) and the sign-out button, for the sidebar footer. */
export function UserCard({ email, onSignOut }: { email: string | undefined; onSignOut: () => void }) {
  const initial = email?.trim().charAt(0).toUpperCase() || "?";
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
      <div className="flex items-center gap-2.5 px-1 py-1">
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-white"
        >
          {initial}
        </span>
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Sesión iniciada</p>
          <p className="truncate text-sm font-medium text-slate-800" title={email}>
            {email}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        <Icon name="logout" className="text-lg" />
        Cerrar sesión
      </button>
    </div>
  );
}
