/// <reference types="node" />
// Node types: the opt-in test at the bottom reads a real workbook from disk.
import * as XLSX from 'xlsx'
import { readFileSync, existsSync } from 'node:fs'
import { readWorkbook, sheetMatrix, yearFromSheetName } from './readWorkbook'
import { autoMatch, parseMatrix } from '../../domain/excelImport'

const HEADER = [null, 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

/** A sheet that declares A1:Y1048576 (like the user's file) but has data only in A1:M3, with a formula cell. */
function bigRangeSheet(): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet([HEADER, ['💰 Nómina', 713.22, 1911.26], ['🐱 Gatas', null, '  ']])
  ws.C2 = { t: 'n', v: 1911.26, f: '1198.04+713.22' }
  ws['!ref'] = 'A1:Y1048576'
  return ws
}

function workbook(): ArrayBuffer {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER, ['💰 Nómina', 713.22]]), '2025')
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['x']]), '2026')
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['x']]), 'Balance anual')
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
}

describe('readWorkbook', () => {
  it('lista hojas y propone la del año más reciente', () => {
    const book = readWorkbook(workbook())
    expect(book.sheetNames).toEqual(['2025', '2026', 'Balance anual'])
    expect(book.defaultSheet).toBe('2026')
  })

  it('lee la matriz de una hoja', () => {
    expect(readWorkbook(workbook()).matrix('2025')[1]).toEqual(['💰 Nómina', 713.22, ...Array(11).fill(null)])
  })

  it('hoja inexistente lanza', () => {
    expect(() => readWorkbook(workbook()).matrix('1999')).toThrow('No existe la hoja "1999"')
  })
})

describe('sheetMatrix', () => {
  it('lee solo el rango con datos aunque la hoja declare un millón de filas', () => {
    const start = performance.now()
    const m = sheetMatrix(bigRangeSheet())
    expect(performance.now() - start).toBeLessThan(1000)
    expect(m).toHaveLength(3)
    expect(m[1]).toEqual(['💰 Nómina', 713.22, 1911.26, ...Array(10).fill(null)])
    expect(m[2][2]).toBe('  ')
  })

  it('hoja vacía', () => expect(sheetMatrix(XLSX.utils.aoa_to_sheet([]))).toEqual([]))
})

describe('yearFromSheetName', () => {
  it.each([['2026', 2026], ['Año 2024', 2024], ['Balance anual', null], ['12345', null]] as const)('%s -> %s', (name, y) =>
    expect(yearFromSheetName(name)).toBe(y))
})

// Opt-in check against a real workbook (not committed): IMPORT_XLSX=/path/file.xlsx IMPORT_SHEET=2026 npx vitest run readWorkbook
const realPath = process.env.IMPORT_XLSX
describe.skipIf(!realPath || !existsSync(realPath))('fichero real (IMPORT_XLSX)', () => {
  it('se parsea y empareja sin errores', () => {
    const buf = readFileSync(realPath!)
    const book = readWorkbook(new Uint8Array(buf))
    const sheetName = process.env.IMPORT_SHEET ?? book.defaultSheet
    const sheet = parseMatrix(book.matrix(sheetName))
    const { fxSeedGroups, fxSeedCategories } = seedLike()
    const mapping = autoMatch(sheet.rows, fxSeedCategories, fxSeedGroups)
    const groupName = new Map(fxSeedGroups.map((g) => [g.id, g.name]))
    const catGroup = new Map(fxSeedCategories.map((c) => [c.id, groupName.get(c.group_id)]))
    console.table(sheet.rows.map((r, i) => {
      const mp = mapping[i]
      return {
        fila: r.rowIndex + 1, etiqueta: r.label, total: (r.total / 100).toFixed(2), avisos: r.warnings.length,
        accion: mp.action,
        destino: mp.action === 'existing' ? `${mp.categoryId} (${catGroup.get(mp.categoryId)})`
          : mp.action === 'new' ? `${mp.name} → ${mp.groupId ? groupName.get(mp.groupId) : `grupo nuevo "${mp.newGroupName}"`}` : '',
      }
    }))
    expect(sheet.rows.length).toBeGreaterThan(0)
  })
})

/** Same groups/categories the DB seed creates for a new user (supabase/migrations/..._seed_defaults.sql). */
function seedLike() {
  const fxSeedGroups = [
    { id: 'Ingresos', name: 'Ingresos', kind: 'income' as const, sort_order: 0 },
    { id: 'Gastos vitales', name: 'Gastos vitales', kind: 'expense' as const, sort_order: 1 },
    { id: 'Suscripciones', name: 'Suscripciones', kind: 'expense' as const, sort_order: 2 },
    { id: 'Ocio', name: 'Ocio y estilo de vida', kind: 'expense' as const, sort_order: 3 },
  ]
  const seed: [string, string[]][] = [
    ['Ingresos', ['Nómina', 'Bizums']],
    ['Gastos vitales', ['Alquiler', 'Luz', 'Gas', 'Agua', 'Internet y móvil', 'Supermercado & comida', 'Gatas', 'T-Jove', 'Psicóloga', 'Reforma']],
    ['Suscripciones', ['HBO', 'Spotify', 'Apple iCloud']],
    ['Ocio', ['Tabaco', 'Ropa', 'Tecnología', 'Bizums', 'Regalos', 'Comer fuera / cervezas', 'Pedir a domicilio', 'Cafeterías', 'Fiesta', 'Conciertos', 'Cine', 'Viajes', 'Club de lectura', 'Casa']],
  ]
  const fxSeedCategories = seed.flatMap(([g, names]) => names.map((name, i) => ({
    id: `${g}/${name}`, group_id: g, name, emoji: null, archived: false, sort_order: i,
  })))
  return { fxSeedGroups, fxSeedCategories }
}
