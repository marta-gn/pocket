import { IconLabel } from '../../components/IconLabel'
import { formatLongDayES } from '../../domain/dates'
import { formatEUR, formatPercent } from '../../domain/money'
import type { TopDay } from '../../domain/stats'

/** Keeps the panel no taller than the "Gastos por categoría" one beside it. */
const MAX_CATEGORIES = 3

/**
 * KPI "día de más gasto del mes": the day's total and what it was spent on. `day` is undefined
 * while loading and null when the month has no expenses. Clicking a category opens its movements
 * of that day.
 */
export function TopSpendingDay({ day, onSelect }: {
  day: TopDay | null | undefined
  onSelect: (date: string, categoryId: string) => void
}) {
  if (day === undefined) return <p className="py-8 text-center text-sm text-slate-400">Cargando…</p>
  if (day === null) return <p className="py-8 text-center text-sm text-slate-400">Sin gastos este mes</p>
  const hidden = day.categories.slice(MAX_CATEGORIES)

  return (
    <div className="space-y-4">
      <div>
        <p className="text-3xl font-semibold tabular-nums">{formatEUR(day.cents)}</p>
        <p className="mt-1 text-sm text-slate-500">{formatLongDayES(day.date)}</p>
      </div>
      <ul className="space-y-2 text-sm" aria-label="Categorías de ese día">
        {day.categories.slice(0, MAX_CATEGORIES).map((c) => {
          const share = day.cents ? c.cents / day.cents : 0
          const content = (
            <>
              <span className="flex items-center gap-2">
                <IconLabel item={c} className="flex-1 text-left" />
                <span className="tabular-nums">{formatEUR(c.cents)}</span>
                <span className="w-12 text-right text-slate-500 tabular-nums">{formatPercent(share)}</span>
              </span>
              <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-[var(--chart-expense)]" style={{ width: `${share * 100}%` }} />
              </span>
            </>
          )
          return (
            <li key={c.categoryId ?? 'sin'}>
              {c.categoryId ? (
                <button type="button" onClick={() => onSelect(day.date, c.categoryId!)}
                  className="block w-full rounded px-1 py-0.5 hover:bg-slate-50">{content}</button>
              ) : (
                <div className="px-1 py-0.5">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
      {hidden.length > 0 && (
        <p className="px-1 text-xs text-slate-500 tabular-nums">
          y {hidden.length} {hidden.length === 1 ? 'categoría más' : 'categorías más'} · {formatEUR(hidden.reduce((s, c) => s + c.cents, 0))}
        </p>
      )}
    </div>
  )
}
