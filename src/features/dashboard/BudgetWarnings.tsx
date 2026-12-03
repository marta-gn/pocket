import { Link } from 'react-router'
import type { BudgetLine } from '../../domain/budget'
import { formatEUR, formatPercent } from '../../domain/money'
import { Icon } from '../../components/Icon'
import { IconLabel } from '../../components/IconLabel'
import { ProgressBar } from '../../components/ProgressBar'

/** Categories at ≥ 80 % of their budget. Renders nothing when all are fine. */
export function BudgetWarnings({ lines }: { lines: BudgetLine[] }) {
  const alerts = lines.filter((l) => l.status && l.status.level !== 'ok')
  if (alerts.length === 0) return null
  return (
    <section aria-labelledby="budget-warnings" className="rounded-3xl border border-amber-200 bg-amber-50 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="budget-warnings" className="flex items-center gap-1.5 font-semibold text-amber-900">
          <Icon name="warning" filled className="text-xl text-amber-700" />
          Presupuestos al límite
        </h2>
        <Link to="/presupuestos" className="text-sm text-amber-900 underline">Ver presupuestos</Link>
      </div>
      <ul className="mt-3 space-y-3">
        {alerts.map(({ category, limit, spent, status }) => (
          <li key={category.id} className="space-y-1">
            <p className="text-sm">
              {status!.level === 'over'
                ? <Icon name="error" filled className="mr-1 align-bottom text-lg leading-5 text-red-600" />
                : <Icon name="warning" filled className="mr-1 align-bottom text-lg leading-5 text-amber-700" />}
              <IconLabel item={category} className="align-bottom" />: {formatEUR(spent)} de {formatEUR(limit!)} ({formatPercent(status!.ratio)})
            </p>
            <ProgressBar ratio={status!.ratio} level={status!.level} label={`${category.name}: gastado sobre presupuesto`} />
          </li>
        ))}
      </ul>
    </section>
  )
}
