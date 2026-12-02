import { useMemo, useState } from 'react'
import { useCategories, useGroups } from '../api/categories'
import { useRunImport, type ImportResult } from '../api/import'
import { useWallets } from '../api/wallets'
import { todayMadrid } from '../domain/dates'
import { autoMatch, parseMatrix, type ParsedSheet, type RowMapping } from '../domain/excelImport'
import { FileStep, type FileState } from '../features/importar/FileStep'
import { MappingStep } from '../features/importar/MappingStep'
import { ResultStep } from '../features/importar/ResultStep'

type Step = 'file' | 'mapping' | 'done'

const emptyFileState = (year: number): FileState => ({ fileName: '', book: null, sheet: '', year, walletId: '' })

export default function ImportarPage() {
  const { data: groups = [] } = useGroups()
  const { data: categories = [] } = useCategories()
  const { data: wallets = [] } = useWallets()
  const runImport = useRunImport()

  const [step, setStep] = useState<Step>('file')
  const [file, setFile] = useState<FileState>(() => emptyFileState(Number(todayMadrid().slice(0, 4))))
  const [mappings, setMappings] = useState<Record<number, RowMapping>>({})
  const [suggestions, setSuggestions] = useState<Record<number, RowMapping>>({})
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const walletId = file.walletId || wallets.find((w) => !w.archived)?.id || ''
  const fileState = { ...file, walletId }

  const parsed = useMemo((): { sheet: ParsedSheet } | { error: string } | null => {
    if (!file.book || !file.sheet) return null
    try {
      const sheet = parseMatrix(file.book.matrix(file.sheet))
      return sheet.rows.length ? { sheet } : { error: 'La hoja no tiene filas con categorías' }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'No se pudo leer la hoja' }
    }
  }, [file.book, file.sheet])
  const rows = parsed && 'sheet' in parsed ? parsed.sheet.rows : []

  function toMapping() {
    const suggested = autoMatch(rows, categories, groups)
    const byRow = Object.fromEntries(rows.map((r, i) => [r.rowIndex, suggested[i]]))
    setSuggestions(byRow)
    setMappings(byRow)
    setError(null)
    setStep('mapping')
  }

  async function onImport() {
    setError(null)
    try {
      setResult(await runImport.mutateAsync({ rows, mappings, year: file.year, walletId, groups, categories }))
      setStep('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo importar')
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Importar</h1>
      {step === 'file' && (
        <FileStep value={fileState} onChange={setFile} wallets={wallets} parsed={parsed} onContinue={toMapping} />
      )}
      {step === 'mapping' && (
        <MappingStep
          rows={rows}
          mappings={mappings}
          suggestions={suggestions}
          onMappingChange={(rowIndex, m) => setMappings((prev) => ({ ...prev, [rowIndex]: m }))}
          groups={groups}
          categories={categories}
          year={file.year}
          walletId={walletId}
          importing={runImport.isPending}
          error={error}
          onBack={() => setStep('file')}
          onImport={() => void onImport()}
        />
      )}
      {step === 'done' && result && (
        <ResultStep
          result={result}
          year={file.year}
          onRestart={() => { setFile(emptyFileState(file.year)); setResult(null); setStep('file') }}
        />
      )}
    </div>
  )
}
