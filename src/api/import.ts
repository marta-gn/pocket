import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import {
  buildImportTransactions, mappingKind, newGroupKey, type ParsedRow, type RowMapping,
} from '../domain/excelImport'
import { normalize } from '../domain/text'
import type { Category, Group, GroupKind } from '../domain/types'
import { invalidateMoney, qk } from './keys'
import { unwrap } from './errors'

const CHUNK = 500

export interface ImportArgs {
  rows: ParsedRow[]
  mappings: Record<number, RowMapping>
  year: number
  walletId: string
  groups: Group[]
  categories: Category[]
}

export interface ImportResult { batchId: string; created: number; newCategories: number; newGroups: number }

const nextSort = (items: { sort_order: number }[]) => items.reduce((m, i) => Math.max(m, i.sort_order + 1), 0)

/**
 * 1) creates the new groups, 2) the new categories (reusing one that already exists with the same
 * name in the target group), 3) inserts one transaction per positive cell, tagged with a batch id.
 * If inserting transactions fails, the batch is deleted (groups/categories created stay).
 */
export async function runImport({ rows, mappings, year, walletId, groups, categories }: ImportArgs): Promise<ImportResult> {
  const active = rows.filter((r) => mappings[r.rowIndex] && mappings[r.rowIndex].action !== 'skip')

  // 1) New groups, unique by normalized name.
  const groupIdByKey = new Map<string, { id: string; kind: GroupKind }>()
  const groupsToCreate = new Map<string, { name: string; kind: GroupKind }>()
  for (const r of active) {
    const m = mappings[r.rowIndex]
    if (m.action === 'new' && !m.groupId && m.newGroupName) {
      const key = newGroupKey(m.newGroupName)
      const existing = groups.find((g) => newGroupKey(g.name) === key)
      if (existing) groupIdByKey.set(key, { id: existing.id, kind: existing.kind })
      else if (!groupsToCreate.has(key)) groupsToCreate.set(key, { name: m.newGroupName.trim(), kind: m.kind })
    }
  }
  let groupSort = nextSort(groups)
  if (groupsToCreate.size) {
    const created = unwrap(await supabase.from('category_groups')
      .insert([...groupsToCreate.values()].map((g) => ({ ...g, sort_order: groupSort++ })))
      .select('id, name, kind'))
    for (const g of created) groupIdByKey.set(newGroupKey(g.name), { id: g.id, kind: g.kind })
  }
  const allGroups: Group[] = [...groups, ...[...groupIdByKey.values()].map((g) => ({ id: g.id, name: '', kind: g.kind, sort_order: 0 }))]

  // 2) New categories, unique by (group, normalized name).
  const categoryIdByKey = new Map<string, string>()
  const toCreate: { key: string; group_id: string; name: string; emoji: string | null }[] = []
  const targetGroupOf = (m: Extract<RowMapping, { action: 'new' }>) =>
    m.groupId ?? (m.newGroupName ? groupIdByKey.get(newGroupKey(m.newGroupName))?.id : undefined)
  for (const r of active) {
    const m = mappings[r.rowIndex]
    if (m.action !== 'new') continue
    const groupId = targetGroupOf(m)
    if (!groupId) throw new Error(`Sin grupo para "${m.name}"`)
    const key = `${groupId}|${normalize(m.name)}`
    if (categoryIdByKey.has(key) || toCreate.some((c) => c.key === key)) continue
    const existing = categories.find((c) => c.group_id === groupId && normalize(c.name) === normalize(m.name))
    if (existing) categoryIdByKey.set(key, existing.id)
    else toCreate.push({ key, group_id: groupId, name: m.name.trim(), emoji: m.emoji })
  }
  if (toCreate.length) {
    const sortByGroup = new Map<string, number>()
    const rowsToInsert = toCreate.map(({ group_id, name, emoji }) => {
      const sort = sortByGroup.get(group_id) ?? nextSort(categories.filter((c) => c.group_id === group_id))
      sortByGroup.set(group_id, sort + 1)
      return { group_id, name, emoji, sort_order: sort }
    })
    const created = unwrap(await supabase.from('categories').insert(rowsToInsert).select('id, group_id, name'))
    for (const c of created) categoryIdByKey.set(`${c.group_id}|${normalize(c.name)}`, c.id)
  }

  // 3) Transactions.
  const txMapping: Record<number, { categoryId: string; kind: GroupKind } | null> = {}
  for (const r of active) {
    const m = mappings[r.rowIndex]
    const kind = mappingKind(m, allGroups, categories)
    const categoryId = m.action === 'existing' ? m.categoryId
      : m.action === 'new' ? categoryIdByKey.get(`${targetGroupOf(m)}|${normalize(m.name)}`) : undefined
    txMapping[r.rowIndex] = categoryId && kind ? { categoryId, kind } : null
  }
  const batchId = crypto.randomUUID()
  const txs = buildImportTransactions(active, txMapping, { year, walletId, batchId })
  try {
    for (let i = 0; i < txs.length; i += CHUNK) {
      unwrap(await supabase.from('transactions').insert(txs.slice(i, i + CHUNK)))
    }
  } catch (e) {
    await supabase.from('transactions').delete().eq('import_batch_id', batchId)
    throw e
  }
  return { batchId, created: txs.length, newCategories: toCreate.length, newGroups: groupsToCreate.size }
}

export async function undoImport(batchId: string): Promise<number> {
  const deleted = unwrap(await supabase.from('transactions').delete().eq('import_batch_id', batchId).select('id'))
  return deleted.length
}

function invalidateAll(qc: QueryClient) {
  return Promise.all([
    invalidateMoney(qc),
    qc.invalidateQueries({ queryKey: qk.groups }),
    qc.invalidateQueries({ queryKey: qk.categories }),
    qc.invalidateQueries({ queryKey: ['importedCount'] }),
  ])
}

export function useRunImport() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: runImport, onSuccess: () => invalidateAll(qc) })
}

export function useUndoImport() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: undoImport, onSuccess: () => invalidateAll(qc) })
}

/** Imported transactions already in that year + wallet (to warn about importing twice). */
export function useExistingImportCount(year: number, walletId: string) {
  return useQuery({
    queryKey: ['importedCount', year, walletId],
    enabled: !!walletId,
    queryFn: async () => {
      const { count, error } = await supabase.from('transactions')
        .select('id', { count: 'exact', head: true })
        .not('import_batch_id', 'is', null)
        .eq('wallet_id', walletId)
        .gte('date', `${year}-01-01`).lte('date', `${year}-12-31`)
      if (error) throw error
      return count ?? 0
    },
  })
}
