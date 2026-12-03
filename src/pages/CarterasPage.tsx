import { useCallback, useState, type FormEvent } from 'react'
import { useCreateTransfer, useDeleteWallet, useUpsertWallet, useWallets, useWalletTotals } from '../api/wallets'
import { isFkViolation, isUniqueViolation } from '../api/errors'
import { netWorth, walletBalance } from '../domain/balances'
import { todayMadrid } from '../domain/dates'
import { WALLET_ICONS } from '../domain/icons'
import type { Wallet } from '../domain/types'
import { Amount } from '../components/Amount'
import { IconLabel } from '../components/IconLabel'
import { IconPicker } from '../components/IconPicker'
import { Modal } from '../components/Modal'
import { MoneyInput } from '../components/MoneyInput'
import { WalletSelect } from '../components/WalletSelect'
import { ui } from '../components/ui'
import { DatePicker } from '../components/DatePicker'

type Dialog = { kind: 'wallet'; wallet: Wallet | null } | { kind: 'transfer' } | null

export default function CarterasPage() {
  const { data: wallets = [], isLoading } = useWallets()
  const { data: totals = [] } = useWalletTotals()
  const upsert = useUpsertWallet()
  const del = useDeleteWallet()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const close = useCallback(() => setDialog(null), [])

  const totalsById = new Map(totals.map((t) => [t.wallet_id, t]))
  const visible = wallets.filter((w) => showArchived || !w.archived)
  const hasArchived = wallets.some((w) => w.archived)

  async function toggleArchive(w: Wallet) {
    setError(null)
    await upsert.mutateAsync({ id: w.id, name: w.name, icon: w.icon, initial_balance_cents: w.initial_balance_cents, archived: !w.archived })
  }

  async function remove(w: Wallet) {
    if (!window.confirm(`¿Eliminar la cartera "${w.name}"?`)) return
    setError(null)
    try {
      await del.mutateAsync(w.id)
    } catch (e) {
      setError(isFkViolation(e) ? 'Tiene movimientos: archívala en su lugar' : 'No se pudo eliminar la cartera')
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Carteras</h1>
          <p className="text-sm text-slate-500">Patrimonio</p>
          <p data-testid="patrimonio" className="text-3xl font-semibold"><Amount cents={netWorth(wallets, totals)} /></p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={ui.btnSecondary} onClick={() => setDialog({ kind: 'transfer' })}>Transferir</button>
          <button type="button" className={ui.btnPrimary} onClick={() => setDialog({ kind: 'wallet', wallet: null })}>Nueva cartera</button>
        </div>
      </header>

      {error && <p role="alert" className={ui.error}>{error}</p>}
      {isLoading && <p className="text-slate-500">Cargando…</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((w) => (
          <article key={w.id} aria-label={w.name}
            className={`rounded-3xl border bg-white p-5 ${w.archived ? 'border-dashed border-slate-300 opacity-60' : 'border-transparent'}`}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="min-w-0 font-medium"><IconLabel item={w} /></h2>
              {w.archived && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Archivada</span>}
            </div>
            <p data-testid="balance" className="mt-2 text-2xl font-semibold">
              <Amount cents={walletBalance(w.initial_balance_cents, totalsById.get(w.id))} />
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              <button type="button" className={ui.btnGhost} onClick={() => setDialog({ kind: 'wallet', wallet: w })}>Editar</button>
              <button type="button" className={ui.btnGhost} onClick={() => void toggleArchive(w)}>
                {w.archived ? 'Desarchivar' : 'Archivar'}
              </button>
              <button type="button" className={ui.btnDanger} onClick={() => void remove(w)}>Eliminar</button>
            </div>
          </article>
        ))}
      </div>

      {hasArchived && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Mostrar archivadas
        </label>
      )}

      <Modal open={dialog?.kind === 'wallet'} title={dialog?.kind === 'wallet' && dialog.wallet ? 'Editar cartera' : 'Nueva cartera'} onClose={close}>
        {dialog?.kind === 'wallet' && (
          <WalletForm wallet={dialog.wallet} onDone={close}
            movementsCents={dialog.wallet ? walletBalance(0, totalsById.get(dialog.wallet.id)) : 0} />
        )}
      </Modal>
      <Modal open={dialog?.kind === 'transfer'} title="Transferir entre carteras" onClose={close}>
        {dialog?.kind === 'transfer' && <TransferForm wallets={wallets} onDone={close} />}
      </Modal>
    </div>
  )
}

