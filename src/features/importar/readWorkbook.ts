import * as XLSX from 'xlsx'

export interface Workbook {
  sheetNames: string[]
  /** The sheet named after the most recent year, else the first one. */
  defaultSheet: string
  /** Cell matrix of a sheet (row i = sheet row i+1, column j = column j+1), trimmed to the cells with data. */
  matrix(sheetName: string): unknown[][]
}

export function yearFromSheetName(name: string): number | null {
  const m = name.match(/\b(19|20)\d{2}\b/)
  return m ? Number(m[0]) : null
}

/**
 * Last row/column that actually hold a value. Sheets often declare a range far larger than their
 * data (the user's file says A1:Y1048576 for 32 rows), which would make sheet_to_json build a
 * million empty rows.
 */
function usedRange(ws: XLSX.WorkSheet): XLSX.Range | null {
  let maxR = -1
  let maxC = -1
  for (const key of Object.keys(ws)) {
    if (key.startsWith('!')) continue
    const cell = ws[key] as XLSX.CellObject
    if (cell.v == null || String(cell.v).trim() === '') continue
    const { r, c } = XLSX.utils.decode_cell(key)
    if (r > maxR) maxR = r
    if (c > maxC) maxC = c
  }
  // Start at A1 so matrix indices keep matching sheet rows/columns.
  return maxR < 0 ? null : { s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } }
}

/** Cell matrix of a worksheet, trimmed to its used range. */
export function sheetMatrix(ws: XLSX.WorkSheet): unknown[][] {
  const range = usedRange(ws)
  if (!range) return []
  // raw: numbers stay numbers (formula cells give their cached result); defval keeps column positions.
  return XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null, blankrows: true, range })
}

export function readWorkbook(data: ArrayBuffer | Uint8Array): Workbook {
  // Uint8Array, not a bare ArrayBuffer: SheetJS detects ArrayBuffer with instanceof, which fails
  // across realms (e.g. a Node buffer under jsdom) and silently misreads the file.
  const wb = XLSX.read(data instanceof Uint8Array ? data : new Uint8Array(data), { type: 'array' })
  const years = wb.SheetNames.map((n) => [n, yearFromSheetName(n)] as const).filter(([, y]) => y != null)
  const defaultSheet = years.length ? years.reduce((a, b) => (b[1]! > a[1]! ? b : a))[0] : wb.SheetNames[0]

  return {
    sheetNames: wb.SheetNames,
    defaultSheet,
    matrix(sheetName) {
      const ws = wb.Sheets[sheetName]
      if (!ws) throw new Error(`No existe la hoja "${sheetName}"`)
      return sheetMatrix(ws)
    },
  }
}
