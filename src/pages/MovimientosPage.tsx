import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCategories, useGroups } from '../api/categories'
import { useWallets } from '../api/wallets'
import {
  useCreateTransaction, useDeleteTransaction, useTransactions, useTxSums, useUpdateTransaction, type TxQuery,
} from '../api/transactions'
import { todayMadrid } from '../domain/dates'
import { effectiveRange } from '../domain/txFilters'
import type { Transaction, TxInput } from '../domain/types'
import { Icon } from '../components/Icon'
import { Modal } from '../components/Modal'
import { ui } from '../components/ui'
import { Filters } from '../features/movimientos/Filters'
import { QuickAddForm } from '../features/movimientos/QuickAddForm'
import { TransactionsTable } from '../features/movimientos/TransactionsTable'
import { TxSummary } from '../features/movimientos/TxSummary'
import { useTxFilters } from '../features/movimientos/useTxFilters'

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

export default function MovimientosPage() {
  const today = todayMadrid()
  const [filters, setFilters] = useTxFilters()
  const { data: groups = [] } = useGroups()
  const { data: categories } = useCategories()
  const { data: wallets = [] } = useWallets()
  const create = useCreateTransaction()
  const update = useUpdateTransaction()
  const del = useDeleteTransaction()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [error, setError] = useState<string | null>(null)
  const closeAdd = useCallback(() => setAdding(false), [])
  const closeEdit = useCallback(() => setEditing(null), [])

  // "n" anywhere (outside a field and with no dialog open) opens the new-movement dialog.
  useEffect(() => {
    if (adding || editing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'n' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      e.preventDefault()
      setAdding(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [adding, editing])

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

  async function saveNew(input: TxInput) {
    await create.mutateAsync(input)
    setAdding(false)
  }

  async function saveEdit(input: TxInput) {
    if (!editing) return
    await update.mutateAsync({ ...input, id: editing.id })
    setEditing(null)
  }

  return (
    <div className="space-y-6 pb-16">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Movimientos</h1>
        <p className="hidden text-xs text-slate-400 lg:block">
          <kbd>n</kbd> nuevo · <kbd>Alt+G/I/T</kbd> tipo · <kbd>Enter</kbd> guardar · <kbd>Esc</kbd> cerrar
        </p>
      </header>

      {sums && <TxSummary sums={sums} />}

      <Filters filters={filters} onChange={setFilters} today={today} wallets={wallets} groups={groups} categories={cats} />

      {error && <p role="alert" className={ui.error}>{error}</p>}

      <TransactionsTable
        rows={rows} wallets={wallets} categories={cats} today={today}
        hasNextPage={!!txs.hasNextPage} loading={txs.isFetching}
        onLoadMore={() => void txs.fetchNextPage()}
        onEdit={setEditing}
        onDelete={(id) => void remove(id)}
      />

      <button type="button" aria-label="Nuevo movimiento" title="Nuevo movimiento (n)" onClick={() => setAdding(true)}
        className="fixed right-4 bottom-20 z-20 flex size-14 items-center justify-center rounded-full bg-slate-800 text-white shadow-lg transition hover:scale-105 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 md:right-8 md:bottom-8">
        <Icon name="add" className="text-3xl" />
      </button>

      <Modal open={adding} title="Nuevo movimiento" onClose={closeAdd}>
        {adding && (
          <QuickAddForm
            label="Nuevo movimiento"
            groups={groups} categories={cats} wallets={wallets} today={today}
            onSubmit={saveNew}
          />
        )}
      </Modal>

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
