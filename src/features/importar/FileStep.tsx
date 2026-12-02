import { useState, type ChangeEvent } from 'react'
import { WalletSelect } from '../../components/WalletSelect'
import { ui } from '../../components/ui'
import type { ParsedSheet } from '../../domain/excelImport'
import type { Wallet } from '../../domain/types'
import { readWorkbook, yearFromSheetName, type Workbook } from './readWorkbook'

export interface FileState {
  fileName: string
  book: Workbook | null
  sheet: string
  year: number
  walletId: string
}

interface Props {
  value: FileState
  onChange: (v: FileState) => void
  wallets: Wallet[]
  /** Result of parsing the selected sheet (null while there is no file). */
  parsed: { sheet: ParsedSheet } | { error: string } | null
  onContinue: () => void
}

export function FileStep({ value, onChange, wallets, parsed, onContinue }: Props) {
  const [readError, setReadError] = useState<string | null>(null)
  const defaultYear = (sheet: string, fileName: string) =>
    yearFromSheetName(sheet) ?? yearFromSheetName(fileName) ?? value.year

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setReadError(null)
    try {
      const book = readWorkbook(new Uint8Array(await file.arrayBuffer()))
      const sheet = book.defaultSheet
      onChange({ ...value, fileName: file.name, book, sheet, year: defaultYear(sheet, file.name) })
    } catch {
      setReadError('No se pudo leer el fichero')
      onChange({ ...value, fileName: '', book: null, sheet: '' })
    }
  }

  const error = readError ?? (parsed && 'error' in parsed ? parsed.error : null)
  const rowCount = parsed && 'sheet' in parsed ? parsed.sheet.rows.length : null

  return (
    <section className="max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-600">
        Sube una hoja con una fila de meses (Enero…Diciembre) y una fila por categoría. Cada importe mensual
        se convierte en un movimiento con fecha día 1 de ese mes.
      </p>
      <label className={ui.label}>
        <span className={ui.labelText}>Fichero</span>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => void onFile(e)} className="block w-full text-sm" />
      </label>

      {value.book && (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={ui.label}>
            <span className={ui.labelText}>Hoja</span>
            <select
              className={`${ui.input} w-full`}
              value={value.sheet}
              onChange={(e) => onChange({ ...value, sheet: e.target.value, year: defaultYear(e.target.value, value.fileName) })}
            >
              {value.book.sheetNames.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className={ui.label}>
            <span className={ui.labelText}>Año</span>
            <input
              type="number" min={1990} max={2100}
              className={`${ui.input} w-full`}
              value={value.year}
              onChange={(e) => onChange({ ...value, year: Number(e.target.value) })}
            />
          </label>
          <label className={ui.label}>
            <span className={ui.labelText}>Cartera</span>
            <WalletSelect className="w-full" wallets={wallets} value={value.walletId} onChange={(walletId) => onChange({ ...value, walletId })} />
          </label>
        </div>
      )}

      {error && <p role="alert" className={ui.error}>{error}</p>}
      {rowCount != null && <p className="text-sm text-slate-700">{rowCount} filas detectadas en «{value.sheet}»</p>}

      <button
        type="button"
        className={ui.btnPrimary}
        disabled={!rowCount || !value.walletId || !(value.year >= 1990 && value.year <= 2100)}
        onClick={onContinue}
      >
        Continuar
      </button>
    </section>
  )
}
