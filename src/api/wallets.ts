import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Wallet, WalletTotals } from '../domain/types'
import { invalidateMoney, qk } from './keys'
import { unwrap } from './errors'

const WALLET_COLS = 'id, name, emoji, initial_balance_cents, archived, sort_order'

export function useWallets() {
  return useQuery({
    queryKey: qk.wallets,
    queryFn: async (): Promise<Wallet[]> =>
      unwrap(await supabase.from('wallets').select(WALLET_COLS).order('sort_order').order('name')),
  })
}

export function useWalletTotals() {
  return useQuery({
    queryKey: qk.walletTotals,
    queryFn: async (): Promise<WalletTotals[]> => {
      const rows = unwrap(await supabase.from('wallet_totals')
        .select('wallet_id, income_cents, expense_cents, transfer_out_cents, transfer_in_cents'))
      // View columns are typed nullable; the view always yields values via coalesce.
      return rows.map((r) => ({
        wallet_id: r.wallet_id!,
        income_cents: r.income_cents ?? 0,
        expense_cents: r.expense_cents ?? 0,
        transfer_out_cents: r.transfer_out_cents ?? 0,
        transfer_in_cents: r.transfer_in_cents ?? 0,
      }))
    },
  })
}

export type WalletInput = Pick<Wallet, 'name' | 'emoji' | 'initial_balance_cents'> &
  Partial<Pick<Wallet, 'id' | 'archived' | 'sort_order'>>

export function useUpsertWallet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...fields }: WalletInput) => {
      if (id) unwrap(await supabase.from('wallets').update(fields).eq('id', id))
      else unwrap(await supabase.from('wallets').insert(fields))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.wallets }),
  })
}

export function useDeleteWallet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('wallets').delete().eq('id', id))
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: qk.wallets }), invalidateMoney(qc)]),
  })
}

export interface TransferInput {
  fromWalletId: string
  toWalletId: string
  amountCents: number
  date: string
  note: string
}

export function useCreateTransfer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (t: TransferInput) => {
      unwrap(await supabase.from('transactions').insert({
        type: 'transfer',
        wallet_id: t.fromWalletId,
        transfer_wallet_id: t.toWalletId,
        amount_cents: t.amountCents,
        date: t.date,
        note: t.note,
      }))
    },
    onSuccess: () => invalidateMoney(qc),
  })
}
