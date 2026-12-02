import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { MonthPoint } from '../../domain/stats'
import { formatEUR, formatEURCompact } from '../../domain/money'
import { CHART, TOOLTIP_STYLE } from './colors'

export function IncomeExpenseBars({ series }: { series: MonthPoint[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} barGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
          <YAxis width={64} tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }}
            tickFormatter={(v: number) => formatEURCompact(v)} />
          <Tooltip formatter={(v) => formatEUR(Number(v))} cursor={{ fill: CHART.cursor }} contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="ingresos" name="Ingresos" fill={CHART.income} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          <Bar dataKey="gastos" name="Gastos" fill={CHART.expense} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
