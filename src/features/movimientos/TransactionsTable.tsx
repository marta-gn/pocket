import type { Category, Transaction, Wallet } from '../../domain/types'
import { formatDateES } from '../../domain/dates'
import { Amount } from '../../components/Amount'
import { Icon } from '../../components/Icon'
import { IconLabel } from '../../components/IconLabel'
import { ui } from '../../components/ui'

interface Props {
  rows: Transaction[]
  wallets: Wallet[]
  categories: Category[]
  /** YYYY-MM-DD; rows dated after it are shown as scheduled. */
  today: string
  hasNextPage: boolean
  loading?: boolean
  onLoadMore: () => void
  onEdit: (tx: Transaction) => void
  onDelete: (id: string) => void
}

export function TransactionsTable({ rows, wallets, categories, today, hasNextPage, loading, onLoadMore, onEdit, onDelete }: Props) {
  const walletById = new Map(wallets.map((w) => [w.id, w]))
  const catById = new Map(categories.map((c) => [c.id, c]))
  const walletLabel = (id: string | null) => {
    const w = id ? walletById.get(id) : undefined
    return w ? <IconLabel item={w} /> : '—'
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Concepto</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Cartera</th>
              <th className="px-4 py-3 text-right font-medium">Importe</th>
              <th className="w-0 px-2 py-3"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((tx) => {
              const cat = tx.category_id ? catById.get(tx.category_id) : undefined
              const future = tx.date > today
              return (
                <tr key={tx.id} onClick={() => onEdit(tx)} data-future={future || undefined}
                  className={`cursor-pointer hover:bg-slate-50 ${future ? '[&>td:not(:first-child)]:opacity-55' : ''}`}>
                  <td className="relative px-4 py-3.5 whitespace-nowrap tabular-nums text-slate-500">
                    {future && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-brand/70" />}
                    {formatDateES(tx.date)}
                  </td>
                  <td className="w-full max-w-0 px-4 py-3.5">
                    <div className="font-medium text-slate-800">
                      {tx.type === 'transfer'
                        ? <span className="inline-flex flex-wrap items-center gap-1">{walletLabel(tx.wallet_id)} → {walletLabel(tx.transfer_wallet_id)}</span>
                        : cat ? <IconLabel item={cat} /> : '—'}
                    </div>
                    {tx.note && <p className="mt-0.5 truncate text-xs text-slate-500">{tx.note}</p>}
                  </td>
                  <td className="hidden px-4 py-3.5 text-slate-600 sm:table-cell">{walletLabel(tx.wallet_id)}</td>
                  <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap">
                    <Amount cents={tx.amount_cents} type={tx.type} />
                  </td>
                  <td className="py-3.5 pr-3 pl-1 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 align-middle">
                      {tx.recurring_rule_id && (
                        <span role="img" title="Recurrente" aria-label="Recurrente" className="flex text-slate-400">
                          <Icon name="repeat" className="text-lg" />
                        </span>
                      )}
                      {tx.import_batch_id && (
                        <span role="img" title="Importado" aria-label="Importado" className="flex text-slate-400">
                          <Icon name="move_to_inbox" className="text-lg" />
                        </span>
                      )}
                      <button type="button" aria-label="Eliminar movimiento" title="Eliminar"
                        className="flex rounded-xl p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (window.confirm('¿Eliminar movimiento?')) onDelete(tx.id)
                        }}>
                        <Icon name="delete" className="text-lg" />
                      </button>
                    </span>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && !loading && (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400">No hay movimientos con estos filtros</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {hasNextPage && (
        <div className="border-t border-slate-100 p-4 text-center">
          <button type="button" className={ui.btnSecondary} onClick={onLoadMore} disabled={loading}>Cargar más</button>
        </div>
      )}
    </div>
  )
}
