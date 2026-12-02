import { useExistingImportCount } from '../../api/import'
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
  importing: boolean
  error: string | null
  onBack: () => void
  onImport: () => void
}

const NEW_GROUP = 'newgroup'

export function MappingStep(props: Props) {
  const { rows, mappings, groups, categories, year, walletId, importing, error } = props
  const { data: existing = 0 } = useExistingImportCount(year, walletId)
  const sortedGroups = [...groups].sort(bySortOrder)
  const s = summarizeImport(rows, mappings, groups, categories)
  const missingName = rows.some((r) => {
    const m = mappings[r.rowIndex]
    return m?.action === 'new' && !m.name.trim()
  })

  return (
    <section className="space-y-4">
      {existing > 0 && (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Ya hay movimientos importados en {year} para esta cartera
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">Fila</th>
              <th className="px-3 py-2 font-medium">Grupo detectado</th>
              <th className="px-3 py-2 text-right font-medium">Total</th>
              <th className="px-3 py-2 text-right font-medium">Meses</th>
              <th className="px-3 py-2 font-medium">Acción</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <MappingRow key={row.rowIndex} row={row} {...props} sortedGroups={sortedGroups} />
            ))}
          </tbody>
        </table>
      </div>

      <p data-testid="import-summary" className="text-sm text-slate-700">
        Se crearán {s.txCount} movimientos (Ingresos {formatEUR(s.incomeCents)}, Gastos {formatEUR(s.expenseCents)}),{' '}
        {s.newCategories} categorías nuevas, {s.newGroups} grupos nuevos
      </p>
      {missingName && <p className={ui.error}>Hay categorías nuevas sin nombre</p>}
      {error && <p role="alert" className={ui.error}>{error}</p>}

      <div className="flex gap-2">
        <button type="button" className={ui.btnSecondary} onClick={props.onBack} disabled={importing}>Atrás</button>
        <button type="button" className={ui.btnPrimary} onClick={props.onImport} disabled={importing || s.txCount === 0 || missingName}>
          {importing ? 'Importando…' : 'Importar'}
        </button>
      </div>
    </section>
  )
}

function MappingRow({ row, mappings, suggestions, onMappingChange, categories, groups, sortedGroups }: Props & { row: ParsedRow; sortedGroups: Group[] }) {
  const mapping = mappings[row.rowIndex] ?? { action: 'skip' }
  const suggestion = suggestions[row.rowIndex]
  const months = row.amounts.filter((a) => a != null && a > 0).length
  const set = (m: RowMapping) => onMappingChange(row.rowIndex, m)
  const groupById = new Map(groups.map((g) => [g.id, g]))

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
    <tr className={`border-t border-slate-100 align-top ${mapping.action === 'skip' ? 'text-slate-400' : ''}`}>
      <td className="px-3 py-2">
        {row.label}
        {row.warnings.map((w) => <p key={w} className="text-xs text-amber-700">{w}</p>)}
      </td>
      <td className="px-3 py-2 text-slate-500">{row.groupHint ?? '—'}</td>
      <td className="px-3 py-2 text-right tabular-nums">{formatEUR(row.total)}</td>
      <td className="px-3 py-2 text-right tabular-nums">{months}</td>
      <td className="space-y-1 px-3 py-2">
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
              className={`${ui.input} min-w-0 flex-1 py-1`}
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
