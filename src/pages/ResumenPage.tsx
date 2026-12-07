import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { todayMadrid } from '../domain/dates'
import { bySortOrder } from '../domain/order'
import { buildPivot } from '../domain/pivot'
import { txFiltersToParams } from '../domain/txFilters'
import { YearPicker } from '../components/YearPicker'
import { DESKTOP_QUERY, useMediaQuery } from '../components/useMediaQuery'
import { CategoryEvolution } from '../features/resumen/CategoryEvolution'
import { PivotMobile } from '../features/resumen/PivotMobile'
import { PivotTable, type CellTarget } from '../features/resumen/PivotTable'

export default function ResumenPage() {
  const today = todayMadrid()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const parsedYear = Number(params.get('year'))
  const year = Number.isInteger(parsedYear) && parsedYear > 1900 ? parsedYear : Number(today.slice(0, 4))

  const { data: groups = [] } = useGroups()
  const { data: categories = [] } = useCategories()
  const { data: totals = [], isLoading } = useMonthlyTotals(year)
  const desktop = useMediaQuery(DESKTOP_QUERY, true)
  const pivot = useMemo(() => buildPivot(year, groups, categories, totals), [year, groups, categories, totals])

  // Chart category: ?cat=… or the first active expense category.
  const defaultCategory = useMemo(() => {
    for (const g of groups.filter((g) => g.kind === 'expense').sort(bySortOrder)) {
      const first = categories.filter((c) => c.group_id === g.id && !c.archived).sort(bySortOrder)[0]
      if (first) return first.id
    }
    return ''
  }, [groups, categories])
  const categoryId = params.get('cat') ?? defaultCategory

  function setParam(key: string, value: string) {
    setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next }, { replace: true })
  }

  function showEvolution(id: string) {
    setParam('cat', id)
    document.getElementById('category-evolution')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  function openMovements(t: CellTarget) {
    const query = txFiltersToParams({
      from: t.from, to: t.to,
      ...('categoryId' in t ? { category: t.categoryId } : { group: t.groupId }),
    })
    navigate(`/movimientos?${query}`)
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Resumen anual</h1>
        <YearPicker year={year} onChange={(y) => setParam('year', String(y))} />
      </header>
      {isLoading ? <p className="text-slate-500">Cargando…</p>
        : desktop ? <PivotTable pivot={pivot} year={year} today={today} onCellClick={openMovements} onCategoryClick={showEvolution} />
        : <PivotMobile key={year} pivot={pivot} year={year} today={today} onCellClick={openMovements} />}
      <CategoryEvolution groups={groups} categories={categories} categoryId={categoryId}
        onCategoryChange={(id) => setParam('cat', id)} year={year} today={today} />
    </div>
  )
}
