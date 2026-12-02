import { MONTHS_ES, firstOfMonth } from './dates'
import { centsFromNumber, formatEUR, parseAmountInput } from './money'
import { bySortOrder } from './order'
import { iconFromEmoji } from './icons'
import { normalize, splitEmoji } from './text'
import type { Category, Group, GroupKind } from './types'

export interface ParsedRow {
  rowIndex: number
  /** Original cell text. */
  label: string
  name: string
  emoji: string | null
  /** From the following "Total X" row, e.g. 'Ingresos', 'gastos vitales'. */
  groupHint: string | null
  /** 12 entries, cents; null = empty / skipped. */
  amounts: (number | null)[]
  total: number
  warnings: string[]
}

export interface ParsedSheet {
  headerRowIndex: number
  labelCol: number
  /** 12 entries; -1 when that month has no column. */
  monthCols: number[]
  rows: ParsedRow[]
}

export type RowMapping =
  | { action: 'skip' }
  | { action: 'existing'; categoryId: string }
  | { action: 'new'; name: string; icon: string | null; groupId: string | null; newGroupName?: string; kind: GroupKind }

export interface ImportTx {
  date: string
  amount_cents: number
  type: 'income' | 'expense'
  category_id: string
  wallet_id: string
  note: string
  import_batch_id: string
}

const MIN_MONTHS_IN_HEADER = 6

/** normalized month name or abbreviation -> month0 */
const MONTH_ALIASES: Record<string, number> = Object.fromEntries(
  MONTHS_ES.flatMap((m, i) => {
    const full = normalize(m)
    return [[full, i], [full.slice(0, 3), i]]
  }).concat([['sept', 8], ['setiembre', 8], ['set', 8]]),
)

function monthIndex(cell: unknown): number | null {
  if (typeof cell !== 'string') return null
  const key = normalize(cell).replace(/\.$/, '')
  return MONTH_ALIASES[key] ?? null
}

/** Excel cell -> cents. Numbers are euros; strings use Spanish formatting. Empty, '-' and 0 -> null. */
export function parseCellAmount(v: unknown): number | null {
  let cents: number | null = null
  if (typeof v === 'number' && Number.isFinite(v)) cents = centsFromNumber(v)
  else if (typeof v === 'string') cents = parseAmountInput(v)
  return cents === 0 ? null : cents
}

/** First row with at least 6 cells that read as Spanish month names (a "Total" column is ignored). */
export function findMonthHeader(matrix: unknown[][]): { rowIndex: number; monthCols: number[] } | null {
  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex++) {
    const monthCols = Array<number>(12).fill(-1)
    let found = 0
    ;(matrix[rowIndex] ?? []).forEach((cell, col) => {
      const m = monthIndex(cell)
      if (m != null && monthCols[m] === -1) { monthCols[m] = col; found++ }
    })
    if (found >= MIN_MONTHS_IN_HEADER) return { rowIndex, monthCols }
  }
  return null
}

const cellText = (v: unknown) => (v == null ? '' : String(v)).trim()

export function parseMatrix(matrix: unknown[][]): ParsedSheet {
  const header = findMonthHeader(matrix)
  if (!header) throw new Error('No se encontró la fila de meses')
  const { rowIndex: headerRowIndex, monthCols } = header
  const labelCol = Math.max(0, Math.min(...monthCols.filter((c) => c >= 0)) - 1)

  const rows: ParsedRow[] = []
  let blockStart = 0 // index in `rows` of the first row without a group hint yet

  for (let rowIndex = headerRowIndex + 1; rowIndex < matrix.length; rowIndex++) {
    const cells = matrix[rowIndex] ?? []
    const label = cellText(cells[labelCol])
    const norm = normalize(label)

    if (norm.startsWith('total')) {
      const hint = label.replace(/^\s*total\s*/i, '').trim() || null
      for (let i = blockStart; i < rows.length; i++) rows[i].groupHint = hint
      blockStart = rows.length
      continue
    }

    const warnings: string[] = []
    const amounts = monthCols.map((col, m) => {
      if (col < 0) return null
      const cents = parseCellAmount(cells[col])
      if (cents != null && cents < 0) {
        warnings.push(`Valor negativo en ${MONTHS_ES[m]} (${formatEUR(cents)}): se omitirá`)
        return null
      }
      return cents
    })

    // Blank rows, and unlabelled ones (e.g. a grand-total row): nothing to map to a category.
    if (label === '') continue

    const { emoji, name } = splitEmoji(label)
    rows.push({
      rowIndex, label, name, emoji, groupHint: null, amounts,
      total: amounts.reduce<number>((s, a) => s + (a ?? 0), 0),
      warnings,
    })
  }

  return { headerRowIndex, labelCol, monthCols, rows }
}

/**
 * Suggests what to do with each parsed row:
 * - same normalized name as an existing category → that one;
 * - otherwise a new category in the row's group (or a new group named after the hint);
 * - rows without amounts and without a match are skipped by default.
 *
 * The row's group comes from its "Total X" hint. Sheets without "Total" rows (e.g. the 2026
 * layout) get it from context instead: the nearest row above that resolved to a group
 * (a unique name match or an earlier inference), else the nearest one below; as a last
 * resort, the last expense group. Context is only taken from other rows without hint.
 * A name repeated in several groups (e.g. "Bizums") picks the candidate in the row's group.
 */
