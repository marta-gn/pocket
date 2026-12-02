import type { BudgetLevel } from '../domain/budget'

const COLORS: Record<BudgetLevel, string> = {
  ok: 'bg-emerald-600',
  warning: 'bg-amber-500',
  over: 'bg-red-600',
}

/** Horizontal bar capped at 100 %; colour by budget level. */
export function ProgressBar({ ratio, level, label }: { ratio: number; level: BudgetLevel; label: string }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 1)) * 100
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
      className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${COLORS[level]}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
