import { useState } from 'react'
import { Link } from 'react-router'
import { useUndoImport, type ImportResult } from '../../api/import'
import { ui } from '../../components/ui'

interface Props {
  result: ImportResult
  year: number
  onRestart: () => void
}

export function ResultStep({ result, year, onRestart }: Props) {
  const undo = useUndoImport()
  const [undone, setUndone] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function onUndo() {
    if (!window.confirm(`¿Eliminar los ${result.created} movimientos importados? Las categorías creadas se mantienen.`)) return
    setError(null)
    try {
      setUndone(await undo.mutateAsync(result.batchId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo deshacer la importación')
    }
  }

  return (
    <section className="max-w-xl space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      {undone == null ? (
        <>
          <p className="font-medium">Importados {result.created} movimientos</p>
          <p className="text-sm text-slate-600">{result.newCategories} categorías nuevas, {result.newGroups} grupos nuevos</p>
          <div className="flex flex-wrap gap-2">
            <Link to={`/resumen?year=${year}`} className={ui.btnPrimary}>Ver Resumen anual {year}</Link>
            <button type="button" className={ui.btnSecondary} onClick={() => void onUndo()} disabled={undo.isPending}>
              Deshacer importación
            </button>
          </div>
        </>
      ) : (
        <p className="font-medium">Importación deshecha ({undone} movimientos eliminados)</p>
      )}
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <button type="button" className={ui.btnGhost} onClick={onRestart}>Importar otro fichero</button>
    </section>
  )
}
