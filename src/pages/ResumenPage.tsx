import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useCategories, useGroups } from '../api/categories'
import { useMonthlyTotals } from '../api/totals'
import { todayMadrid } from '../domain/dates'
import { buildPivot } from '../domain/pivot'
import { txFiltersToParams } from '../domain/txFilters'
import { YearPicker } from '../components/YearPicker'
import { DESKTOP_QUERY, useMediaQuery } from '../components/useMediaQuery'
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
        <YearPicker year={year} onChange={(y) => setParams({ year: String(y) }, { replace: true })} />
      </header>
      {isLoading ? <p className="text-slate-500">Cargando…</p>
        : desktop ? <PivotTable pivot={pivot} year={year} today={today} onCellClick={openMovements} />
        : <PivotMobile key={year} pivot={pivot} year={year} today={today} onCellClick={openMovements} />}
    </div>
  )
}
