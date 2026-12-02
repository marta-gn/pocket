import { useState, type DragEvent } from 'react'
import { Icon } from '../../components/Icon'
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

const MONTHS = ['Ene', 'Feb', 'Mar', '…', 'Dic']

export function FileStep({ value, onChange, wallets, parsed, onContinue }: Props) {
  const [readError, setReadError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const defaultYear = (sheet: string, fileName: string) =>
    yearFromSheetName(sheet) ?? yearFromSheetName(fileName) ?? value.year

  async function loadFile(file: File | undefined) {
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

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    void loadFile(e.dataTransfer.files[0])
  }

  const error = readError ?? (parsed && 'error' in parsed ? parsed.error : null)
  const rowCount = parsed && 'sheet' in parsed ? parsed.sheet.rows.length : null
  const yearValid = value.year >= 1990 && value.year <= 2100

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors focus-within:border-slate-500 ${
            value.book ? 'py-4' : 'py-10'} ${
            dragging ? 'border-slate-500 bg-slate-100' : 'border-slate-300 bg-slate-50 hover:border-slate-400'}`}
        >
          <input
            type="file"
            aria-label="Fichero"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => { void loadFile(e.target.files?.[0]); e.target.value = '' }}
            className="sr-only"
          />
          {value.book ? (
            <span className="flex w-full items-center gap-3 text-left">
              <Icon name="description" className="text-3xl text-emerald-600" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{value.fileName}</span>
                <span className="block text-xs text-slate-500">
                  {value.book.sheetNames.length} {value.book.sheetNames.length === 1 ? 'hoja' : 'hojas'}
                </span>
              </span>
              <span className="shrink-0 text-sm font-medium text-slate-600 underline-offset-2 hover:underline">Cambiar</span>
            </span>
          ) : (
            <>
              <Icon name="upload_file" className="text-4xl text-slate-400" />
              <span className="font-medium">Arrastra aquí tu fichero o <span className="underline underline-offset-2">elígelo</span></span>
              <span className="text-xs text-slate-500">Excel (.xlsx, .xls) o CSV</span>
            </>
          )}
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

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-red-600/30 bg-red-50 px-3 py-2 text-sm text-red-700">
            <Icon name="warning" className="text-lg" />
            <span>{error}</span>
          </p>
        )}
        {rowCount != null && (
          <p className="flex items-center gap-2 text-sm text-emerald-700">
            <Icon name="check_circle" filled className="text-lg" />
            <span>{rowCount} filas detectadas en «{value.sheet}»</span>
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            className={ui.btnPrimary}
            disabled={!rowCount || !value.walletId || !yearValid}
            onClick={onContinue}
          >
            Continuar
          </button>
        </div>
      </section>

      <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 sm:p-6">
        <h2 className="font-medium text-slate-800">Formato esperado</h2>
        <p>Una fila con los meses (Enero…Diciembre) y una fila por categoría con su importe en cada mes.</p>
        <div aria-hidden className="overflow-hidden rounded-md border border-slate-200 text-xs tabular-nums">
          <div className="grid grid-cols-[1fr_repeat(5,2.25rem)] bg-slate-100 font-medium text-slate-600">
            <span className="px-2 py-1" />
            {MONTHS.map((m) => <span key={m} className="px-1 py-1 text-right">{m}</span>)}
          </div>
          {[['Nómina', '1500', '1500', '1500', '…', '1500'], ['Alquiler', '700', '700', '700', '…', '700'], ['Ocio', '120', '', '85', '…', '60']].map((r) => (
            <div key={r[0]} className="grid grid-cols-[1fr_repeat(5,2.25rem)] border-t border-slate-200">
              {r.map((cell, i) => <span key={i} className={`truncate px-1 py-1 ${i ? 'text-right' : 'pl-2 text-slate-800'}`}>{cell}</span>)}
            </div>
          ))}
        </div>
        <p>Cada importe se convierte en un movimiento con fecha día 1 de ese mes. En el siguiente paso podrás revisar a qué categoría va cada fila.</p>
      </aside>
    </div>
  )
}
