import { z } from 'zod'
import { monthRange, yearRange } from './dates'
import type { TxType } from './types'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

// z.guid(): any 8-4-4-4-12 hex id (z.uuid() rejects non-RFC ids used in tests/seeds).
export const txFiltersSchema = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  all: z.literal(true).optional(), // "Todo": no date limits
  wallet: z.guid().optional(),
  category: z.guid().optional(),
  group: z.guid().optional(),
  type: z.enum(['income', 'expense', 'transfer']).optional(),
  q: z.string().min(1).optional(),
})
export type TxFilters = z.infer<typeof txFiltersSchema>

const KEYS = Object.keys(txFiltersSchema.shape) as (keyof TxFilters)[]

/** Parses URL params field by field: an invalid value is dropped without discarding the rest. */
export function parseTxFilters(params: URLSearchParams): TxFilters {
  const out: Record<string, unknown> = {}
  for (const key of KEYS) {
    const raw = params.get(key)
    if (raw == null) continue
    const value = key === 'all' ? raw === '1' || undefined : raw
    const parsed = txFiltersSchema.shape[key].safeParse(value)
    if (parsed.success && parsed.data !== undefined) out[key] = parsed.data
  }
  return out as TxFilters
}

/** Serialises filters back to URL params (only set values). */
export function txFiltersToParams(f: TxFilters): URLSearchParams {
  const p = new URLSearchParams()
  for (const key of KEYS) {
    const v = f[key]
    if (v === undefined || v === '') continue
    p.set(key, v === true ? '1' : String(v))
  }
  return p
}

/** Date range actually queried: explicit from/to, nothing for "Todo", else the current month. */
export function effectiveRange(f: TxFilters, today: string): { from?: string; to?: string } {
  if (f.all) return { from: undefined, to: undefined }
  if (f.from || f.to) return { from: f.from, to: f.to }
  return monthRange(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1)
}

export type RangePreset = 'month' | 'prevMonth' | 'year'

export function presetRange(preset: RangePreset, today: string): { from: string; to: string } {
  const y = Number(today.slice(0, 4))
  const m0 = Number(today.slice(5, 7)) - 1
  if (preset === 'year') return yearRange(y)
  if (preset === 'prevMonth') return m0 === 0 ? monthRange(y - 1, 11) : monthRange(y, m0 - 1)
  return monthRange(y, m0)
}

/** Footer totals: transfers are not income or expense. */
export function sumByType(rows: { type: TxType; amount_cents: number }[]) {
  let income = 0
  let expense = 0
  for (const r of rows) {
    if (r.type === 'income') income += r.amount_cents
    else if (r.type === 'expense') expense += r.amount_cents
  }
  return { income, expense, balance: income - expense }
}
