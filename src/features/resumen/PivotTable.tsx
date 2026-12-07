import type { KeyboardEvent, ReactNode } from 'react'
import type { Pivot } from '../../domain/pivot'
import { MONTHS_ES, monthRange, monthsElapsed, yearRange } from '../../domain/dates'
import { formatEUR, formatEURWhole, formatPercent } from '../../domain/money'
import { IconLabel } from '../../components/IconLabel'

export type CellTarget =
  | { categoryId: string; from: string; to: string }
  | { groupId: string; from: string; to: string }

interface Props {
  pivot: Pivot
  year: number
  today: string
  onCellClick: (target: CellTarget) => void
  /** Clicking a category name shows it in the evolution chart. */
  onCategoryClick?: (categoryId: string) => void
}

const MONTHS = MONTHS_ES.map((_, i) => i)
/** First column stays put on horizontal scroll; the inset shadow is its right edge. */
const stickyCol = 'sticky left-0 z-10 bg-inherit shadow-[inset_-1px_0_0_var(--color-slate-200)]'

/** Blank for 0, like the Excel; whole euros so the 12 months fit (exact amount in the tooltip). */
const money = (cents: number) => (cents === 0 ? '' : formatEURWhole(cents))
const exact = (cents: number) => (cents === 0 ? undefined : formatEUR(cents))

