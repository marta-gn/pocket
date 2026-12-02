/** Returns a new array with `id` moved one step (dir -1 up, +1 down), or null if it can't move. */
export function moveItem(ids: readonly string[], id: string, dir: -1 | 1): string[] | null {
  const i = ids.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= ids.length) return null
  const next = [...ids]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** Comparator: sort_order, then name (Spanish collation). */
export const bySortOrder = <T extends { sort_order: number; name: string }>(a: T, b: T) =>
  a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'es')
