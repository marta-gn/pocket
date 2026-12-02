import { useCallback, useMemo, useState } from 'react'
import { useCategories, useGroups } from '../api/categories'
import { useWallets } from '../api/wallets'
import {
  useCreateTransaction, useDeleteTransaction, useTransactions, useTxSums, useUpdateTransaction, type TxQuery,
} from '../api/transactions'
import { todayMadrid } from '../domain/dates'
import { effectiveRange } from '../domain/txFilters'
import type { Transaction, TxInput } from '../domain/types'
import { Modal } from '../components/Modal'
import { ui } from '../components/ui'
import { Filters } from '../features/movimientos/Filters'
import { QuickAddForm } from '../features/movimientos/QuickAddForm'
import { TransactionsTable } from '../features/movimientos/TransactionsTable'
import { useTxFilters } from '../features/movimientos/useTxFilters'

export default function MovimientosPage() {
  const today = todayMadrid()
  const [filters, setFilters] = useTxFilters()
  const { data: groups = [] } = useGroups()
  const { data: categories } = useCategories()
  const { data: wallets = [] } = useWallets()
  const create = useCreateTransaction()
  const update = useUpdateTransaction()
  const del = useDeleteTransaction()
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [error, setError] = useState<string | null>(null)
  const closeEdit = useCallback(() => setEditing(null), [])

  const tq = useMemo<TxQuery>(() => {
    const { from, to } = effectiveRange(filters, today)
    const groupCategoryIds = filters.group && categories
      ? categories.filter((c) => c.group_id === filters.group).map((c) => c.id)
      : undefined
    return { filters, from, to, groupCategoryIds }
  }, [filters, today, categories])

  const txs = useTransactions(tq)
  const { data: sums } = useTxSums(tq)
  const rows = useMemo(() => txs.data?.pages.flat() ?? [], [txs.data])
  const cats = categories ?? []

  async function remove(id: string) {
    setError(null)
    try { await del.mutateAsync(id) } catch { setError('No se pudo eliminar el movimiento') }
  }

  async function saveEdit(input: TxInput) {
    if (!editing) return
    await update.mutateAsync({ ...input, id: editing.id })
    setEditing(null)
  }

  return (
    <div className="space-y-4">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">Movimientos</h1>
        <p className="hidden text-xs text-slate-400 lg:block">
          <kbd>n</kbd> nuevo · <kbd>Alt+G/I/T</kbd> tipo · <kbd>Enter</kbd> guardar · <kbd>Esc</kbd> limpiar
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <QuickAddForm
          label="Nuevo movimiento"
          groups={groups} categories={cats} wallets={wallets} today={today}
          onSubmit={async (input) => { await create.mutateAsync(input) }}
          globalShortcut={!editing}
        />
      </section>

      <Filters filters={filters} onChange={setFilters} today={today} wallets={wallets} groups={groups} categories={cats} />

      {error && <p role="alert" className={ui.error}>{error}</p>}

      <TransactionsTable
        rows={rows} wallets={wallets} categories={cats} sums={sums}
        hasNextPage={!!txs.hasNextPage} loading={txs.isFetching}
        onLoadMore={() => void txs.fetchNextPage()}
        onEdit={setEditing}
        onDelete={(id) => void remove(id)}
      />

      <Modal open={!!editing} title="Editar movimiento" onClose={closeEdit}>
        {editing && (
          <QuickAddForm
            groups={groups} categories={cats} wallets={wallets} today={today}
            initial={editing} submitLabel="Guardar cambios" onSubmit={saveEdit}
          />
        )}
      </Modal>
    </div>
  )
}
