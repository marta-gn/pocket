import { useExistingImportCount } from '../../api/import'
import { Icon } from '../../components/Icon'
import { ui } from '../../components/ui'
import { iconFromEmoji } from '../../domain/icons'
import { summarizeImport, type ParsedRow, type RowMapping } from '../../domain/excelImport'
import { formatEUR } from '../../domain/money'
import { bySortOrder } from '../../domain/order'
import type { Category, Group } from '../../domain/types'

interface Props {
  rows: ParsedRow[]
  mappings: Record<number, RowMapping>
  /** autoMatch's suggestion per row, used as default when switching a row to "new". */
  suggestions: Record<number, RowMapping>
  onMappingChange: (rowIndex: number, mapping: RowMapping) => void
  groups: Group[]
  categories: Category[]
  year: number
  walletId: string
  /** What is being imported, shown above the table. */
  context: { fileName: string; sheet: string; walletName: string }
  importing: boolean
  error: string | null
  onBack: () => void
  onImport: () => void
}

const NEW_GROUP = 'newgroup'
const MONTH_INITIALS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

export function MappingStep(props: Props) {
  const { rows, mappings, groups, categories, year, walletId, context, importing, error } = props
  const { data: existing = 0 } = useExistingImportCount(year, walletId)
  const sortedGroups = [...groups].sort(bySortOrder)
  const s = summarizeImport(rows, mappings, groups, categories)
  const missingName = rows.some((r) => {
    const m = mappings[r.rowIndex]
    return m?.action === 'new' && !m.name.trim()
  })
  const counts = { existing: 0, new: 0, skip: 0 }
  for (const r of rows) counts[mappings[r.rowIndex]?.action ?? 'skip']++

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-slate-600">
          <Icon name="description" className="text-lg text-slate-500" />
          <span className="truncate font-medium text-slate-800">{context.fileName}</span>
          <span aria-hidden>·</span><span>{context.sheet}</span>
          <span aria-hidden>·</span><span>{year}</span>
          <span aria-hidden>·</span><span>{context.walletName}</span>
        </p>
        <ul aria-label="Estado de las filas" className="flex flex-wrap gap-2 text-xs">
          <li className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{counts.existing} asignadas</li>
          <li className="rounded-full bg-sky-50 px-2.5 py-1 text-slate-700">{counts.new} nuevas</li>
          <li className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-500">{counts.skip} ignoradas</li>
        </ul>
      </div>

      {existing > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Icon name="warning" className="text-lg" />
          <span>Ya hay movimientos importados en {year} para esta cartera</span>
        </p>
      )}

      {/* Altura limitada al viewport: así la barra de scroll horizontal queda siempre a la vista
          en lugar de al final de todas las filas. La cabecera se queda fija al hacer scroll vertical. */}
      <div className="max-h-[max(16rem,calc(100dvh-20rem))] overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm md:max-h-[max(16rem,calc(100dvh-14rem))]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-[1] border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2.5 font-medium">Fila</th>
              <th className="px-3 py-2.5 font-medium">Grupo detectado</th>
              <th className="px-3 py-2.5 text-right font-medium">Total</th>
              <th className="px-3 py-2.5 font-medium">Meses</th>
              <th className="min-w-64 px-3 py-2.5 font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <MappingRow key={row.rowIndex} row={row} {...props} sortedGroups={sortedGroups} />
            ))}
          </tbody>
        </table>
      </div>

      {missingName && <p className={ui.error}>Hay categorías nuevas sin nombre</p>}
      {error && <p role="alert" className={ui.error}>{error}</p>}

      <div className="sticky bottom-16 z-[5] flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg sm:flex-row sm:items-center sm:justify-between md:bottom-4">
        <p data-testid="import-summary" className="text-sm text-slate-700">
          Se crearán <strong>{s.txCount} movimientos</strong> (Ingresos <span className="text-emerald-600">{formatEUR(s.incomeCents)}</span>,{' '}
          Gastos <span className="text-red-600">{formatEUR(s.expenseCents)}</span>),{' '}
          {s.newCategories} categorías nuevas, {s.newGroups} grupos nuevos
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className={`${ui.btnSecondary} inline-flex items-center gap-1`} onClick={props.onBack} disabled={importing}>
            <Icon name="arrow_back" className="text-base" />Atrás
          </button>
          <button type="button" className={ui.btnPrimary} onClick={props.onImport} disabled={importing || s.txCount === 0 || missingName}>
            {importing ? 'Importando…' : 'Importar'}
          </button>
        </div>
      </div>
    </section>
  )
}

