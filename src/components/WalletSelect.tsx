import { displayName } from '../domain/text'
import type { SelectHTMLAttributes } from 'react'
import type { Wallet } from '../domain/types'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
  wallets: Wallet[]
  value: string
  onChange: (walletId: string) => void
  placeholder?: string
}

export function WalletSelect({ wallets, value, onChange, placeholder = 'Cartera…', className = '', ...rest }: Props) {
  return (
    <select
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-slate-500 focus:outline-none ${className}`}
    >
      <option value="" disabled>{placeholder}</option>
      {wallets.filter((w) => !w.archived || w.id === value).map((w) => (
        <option key={w.id} value={w.id}>{displayName(w)}</option>
      ))}
    </select>
  )
}
