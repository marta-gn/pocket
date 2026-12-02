import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { z } from 'zod'
import type { Category, Group, TxInput, TxType, Wallet } from '../../domain/types'
import { CategorySelect } from '../../components/CategorySelect'
import { MoneyInput } from '../../components/MoneyInput'
import { WalletSelect } from '../../components/WalletSelect'
import { ui } from '../../components/ui'

interface Props {
  groups: Group[]
  categories: Category[]
  wallets: Wallet[]
  today: string
  onSubmit: (input: TxInput) => Promise<void>
  /** Edit mode: prefilled values; the form is not cleared after saving. */
  initial?: TxInput
  submitLabel?: string
  /** Page mode: pressing "n" anywhere focuses the amount. */
  globalShortcut?: boolean
  /** Accessible name of the form. */
  label?: string
}

type FieldErrors = Partial<Record<'amount' | 'category' | 'transferWallet' | 'wallet' | 'date' | 'form', string>>

const TYPES: { value: TxType; label: string; key: string }[] = [
  { value: 'expense', label: 'Gasto', key: 'g' },
  { value: 'income', label: 'Ingreso', key: 'i' },
  { value: 'transfer', label: 'Transferencia', key: 't' },
]

const schema = z.object({
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.number({ error: 'Introduce un importe' }).positive('El importe debe ser mayor que 0'),
  wallet: z.string().min(1, 'Elige una cartera'),
  category: z.string(),
  transferWallet: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Introduce una fecha'),
}).superRefine((v, ctx) => {
  if (v.type !== 'transfer' && !v.category) ctx.addIssue({ code: 'custom', path: ['category'], message: 'Elige una categoría' })
  if (v.type === 'transfer') {
    if (!v.transferWallet) ctx.addIssue({ code: 'custom', path: ['transferWallet'], message: 'Elige la cartera destino' })
    else if (v.transferWallet === v.wallet) ctx.addIssue({ code: 'custom', path: ['transferWallet'], message: 'Elige una cartera distinta' })
  }
})

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

