import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Budget } from '../domain/types'
import { qk } from './keys'
import { unwrap } from './errors'

/** All budget rows (one per category and effective month); small table, resolved client-side. */
export function useBudgets() {
  return useQuery({
    queryKey: qk.budgets,
    queryFn: async (): Promise<Budget[]> =>
      unwrap(await supabase.from('budgets').select('id, category_id, amount_cents, effective_from').order('effective_from')),
  })
}

export interface SetBudgetInput {
  categoryId: string
  amountCents: number
  /** 'YYYY-MM-01': the budget applies from this month on. */
  effectiveFrom: string
}

/** Creates or replaces the budget that starts in `effectiveFrom` (unique per category + month). */
export function useSetBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ categoryId, amountCents, effectiveFrom }: SetBudgetInput) => {
      unwrap(await supabase.from('budgets').upsert(
        { category_id: categoryId, amount_cents: amountCents, effective_from: effectiveFrom },
        { onConflict: 'category_id,effective_from' },
      ))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.budgets }),
  })
}

export function useDeleteBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => { unwrap(await supabase.from('budgets').delete().eq('id', id)) },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.budgets }),
  })
}
