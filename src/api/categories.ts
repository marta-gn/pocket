import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Category, Group } from '../domain/types'
import { qk } from './keys'
import { unwrap } from './errors'

export function useGroups() {
  return useQuery({
    queryKey: qk.groups,
    queryFn: async (): Promise<Group[]> =>
      unwrap(await supabase.from('category_groups').select('id, name, kind, sort_order').order('sort_order').order('name')),
  })
}

/** Includes archived categories; the UI decides what to hide. */
export function useCategories() {
  return useQuery({
    queryKey: qk.categories,
    queryFn: async (): Promise<Category[]> =>
      unwrap(await supabase.from('categories')
        .select('id, group_id, name, emoji, archived, sort_order').order('sort_order').order('name')),
  })
}

export type GroupInput = Pick<Group, 'name' | 'kind'> & Partial<Pick<Group, 'id' | 'sort_order'>>
export type CategoryInput = Pick<Category, 'group_id' | 'name' | 'emoji'> &
  Partial<Pick<Category, 'id' | 'archived' | 'sort_order'>>

function useInvalidateCatalog() {
  const qc = useQueryClient()
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: qk.groups }),
    qc.invalidateQueries({ queryKey: qk.categories }),
  ])
}

export function useUpsertGroup() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: async ({ id, ...fields }: GroupInput) => {
      if (id) unwrap(await supabase.from('category_groups').update(fields).eq('id', id))
      else unwrap(await supabase.from('category_groups').insert(fields))
    },
    onSuccess: invalidate,
  })
}

export function useDeleteGroup() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('category_groups').delete().eq('id', id))
    },
    onSuccess: invalidate,
  })
}

export function useUpsertCategory() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: async ({ id, ...fields }: CategoryInput) => {
      if (id) unwrap(await supabase.from('categories').update(fields).eq('id', id))
      else unwrap(await supabase.from('categories').insert(fields))
    },
    onSuccess: invalidate,
  })
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('categories').delete().eq('id', id))
    },
    onSuccess: invalidate,
  })
}

/** Persists the given order: ids[i] gets sort_order = i. */
export function useReorder(table: 'category_groups' | 'categories' | 'wallets') {
  const qc = useQueryClient()
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.all(
        ids.map((id, i) => supabase.from(table).update({ sort_order: i }).eq('id', id)),
      )
      results.forEach((r) => unwrap(r))
    },
    onSuccess: () => (table === 'wallets' ? qc.invalidateQueries({ queryKey: qk.wallets }) : invalidate()),
  })
}
