import { useEffect, useState } from 'react'
import { effectiveRange, presetRange, type RangePreset, type TxFilters } from '../../domain/txFilters'
import type { Category, Group, TxType, Wallet } from '../../domain/types'
import { DatePicker } from '../../components/DatePicker'
import { Icon } from '../../components/Icon'
import { ui } from '../../components/ui'

interface Props {
  filters: TxFilters
  onChange: (patch: Partial<TxFilters>) => void
  today: string
  wallets: Wallet[]
  groups: Group[]
  categories: Category[]
}

const PRESETS: { key: RangePreset | 'all'; label: string }[] = [
  { key: 'month', label: 'Este mes' },
  { key: 'prevMonth', label: 'Mes anterior' },
  { key: 'year', label: 'Este año' },
  { key: 'all', label: 'Todo' },
]

const SEARCH_DEBOUNCE_MS = 300
const control = `${ui.input} min-w-0 py-1.5 text-sm`

export function Filters({ filters, onChange, today, wallets, groups, categories }: Props) {
  const range = effectiveRange(filters, today)
  const activePreset = filters.all ? 'all'
    : PRESETS.find((p) => p.key !== 'all' && (() => {
      const r = presetRange(p.key, today)
      return r.from === range.from && r.to === range.to
    })())?.key

  // Search box: local text, pushed to the URL after a pause.
  const [text, setText] = useState(filters.q ?? '')
  const [lastQ, setLastQ] = useState(filters.q)
  if (filters.q !== lastQ) { setLastQ(filters.q); setText(filters.q ?? '') }
  useEffect(() => {
    if (text === (filters.q ?? '')) return
    const t = setTimeout(() => onChange({ q: text.trim() || undefined }), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [text, filters.q, onChange])

  const sortedGroups = [...groups].sort((a, b) => a.sort_order - b.sort_order)
  const groupOrder = new Map(sortedGroups.map((g, i) => [g.id, i]))
  const visibleCategories = categories
    .filter((c) => !filters.group || c.group_id === filters.group)
    .sort((a, b) => (groupOrder.get(a.group_id) ?? 0) - (groupOrder.get(b.group_id) ?? 0) || a.sort_order - b.sort_order)

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Periodo">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" aria-pressed={activePreset === p.key}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${activePreset === p.key
                ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              onClick={() => onChange(p.key === 'all'
                ? { from: undefined, to: undefined, all: true }
                : { ...presetRange(p.key, today), all: undefined })}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <label className="flex items-center gap-2">
            Desde
            <DatePicker small clearable aria-label="Desde" className="w-40" value={range.from ?? ''}
              onChange={(v) => onChange({ from: v || undefined, to: range.to, all: undefined })} />
          </label>
          <label className="flex items-center gap-2">
            Hasta
            <DatePicker small clearable aria-label="Hasta" className="w-40" value={range.to ?? ''}
              onChange={(v) => onChange({ from: range.from, to: v || undefined, all: undefined })} />
          </label>
        </div>
      </div>

      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xl text-slate-400" />
        <input type="search" aria-label="Buscar en notas" placeholder="Buscar en notas…" className={`${control} w-full pl-10`}
          value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <select aria-label="Cartera" className={control} value={filters.wallet ?? ''}
          onChange={(e) => onChange({ wallet: e.target.value || undefined })}>
          <option value="">Todas las carteras</option>
          {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select aria-label="Grupo" className={control} value={filters.group ?? ''}
          onChange={(e) => onChange({ group: e.target.value || undefined, category: undefined })}>
          <option value="">Todos los grupos</option>
          {sortedGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select aria-label="Categoría" className={control} value={filters.category ?? ''}
          onChange={(e) => onChange({ category: e.target.value || undefined })}>
          <option value="">Todas las categorías</option>
          {visibleCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Tipo" className={control} value={filters.type ?? ''}
          onChange={(e) => onChange({ type: (e.target.value || undefined) as TxType | undefined })}>
          <option value="">Todos los tipos</option>
          <option value="expense">Gastos</option>
          <option value="income">Ingresos</option>
          <option value="transfer">Transferencias</option>
        </select>
        <button type="button" className={`${ui.btnGhost} col-span-2 justify-self-end lg:col-span-1`}
          onClick={() => onChange({
            from: undefined, to: undefined, all: undefined, wallet: undefined, group: undefined, category: undefined, type: undefined, q: undefined,
          })}>
          Limpiar
        </button>
      </div>
    </div>
  )
}
