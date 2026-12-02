import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Transaction, TxInput, TxType } from '../domain/types'
import { sumByType, type TxFilters } from '../domain/txFilters'
import { invalidateMoney, qk } from './keys'
import { unwrap } from './errors'

export const TX_PAGE_SIZE = 200
/** PostgREST caps responses (1000 rows by default); sums page through with this size. */
const SUMS_PAGE_SIZE = 1000

const TX_COLS = 'id, date, amount_cents, type, wallet_id, transfer_wallet_id, category_id, note, recurring_rule_id, import_batch_id, created_at'

/** Everything the server query needs: URL filters + resolved date range + ids of the selected group. */
export interface TxQuery {
  filters: TxFilters
  from?: string
  to?: string
  /** Required when filters.group is set: the categories of that group. */
  groupCategoryIds?: string[]
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)

// Minimal structural view of a PostgREST filter builder, so the same filters apply to any select().
interface Filterable<Q> {
  gte(column: string, value: string): Q
  lte(column: string, value: string): Q
  or(filters: string): Q
  eq(column: string, value: string): Q
  in(column: string, values: string[]): Q
  ilike(column: string, pattern: string): Q
}

function applyFilters<Q extends Filterable<Q>>(query: Q, { filters: f, from, to, groupCategoryIds }: TxQuery): Q {
  let q = query
  if (from) q = q.gte('date', from)
  if (to) q = q.lte('date', to)
  // wallet is a validated uuid (parseTxFilters), safe inside or()
  if (f.wallet) q = q.or(`wallet_id.eq.${f.wallet},transfer_wallet_id.eq.${f.wallet}`)
  if (f.category) q = q.eq('category_id', f.category)
  else if (f.group) q = q.in('category_id', groupCategoryIds ?? [])
  if (f.type) q = q.eq('type', f.type)
  if (f.q) q = q.ilike('note', `%${escapeLike(f.q)}%`)
  return q
}

const ready = (tq: TxQuery) => !tq.filters.group || tq.filters.category != null || tq.groupCategoryIds != null

export function useTransactions(tq: TxQuery) {
  return useInfiniteQuery({
    queryKey: qk.tx(['list', tq]),
    enabled: ready(tq),
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<Transaction[]> => {
      const base = supabase.from('transactions').select(TX_COLS)
      const q = applyFilters(base, tq)
      return unwrap(await q
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .range(pageParam * TX_PAGE_SIZE, pageParam * TX_PAGE_SIZE + TX_PAGE_SIZE - 1))
    },
    getNextPageParam: (last, all) => (last.length === TX_PAGE_SIZE ? all.length : undefined),
  })
}

export function useTxSums(tq: TxQuery) {
  return useQuery({
    queryKey: qk.tx(['sums', tq]),
    enabled: ready(tq),
    queryFn: async () => {
      const rows: { type: TxType; amount_cents: number }[] = []
      for (let page = 0; ; page++) {
        const base = supabase.from('transactions').select('type, amount_cents')
        const q = applyFilters(base, tq)
        const chunk = unwrap(await q.order('id').range(page * SUMS_PAGE_SIZE, page * SUMS_PAGE_SIZE + SUMS_PAGE_SIZE - 1))
        rows.push(...chunk)
        if (chunk.length < SUMS_PAGE_SIZE) break
      }
      return sumByType(rows)
    },
  })
}

export function useCreateTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TxInput) => { unwrap(await supabase.from('transactions').insert(input)) },
    onSuccess: () => invalidateMoney(qc),
  })
}

export function useUpdateTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...input }: TxInput & { id: string }) => {
      unwrap(await supabase.from('transactions').update(input).eq('id', id))
    },
    onSuccess: () => invalidateMoney(qc),
  })
}

export function useDeleteTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => { unwrap(await supabase.from('transactions').delete().eq('id', id)) },
    onSuccess: () => invalidateMoney(qc),
  })
}
