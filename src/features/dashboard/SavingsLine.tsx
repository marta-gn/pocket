import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { MonthPoint } from '../../domain/stats'
import { formatEUR, formatEURCompact } from '../../domain/money'
import { CHART, TOOLTIP_STYLE } from './colors'

/** Cumulative savings through the year, up to `lastMonth0` (future months are not drawn). */
export function SavingsLine({ series, lastMonth0 }: { series: MonthPoint[]; lastMonth0: number }) {
  const data = series.map((p) => ({ ...p, ahorroAcumulado: p.month0 <= lastMonth0 ? p.ahorroAcumulado : null }))
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
          <YAxis width={64} tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }}
            tickFormatter={(v: number) => formatEURCompact(v)} />
          <ReferenceLine y={0} stroke={CHART.axis} strokeDasharray="3 3" />
          <Tooltip formatter={(v) => formatEUR(Number(v))} contentStyle={TOOLTIP_STYLE} />
          <Line type="monotone" dataKey="ahorroAcumulado" name="Ahorro acumulado" stroke={CHART.savings}
            strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
