/// <reference types="node" />
// Opt-in: runs against the local Supabase stack. `SUPABASE_IT=1 npx vitest run src/api/import.integration`
import { supabase } from '../lib/supabase'
import { runImport, undoImport } from './import'
import { autoMatch, parseMatrix, type RowMapping } from '../domain/excelImport'
import type { Category, Group } from '../domain/types'

const H = [null, 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const r = (label: string, ...vals: unknown[]) => [label, ...vals, ...Array(12 - vals.length).fill(null)]

describe.skipIf(!process.env.SUPABASE_IT)('runImport (Supabase local)', () => {
  let groups: Group[]
  let categories: Category[]
  let walletId: string

  beforeAll(async () => {
    const email = `it-import-${Date.now()}@test.local`
    const { error } = await supabase.auth.signUp({ email, password: 'secreto123' })
    if (error) throw error
    groups = (await supabase.from('category_groups').select('id, name, kind, sort_order')).data!
    categories = (await supabase.from('categories').select('id, group_id, name, emoji, archived, sort_order')).data!
    walletId = (await supabase.from('wallets').select('id').single()).data!.id
  })

  it('importa, crea lo nuevo, y deshace', async () => {
    const sheet = parseMatrix([
      H,
      r('💰 Nómina', 713.22, 1911.26),
      r('💸 Bizums', 13.9),
      r('🖥️ Tecnologia', 5.78),
      r('💸Bizums', 9, 95.85),
      r('🏋🏻 Gimnasio', 29.99, 46.82),
      r('👤 Otros', 17.05),
      r('🪙 Dividendos', 10),
    ])
    const mappings: Record<number, RowMapping> = Object.fromEntries(
      autoMatch(sheet.rows, categories, groups).map((m, i) => [sheet.rows[i].rowIndex, m]))
    // last row: force a brand-new income group
    const last = sheet.rows.at(-1)!.rowIndex
    mappings[last] = { action: 'new', name: 'Dividendos', emoji: '🪙', groupId: null, newGroupName: 'Inversiones', kind: 'income' }

    const res = await runImport({ rows: sheet.rows, mappings, year: 2026, walletId, groups, categories })
    expect(res).toMatchObject({ created: 10, newCategories: 3, newGroups: 1 })

    const totals = (await supabase.from('monthly_category_totals').select('month, category_id, type, total_cents')).data!
    const cats = (await supabase.from('categories').select('id, name, group_id')).data!
    const grps = (await supabase.from('category_groups').select('id, name, kind')).data!
    const nameOf = (id: string) => {
      const c = cats.find((x) => x.id === id)!
      return `${grps.find((g) => g.id === c.group_id)!.name}/${c.name}`
    }
    const summary = totals.map((t) => `${t.month} ${nameOf(t.category_id!)} ${t.type} ${t.total_cents}`).sort()
    expect(summary).toEqual([
      '2026-01-01 Ingresos/Bizums income 1390',
      '2026-01-01 Ingresos/Nómina income 71322',
      '2026-01-01 Inversiones/Dividendos income 1000',
      '2026-01-01 Ocio y estilo de vida/Bizums expense 900',
      '2026-01-01 Ocio y estilo de vida/Gimnasio expense 2999',
      '2026-01-01 Ocio y estilo de vida/Otros expense 1705',
      '2026-01-01 Ocio y estilo de vida/Tecnología expense 578',
      '2026-02-01 Ingresos/Nómina income 191126',
      '2026-02-01 Ocio y estilo de vida/Bizums expense 9585',
      '2026-02-01 Ocio y estilo de vida/Gimnasio expense 4682',
    ].sort())

    // Second import of the same rows reuses the categories created the first time.
    const cats2 = (await supabase.from('categories').select('id, group_id, name, emoji, archived, sort_order')).data!
    const grps2 = (await supabase.from('category_groups').select('id, name, kind, sort_order')).data!
    const res2 = await runImport({ rows: sheet.rows, mappings, year: 2026, walletId, groups: grps2, categories: cats2 })
    expect(res2).toMatchObject({ created: 10, newCategories: 0, newGroups: 0 })

    expect(await undoImport(res2.batchId)).toBe(10)
    expect(await undoImport(res.batchId)).toBe(10)
    const left = await supabase.from('transactions').select('id', { count: 'exact', head: true })
    expect(left.count).toBe(0)
  })
})
