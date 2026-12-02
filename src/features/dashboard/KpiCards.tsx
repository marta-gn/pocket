import { shiftMonth } from '../../domain/dates'
import { formatEUR, formatPercent } from '../../domain/money'
import { monthKpis } from '../../domain/stats'
import type { MonthlyTotal } from '../../domain/types'

const signed = (cents: number) => (cents > 0 ? `+${formatEUR(cents)}` : formatEUR(cents))

function Card({ title, value, delta }: { title: string; value: string; delta?: string }) {
  return (
    <div role="group" aria-label={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {delta && <p className="mt-1 text-xs text-slate-500 tabular-nums">{delta}</p>}
    </div>
  )
}

/** Ingresos / Gastos / Ahorro / Tasa for a 'YYYY-MM' month, with the change vs the previous month. */
export function KpiCards({ month, totals }: { month: string; totals: MonthlyTotal[] }) {
  const k = monthKpis(month, totals)
  const p = monthKpis(shiftMonth(month, -1), totals)
  const hasPrev = p.ingresos !== 0 || p.gastos !== 0
  const delta = (cur: number, prev: number) => (hasPrev ? `${signed(cur - prev)} vs mes anterior` : undefined)
  const rateDelta = hasPrev && k.tasaAhorro != null && p.tasaAhorro != null
    ? `${k.tasaAhorro >= p.tasaAhorro ? '+' : ''}${Math.round((k.tasaAhorro - p.tasaAhorro) * 100)} pp vs mes anterior`
    : undefined

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card title="Ingresos" value={formatEUR(k.ingresos)} delta={delta(k.ingresos, p.ingresos)} />
      <Card title="Gastos" value={formatEUR(k.gastos)} delta={delta(k.gastos, p.gastos)} />
      <Card title="Ahorro" value={formatEUR(k.ahorro)} delta={delta(k.ahorro, p.ahorro)} />
      <Card title="Tasa de ahorro" value={k.tasaAhorro == null ? '—' : formatPercent(k.tasaAhorro)} delta={rateDelta} />
    </div>
  )
}
