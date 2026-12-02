import type { KeyboardEvent, ReactNode } from 'react'
import type { Pivot } from '../../domain/pivot'
import { MONTHS_ES, monthRange, monthsElapsed, yearRange } from '../../domain/dates'
import { formatEUR, formatPercent } from '../../domain/money'
import { IconLabel } from '../../components/IconLabel'

export type CellTarget =
  | { categoryId: string; from: string; to: string }
  | { groupId: string; from: string; to: string }

interface Props {
  pivot: Pivot
  year: number
  today: string
  onCellClick: (target: CellTarget) => void
}

const MONTHS = MONTHS_ES.map((_, i) => i)
const stickyCol = 'sticky left-0 z-10 bg-inherit'

/** Blank for 0, like the Excel. */
const money = (cents: number) => (cents === 0 ? '' : formatEUR(cents))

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
      className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${go ? 'cursor-pointer hover:bg-sky-50 hover:underline focus:outline-2 focus:outline-sky-400' : ''} ${className}`}
      onClick={go}
      onKeyDown={onKey}
      tabIndex={go ? 0 : undefined}
    >
      {children ?? money(cents)}
    </td>
  )
}

export function PivotTable({ pivot, year, today, onCellClick }: Props) {
  const currentMonth0 = Number(today.slice(0, 4)) === year ? Number(today.slice(5, 7)) - 1 : -1
  const elapsed = monthsElapsed(year, today)
  const average = (total: number) => (elapsed === 0 ? 0 : Math.round(total / elapsed))
  const monthCls = (m: number) => (m === currentMonth0 ? 'bg-amber-50/70' : '')

  const year_ = yearRange(year)

  return (
    <div className="overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm max-h-[calc(100dvh-10rem)]">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="sticky top-0 z-20 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className={`${stickyCol} bg-slate-50 px-3 py-2 text-left font-medium`}>Categoría</th>
            {MONTHS.map((m) => (
              <th key={m} scope="col" aria-current={m === currentMonth0 ? 'date' : undefined}
                className={`px-3 py-2 text-right font-medium ${m === currentMonth0 ? 'bg-amber-100 text-amber-900' : ''}`}>
                {MONTHS_ES[m]}
              </th>
            ))}
            <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Media</th>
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
              <tr key={category.id} className={`bg-white ${category.archived ? 'text-slate-400' : ''}`}>
                <th scope="row" className={`${stickyCol} bg-white px-3 py-1.5 text-left font-normal whitespace-nowrap`}>
                  <IconLabel item={category} />
                </th>
                {months.map((cents, m) => (
                  <Cell key={m} cents={cents} className={monthCls(m)}
                    target={{ categoryId: category.id, ...monthRange(year, m) }} onCellClick={onCellClick} />
                ))}
                <Cell cents={total} className="font-medium" target={{ categoryId: category.id, ...year_ }} onCellClick={onCellClick} />
                <Cell cents={average(total)} className="text-slate-500" />
              </tr>
            ))}
            <tr className="bg-white font-semibold">
              <th scope="row" className={`${stickyCol} border-b border-slate-200 bg-white px-3 py-1.5 text-left whitespace-nowrap`}>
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

        <tfoot className="bg-slate-50 font-semibold">
          <SummaryRow label="Total ingresos" values={pivot.incomeByMonth} total={pivot.incomeTotal} average={average} monthCls={monthCls} />
          <SummaryRow label="Total gastos" values={pivot.expenseByMonth} total={pivot.expenseTotal} average={average} monthCls={monthCls} />
          <SummaryRow label="Ahorro" values={pivot.savingsByMonth} total={pivot.savingsTotal} average={average} monthCls={monthCls} signed />
          <tr>
            <th scope="row" className={`${stickyCol} bg-slate-50 px-3 py-1.5 text-left`}>% ahorro</th>
            {pivot.savingsByMonth.map((s, m) => (
              <td key={m} className={`px-3 py-1.5 text-right tabular-nums ${monthCls(m)}`}>
                {pivot.incomeByMonth[m] > 0 ? formatPercent(s / pivot.incomeByMonth[m]) : ''}
              </td>
            ))}
            <td className="px-3 py-1.5 text-right tabular-nums">
              {pivot.incomeTotal > 0 ? formatPercent(pivot.savingsTotal / pivot.incomeTotal) : ''}
            </td>
            <td />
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
    signed && cents < 0 ? <span className="text-red-600">{formatEUR(cents)}</span> : money(cents)
  return (
    <tr>
      <th scope="row" className={`${stickyCol} bg-slate-50 px-3 py-1.5 text-left whitespace-nowrap`}>{label}</th>
      {values.map((v, m) => (
        <td key={m} className={`px-3 py-1.5 text-right whitespace-nowrap tabular-nums ${monthCls(m)}`}>{fmt(v)}</td>
      ))}
      <td className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums">{fmt(total)}</td>
      <td className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums text-slate-500">{fmt(average(total))}</td>
    </tr>
  )
}