/** A data cell; clickable (mouse + keyboard) when it has a value and a target. */
function Cell({ cents, target, onCellClick, className = '', children }: {
  cents: number; target?: CellTarget; onCellClick?: (t: CellTarget) => void; className?: string; children?: ReactNode
}) {
  const go = target && cents !== 0 && onCellClick ? () => onCellClick(target) : undefined
  const onKey = (e: KeyboardEvent) => {
    if (go && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go() }
  }
  return (
    <td
      title={exact(cents)}
      className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${go ? 'cursor-pointer hover:bg-sky-50 hover:underline focus:outline-2 focus:outline-sky-400' : ''} ${className}`}
      onClick={go}
      onKeyDown={onKey}
      tabIndex={go ? 0 : undefined}
    >
      {children ?? money(cents)}
    </td>
  )
}

export function PivotTable({ pivot, year, today, onCellClick, onCategoryClick }: Props) {
  const currentMonth0 = Number(today.slice(0, 4)) === year ? Number(today.slice(5, 7)) - 1 : -1
  const elapsed = monthsElapsed(year, today)
  const average = (total: number) => (elapsed === 0 ? 0 : Math.round(total / elapsed))
  const monthCls = (m: number) => (m === currentMonth0 ? 'bg-amber-50/70' : '')
  /** Months still to come this year: nothing to show yet, so their headers fade. */
  const isFuture = (m: number) => m >= elapsed

  const year_ = yearRange(year)

  return (
    <div className="overflow-auto rounded-3xl bg-white max-h-[calc(100dvh-10rem)]">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="sticky top-0 z-20 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className={`${stickyCol} rounded-tl-3xl bg-slate-50 px-3 py-2 text-left font-medium`}>Categoría</th>
            {MONTHS.map((m) => (
              <th key={m} scope="col" aria-current={m === currentMonth0 ? 'date' : undefined}
                aria-label={MONTHS_ES[m]} title={MONTHS_ES[m]}
                className={`px-3 py-2 text-right font-medium ${m === currentMonth0 ? 'bg-amber-100 text-amber-900' : isFuture(m) ? 'text-slate-300' : ''}`}>
                {MONTHS_ES[m].slice(0, 3)}
              </th>
            ))}
            <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
            <th scope="col" className="rounded-tr-3xl px-3 py-2 text-right font-medium">Media</th>
          </tr>
        </thead>

        {pivot.sections.map(({ group, rows, subtotal, subtotalTotal }) => (
          <tbody key={group.id}>
            <tr className="bg-slate-100">
              <th scope="rowgroup" colSpan={15} className="sticky left-0 bg-slate-100 px-3 py-1.5 text-left font-semibold text-slate-700">
                {group.name}
              </th>
            </tr>
            {rows.map(({ category, months, total }) => (
              <tr key={category.id} className={`group bg-white hover:bg-slate-50 ${category.archived ? 'text-slate-400' : ''}`}>
                <th scope="row" className={`${stickyCol} bg-white group-hover:bg-slate-50 px-3 py-1.5 text-left font-normal whitespace-nowrap`}>
                  {onCategoryClick
                    ? <button type="button" title="Ver evolución por años" onClick={() => onCategoryClick(category.id)}
                        className="rounded-md text-left hover:underline focus:outline-2 focus:outline-sky-400">
                        <IconLabel item={category} />
                      </button>
                    : <IconLabel item={category} />}
                </th>
                {months.map((cents, m) => (
                  <Cell key={m} cents={cents} className={monthCls(m)}
                    target={{ categoryId: category.id, ...monthRange(year, m) }} onCellClick={onCellClick} />
                ))}
                <Cell cents={total} className="font-medium" target={{ categoryId: category.id, ...year_ }} onCellClick={onCellClick} />
                <Cell cents={average(total)} className="text-slate-500" />
              </tr>
            ))}
            <tr className="group bg-white font-semibold hover:bg-slate-50">
              <th scope="row" className={`${stickyCol} border-b border-slate-200 bg-white group-hover:bg-slate-50 px-3 py-1.5 text-left whitespace-nowrap`}>
                Total {group.name}
              </th>
              {subtotal.map((cents, m) => (
                <Cell key={m} cents={cents} className={`border-b border-slate-200 ${monthCls(m)}`}
                  target={{ groupId: group.id, ...monthRange(year, m) }} onCellClick={onCellClick} />
              ))}
              <Cell cents={subtotalTotal} className="border-b border-slate-200" target={{ groupId: group.id, ...year_ }} onCellClick={onCellClick} />
              <Cell cents={average(subtotalTotal)} className="border-b border-slate-200 text-slate-500" />
            </tr>
          </tbody>
        ))}

        {/* Pinned to the bottom so the year's totals stay in view while scrolling the categories. */}
        <tfoot className="sticky bottom-0 z-20 bg-slate-50 font-semibold shadow-[0_-1px_0_var(--color-slate-200)]">
          <SummaryRow label="Total ingresos" values={pivot.incomeByMonth} total={pivot.incomeTotal} average={average} monthCls={monthCls} />
          <SummaryRow label="Total gastos" values={pivot.expenseByMonth} total={pivot.expenseTotal} average={average} monthCls={monthCls} />
          <SummaryRow label="Ahorro" values={pivot.savingsByMonth} total={pivot.savingsTotal} average={average} monthCls={monthCls} signed />
          <tr>
            <th scope="row" className={`${stickyCol} rounded-bl-3xl bg-slate-50 px-3 py-1.5 text-left`}>% ahorro</th>
            {pivot.savingsByMonth.map((s, m) => (
              <td key={m} className={`px-3 py-1.5 text-right tabular-nums ${monthCls(m)}`}>
                {pivot.incomeByMonth[m] > 0 ? formatPercent(s / pivot.incomeByMonth[m]) : ''}
              </td>
            ))}
            <td className="px-3 py-1.5 text-right tabular-nums">
              {pivot.incomeTotal > 0 ? formatPercent(pivot.savingsTotal / pivot.incomeTotal) : ''}
            </td>
            <td className="rounded-br-3xl" />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function SummaryRow({ label, values, total, average, monthCls, signed = false }: {
  label: string; values: number[]; total: number; average: (t: number) => number
  monthCls: (m: number) => string; signed?: boolean
}) {
  const fmt = (cents: number) =>
    signed && cents < 0 ? <span className="text-red-600">{formatEURWhole(cents)}</span> : money(cents)
  return (
    <tr>
      <th scope="row" className={`${stickyCol} bg-slate-50 px-3 py-1.5 text-left whitespace-nowrap`}>{label}</th>
      {values.map((v, m) => (
        <td key={m} title={exact(v)} className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${monthCls(m)}`}>{fmt(v)}</td>
      ))}
      <td title={exact(total)} className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums">{fmt(total)}</td>
      <td title={exact(average(total))} className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums text-slate-500">{fmt(average(total))}</td>
    </tr>
  )
}
