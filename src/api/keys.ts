import type { QueryClient } from '@tanstack/react-query'

export const qk = {
  wallets: ['wallets'],
  groups: ['groups'],
  categories: ['categories'],
  tx: (filters: unknown) => ['tx', filters],
  totals: (year: number) => ['totals', year],
  walletTotals: ['walletTotals'],
  budgets: ['budgets'],
} as const

/** Call after any transaction mutation: everything derived from money movements. */
export function invalidateMoney(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ['tx'] }),
    qc.invalidateQueries({ queryKey: ['totals'] }),
    qc.invalidateQueries({ queryKey: qk.walletTotals }),
  ])
}
