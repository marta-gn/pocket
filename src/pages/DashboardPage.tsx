import { useMemo, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useBudgets } from '../api/budgets'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { budgetLines } from '../domain/budget'
import { monthRange, monthsElapsed, todayMadrid } from '../domain/dates'
import { buildPivot } from '../domain/pivot'
import { expensesByCategory, monthlySeries } from '../domain/stats'
import { txFiltersToParams } from '../domain/txFilters'
import { MonthPicker } from '../components/MonthPicker'
import { BudgetWarnings } from '../features/dashboard/BudgetWarnings'
import { ExpensesDonut } from '../features/dashboard/ExpensesDonut'
import { IncomeExpenseBars } from '../features/dashboard/IncomeExpenseBars'
import { KpiCards } from '../features/dashboard/KpiCards'
import { SavingsLine } from '../features/dashboard/SavingsLine'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
/** Stable fallback so memo dependencies don't change on every render while loading. */
const NONE: never[] = []

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export default function DashboardPage() {
  const today = todayMadrid()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const monthParam = params.get('month')
  const month = monthParam && MONTH_RE.test(monthParam) ? monthParam : today.slice(0, 7)
  const year = Number(month.slice(0, 4))
  const month0 = Number(month.slice(5, 7)) - 1

  const { data: groups = NONE } = useGroups()
  const { data: categories = NONE } = useCategories()
  const { data: budgets = NONE } = useBudgets()
  const { data: yearTotals } = useMonthlyTotals(year)
  // Only January needs last year's December for the month-over-month deltas (cached per year).
  const { data: prevYearTotals } = useMonthlyTotals(month0 === 0 ? year - 1 : year)

  const totals = useMemo(
    () => (month0 === 0 ? [...(prevYearTotals ?? []), ...(yearTotals ?? [])] : yearTotals ?? []),
    [month0, prevYearTotals, yearTotals],
  )
  const pivot = useMemo(() => buildPivot(year, groups, categories, yearTotals ?? []), [year, groups, categories, yearTotals])
  const series = useMemo(() => monthlySeries(pivot), [pivot])
  const slices = expensesByCategory(month, categories, totals)
  const lines = budgetLines(month, categories, groups, budgets, totals)

  function openCategory(categoryId: string) {
    navigate(`/movimientos?${txFiltersToParams({ ...monthRange(year, month0), category: categoryId })}`)
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Resumen del mes</h1>
        <MonthPicker month={month} onChange={(m) => setParams({ month: m }, { replace: true })} />
      </header>

      <KpiCards month={month} totals={totals} />
      <BudgetWarnings lines={lines} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Gastos por categoría">
          <ExpensesDonut slices={slices} onSelect={openCategory} />
        </Panel>
        <Panel title={`Ingresos y gastos ${year}`}>
          <IncomeExpenseBars series={series} />
        </Panel>
        <Panel title={`Ahorro acumulado ${year}`}>
          <SavingsLine series={series} lastMonth0={monthsElapsed(year, today) - 1} />
        </Panel>
      </div>
    </div>
  )
}
