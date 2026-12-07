import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { MONTHS_ES, shiftMonth, todayMadrid } from '../domain/dates'
import { Icon } from './Icon'
import { useAnchoredPopover } from './useAnchoredPopover'

const POPOVER_W = 256 // w-64
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * ‹ Mes Año › for a 'YYYY-MM' month. The label opens a calendar of the year's months (same look as
 * DatePicker's) to jump straight to any month. `min`/`max` ('YYYY-MM', inclusive) disable the months outside.
 */
export function MonthPicker({ month, onChange, showIcon = true, min, max }: {
  month: string
  onChange: (month: string) => void
  /** Calendar icon before the month name (the month still opens the calendar without it). */
  showIcon?: boolean
  min?: string
  max?: string
}) {
  const inRange = (m: string) => (!min || m >= min) && (!max || m <= max)
  const clamp = (m: string) => (min && m < min ? min : max && m > max ? max : m)
  const btn = 'rounded-xl px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-30'
  const label = `${MONTHS_ES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`
  const thisMonth = todayMadrid().slice(0, 7)
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [focused, setFocused] = useState(month)
  const wrapRef = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLButtonElement>(null)

  function show() {
    setYear(Number(month.slice(0, 4)))
    setFocused(month)
    setOpen(true)
  }

  function close(refocus = true) {
    setOpen(false)
    if (refocus) labelRef.current?.focus()
  }

  function pick(m: string) {
    onChange(m)
    close()
  }

  const pos = useAnchoredPopover(open, () => close(false), wrapRef, popRef, POPOVER_W, year)

  useEffect(() => {
    if (!open || !pos) return
    popRef.current?.querySelector<HTMLButtonElement>(`[data-month="${focused}"]`)?.focus()
  }, [open, pos, focused])

  function moveFocus(m: string) {
    setFocused(m)
    setYear(Number(m.slice(0, 4)))
  }

  function onGridKey(e: KeyboardEvent) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3, PageUp: -12, PageDown: 12 }
    if (!(e.key in step)) return
    e.preventDefault()
    moveFocus(clamp(shiftMonth(focused, step[e.key])))
  }

  function onPopKey(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    close()
  }

  function changeYear(delta: number) {
    setYear(year + delta)
    setFocused(clamp(`${year + delta}-${focused.slice(5, 7)}`))
  }

  const navBtn = 'flex rounded-xl p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:pointer-events-none disabled:opacity-30'
  const prev = shiftMonth(month, -1)
  const next = shiftMonth(month, 1)

  return (
    <div ref={wrapRef} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white">
      <button type="button" aria-label="Mes anterior" className={btn} disabled={!inRange(prev)} onClick={() => onChange(prev)}>‹</button>
      <button ref={labelRef} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}, elegir mes`}
        onClick={() => (open ? close() : show())}
        className="inline-flex min-w-32 items-center justify-center gap-1 rounded-xl px-2 py-1 font-medium hover:bg-slate-100">
        {showIcon && <Icon name="calendar_month" className={`text-sm ${open ? 'text-slate-800' : 'text-slate-400'}`} />}
        <span aria-live="polite">{label}</span>
      </button>
      <button type="button" aria-label="Mes siguiente" className={btn} disabled={!inRange(next)} onClick={() => onChange(next)}>›</button>

      {open && (
        <div ref={popRef} role="dialog" aria-label="Elegir mes" onKeyDown={onPopKey}
          style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
          className="fixed z-50 w-64 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Ver año anterior" className={navBtn}
              disabled={!!min && year <= Number(min.slice(0, 4))} onClick={() => changeYear(-1)}>
              <span aria-hidden className="w-5 text-lg leading-5">‹</span>
            </button>
            <span className="text-sm font-semibold" aria-live="polite">{year}</span>
            <button type="button" aria-label="Ver año siguiente" className={navBtn}
              disabled={!!max && year >= Number(max.slice(0, 4))} onClick={() => changeYear(1)}>
              <span aria-hidden className="w-5 text-lg leading-5">›</span>
            </button>
          </div>

          <div role="grid" onKeyDown={onGridKey} className="grid grid-cols-3 gap-1 text-sm">
            {MONTHS_ES.map((name, i) => {
              const m = `${year}-${pad(i + 1)}`
              const selected = m === month
              const isCurrent = m === thisMonth
              const disabled = !inRange(m)
              return (
                <button key={m} type="button" role="gridcell" data-month={m} tabIndex={m === focused ? 0 : -1} disabled={disabled}
                  aria-label={`${name} ${year}`} aria-selected={selected} aria-current={isCurrent ? 'date' : undefined}
                  onClick={() => pick(m)}
                  className={`h-10 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                    selected ? 'bg-slate-800 font-semibold text-white'
                      : disabled ? 'cursor-default text-slate-300'
                      : `text-slate-700 hover:bg-slate-100 ${isCurrent ? 'font-semibold ring-1 ring-slate-300 ring-inset' : ''}`
                  }`}>
                  {name.slice(0, 3)}
                </button>
              )
            })}
          </div>

          <div className="mt-2 flex border-t border-slate-200 pt-2">
            <button type="button" disabled={!inRange(thisMonth)} onClick={() => pick(thisMonth)}
              className="rounded-xl disabled:pointer-events-none disabled:opacity-30 px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              Mes actual
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
