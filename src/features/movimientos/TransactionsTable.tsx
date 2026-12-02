import type { Category, Transaction, Wallet } from '../../domain/types'
import { formatDateES } from '../../domain/dates'
import { Amount } from '../../components/Amount'
import { IconLabel } from '../../components/IconLabel'
import { ui } from '../../components/ui'

interface Props {
  rows: Transaction[]
  wallets: Wallet[]
  categories: Category[]
  sums?: { income: number; expense: number; balance: number }
  hasNextPage: boolean
  loading?: boolean
  onLoadMore: () => void
  onEdit: (tx: Transaction) => void
  onDelete: (id: string) => void
}

export function TransactionsTable({ rows, wallets, categories, sums, hasNextPage, loading, onLoadMore, onEdit, onDelete }: Props) {
  const walletById = new Map(wallets.map((w) => [w.id, w]))
  const catById = new Map(categories.map((c) => [c.id, c]))
  const walletLabel = (id: string | null) => {
    const w = id ? walletById.get(id) : undefined
    return w ? <IconLabel item={w} /> : '—'
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">Fecha</th>
              <th className="px-3 py-2 font-medium">Categoría</th>
              <th className="px-3 py-2 font-medium">Nota</th>
              <th className="hidden px-3 py-2 font-medium sm:table-cell">Cartera</th>
              <th className="px-3 py-2 text-right font-medium">Importe</th>
              <th className="w-16 px-3 py-2"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((tx) => {
              const cat = tx.category_id ? catById.get(tx.category_id) : undefined
              return (
                <tr key={tx.id} onClick={() => onEdit(tx)} className="cursor-pointer hover:bg-slate-50">
                  <td className="px-3 py-2 whitespace-nowrap tabular-nums text-slate-600">{formatDateES(tx.date)}</td>
                  <td className="px-3 py-2">
                    {tx.type === 'transfer'
                      ? <span className="inline-flex flex-wrap items-center gap-1">{walletLabel(tx.wallet_id)} → {walletLabel(tx.transfer_wallet_id)}</span>
                      : cat ? <IconLabel item={cat} /> : '—'}
                  </td>
                  <td className="max-w-64 truncate px-3 py-2 text-slate-600">{tx.note}</td>
                  <td className="hidden px-3 py-2 text-slate-600 sm:table-cell">{walletLabel(tx.wallet_id)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap"><Amount cents={tx.amount_cents} type={tx.type} /></td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    {tx.recurring_rule_id && <span title="Recurrente" aria-label="Recurrente" className="mr-1">🔁</span>}
                    {tx.import_batch_id && <span title="Importado" className="mr-1">📥</span>}
                    <button type="button" aria-label="Eliminar movimiento" className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (window.confirm('¿Eliminar movimiento?')) onDelete(tx.id)
                      }}>🗑</button>
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && !loading && (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-400">No hay movimientos con estos filtros</td></tr>
            )}
          </tbody>
        </table>
        {hasNextPage && (
          <div className="p-3 text-center">
            <button type="button" className={ui.btnSecondary} onClick={onLoadMore} disabled={loading}>Cargar más</button>
          </div>
        )}
      </div>
      {sums && (
        <div data-testid="tx-sums" className="flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          <span>Ingresos <Amount cents={sums.income} type="income" /></span>
          <span>Gastos <Amount cents={sums.expense} type="expense" /></span>
          <span className="font-semibold">Balance <Amount cents={sums.balance} /></span>
        </div>
      )}
    </div>
  )
}
