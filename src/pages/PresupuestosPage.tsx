import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useBudgets, useDeleteBudget, useSetBudget } from '../api/budgets'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { budgetForMonth, budgetLines, type BudgetLine } from '../domain/budget'
import { MONTHS_ES, todayMadrid } from '../domain/dates'
import { formatEUR, parseAmountInput } from '../domain/money'
import { bySortOrder } from '../domain/order'
import type { Budget } from '../domain/types'
import { MonthPicker } from '../components/MonthPicker'
import { MoneyInput } from '../components/MoneyInput'
import { ProgressBar } from '../components/ProgressBar'
import { Amount } from '../components/Amount'
import { IconLabel } from '../components/IconLabel'
import { ui } from '../components/ui'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
const monthLabel = (ym: string) => `${MONTHS_ES[Number(ym.slice(5, 7)) - 1].toLowerCase()} ${ym.slice(0, 4)}`

export default function PresupuestosPage() {
  const today = todayMadrid()
  const [params, setParams] = useSearchParams()
  const monthParam = params.get('month')
  const month = monthParam && MONTH_RE.test(monthParam) ? monthParam : today.slice(0, 7)

  const { data: groups = [] } = useGroups()
  const { data: categories = [] } = useCategories()
  const { data: budgets = [] } = useBudgets()
  const { data: totals = [] } = useMonthlyTotals(Number(month.slice(0, 4)))
  const [error, setError] = useState<string | null>(null)

  const lines = budgetLines(month, categories, groups, budgets, totals)
  const budgeted = lines.filter((l) => l.limit != null)
  const totalLimit = budgeted.reduce((s, l) => s + l.limit!, 0)
  const totalSpent = budgeted.reduce((s, l) => s + l.spent, 0)
  const expenseGroups = groups.filter((g) => g.kind === 'expense').sort(bySortOrder)

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Presupuestos</h1>
        <MonthPicker showIcon={false} month={month} onChange={(m) => setParams({ month: m }, { replace: true })} />
      </header>

      <div data-testid="budget-totals" className="flex flex-wrap gap-x-8 gap-y-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p>Presupuestado <span className="font-semibold tabular-nums">{formatEUR(totalLimit)}</span></p>
        <p>Gastado <span className="font-semibold tabular-nums">{formatEUR(totalSpent)}</span></p>
        <p>Restante <Amount className="font-semibold" cents={totalLimit - totalSpent} /></p>
      </div>
      <p className="text-sm text-slate-500">Los cambios aplican desde {monthLabel(month)} en adelante</p>
      {error && <p role="alert" className={ui.error}>{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Categoría</th>
              <th scope="col" className="px-3 py-2 font-medium">Presupuesto</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Gastado</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Restante</th>
              <th scope="col" className="w-40 px-3 py-2 font-medium"><span className="sr-only">Progreso</span></th>
            </tr>
          </thead>
          {expenseGroups.map((g) => {
            const groupLines = lines.filter((l) => l.category.group_id === g.id)
            if (groupLines.length === 0) return null
            return (
              <tbody key={g.id}>
                <tr className="bg-slate-100">
                  <th scope="rowgroup" colSpan={5} className="px-3 py-1.5 text-left font-semibold text-slate-700">{g.name}</th>
                </tr>
                {groupLines.map((line) => (
                  <BudgetRow key={`${month}-${line.category.id}`} line={line} month={month} budgets={budgets} onError={setError} />
                ))}
              </tbody>
            )
          })}
        </table>
      </div>
    </div>
  )
}

function BudgetRow({ line, month, budgets, onError }: {
  line: BudgetLine; month: string; budgets: Budget[]; onError: (msg: string | null) => void
}) {
  const { category, limit, spent, status } = line
  const setBudget = useSetBudget()
  const deleteBudget = useDeleteBudget()
  const current = budgetForMonth(budgets, category.id, month)
  const startsThisMonth = current?.effective_from === `${month}-01`
  // Draft value while editing; re-synced when the stored limit changes (save, refetch).
  const [draft, setDraft] = useState<number | null>(limit)
  const [lastLimit, setLastLimit] = useState(limit)
  if (limit !== lastLimit) { setLastLimit(limit); setDraft(limit) }

  async function commit(raw: string) {
    const text = raw.trim()
    const cents = parseAmountInput(text)
    onError(null)
    try {
      if (text === '') {
        if (startsThisMonth) await deleteBudget.mutateAsync(current!.id)
        else setDraft(limit) // inherited budgets can't be "unset" from a later month
        return
      }
      if (cents == null || cents < 0 || cents === limit) return
      await setBudget.mutateAsync({ categoryId: category.id, amountCents: cents, effectiveFrom: `${month}-01` })
    } catch {
      onError(`No se pudo guardar el presupuesto de ${category.name}`)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); void commit(e.currentTarget.value) }
  }
  const onBlur = (e: FocusEvent<HTMLInputElement>) => void commit(e.currentTarget.value)

  return (
    <tr className="border-t border-slate-100">
      <th scope="row" className="px-3 py-2 text-left font-normal whitespace-nowrap"><IconLabel item={category} /></th>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <MoneyInput aria-label={`Presupuesto de ${category.name}`} className="w-28 py-1" placeholder="—"
            value={draft} onChange={setDraft} onKeyDown={onKeyDown} onBlur={onBlur} />
          {current && !startsThisMonth && (
            <span className="text-xs whitespace-nowrap text-slate-400">desde {monthLabel(current.effective_from.slice(0, 7))}</span>
          )}
        </div>
      </td>
      <td className="px-3 py-2 text-right tabular-nums">{formatEUR(spent)}</td>
      <td className="px-3 py-2 text-right whitespace-nowrap">
        {limit != null ? <Amount cents={limit - spent} /> : <span className="text-slate-300">—</span>}
      </td>
      <td className="px-3 py-2">
        {status && <ProgressBar ratio={status.ratio} level={status.level} label={`${category.name}: gastado sobre presupuesto`} />}
      </td>
    </tr>
  )
}
