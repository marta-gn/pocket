import { bySortOrder } from '../domain/order'
import type { SelectHTMLAttributes } from 'react'
import type { Category, Group, GroupKind } from '../domain/types'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
  groups: Group[]
  categories: Category[]
  value: string
  onChange: (categoryId: string) => void
  kind?: GroupKind
  placeholder?: string
}

export function CategorySelect({ groups, categories, value, onChange, kind, placeholder = 'Categoría…', className = '', ...rest }: Props) {
  const visibleGroups = groups.filter((g) => !kind || g.kind === kind).sort(bySortOrder)
  return (
    <select
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-xl border border-transparent bg-slate-100 px-3 py-2 focus:border-slate-400 focus:outline-none ${className}`}
    >
      <option value="" disabled>{placeholder}</option>
      {visibleGroups.map((g) => {
        const options = categories
          .filter((c) => c.group_id === g.id && (!c.archived || c.id === value))
          .sort(bySortOrder)
        if (options.length === 0) return null
        return (
          <optgroup key={g.id} label={g.name}>
            {options.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </optgroup>
        )
      })}
    </select>
  )
}
