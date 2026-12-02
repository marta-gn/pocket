import { formatEUR } from '../domain/money'
import type { TxType } from '../domain/types'

interface Props {
  cents: number
  /** income → green, expense → red and shown negative, transfer → neutral. Omit to colour by sign. */
  type?: TxType
  className?: string
}

export function Amount({ cents, type, className = '' }: Props) {
  const signed = type === 'expense' ? -Math.abs(cents) : cents
  const color =
    type === 'income' ? 'text-emerald-600'
    : type === 'expense' ? 'text-red-600'
    : type === 'transfer' ? 'text-slate-600'
    : signed < 0 ? 'text-red-600' : 'text-slate-900'
  return <span className={`tabular-nums text-right ${color} ${className}`}>{formatEUR(signed)}</span>
}
