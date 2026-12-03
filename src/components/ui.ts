/** Shared Tailwind class strings so pages stay visually consistent. */
export const ui = {
  input: 'rounded-xl border border-transparent bg-slate-100 px-3 py-2 focus:border-slate-400 focus:outline-none',
  btnPrimary: 'rounded-full bg-slate-800 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50',
  btnSecondary: 'rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50',
  btnGhost: 'rounded-full px-2.5 py-1 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-30',
  btnDanger: 'rounded-full px-2.5 py-1 text-sm text-red-600 hover:bg-red-50',
  /** Round icon-only button (the ↗ / settings circles of the design). */
  btnIcon: 'flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50',
  card: 'rounded-3xl bg-white',
  label: 'block space-y-1',
  labelText: 'text-sm text-slate-600',
  error: 'text-sm text-red-600',
} as const
