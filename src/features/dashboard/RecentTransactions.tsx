import type { Category, Transaction, Wallet } from '../../domain/types'
import { Amount } from '../../components/Amount'
import { Icon } from '../../components/Icon'
import { isItemIcon } from '../../domain/icons'

const DAY_FMT = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** '2026-03-05' -> '5 mar'. */
const shortDay = (date: string) => DAY_FMT.format(new Date(`${date}T00:00:00Z`)).replace('.', '')

/**
 * KPI "últimos movimientos": the latest few movements of the month. `rows` is undefined while
 * loading. Clicking a row opens Movimientos on that day.
 */
export function RecentTransactions({ rows, categories, wallets, onSelect }: {
  rows: Transaction[] | undefined
  categories: Category[]
  wallets: Wallet[]
  onSelect: (tx: Transaction) => void
}) {
  if (rows === undefined) return <p className="py-8 text-center text-sm text-slate-400">Cargando…</p>
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-slate-400">Sin movimientos este mes</p>
  const catById = new Map(categories.map((c) => [c.id, c]))
  const walletById = new Map(wallets.map((w) => [w.id, w]))

  return (
    <ul className="-mx-1 space-y-1 text-sm" aria-label="Últimos movimientos">
      {rows.map((tx) => {
        const cat = tx.category_id ? catById.get(tx.category_id) : undefined
        const title = tx.type === 'transfer'
          ? `${walletById.get(tx.wallet_id)?.name ?? '—'} → ${walletById.get(tx.transfer_wallet_id ?? '')?.name ?? '—'}`
          : tx.note || cat?.name || 'Sin categoría'
        return (
          <li key={tx.id}>
            <button type="button" onClick={() => onSelect(tx)}
              className="flex w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left hover:bg-slate-50">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Icon name={tx.type === 'transfer' ? 'swap_horiz' : cat && isItemIcon(cat.icon) ? cat.icon : 'receipt_long'} className="text-lg" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{title}</span>
                <span className="block truncate text-xs text-slate-500">
                  {shortDay(tx.date)}
                  {tx.type !== 'transfer' && cat && tx.note ? ` · ${cat.name}` : ''}
                </span>
              </span>
              <Amount cents={tx.amount_cents} type={tx.type} className="shrink-0 font-medium" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
