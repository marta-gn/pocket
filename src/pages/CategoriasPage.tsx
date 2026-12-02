import { useCallback, useState, type FormEvent } from 'react'
import {
  useCategories, useDeleteCategory, useDeleteGroup, useGroups, useReorder, useUpsertCategory, useUpsertGroup,
} from '../api/categories'
import { isFkViolation, isUniqueViolation } from '../api/errors'
import { bySortOrder, moveItem } from '../domain/order'
import { displayName } from '../domain/text'
import type { Category, Group, GroupKind } from '../domain/types'
import { EmojiInput } from '../components/EmojiInput'
import { Modal } from '../components/Modal'
import { ui } from '../components/ui'

type Dialog =
  | { kind: 'group'; group: Group | null }
  | { kind: 'category'; category: Category | null; groupId: string }
  | null

const nextSort = (items: { sort_order: number }[]) => items.reduce((max, i) => Math.max(max, i.sort_order + 1), 0)

export default function CategoriasPage() {
  const { data: groupsRaw = [], isLoading } = useGroups()
  const { data: categories = [] } = useCategories()
  const upsertCategory = useUpsertCategory()
  const deleteGroup = useDeleteGroup()
  const deleteCategory = useDeleteCategory()
  const reorderGroups = useReorder('category_groups')
  const reorderCategories = useReorder('categories')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const close = useCallback(() => setDialog(null), [])

  const groups = [...groupsRaw].sort(bySortOrder)
  const groupIds = groups.map((g) => g.id)
  const hasArchived = categories.some((c) => c.archived)

  async function run(action: () => Promise<unknown>, fallback: string) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(isFkViolation(e) ? 'Tiene movimientos: archívala en su lugar' : fallback)
    }
  }

  const saveCategory = (c: Category, patch: Partial<Category>) =>
    run(() => upsertCategory.mutateAsync({ id: c.id, group_id: c.group_id, name: c.name, emoji: c.emoji, ...patch }),
      'No se pudo guardar la categoría')

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Categorías</h1>
        <div className="flex items-center gap-4">
          {hasArchived && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              Mostrar archivadas
            </label>
          )}
          <button type="button" className={ui.btnPrimary} onClick={() => setDialog({ kind: 'group', group: null })}>Nuevo grupo</button>
        </div>
      </header>

      {error && <p role="alert" className={ui.error}>{error}</p>}
      {isLoading && <p className="text-slate-500">Cargando…</p>}

      {groups.map((g) => {
        const all = categories.filter((c) => c.group_id === g.id).sort(bySortOrder)
        const visible = all.filter((c) => showArchived || !c.archived)
        const visibleIds = visible.map((c) => c.id)
        const headingId = `group-${g.id}`
        return (
          <section key={g.id} aria-labelledby={headingId} className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3">
              <h2 id={headingId} className="font-semibold">{g.name}</h2>
              <span className={`rounded px-2 py-0.5 text-xs ${g.kind === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {g.kind === 'income' ? 'Ingreso' : 'Gasto'}
              </span>
              <div className="ml-auto flex flex-wrap gap-1">
                <MoveButtons ids={groupIds} id={g.id} onMove={(ids) => run(() => reorderGroups.mutateAsync(ids), 'No se pudo reordenar')} />
                <button type="button" className={ui.btnGhost} onClick={() => setDialog({ kind: 'group', group: g })}>Renombrar</button>
                <button type="button" className={ui.btnDanger} disabled={all.length > 0}
                  title={all.length > 0 ? 'Vacía el grupo antes de borrarlo' : undefined}
                  onClick={() => { if (window.confirm(`¿Eliminar el grupo "${g.name}"?`)) void run(() => deleteGroup.mutateAsync(g.id), 'No se pudo eliminar el grupo') }}>
                  Eliminar grupo
                </button>
              </div>
            </div>

            <ul className="divide-y divide-slate-100">
              {visible.map((c) => (
                <li key={c.id} aria-label={displayName(c)} className={`flex flex-wrap items-center gap-2 px-4 py-2 ${c.archived ? 'opacity-50' : ''}`}>
                  <span className="min-w-0 flex-1 truncate">{displayName(c)}</span>
                  {c.archived && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Archivada</span>}
                  <select aria-label="Grupo" value={c.group_id} className={`${ui.input} py-1 text-sm`}
                    onChange={(e) => void saveCategory(c, { group_id: e.target.value })}>
                    {groups.map((og) => <option key={og.id} value={og.id}>{og.name}</option>)}
                  </select>
                  <MoveButtons ids={visibleIds} id={c.id} onMove={(ids) => run(() => reorderCategories.mutateAsync(ids), 'No se pudo reordenar')} />
                  <button type="button" className={ui.btnGhost} onClick={() => setDialog({ kind: 'category', category: c, groupId: c.group_id })}>Editar</button>
                  <button type="button" className={ui.btnGhost} onClick={() => void saveCategory(c, { archived: !c.archived })}>
                    {c.archived ? 'Desarchivar' : 'Archivar'}
                  </button>
                  <button type="button" className={ui.btnDanger}
                    onClick={() => { if (window.confirm(`¿Eliminar la categoría "${c.name}"?`)) void run(() => deleteCategory.mutateAsync(c.id), 'No se pudo eliminar la categoría') }}>
                    Eliminar
                  </button>
                </li>
              ))}
              {visible.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">Sin categorías</li>}
            </ul>
            <div className="px-4 py-2">
              <button type="button" className={ui.btnGhost} onClick={() => setDialog({ kind: 'category', category: null, groupId: g.id })}>
                Nueva categoría
              </button>
            </div>
          </section>
        )
      })}

      <Modal open={dialog?.kind === 'group'} title={dialog?.kind === 'group' && dialog.group ? 'Renombrar grupo' : 'Nuevo grupo'} onClose={close}>
        {dialog?.kind === 'group' && <GroupForm group={dialog.group} nextSortOrder={nextSort(groups)} onDone={close} />}
      </Modal>
      <Modal open={dialog?.kind === 'category'} title={dialog?.kind === 'category' && dialog.category ? 'Editar categoría' : 'Nueva categoría'} onClose={close}>
        {dialog?.kind === 'category' && (
          <CategoryForm
            category={dialog.category}
            groupId={dialog.groupId}
            nextSortOrder={nextSort(categories.filter((c) => c.group_id === dialog.groupId))}
            onDone={close}
          />
        )}
      </Modal>
    </div>
  )
}

function MoveButtons({ ids, id, onMove }: { ids: string[]; id: string; onMove: (ids: string[]) => void }) {
  const up = moveItem(ids, id, -1)
  const down = moveItem(ids, id, 1)
  return (
    <>
      <button type="button" aria-label="Subir" className={ui.btnGhost} disabled={!up} onClick={() => up && onMove(up)}>▲</button>
      <button type="button" aria-label="Bajar" className={ui.btnGhost} disabled={!down} onClick={() => down && onMove(down)}>▼</button>
    </>
  )
}

function GroupForm({ group, nextSortOrder, onDone }: { group: Group | null; nextSortOrder: number; onDone: () => void }) {
  const upsert = useUpsertGroup()
  const [name, setName] = useState(group?.name ?? '')
  const [kind, setKind] = useState<GroupKind>(group?.kind ?? 'expense')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('El nombre es obligatorio')
    setError(null)
    try {
      await upsert.mutateAsync(group ? { id: group.id, name: trimmed, kind } : { name: trimmed, kind, sort_order: nextSortOrder })
      onDone()
    } catch (err) {
      setError(isUniqueViolation(err) ? 'Ya existe un grupo con ese nombre' : 'No se pudo guardar')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className={ui.label}>
        <span className={ui.labelText}>Nombre</span>
        <input className={`${ui.input} w-full`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className={ui.label}>
        <span className={ui.labelText}>Tipo</span>
        <select className={`${ui.input} w-full`} value={kind} onChange={(e) => setKind(e.target.value as GroupKind)}>
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
        </select>
      </label>
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={ui.btnSecondary} onClick={onDone}>Cancelar</button>
        <button type="submit" className={ui.btnPrimary} disabled={upsert.isPending}>Guardar</button>
      </div>
    </form>
  )
}

function CategoryForm({ category, groupId, nextSortOrder, onDone }: {
  category: Category | null; groupId: string; nextSortOrder: number; onDone: () => void
}) {
  const upsert = useUpsertCategory()
  const [name, setName] = useState(category?.name ?? '')
  const [emoji, setEmoji] = useState<string | null>(category?.emoji ?? null)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('El nombre es obligatorio')
    setError(null)
    try {
      await upsert.mutateAsync(category
        ? { id: category.id, group_id: category.group_id, name: trimmed, emoji }
        : { name: trimmed, emoji, group_id: groupId, sort_order: nextSortOrder })
      onDone()
    } catch (err) {
      setError(isUniqueViolation(err) ? 'Ya existe una categoría con ese nombre en el grupo' : 'No se pudo guardar')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-end gap-3">
        <EmojiInput value={emoji} onChange={setEmoji} />
        <label className={`${ui.label} flex-1`}>
          <span className={ui.labelText}>Nombre</span>
          <input className={`${ui.input} w-full`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
      </div>
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={ui.btnSecondary} onClick={onDone}>Cancelar</button>
        <button type="submit" className={ui.btnPrimary} disabled={upsert.isPending}>Guardar</button>
      </div>
    </form>
  )
}