function MonthDots({ amounts }: { amounts: (number | null)[] }) {
  const filled = amounts.map((a) => a != null && a > 0)
  const count = filled.filter(Boolean).length
  return (
    <span className="flex items-center gap-2" title={`${count} de 12 meses con importe`}>
      <span aria-hidden className="flex gap-0.5">
        {MONTH_INITIALS.map((m, i) => (
          <span key={i} className={`h-3 w-1.5 rounded-sm ${filled[i] ? 'bg-slate-500' : 'bg-slate-200'}`} title={m} />
        ))}
      </span>
      <span className="tabular-nums text-slate-500">{count}</span>
    </span>
  )
}

function MappingRow({ row, mappings, suggestions, onMappingChange, categories, groups, sortedGroups }: Props & { row: ParsedRow; sortedGroups: Group[] }) {
  const mapping = mappings[row.rowIndex] ?? { action: 'skip' }
  const suggestion = suggestions[row.rowIndex]
  const set = (m: RowMapping) => onMappingChange(row.rowIndex, m)
  const groupById = new Map(groups.map((g) => [g.id, g]))
  const skipped = mapping.action === 'skip'

  const actionValue = mapping.action === 'existing' ? `cat:${mapping.categoryId}` : mapping.action
  function onAction(value: string) {
    if (value === 'skip') return set({ action: 'skip' })
    if (value.startsWith('cat:')) return set({ action: 'existing', categoryId: value.slice(4) })
    if (suggestion?.action === 'new') return set(suggestion)
    // Default group for a new category: the one of the category it was mapped to, else the last expense group.
    const fromCat = mapping.action === 'existing' ? categories.find((c) => c.id === mapping.categoryId)?.group_id : undefined
    const group = (fromCat && groupById.get(fromCat)) || sortedGroups.filter((g) => g.kind === 'expense').at(-1)
    set({ action: 'new', name: row.name, icon: iconFromEmoji(row.emoji), groupId: group?.id ?? null, kind: group?.kind ?? 'expense' })
  }

  // A brand-new group can be chosen only if autoMatch proposed one (from the sheet's "Total X" row).
  const newGroupName = suggestion?.action === 'new' ? suggestion.newGroupName : undefined
  function onGroup(value: string) {
    if (mapping.action !== 'new') return
    if (value === NEW_GROUP && suggestion?.action === 'new') return set({ ...mapping, groupId: null, newGroupName, kind: suggestion.kind })
    const g = groupById.get(value.slice(2))
    if (g) set({ action: 'new', name: mapping.name, icon: mapping.icon, groupId: g.id, kind: g.kind })
  }

  return (
    <tr className={`border-t border-slate-100 align-top transition-colors ${
      skipped ? 'text-slate-400' : mapping.action === 'new' ? 'bg-sky-50/60' : 'hover:bg-slate-50'}`}>
      <td className="px-3 py-2.5">
        <span className={skipped ? 'line-through decoration-slate-300' : 'font-medium'}>{row.label}</span>
        {row.warnings.map((w) => (
          <p key={w} className="mt-0.5 flex items-center gap-1 text-xs text-amber-700">
            <Icon name="warning" className="text-sm" />{w}
          </p>
        ))}
      </td>
      <td className="px-3 py-2.5 text-slate-500">{row.groupHint ?? '—'}</td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{formatEUR(row.total)}</td>
      <td className="px-3 py-2.5"><MonthDots amounts={row.amounts} /></td>
      <td className="space-y-1.5 px-3 py-2">
        <select aria-label={`Acción para ${row.label}`} className={`${ui.input} w-full py-1`} value={actionValue} onChange={(e) => onAction(e.target.value)}>
          <option value="skip">Ignorar</option>
          <option value="new">Nueva categoría…</option>
          {sortedGroups.map((g) => (
            <optgroup key={g.id} label={g.name}>
              {categories.filter((c) => c.group_id === g.id && (!c.archived || actionValue === `cat:${c.id}`)).sort(bySortOrder).map((c) => (
                <option key={c.id} value={`cat:${c.id}`}>{c.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        {mapping.action === 'new' && (
          <div className="flex gap-1">
            <input
              aria-label={`Nombre para ${row.label}`}
              placeholder="Nombre"
              className={`${ui.input} min-w-0 flex-1 py-1 ${!mapping.name.trim() ? 'border-red-600' : ''}`}
              value={mapping.name}
              onChange={(e) => set({ ...mapping, name: e.target.value })}
            />
            <select
              aria-label={`Grupo para ${row.label}`}
              className={`${ui.input} py-1`}
              value={mapping.groupId ? `g:${mapping.groupId}` : NEW_GROUP}
              onChange={(e) => onGroup(e.target.value)}
            >
              {sortedGroups.map((g) => <option key={g.id} value={`g:${g.id}`}>{g.name}</option>)}
              {newGroupName && <option value={NEW_GROUP}>Nuevo grupo: {newGroupName}</option>}
            </select>
          </div>
        )}
      </td>
    </tr>
  )
}