export function QuickAddForm({ groups, categories, wallets, today, onSubmit, initial, submitLabel = 'Añadir', globalShortcut = false, label }: Props) {
  const amountRef = useRef<HTMLInputElement>(null)
  const [type, setType] = useState<TxType>(initial?.type ?? 'expense')
  const [amount, setAmount] = useState<number | null>(initial?.amount_cents ?? null)
  const [category, setCategory] = useState(initial?.category_id ?? '')
  const [walletState, setWallet] = useState(initial?.wallet_id ?? '')
  const [transferWallet, setTransferWallet] = useState(initial?.transfer_wallet_id ?? '')
  const [date, setDate] = useState(initial?.date ?? today)
  const [note, setNote] = useState(initial?.note ?? '')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  // Wallets may arrive after the first render: default to the first active one.
  const wallet = walletState || wallets.find((w) => !w.archived)?.id || ''

  useEffect(() => { amountRef.current?.focus() }, [])

  useEffect(() => {
    if (!globalShortcut) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'n' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      e.preventDefault()
      amountRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [globalShortcut])

  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 2000)
    return () => clearTimeout(t)
  }, [saved])

  function changeType(next: TxType) {
    setType(next)
    setErrors({})
    const cat = categories.find((c) => c.id === category)
    const catKind = cat && groups.find((g) => g.id === cat.group_id)?.kind
    if (next === 'transfer' || (catKind && catKind !== next)) setCategory('')
  }

  function clear() {
    setAmount(null)
    setNote('')
    setCategory('')
    setErrors({})
    amountRef.current?.focus()
  }

  function onKeyDown(e: KeyboardEvent<HTMLFormElement>) {
    if (e.altKey) {
      const hit = TYPES.find((t) => e.key.toLowerCase() === t.key || e.code === `Key${t.key.toUpperCase()}`)
      if (hit) { e.preventDefault(); changeType(hit.value) }
    } else if (e.key === 'Escape' && !initial) {
      clear()
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const parsed = schema.safeParse({ type, amount: amount ?? undefined, wallet, category, transferWallet, date })
    if (!parsed.success) {
      const next: FieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors
        next[key] ??= issue.message
      }
      setErrors(next)
      return
    }
    setErrors({})
    setBusy(true)
    try {
      await onSubmit({
        date,
        amount_cents: parsed.data.amount,
        type,
        wallet_id: wallet,
        transfer_wallet_id: type === 'transfer' ? transferWallet : null,
        category_id: type === 'transfer' ? null : category,
        note: note.trim(),
      })
      if (!initial) {
        setAmount(null)
        setNote('')
        setSaved(true)
        amountRef.current?.focus()
      }
    } catch {
      setErrors({ form: 'No se pudo guardar el movimiento' })
    } finally {
      setBusy(false)
    }
  }

  const err = (k: keyof FieldErrors) => errors[k] && <p className={`${ui.error} text-xs`}>{errors[k]}</p>

  return (
    <form aria-label={label} onSubmit={submit} onKeyDown={onKeyDown} noValidate className="@container space-y-3">
      <fieldset className="flex flex-wrap gap-1" aria-label="Tipo">
        {TYPES.map((t) => (
          <label key={t.value} title={`Alt+${t.key.toUpperCase()}`}
            className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm has-focus-visible:ring-2 has-focus-visible:ring-slate-400 ${
              type === t.value
                ? t.value === 'income' ? 'border-emerald-600 bg-emerald-600 text-white'
                  : t.value === 'expense' ? 'border-red-600 bg-red-600 text-white'
                  : 'border-slate-700 bg-slate-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
            <input type="radio" name="tx-type" value={t.value} checked={type === t.value}
              onChange={() => changeType(t.value)} className="sr-only" />
            {t.label}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-[8rem_1fr_1fr_10rem_1fr_auto] @3xl:items-start">
        <div>
          <label className={ui.label}>
            <span className={ui.labelText}>Importe</span>
            <MoneyInput ref={amountRef} className="w-full" value={amount} onChange={setAmount} placeholder="0,00" />
          </label>
          {err('amount')}
        </div>

        {type === 'transfer' ? (
          <div>
            <label className={ui.label}>
              <span className={ui.labelText}>A cartera</span>
              <WalletSelect className="w-full" wallets={wallets} value={transferWallet} onChange={setTransferWallet} />
            </label>
            {err('transferWallet')}
          </div>
        ) : (
          <div>
            <label className={ui.label}>
              <span className={ui.labelText}>Categoría</span>
              <CategorySelect className="w-full" groups={groups} categories={categories} kind={type} value={category} onChange={setCategory} />
            </label>
            {err('category')}
          </div>
        )}

        <div>
          <label className={ui.label}>
            <span className={ui.labelText}>{type === 'transfer' ? 'De cartera' : 'Cartera'}</span>
            <WalletSelect className="w-full" wallets={wallets} value={wallet} onChange={setWallet} />
          </label>
          {err('wallet')}
        </div>

        <div>
          <label className={ui.label}>
            <span className={ui.labelText}>Fecha</span>
            <input type="date" className={`${ui.input} w-full`} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {err('date')}
        </div>

        <label className={`${ui.label} @md:col-span-2 @3xl:col-span-1`}>
          <span className={ui.labelText}>Nota</span>
          <input className={`${ui.input} w-full`} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="flex items-end gap-2 @md:col-span-2 @3xl:col-span-1 @3xl:pt-6">
          <button type="submit" className={`${ui.btnPrimary} w-full`} disabled={busy}>{submitLabel}</button>
        </div>
      </div>

      <div className="min-h-5 text-sm">
        {errors.form && <p role="alert" className={ui.error}>{errors.form}</p>}
        <p role="status" className="text-emerald-700">{saved ? 'Guardado' : ''}</p>
      </div>
    </form>
  )
}
