import { describe, expect, it } from 'vitest'
import { netWorth, walletBalance } from './balances'
import type { Wallet, WalletTotals } from './types'

const totals = (wallet_id: string, p: Partial<WalletTotals> = {}): WalletTotals => ({
  wallet_id, income_cents: 0, expense_cents: 0, transfer_out_cents: 0, transfer_in_cents: 0, ...p,
})
const wallet = (id: string, initial: number, archived = false): Wallet => ({
  id, name: id, emoji: null, initial_balance_cents: initial, archived, sort_order: 0,
})

describe('walletBalance', () => {
  it('initial + income - expense - out + in', () => {
    expect(walletBalance(1000, totals('w', {
      income_cents: 500, expense_cents: 200, transfer_out_cents: 100, transfer_in_cents: 50,
    }))).toBe(1250)
  })
  it('sin totales devuelve el saldo inicial', () => expect(walletBalance(1000, undefined)).toBe(1000))
})

describe('netWorth', () => {
  it('suma las carteras activas y excluye las archivadas', () => {
    const wallets = [wallet('a', 1000), wallet('b', 500), wallet('c', 9999, true)]
    const t = [totals('a', { income_cents: 200 }), totals('c', { income_cents: 1 })]
    expect(netWorth(wallets, t)).toBe(1700)
  })
})