/** movementsCents: net effect of all the wallet's movements. Typing the current balance only
 * recomputes the initial balance (current − movements); it never creates an income or expense. */
function WalletForm({ wallet, movementsCents, onDone }: {
  wallet: Wallet | null
  movementsCents: number
  onDone: () => void
}) {
  const upsert = useUpsertWallet()
  const [name, setName] = useState(wallet?.name ?? '')
  const [icon, setIcon] = useState<string | null>(wallet?.icon ?? null)
  const [initial, setInitial] = useState<number | null>(wallet?.initial_balance_cents ?? null)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('El nombre es obligatorio')
    setError(null)
    try {
      await upsert.mutateAsync({
        ...(wallet ? { id: wallet.id } : {}),
        name: trimmed,
        icon,
        initial_balance_cents: initial ?? 0,
      })
      onDone()
    } catch (err) {
      setError(isUniqueViolation(err) ? 'Ya existe una cartera con ese nombre' : 'No se pudo guardar')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className={ui.label}>
        <span className={ui.labelText}>Nombre</span>
        <input className={`${ui.input} w-full`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className={ui.label}>
        <span className={ui.labelText}>Saldo inicial</span>
        <MoneyInput className="w-full" value={initial} onChange={setInitial} placeholder="0,00" />
      </label>
      {wallet && (
        <div className="space-y-1">
          <label className={ui.label}>
            <span className={ui.labelText}>Saldo actual</span>
            <MoneyInput className="w-full" placeholder="0,00" aria-describedby="saldo-actual-hint"
              value={initial == null ? null : initial + movementsCents}
              onChange={(cents) => setInitial(cents == null ? null : cents - movementsCents)} />
          </label>
          <p id="saldo-actual-hint" className="text-xs text-slate-500">
            Escribe lo que tienes en el banco para cuadrar la cartera: se ajusta el saldo inicial, sin crear ningún ingreso ni gasto.
          </p>
        </div>
      )}
      <IconPicker value={icon} onChange={setIcon} icons={WALLET_ICONS} />
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={ui.btnSecondary} onClick={onDone}>Cancelar</button>
        <button type="submit" className={ui.btnPrimary} disabled={upsert.isPending}>Guardar</button>
      </div>
    </form>
  )
}

function TransferForm({ wallets, onDone }: { wallets: Wallet[]; onDone: () => void }) {
  const transfer = useCreateTransfer()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState<number | null>(null)
  const [date, setDate] = useState(todayMadrid)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!from || !to) return setError('Elige origen y destino')
    if (from === to) return setError('Origen y destino deben ser distintos')
    if (amount == null || amount <= 0) return setError('Introduce un importe mayor que 0')
    if (!date) return setError('Introduce una fecha')
    setError(null)
    try {
      await transfer.mutateAsync({ fromWalletId: from, toWalletId: to, amountCents: amount, date, note: note.trim() })
      onDone()
    } catch {
      setError('No se pudo crear la transferencia')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={ui.label}>
          <span className={ui.labelText}>Origen</span>
          <WalletSelect className="w-full" wallets={wallets} value={from} onChange={setFrom} />
        </label>
        <label className={ui.label}>
          <span className={ui.labelText}>Destino</span>
          <WalletSelect className="w-full" wallets={wallets} value={to} onChange={setTo} />
        </label>
        <label className={ui.label}>
          <span className={ui.labelText}>Importe</span>
          <MoneyInput className="w-full" value={amount} onChange={setAmount} placeholder="0,00" />
        </label>
        <label className={ui.label}>
          <span className={ui.labelText}>Fecha</span>
          <DatePicker className="w-full" value={date} onChange={setDate} />
        </label>
      </div>
      <label className={ui.label}>
        <span className={ui.labelText}>Nota</span>
        <input className={`${ui.input} w-full`} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={ui.btnSecondary} onClick={onDone}>Cancelar</button>
        <button type="submit" className={ui.btnPrimary} disabled={transfer.isPending}>Transferir</button>
      </div>
    </form>
  )
}
