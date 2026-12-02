import { isItemIcon } from '../domain/icons'
import { Icon } from './Icon'

/**
 * Icon (when it has a known one) + name, for categories and wallets.
 * Native <option>s can't hold icons: use `item.name` there.
 */
export function IconLabel({ item, className = '' }: {
  item: { name: string; icon: string | null }
  className?: string
}) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className}`}>
      {isItemIcon(item.icon) && <Icon name={item.icon} className="shrink-0 text-[1.25em] text-slate-500" />}
      <span className="min-w-0 truncate">{item.name}</span>
    </span>
  )
}
