import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { parseTxFilters, txFiltersToParams, type TxFilters } from '../../domain/txFilters'

/** Movement filters stored in the URL (?from=&to=&wallet=…), so other pages can deep-link here. */
export function useTxFilters(): [TxFilters, (patch: Partial<TxFilters>) => void] {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseTxFilters(params), [params])

  const update = useCallback((patch: Partial<TxFilters>) => {
    setParams((prev) => {
      const next: TxFilters = { ...parseTxFilters(prev), ...patch }
      for (const k of Object.keys(next) as (keyof TxFilters)[]) if (next[k] === undefined) delete next[k]
      return txFiltersToParams(next)
    }, { replace: true })
  }, [setParams])

  return [filters, update]
}
