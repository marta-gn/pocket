import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { MonthlyTotal } from '../domain/types'
import { qk } from './keys'
import { unwrap } from './errors'

const COLS = 'month, category_id, type, total_cents, tx_count'

// View columns are typed nullable by the generator; the view never yields nulls for these
// (transfers, the only rows without category, are filtered out by the view).
type Row = { month: string | null; category_id: string | null; type: string | null; total_cents: number | null; tx_count: number | null }
const toTotal = (r: Row): MonthlyTotal => ({
  month: r.month!,
  category_id: r.category_id!,
  type: r.type as MonthlyTotal['type'],
  total_cents: r.total_cents ?? 0,
  tx_count: r.tx_count ?? 0,
})

/** Totals per category and month between two 'YYYY-MM-01' months (inclusive). Bigint arrives as number (< 2^53). */
async function fetchTotals(fromMonth: string, toMonth: string): Promise<MonthlyTotal[]> {
  const rows = unwrap(await supabase.from('monthly_category_totals').select(COLS).gte('month', fromMonth).lte('month', toMonth))
  return rows.map(toTotal)
}

export function useMonthlyTotals(year: number) {
  return useQuery({
    queryKey: qk.totals(year),
    queryFn: () => fetchTotals(`${year}-01-01`, `${year}-12-01`),
  })
}

/** Every month of one category, all years (for the year-over-year evolution chart). */
export function useCategoryTotals(categoryId: string) {
  return useQuery({
    queryKey: ['totals', 'category', categoryId],
    enabled: categoryId !== '',
    queryFn: async () => {
      const rows = unwrap(await supabase.from('monthly_category_totals').select(COLS).eq('category_id', categoryId))
      return rows.map(toTotal)
    },
  })
}

/** For the dashboard: any span of months, e.g. the last 12. */
export function useMonthlyTotalsRange(fromMonth: string, toMonth: string) {
  return useQuery({
    queryKey: ['totals', 'range', fromMonth, toMonth],
    queryFn: () => fetchTotals(fromMonth, toMonth),
  })
}
