import { describe, expect, it } from 'vitest'
import { autoMatch, buildImportTransactions, findMonthHeader, parseCellAmount, parseMatrix, summarizeImport, type RowMapping } from './excelImport'
import type { Category, Group } from './types'

const M: unknown[][] = [
  ['Actualizado: 31/10', null, null],
  [null, 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre', 'Total'],
  ['💼 Nómina', 2100, '2.100,00 €', 2100, null, null, null, null, null, null, null, null, null, 6300],
  ['📲 Bizums', null, '45,50 €', null, ...Array(9).fill(null), 45.5],
  ['Total Ingresos', 2100, 2145.5, 2100, ...Array(9).fill(null), 6345.5],
  [null],
  ['🏠 Alquiler', 800, 800, 800, ...Array(9).fill(null), 2400],
  ['Psicologa 🧠', '1.402,50 €', '-', '', ...Array(9).fill(null), 1402.5],
  ['Total gastos vitales', 2202.5, 800, 800],
  ['📺 HBO', 9.99, 9.99, -5, ...Array(9).fill(null)],
]

const groups: Group[] = [
  { id: 'gi', name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: 'gv', name: 'Gastos vitales', kind: 'expense', sort_order: 1 },
  { id: 'go', name: 'Ocio y estilo de vida', kind: 'expense', sort_order: 3 },
  { id: 'gs', name: 'Suscripciones', kind: 'expense', sort_order: 2 },
]
const categories: Category[] = [
  { id: 'nomina', group_id: 'gi', name: 'Nómina', icon: 'work', archived: false, sort_order: 0 },
  { id: 'biz-ocio', group_id: 'go', name: 'Bizums', icon: 'send_to_mobile', archived: false, sort_order: 3 },
  { id: 'biz-ing', group_id: 'gi', name: 'Bizums', icon: 'send_to_mobile', archived: false, sort_order: 1 },
  { id: 'psico', group_id: 'gv', name: 'Psicóloga', icon: 'psychology', archived: false, sort_order: 8 },
]

describe('parseCellAmount', () => {
  it.each([
    ['1.402,50 €', 140250],
    [9.99, 999],
    [2100, 210000],
    ['-', null],
    ['', null],
    [null, null],
    [undefined, null],
    [0, null],
    ['abc', null],
    [-5, -500],
  ] as const)('%j -> %j', (v, expected) => expect(parseCellAmount(v)).toBe(expected))
})

describe('findMonthHeader', () => {
  it('encuentra la fila de meses', () => {
    const h = findMonthHeader(M)!
    expect(h.rowIndex).toBe(1)
    expect(h.monthCols[0]).toBe(1)
    expect(h.monthCols[11]).toBe(12)
  })
  it('acepta abreviaturas', () => {
    const h = findMonthHeader([['', 'Ene', 'Feb.', 'mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sept', 'Oct', 'Nov', 'Dic']])!
    expect(h.monthCols).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
  it('null si no hay fila de meses', () => expect(findMonthHeader([['a', 'b'], [1, 2]])).toBeNull())
})

describe('parseMatrix', () => {
  const sheet = parseMatrix(M)
  const row = (name: string) => sheet.rows.find((r) => r.name === name)!

  it('excluye totales, filas en blanco y lo que hay sobre la cabecera', () => {
    expect(sheet.headerRowIndex).toBe(1)
    expect(sheet.labelCol).toBe(0)
    expect(sheet.rows.map((r) => r.name)).toEqual(['Nómina', 'Bizums', 'Alquiler', 'Psicologa', 'HBO'])
  })

  it('importes en céntimos desde números y textos', () => {
    expect(row('Nómina').amounts[1]).toBe(210000)
    expect(row('Nómina').total).toBe(630000)
    expect(row('Nómina').rowIndex).toBe(2)
  })

  it('emoji al final, celdas vacías y pista de grupo', () => {
    const p = row('Psicologa')
    expect(p.amounts[0]).toBe(140250)
    expect(p.amounts[1]).toBeNull()
    expect(p.amounts[2]).toBeNull()
    expect(p.emoji).toBe('🧠')
    expect(p.label).toBe('Psicologa 🧠')
    expect(p.groupHint).toBe('gastos vitales')
  })

  it('pista de grupo del bloque; null tras el último total', () => {
    expect(row('Bizums').groupHint).toBe('Ingresos')
    expect(row('HBO').groupHint).toBeNull()
  })

  it('valores negativos se omiten con aviso', () => {
    const hbo = row('HBO')
    expect(hbo.amounts[2]).toBeNull()
    expect(hbo.warnings).toHaveLength(1)
    expect(hbo.warnings[0].replace(/ /g, ' ')).toBe('Valor negativo en Marzo (-5,00 €): se omitirá')
    expect(hbo.total).toBe(1998)
  })

  it('fila con etiqueta y sin importes se conserva con total 0', () => {
    const s = parseMatrix([M[1], ['🎬 Cine', ...Array(12).fill(null)]])
    expect(s.rows).toHaveLength(1)
    expect(s.rows[0]).toMatchObject({ name: 'Cine', emoji: '🎬', total: 0 })
  })

  it('lanza si no hay fila de meses', () => {
    expect(() => parseMatrix([['nada'], [1]])).toThrow('No se encontró la fila de meses')
  })
})

describe('autoMatch', () => {
  const rows = parseMatrix(M).rows
  const mapping = autoMatch(rows, categories, groups)
  const at = (name: string) => mapping[rows.findIndex((r) => r.name === name)]

  it('coincidencia exacta normalizada', () => expect(at('Nómina')).toEqual({ action: 'existing', categoryId: 'nomina' }))
  it('nombre repetido: usa el grupo de la pista', () => expect(at('Bizums')).toEqual({ action: 'existing', categoryId: 'biz-ing' }))
  it('ignora acentos', () => expect(at('Psicologa')).toEqual({ action: 'existing', categoryId: 'psico' }))
  it('nueva en el grupo de la pista', () =>
    expect(at('Alquiler')).toEqual({ action: 'new', name: 'Alquiler', icon: 'home', groupId: 'gv', kind: 'expense' }))
  it('sin pista: último grupo de gasto', () =>
    expect(at('HBO')).toEqual({ action: 'new', name: 'HBO', icon: 'tv', groupId: 'go', kind: 'expense' }))

  it('pista sin grupo existente: grupo nuevo con su tipo', () => {
    const s = parseMatrix([M[1], ['Dividendos', 10, ...Array(11).fill(null)], ['Total Otros ingresos', 10]])
    expect(autoMatch(s.rows, categories, groups)[0]).toEqual({
      action: 'new', name: 'Dividendos', icon: null, groupId: null, newGroupName: 'Otros ingresos', kind: 'income',
    })
  })

  it('fila sin importes y sin coincidencia: se omite', () => {
    const s = parseMatrix([M[1], ['🎬 Cine', ...Array(12).fill(null)]])
    expect(autoMatch(s.rows, categories, groups)[0]).toEqual({ action: 'skip' })
  })
})

describe('buildImportTransactions', () => {
  const rows = parseMatrix(M).rows
  const opts = { year: 2025, walletId: 'w1', batchId: 'batch-1' }

  it('un movimiento por celda positiva, el día 1 de cada mes', () => {
    const nomina = rows.find((r) => r.name === 'Nómina')!
    const txs = buildImportTransactions([nomina], { [nomina.rowIndex]: { categoryId: 'nomina', kind: 'income' } }, opts)
    expect(txs.map((t) => t.date)).toEqual(['2025-01-01', '2025-02-01', '2025-03-01'])
    expect(txs[0]).toEqual({
      date: '2025-01-01', amount_cents: 210000, type: 'income', category_id: 'nomina',
      wallet_id: 'w1', note: 'Importado', import_batch_id: 'batch-1',
    })
  })

  it('omite filas sin mapeo y celdas negativas', () => {
    const txs = buildImportTransactions(rows, {
      [rows[4].rowIndex]: { categoryId: 'hbo', kind: 'expense' }, // HBO: 9.99, 9.99, (-5 omitido)
      [rows[0].rowIndex]: null,
    }, opts)
    expect(txs).toHaveLength(2)
    expect(txs.every((t) => t.type === 'expense' && t.amount_cents === 999)).toBe(true)
  })
})

// Mirrors the structure of the user's "2026" sheet: no "Total" rows, a repeated "Bizums"
// (income and leisure), emoji without space, blank-looking text cells, long decimals.
describe('hoja sin filas Total (formato 2026)', () => {
  const H = [null, 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
  const r = (label: string, ...vals: unknown[]) => [label, ...vals, ...Array(12 - vals.length).fill(null)]
  const M26: unknown[][] = [
    H,
    r('💰 Nómina', 713.22, 1911.26),
    r('💸 Bizums', 13.9, 13.05),
    r('🏡 Alquiler', 401, 401),
    r('💡 Luz', null, 33.4433333333333),
    r('🐱 Gatas', null, null, null, null, '  ', '  ', 140.45),
    r('🖥️ Tecnologia', 5.78),
    r('💸Bizums', 9, 95.85),
    r('🏡 Casa', 5.85),
    r('🏋🏻 Gimnasio', 29.99),
    r('👤 Otros', 17.05),
  ]
  const groups26: Group[] = [
    { id: 'gi', name: 'Ingresos', kind: 'income', sort_order: 0 },
    { id: 'gv', name: 'Gastos vitales', kind: 'expense', sort_order: 1 },
    { id: 'gs', name: 'Suscripciones', kind: 'expense', sort_order: 2 },
    { id: 'go', name: 'Ocio y estilo de vida', kind: 'expense', sort_order: 3 },
  ]
  const c = (id: string, group_id: string, name: string): Category => ({ id, group_id, name, icon: null, archived: false, sort_order: 0 })
  const cats26: Category[] = [
    c('nomina', 'gi', 'Nómina'), c('biz-ing', 'gi', 'Bizums'),
    c('alquiler', 'gv', 'Alquiler'), c('luz', 'gv', 'Luz'), c('gatas', 'gv', 'Gatas'),
    c('tecno', 'go', 'Tecnología'), c('biz-ocio', 'go', 'Bizums'), c('casa', 'go', 'Casa'),
  ]
  const sheet = parseMatrix(M26)
  const byName = (name: string) => sheet.rows.findIndex((row) => row.label.includes(name))
  const mapping = autoMatch(sheet.rows, cats26, groups26)

  it('lee todas las filas, emoji pegado y celdas "  " vacías', () => {
    expect(sheet.rows.map((row) => row.name)).toEqual(
      ['Nómina', 'Bizums', 'Alquiler', 'Luz', 'Gatas', 'Tecnologia', 'Bizums', 'Casa', 'Gimnasio', 'Otros'])
    expect(sheet.rows[6].emoji).toBe('💸')
    expect(sheet.rows[4].amounts.slice(4, 7)).toEqual([null, null, 14045])
    expect(sheet.rows[3].amounts[1]).toBe(3344)
  })

  it('Bizums repetido: el grupo sale de las filas vecinas', () => {
    expect(mapping[byName('💸 Bizums')]).toEqual({ action: 'existing', categoryId: 'biz-ing' })
    expect(mapping[byName('💸Bizums')]).toEqual({ action: 'existing', categoryId: 'biz-ocio' })
  })

  it('categorías nuevas van al grupo de la fila anterior resuelta', () => {
    expect(mapping[byName('Gimnasio')]).toEqual({ action: 'new', name: 'Gimnasio', icon: 'fitness_center', groupId: 'go', kind: 'expense' })
    expect(mapping[byName('Otros')]).toEqual({ action: 'new', name: 'Otros', icon: null, groupId: 'go', kind: 'expense' })
  })

  it('sin vecina anterior resuelta, usa la siguiente', () => {
    const s = parseMatrix([H, r('🪙 Orfandad', 39.5), r('💰 Nómina', 713.22)])
    expect(autoMatch(s.rows, cats26, groups26)[0]).toEqual({ action: 'new', name: 'Orfandad', icon: null, groupId: 'gi', kind: 'income' })
  })
})

describe('summarizeImport', () => {
  const rows = parseMatrix(M).rows // Nómina, Bizums, Alquiler, Psicologa, HBO
  const mappings: Record<number, RowMapping> = {
    [rows[0].rowIndex]: { action: 'existing', categoryId: 'nomina' },          // income 2100+2100+2100
    [rows[1].rowIndex]: { action: 'skip' },
    [rows[2].rowIndex]: { action: 'new', name: 'Alquiler', icon: 'home', groupId: 'gv', kind: 'expense' }, // 800×3
    [rows[3].rowIndex]: { action: 'new', name: 'Psico', icon: null, groupId: null, newGroupName: 'Salud', kind: 'expense' }, // 1402,50
    [rows[4].rowIndex]: { action: 'new', name: 'HBO', icon: null, groupId: null, newGroupName: 'salud ', kind: 'expense' }, // 9,99×2
  }

  it('cuenta movimientos, importes por tipo y altas', () => {
    expect(summarizeImport(rows, mappings, groups, categories)).toEqual({
      txCount: 3 + 3 + 1 + 2,
      incomeCents: 630000,
      expenseCents: 240000 + 140250 + 1998,
      newCategories: 3,
      newGroups: 1, // "Salud" y "salud " son el mismo grupo nuevo
    })
  })

  it('el tipo de una categoría existente viene de su grupo', () => {
    const s = summarizeImport(rows, { [rows[1].rowIndex]: { action: 'existing', categoryId: 'biz-ocio' } }, groups, categories)
    expect(s).toMatchObject({ txCount: 1, incomeCents: 0, expenseCents: 4550 })
  })
})
