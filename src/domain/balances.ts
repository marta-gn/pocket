import type { Wallet, WalletTotals } from './types'

export function walletBalance(initialCents: number, t: WalletTotals | undefined): number {
  if (!t) return initialCents
  return initialCents + t.income_cents - t.expense_cents - t.transfer_out_cents + t.transfer_in_cents
}

export function netWorth(wallets: Wallet[], totals: WalletTotals[]): number {
  const byId = new Map(totals.map((t) => [t.wallet_id, t]))
  return wallets
    .filter((w) => !w.archived)
    .reduce((sum, w) => sum + walletBalance(w.initial_balance_cents, byId.get(w.id)), 0)
}
