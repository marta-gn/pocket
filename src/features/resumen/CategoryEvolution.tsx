import { useMemo } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useCategoryTotals } from '../../api/totals'
import { CategorySelect } from '../../components/CategorySelect'
import { buildEvolution } from '../../domain/evolution'
import { MONTHS_ES } from '../../domain/dates'
import { formatEUR, formatEURCompact } from '../../domain/money'
import type { Category, Group } from '../../domain/types'
import { CATEGORICAL, CHART, TOOLTIP_STYLE } from '../dashboard/colors'

/** Color follows the year, not its position in the list: 2025 keeps its hue when 2027 appears. */
const yearColor = (year: number) => CATEGORICAL[year % CATEGORICAL.length]

interface Props {
  groups: Group[]
  categories: Category[]
  categoryId: string
  onCategoryChange: (id: string) => void
  /** The year picked at the top of the page: its line is drawn thicker. */
  year: number
  today: string
}

/** Year-over-year evolution of one category: x = month, one line per year. */
export function CategoryEvolution({ groups, categories, categoryId, onCategoryChange, year, today }: Props) {
  const category = categories.find((c) => c.id === categoryId)
  const kind = groups.find((g) => g.id === category?.group_id)?.kind ?? 'expense'
  const { data: totals = [], isLoading } = useCategoryTotals(categoryId)
  const evo = useMemo(() => buildEvolution(totals, kind, today), [totals, kind, today])

  return (
    <section aria-labelledby="category-evolution" className="space-y-4 rounded-3xl bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="category-evolution" className="font-semibold">Evolución por categoría</h2>
        <CategorySelect groups={groups} categories={categories} value={categoryId} onChange={onCategoryChange}
          aria-label="Categoría" className="text-sm" />
      </div>
      {isLoading ? <p className="py-8 text-center text-sm text-slate-400">Cargando…</p>
        : evo.years.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Sin movimientos en esta categoría</p>
        : (
          <>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evo.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
                  <YAxis width={64} tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }}
                    tickFormatter={(v: number) => formatEURCompact(v)} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: CHART.grid }}
                    labelFormatter={(_, payload) => MONTHS_ES[Number(payload?.[0]?.payload?.month0 ?? 0)]}
                    formatter={(v) => formatEUR(Number(v))}
                    itemSorter={(item) => -Number(item.dataKey)} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                  {evo.years.map((y) => (
                    <Line key={y} type="monotone" dataKey={String(y)} name={String(y)} stroke={yearColor(y)}
                      strokeWidth={y === year ? 3 : 2} dot={y === year ? { r: 4 } : false} activeDot={{ r: 5 }}
                      connectNulls={false} isAnimationActive={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <ul aria-label="Total por año" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
              {[...evo.years].reverse().map((y) => (
                <li key={y} className="flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ backgroundColor: yearColor(y) }} />
                  {y}: <span className="font-medium text-slate-900">{formatEUR(evo.totals[y])}</span>
                </li>
              ))}
            </ul>
          </>
        )}
    </section>
  )
}
