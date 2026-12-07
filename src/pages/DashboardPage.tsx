import { useMemo, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useBudgets } from '../api/budgets'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { useMonthExpenses, useRecentTransactions, useTxMonthBounds } from '../api/transactions'
import { useWallets } from '../api/wallets'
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
import { RecentTransactions } from '../features/dashboard/RecentTransactions'
import { SavingsLine } from '../features/dashboard/SavingsLine'
import { TopSpendingDay } from '../features/dashboard/TopSpendingDay'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/
/** Stable fallback so memo dependencies don't change on every render while loading. */
const NONE: never[] = []
/** Movements in the "Últimos movimientos" panel: as many as fit beside the donut. */
const RECENT_COUNT = 5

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
  const { data: wallets = NONE } = useWallets()
  // Up to today: in the current month, movements scheduled for later days aren't "latest" yet.
  const monthBounds = monthRange(year, month0)
  const recentTo = monthBounds.to > today ? today : monthBounds.to
  const { data: recent } = useRecentTransactions(monthBounds.from, recentTo, RECENT_COUNT)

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
        <h1 className="text-3xl font-semibold tracking-tight">Resumen</h1>
        <MonthPicker showIcon={false} month={month} min={minMonth} max={maxMonth} onChange={(m) => setParams({ month: m }, { replace: true })} />
      </header>

      <KpiCards month={month} totals={totals} onOpen={openMonth} />
      <BudgetWarnings lines={lines} />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Gastos por categoría" className="md:col-span-2">
          <ExpensesDonut slices={slices} onSelect={openCategory} />
        </Panel>
        <Panel title="Últimos movimientos">
          <RecentTransactions rows={recent} categories={categories} wallets={wallets}
            onSelect={(tx) => navigate(`/movimientos?${txFiltersToParams({ from: tx.date, to: tx.date })}`)} />
        </Panel>
        <Panel title="Día de más gasto del mes">
          <TopSpendingDay day={topDay} onSelect={openDay} />
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`Ingresos y gastos de ${year}`}>
          <IncomeExpenseBars series={series} />
        </Panel>
        <Panel title={`Ahorro acumulado de ${year}`}>
          <SavingsLine series={series} lastMonth0={monthsElapsed(year, today) - 1} />
        </Panel>
      </div>
    </div>
  )
}
