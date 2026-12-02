export type GroupKind = 'income' | 'expense'
export type TxType = 'income' | 'expense' | 'transfer'
export interface Group { id: string; name: string; kind: GroupKind; sort_order: number }
export interface Category { id: string; group_id: string; name: string; /** Material Symbols name, see domain/icons.ts. */ icon: string | null; archived: boolean; sort_order: number }
export interface Wallet { id: string; name: string; /** Material Symbols name, see domain/icons.ts. */ icon: string | null; initial_balance_cents: number; archived: boolean; sort_order: number }
export interface MonthlyTotal { month: string /* 'YYYY-MM-01' */; category_id: string; type: 'income' | 'expense'; total_cents: number; tx_count: number }
export interface WalletTotals { wallet_id: string; income_cents: number; expense_cents: number; transfer_out_cents: number; transfer_in_cents: number }
export interface Budget { id: string; category_id: string; amount_cents: number; effective_from: string }
export interface TxInput {
  date: string
  amount_cents: number
  type: TxType
  wallet_id: string
  transfer_wallet_id: string | null
  category_id: string | null
  note: string
}
export interface Transaction extends TxInput {
  id: string
  recurring_rule_id: string | null
  import_batch_id: string | null
  created_at: string
}
