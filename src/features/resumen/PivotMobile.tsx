import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Pivot } from '../../domain/pivot'
import { MONTHS_ES, monthRange, monthsElapsed, yearRange } from '../../domain/dates'
import { formatEUR, formatPercent } from '../../domain/money'
import { IconLabel } from '../../components/IconLabel'
import type { CellTarget } from './PivotTable'

interface Props {
  pivot: Pivot
  year: number
  today: string
  onCellClick: (target: CellTarget) => void
}

/** 0–11 = a month, 'year' = the whole year. */
type Period = number | 'year'

/**
 * Mobile version of the year summary: instead of the 15-column table, one period at a time
 * (a month, or the whole year with its monthly average) as cards per group.
 * Zero rows are left out; every amount opens Movimientos like the table's cells.
 */
export function PivotMobile({ pivot, year, today, onCellClick }: Props) {
  const currentMonth0 = Number(today.slice(0, 4)) === year ? Number(today.slice(5, 7)) - 1 : -1
  const [period, setPeriod] = useState<Period>(currentMonth0 >= 0 ? currentMonth0 : 'year')
  const elapsed = monthsElapsed(year, today)
  const range = period === 'year' ? yearRange(year) : monthRange(year, period)
  const pick = (months: number[], total: number) => (period === 'year' ? total : months[period])
  const average = (total: number) => (elapsed === 0 ? 0 : Math.round(total / elapsed))

  const income = pick(pivot.incomeByMonth, pivot.incomeTotal)
  const expense = pick(pivot.expenseByMonth, pivot.expenseTotal)
  const savings = pick(pivot.savingsByMonth, pivot.savingsTotal)
  const periodLabel = period === 'year' ? `Año ${year}` : `${MONTHS_ES[period]} ${year}`

  const sections = pivot.sections
    .map((s) => ({ ...s, value: pick(s.subtotal, s.subtotalTotal), rows: s.rows.filter((r) => pick(r.months, r.total) !== 0) }))
    .filter((s) => s.rows.length > 0)

  return (
    <div className="space-y-4">
      <PeriodChips period={period} onChange={setPeriod} currentMonth0={currentMonth0} />

      <section aria-label={`Totales · ${periodLabel}`} className="grid grid-cols-2 gap-2">
        <Stat label="Ingresos" value={formatEUR(income)} className="text-emerald-600" />
        <Stat label="Gastos" value={formatEUR(expense)} className="text-red-600" />
        <Stat label="Ahorro" value={formatEUR(savings)} className={savings < 0 ? 'text-red-600' : ''} />
        <Stat label="% ahorro" value={income > 0 ? formatPercent(savings / income) : '—'} />
      </section>

      {sections.length === 0 && <p className="py-8 text-center text-slate-500">Sin movimientos en {periodLabel.toLowerCase()}</p>}

      {sections.map(({ group, rows, value }) => (
        <section key={group.id} aria-label={group.name} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <Row onClick={() => onCellClick({ groupId: group.id, ...range })} className="bg-slate-100 font-semibold text-slate-700"
            label={group.name} amount={value} sub={period === 'year' ? average(value) : undefined} />
          <ul className="divide-y divide-slate-100">
            {rows.map(({ category, months, total }) => {
              const v = pick(months, total)
              return (
                <li key={category.id} className={category.archived ? 'text-slate-400' : ''}>
                  <Row onClick={() => onCellClick({ categoryId: category.id, ...range })}
                    label={<IconLabel item={category} />} amount={v} sub={period === 'year' ? average(v) : undefined} />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

function PeriodChips({ period, onChange, currentMonth0 }: { period: Period; onChange: (p: Period) => void; currentMonth0: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [period])

  const chip = (p: Period, text: string, label: string) => {
    const on = p === period
    return (
      <button key={p} type="button" aria-pressed={on} aria-label={label} onClick={() => onChange(p)}
        aria-current={p === currentMonth0 ? 'date' : undefined}
        className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
          on ? 'border-slate-800 bg-slate-800 text-white'
            : `border-slate-300 bg-white text-slate-600 ${p === currentMonth0 ? 'ring-1 ring-amber-300' : ''}`
        }`}>
        {text}
      </button>
    )
  }

  return (
    <div ref={ref} role="group" aria-label="Periodo" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {chip('year', 'Año', 'Año completo')}
      {MONTHS_ES.map((name, m) => chip(m, name.slice(0, 3), name))}
    </div>
  )
}

function Stat({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-0.5 truncate font-semibold tabular-nums ${className}`}>{value}</div>
    </div>
  )
}

function Row({ label, amount, sub, onClick, className = '' }: {
  label: ReactNode; amount: number; sub?: number; onClick: () => void; className?: string
}) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left active:bg-slate-50 ${className}`}>
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block">{formatEUR(amount)}</span>
        {sub !== undefined && <span className="block text-xs font-normal text-slate-500">{formatEUR(sub)}/mes</span>}
      </span>
    </button>
  )
}
