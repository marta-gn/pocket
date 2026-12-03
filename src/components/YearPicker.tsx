interface Props {
  year: number
  onChange: (year: number) => void
}

export function YearPicker({ year, onChange }: Props) {
  const btn = 'rounded-xl px-2 py-1 text-slate-600 hover:bg-slate-100'
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white">
      <button type="button" aria-label="Año anterior" className={btn} onClick={() => onChange(year - 1)}>‹</button>
      <span className="min-w-12 text-center font-medium tabular-nums" aria-live="polite">{year}</span>
      <button type="button" aria-label="Año siguiente" className={btn} onClick={() => onChange(year + 1)}>›</button>
    </div>
  )
}
