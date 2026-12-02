import { useState } from 'react'
import { Pie, PieChart, ResponsiveContainer } from 'recharts'
import type { Slice } from '../../domain/stats'
import { formatEUR, formatPercent } from '../../domain/money'
import { displayName } from '../../domain/text'
import { colorSlices, type ColoredSlice } from './colors'

/** Labelled list that doubles as legend and table view (colour is never the only cue). */
export function ExpensesLegend({ slices, onSelect, onHover }: {
  slices: ColoredSlice[]
  onSelect: (categoryId: string) => void
  /** Index of the row under the pointer/focus, or null when it leaves. */
  onHover?: (index: number | null) => void
}) {
  const total = slices.reduce((s, x) => s + x.cents, 0)
  return (
    <ul className="space-y-1 text-sm">
      {slices.map((s, i) => {
        const content = (
          <>
            <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate text-left">{displayName(s)}</span>
            <span className="tabular-nums">{formatEUR(s.cents)}</span>
            <span className="w-12 text-right text-slate-500 tabular-nums">{formatPercent(total ? s.cents / total : 0)}</span>
          </>
        )
        return (
          <li key={s.categoryId ?? 'otros'}
            onMouseEnter={() => onHover?.(i)} onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(i)} onBlur={() => onHover?.(null)}>
            {s.categoryId ? (
              <button type="button" onClick={() => onSelect(s.categoryId!)}
                className="flex w-full items-center gap-2 rounded px-1 py-0.5 hover:bg-slate-50">{content}</button>
            ) : (
              <div className="flex items-center gap-2 px-1 py-0.5">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function ExpensesDonut({ slices, onSelect }: { slices: Slice[]; onSelect: (categoryId: string) => void }) {
  const [active, setActive] = useState<number | null>(null)
  const colored = colorSlices(slices)
  const total = slices.reduce((s, x) => s + x.cents, 0)
  if (total === 0) return <p className="py-8 text-center text-sm text-slate-400">Sin gastos este mes</p>

  const hovered = active != null ? colored[active] : null
  const data = colored.map((s) => ({ ...s, label: displayName(s), fill: s.color }))
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,14rem)_1fr]">
      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="cents" nameKey="label" innerRadius="62%" outerRadius="100%"
              paddingAngle={1} stroke="#fff" strokeWidth={2} isAnimationActive={false}
              onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(null)}
              onClick={(d) => { const id = (d.payload as ColoredSlice).categoryId; if (id) onSelect(id) }}
              className="cursor-pointer" />
          </PieChart>
        </ResponsiveContainer>
        {/* The hovered slice is shown here instead of a floating tooltip, which covered the total. */}
        <div data-testid="donut-center" aria-live="polite"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[22%] text-center">
          {hovered ? (
            <>
              <span className="max-w-full truncate text-xs text-slate-600">{displayName(hovered)}</span>
              <span className="font-semibold tabular-nums">{formatEUR(hovered.cents)}<span className="text-xs font-normal text-slate-500"> · {formatPercent(hovered.cents / total)}</span></span>
            </>
          ) : (
            <>
              <span className="text-xs text-slate-500">Total</span>
              <span className="font-semibold tabular-nums">{formatEUR(total)}</span>
            </>
          )}
        </div>
      </div>
      <ExpensesLegend slices={colored} onSelect={onSelect} onHover={setActive} />
    </div>
  )
}
