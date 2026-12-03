import { Icon } from '../../components/Icon'
import { shiftMonth } from '../../domain/dates'
import { formatEUR, formatPercent } from '../../domain/money'
import { monthKpis } from '../../domain/stats'
import type { MonthlyTotal, TxType } from '../../domain/types'

const signed = (cents: number) => (cents > 0 ? `+${formatEUR(cents)}` : formatEUR(cents))

interface Delta {
  /** Signed amount, e.g. "+100,00 €". */
  text: string
  /** Direction of the change and whether it is good news (more expenses is bad). */
  dir: 'up' | 'down' | 'flat'
  good: boolean
}

/*
 * Fixed pastel pills (same in both themes): they sit on white, charcoal and the inverted
 * "featured" card alike, so they can't follow the remapped palette.
 */
const PILL = {
  good: 'bg-[#d6f5e3] text-[#11683a]',
  bad: 'bg-[#ffe0e0] text-[#a51d1d]',
  flat: 'bg-[#e8e8ec] text-[#3f3f46]',
} as const

function Card({ title, value, delta, featured = false, onOpen }: {
  title: string
  value: string
  delta?: Delta
  featured?: boolean
  onOpen?: () => void
}) {
  return (
    <div role="group" aria-label={title}
      className={`flex min-h-36 flex-col rounded-3xl p-5 ${featured ? 'bg-slate-800 text-white' : 'bg-white'}`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm ${featured ? 'opacity-70' : 'text-slate-500'}`}>{title}</p>
        {onOpen && (
          <button type="button" onClick={onOpen} aria-label={`Ver movimientos: ${title}`} title="Ver movimientos"
            className={`-mt-1 -mr-1 flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              featured ? 'bg-brand text-[#fff] hover:opacity-90' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            <Icon name="north_east" className="text-lg" />
          </button>
        )}
      </div>
      <p className="mt-auto pt-4 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>
      {delta && (
        <p className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums ${featured ? '' : 'text-slate-500'}`}>
          <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium ${
            delta.dir === 'flat' ? PILL.flat : delta.good ? PILL.good : PILL.bad}`}>
            {delta.dir !== 'flat' && <Icon name={delta.dir === 'up' ? 'arrow_upward' : 'arrow_downward'} className="text-sm leading-none" />}
            {delta.text}
          </span>
          <span className={featured ? 'opacity-60' : ''}> vs mes anterior</span>
        </p>
      )}
    </div>
  )
}

/** Ingresos / Gastos / Ahorro / Tasa for a 'YYYY-MM' month, with the change vs the previous month. */
export function KpiCards({ month, totals, onOpen }: {
  month: string
  totals: MonthlyTotal[]
  /** Opens the month's movements (of one type, when given). Without it the cards have no link button. */
  onOpen?: (type?: TxType) => void
}) {
  const k = monthKpis(month, totals)
  const p = monthKpis(shiftMonth(month, -1), totals)
  const hasPrev = p.ingresos !== 0 || p.gastos !== 0
  const delta = (cur: number, prev: number, moreIsGood = true): Delta | undefined => {
    if (!hasPrev) return undefined
    const d = cur - prev
    return { text: signed(d), dir: d > 0 ? 'up' : d < 0 ? 'down' : 'flat', good: moreIsGood ? d > 0 : d < 0 }
  }
  let rateDelta: Delta | undefined
  if (hasPrev && k.tasaAhorro != null && p.tasaAhorro != null) {
    const pp = Math.round((k.tasaAhorro - p.tasaAhorro) * 100)
    rateDelta = { text: `${pp >= 0 ? '+' : ''}${pp} pp`, dir: pp > 0 ? 'up' : pp < 0 ? 'down' : 'flat', good: pp > 0 }
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card featured title="Ingresos" value={formatEUR(k.ingresos)} delta={delta(k.ingresos, p.ingresos)}
        onOpen={onOpen && (() => onOpen('income'))} />
      <Card title="Gastos" value={formatEUR(k.gastos)} delta={delta(k.gastos, p.gastos, false)}
        onOpen={onOpen && (() => onOpen('expense'))} />
      <Card title="Ahorro" value={formatEUR(k.ahorro)} delta={delta(k.ahorro, p.ahorro)}
        onOpen={onOpen && (() => onOpen())} />
      <Card title="Tasa de ahorro" value={k.tasaAhorro == null ? '—' : formatPercent(k.tasaAhorro)} delta={rateDelta} />
    </div>
  )
}
