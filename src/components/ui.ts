/** Shared Tailwind class strings so pages stay visually consistent. */
export const ui = {
  input: 'rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-slate-500 focus:outline-none',
  btnPrimary: 'rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50',
  btnSecondary: 'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50',
  btnGhost: 'rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-30',
  btnDanger: 'rounded px-2 py-1 text-sm text-red-600 hover:bg-red-50',
  label: 'block space-y-1',
  labelText: 'text-sm text-slate-600',
  error: 'text-sm text-red-600',
} as const