export function autoMatch(rows: ParsedRow[], categories: Category[], groups: Group[]): RowMapping[] {
  const sortedGroups = [...groups].sort(bySortOrder)
  const groupById = new Map(groups.map((g) => [g.id, g]))
  const lastExpense = sortedGroups.filter((g) => g.kind === 'expense').at(-1) ?? null
  const groupForHint = (hint: string) => {
    const h = normalize(hint)
    return sortedGroups.find((g) => normalize(g.name).includes(h)) ?? null
  }
  const candidatesOf = (row: ParsedRow) => categories
    .filter((c) => normalize(c.name) === normalize(row.name))
    .sort((a, b) => Number(a.archived) - Number(b.archived))

  // 1) Group known without context: from the hint, or from a unique name match.
  const anchors: (Group | null)[] = rows.map((row) => {
    if (row.groupHint) return groupForHint(row.groupHint)
    const candidates = candidatesOf(row)
    return candidates.length === 1 ? groupById.get(candidates[0].group_id) ?? null : null
  })

  // 2) Rows without hint: nearest resolved neighbour above (including inferred ones), else below.
  const context: (Group | null)[] = [...anchors]
  const noHint = (i: number) => rows[i].groupHint == null
  for (let i = 0; i < rows.length; i++) {
    if (!noHint(i) || context[i]) continue
    for (let j = i - 1; j >= 0 && noHint(j) && !context[i]; j--) context[i] = context[j]
    for (let j = i + 1; j < rows.length && noHint(j) && !context[i]; j++) context[i] = anchors[j]
  }

  return rows.map((row, i): RowMapping => {
    const group = context[i]
    const candidates = candidatesOf(row)
    if (candidates.length > 0) {
      const preferred = candidates.find((c) => group && c.group_id === group.id) ?? candidates[0]
      return { action: 'existing', categoryId: preferred.id }
    }

    if (row.total === 0) return { action: 'skip' }

    if (row.groupHint && !group) {
      const kind: GroupKind = normalize(row.groupHint).includes('ingreso') ? 'income' : 'expense'
      return { action: 'new', name: row.name, icon: iconFromEmoji(row.emoji), groupId: null, newGroupName: row.groupHint, kind }
    }
    const target = group ?? lastExpense
    return { action: 'new', name: row.name, icon: iconFromEmoji(row.emoji), groupId: target?.id ?? null, kind: target?.kind ?? 'expense' }
  })
}

/** One transaction per positive monthly amount, dated the 1st of that month. */
export function buildImportTransactions(
  rows: ParsedRow[],
  mapping: Record<number, { categoryId: string; kind: GroupKind } | null>,
  opts: { year: number; walletId: string; batchId: string },
): ImportTx[] {
  return rows.flatMap((row) => {
    const target = mapping[row.rowIndex]
    if (!target) return []
    return row.amounts.flatMap((cents, m) =>
      cents != null && cents > 0
        ? [{
            date: firstOfMonth(opts.year, m),
            amount_cents: cents,
            type: target.kind,
            category_id: target.categoryId,
            wallet_id: opts.walletId,
            note: 'Importado',
            import_batch_id: opts.batchId,
          }]
        : [],
    )
  })
}

/** income/expense of a row's target: an existing category's group, the chosen group, or the new group's kind. */
export function mappingKind(mapping: RowMapping, groups: Group[], categories: Category[]): GroupKind | null {
  const kindOfGroup = (id: string) => groups.find((g) => g.id === id)?.kind ?? null
  if (mapping.action === 'skip') return null
  if (mapping.action === 'existing') {
    const cat = categories.find((c) => c.id === mapping.categoryId)
    return cat ? kindOfGroup(cat.group_id) : null
  }
  return mapping.groupId ? kindOfGroup(mapping.groupId) : mapping.kind
}

/** Key identifying a group to create: names differing only in case/accents/spaces are the same group. */
export const newGroupKey = (name: string) => normalize(name)

export interface ImportSummary {
  txCount: number
  incomeCents: number
  expenseCents: number
  newCategories: number
  newGroups: number
}

export function summarizeImport(
  rows: ParsedRow[], mappings: Record<number, RowMapping>, groups: Group[], categories: Category[],
): ImportSummary {
  const s: ImportSummary = { txCount: 0, incomeCents: 0, expenseCents: 0, newCategories: 0, newGroups: 0 }
  const groupsToCreate = new Set<string>()
  for (const row of rows) {
    const mapping = mappings[row.rowIndex]
    const kind = mapping && mappingKind(mapping, groups, categories)
    if (!mapping || !kind) continue
    if (mapping.action === 'new') {
      s.newCategories++
      if (!mapping.groupId && mapping.newGroupName) groupsToCreate.add(newGroupKey(mapping.newGroupName))
    }
    for (const cents of row.amounts) {
      if (cents == null || cents <= 0) continue
      s.txCount++
      if (kind === 'income') s.incomeCents += cents
      else s.expenseCents += cents
    }
  }
  s.newGroups = groupsToCreate.size
  return s
}
