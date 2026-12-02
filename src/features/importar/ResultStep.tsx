import { useState } from 'react'
import { Link } from 'react-router'
import { useUndoImport, type ImportResult } from '../../api/import'
import { Icon } from '../../components/Icon'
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
    <section className="max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      {undone == null ? (
        <>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-50">
              <Icon name="check_circle" filled className="text-2xl text-emerald-600" />
            </span>
            <div>
              <p className="text-lg font-semibold">Importados {result.created} movimientos</p>
              <p className="text-sm text-slate-500">en {year}</p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ['Movimientos', result.created],
              ['Categorías nuevas', result.newCategories],
              ['Grupos nuevos', result.newGroups],
            ].map(([label, n]) => (
              <div key={label} className="flex flex-col-reverse rounded-lg bg-slate-50 px-2 py-3">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Link to={`/resumen?year=${year}`} className={ui.btnPrimary}>Ver Resumen anual {year}</Link>
            <button type="button" className={`${ui.btnSecondary} inline-flex items-center gap-1`} onClick={() => void onUndo()} disabled={undo.isPending}>
              <Icon name="undo" className="text-base" />Deshacer importación
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100">
            <Icon name="undo" className="text-2xl text-slate-600" />
          </span>
          <p className="pt-2 font-medium">Importación deshecha ({undone} movimientos eliminados)</p>
        </div>
      )}
      {error && <p role="alert" className={ui.error}>{error}</p>}
      <div className="border-t border-slate-100 pt-3">
        <button type="button" className={`${ui.btnGhost} inline-flex items-center gap-1`} onClick={onRestart}>
          <Icon name="upload_file" className="text-base" />Importar otro fichero
        </button>
      </div>
    </section>
  )
}
