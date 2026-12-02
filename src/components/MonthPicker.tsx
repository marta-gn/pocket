import { MONTHS_ES, shiftMonth } from '../domain/dates'

/** ‹ Mes Año › for a 'YYYY-MM' month. */
export function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const btn = 'rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100'
  const label = `${MONTHS_ES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`
  return (
    <div className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white">
      <button type="button" aria-label="Mes anterior" className={btn} onClick={() => onChange(shiftMonth(month, -1))}>‹</button>
      <span className="min-w-32 text-center font-medium" aria-live="polite">{label}</span>
      <button type="button" aria-label="Mes siguiente" className={btn} onClick={() => onChange(shiftMonth(month, 1))}>›</button>
    </div>
  )
}
