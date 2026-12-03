import { useMemo, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useBudgets } from '../api/budgets'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { useMonthExpenses, useTxMonthBounds } from '../api/transactions'
import { budgetLines } from '../domain/budget'
import { monthRange, monthsElapsed, todayMadrid } from '../domain/dates'
import { buildPivot } from '../domain/pivot'
import { expensesByCategory, monthlySeries, topSpendingDay } from '../domain/stats'
import { txFiltersToParams } from '../domain/txFilters'
import type { TxType } from '../domain/types'
import { MonthPicker } from '../components/MonthPicker'
import { BudgetWarnings } from '../features/dashboard/BudgetWarnings'
import { ExpensesDonut } from '../features/dashboard/ExpensesDonut'
import { IncomeExpenseBars } from '../features/dashboard/IncomeExpenseBars'
import { KpiCards } from '../features/dashboard/KpiCards'
import { SavingsLine } from '../features/dashboard/SavingsLine'
import { TopSpendingDay } from '../features/dashboard/TopSpendingDay'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
/** Stable fallback so memo dependencies don't change on every render while loading. */
const NONE: never[] = []

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={`${className} rounded-3xl bg-white p-5`}>
      <h2 className="mb-4 text-lg font-medium">{title}</h2>
      {children}
    </section>
  )
}

export default function DashboardPage() {
  const today = todayMadrid()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const monthParam = params.get('month')
  const thisMonth = today.slice(0, 7)
  // The picker spans the months with data, always including the current one (unbounded while loading).
  const { data: bounds } = useTxMonthBounds()
  const minMonth = bounds === undefined ? undefined : bounds && bounds.first < thisMonth ? bounds.first : thisMonth
  const maxMonth = bounds === undefined ? undefined : bounds && bounds.last > thisMonth ? bounds.last : thisMonth
  const requested = monthParam && MONTH_RE.test(monthParam) ? monthParam : thisMonth
  const month = minMonth && requested < minMonth ? minMonth : maxMonth && requested > maxMonth ? maxMonth : requested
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
  const { data: monthExpenses } = useMonthExpenses(month)
  const topDay = useMemo(() => (monthExpenses ? topSpendingDay(monthExpenses, categories) : undefined), [monthExpenses, categories])

  function openDay(date: string, categoryId: string) {
    navigate(`/movimientos?${txFiltersToParams({ from: date, to: date, category: categoryId })}`)
  }

  function openMonth(type?: TxType) {
    navigate(`/movimientos?${txFiltersToParams({ ...monthRange(year, month0), type })}`)
  }

  function openCategory(categoryId: string) {
    navigate(`/movimientos?${txFiltersToParams({ ...monthRange(year, month0), category: categoryId })}`)
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Resumen mensual</h1>
          <p className="mt-1 text-sm text-slate-500">Esto es lo que ha pasado con tu dinero este mes.</p>
        </div>
        <MonthPicker showIcon={false} month={month} min={minMonth} max={maxMonth} onChange={(m) => setParams({ month: m }, { replace: true })} />
      </header>

      <KpiCards month={month} totals={totals} onOpen={openMonth} />
      <BudgetWarnings lines={lines} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="Gastos por categoría" className="lg:col-span-2">
          <ExpensesDonut slices={slices} onSelect={openCategory} />
        </Panel>
        <Panel title="Día de más gasto del mes">
          <TopSpendingDay day={topDay} onSelect={openDay} />
        </Panel>
      </div>

      <section aria-labelledby="year-heading" className="space-y-3 pt-2">
        <h2 id="year-heading" className="text-lg font-semibold">Año {year}</h2>
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Ingresos y gastos">
            <IncomeExpenseBars series={series} />
          </Panel>
          <Panel title="Ahorro acumulado">
            <SavingsLine series={series} lastMonth0={monthsElapsed(year, today) - 1} />
          </Panel>
        </div>
      </section>
    </div>
  )
}
