import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { MONTHS_ES, shiftMonth, todayMadrid } from '../domain/dates'
import { Icon } from './Icon'
import { ui } from './ui'
import { useAnchoredPopover } from './useAnchoredPopover'

interface Props {
  value: string
  onChange: (date: string) => void
  className?: string
  'aria-label'?: string
  /** Shows a "Borrar" button in the calendar (for optional dates such as filters). */
  clearable?: boolean
  /** Compact field (filters bar). */
  small?: boolean
}

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const pad = (n: number) => String(n).padStart(2, '0')
const POPOVER_W = 288 // w-72

/** 'YYYY-MM-DD' moved by `days` (UTC, string in / string out). */
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** The 42 days (6 weeks, Monday first) shown for a 'YYYY-MM' month. */
function monthGrid(month: string): string[] {
  const first = `${month}-01`
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7 // 0 = lunes
  const start = addDays(first, -weekday)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

const longLabel = (date: string) =>
  new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))

/**
 * Date field: the native input (typeable, keeps its value as 'YYYY-MM-DD') with the browser's own
 * calendar replaced by one in the app's style. The calendar is position: fixed so it is not clipped
 * by a scrolling <dialog>.
 */
export function DatePicker({ value, onChange, className = '', clearable = false, small = false, ...rest }: Props) {
  const today = todayMadrid()
  const valid = DATE_RE.test(value)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => (valid ? value : today).slice(0, 7))
  const [focused, setFocused] = useState(valid ? value : today)
  const wrapRef = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)

  function show() {
    const start = valid ? value : today
    setView(start.slice(0, 7))
    setFocused(start)
    setOpen(true)
  }

  function close(refocus = true) {
    setOpen(false)
    if (refocus) btnRef.current?.focus()
  }

  function pick(date: string) {
    onChange(date)
    close()
  }

  const pos = useAnchoredPopover(open, () => close(false), wrapRef, popRef, POPOVER_W, view)

  // Keep keyboard focus on the active day.
  useEffect(() => {
    if (!open || !pos) return
    popRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus()
  }, [open, pos, focused])

  function moveFocus(date: string) {
    setFocused(date)
    setView(date.slice(0, 7))
  }

  function onGridKey(e: KeyboardEvent) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (e.key in step) moveFocus(addDays(focused, step[e.key]))
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      const m = shiftMonth(focused.slice(0, 7), e.key === 'PageUp' ? -1 : 1)
      const lastDay = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate()
      moveFocus(`${m}-${pad(Math.min(Number(focused.slice(8)), lastDay))}`)
    } else return
    e.preventDefault()
  }

  function onPopKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation() // don't close an enclosing Modal
      close()
    }
  }

  function changeView(delta: number) {
    const m = shiftMonth(view, delta)
    setView(m)
    setFocused(`${m}-01`)
  }

  const navBtn = 'flex rounded-xl p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
  const footBtn = 'rounded-xl px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <input type="date" {...rest} value={value} onChange={(e) => onChange(e.target.value)}
        className={`${ui.input} date-input w-full pr-9 ${small ? 'py-1.5 text-sm' : ''}`} />
      <button ref={btnRef} type="button" aria-label="Abrir calendario" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => (open ? close() : show())}
        className={`absolute top-1/2 right-1 flex -translate-y-1/2 rounded p-1 hover:bg-slate-100 hover:text-slate-700 ${open ? 'text-slate-800' : 'text-slate-400'}`}>
        <Icon name="calendar_month" className="text-lg" />
      </button>

      {open && (
        <div ref={popRef} role="dialog" aria-label="Elegir fecha" onKeyDown={onPopKey}
          style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
          className="fixed z-50 w-72 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Ver mes anterior" className={navBtn} onClick={() => changeView(-1)}>
              <span aria-hidden className="w-5 text-lg leading-5">‹</span>
            </button>
            <span className="text-sm font-semibold" aria-live="polite">
              {MONTHS_ES[Number(view.slice(5, 7)) - 1]} {view.slice(0, 4)}
            </span>
            <button type="button" aria-label="Ver mes siguiente" className={navBtn} onClick={() => changeView(1)}>
              <span aria-hidden className="w-5 text-lg leading-5">›</span>
            </button>
          </div>

          <div role="grid" onKeyDown={onGridKey} className="grid grid-cols-7 gap-0.5 text-center text-sm">
            {WEEKDAYS.map((d) => (
              <span key={d} role="columnheader" className="py-1 text-xs font-medium text-slate-400">{d}</span>
            ))}
            {monthGrid(view).map((d) => {
              const selected = d === value
              const inMonth = d.startsWith(view)
              const isToday = d === today
              return (
                <button key={d} type="button" role="gridcell" data-date={d} tabIndex={d === focused ? 0 : -1}
                  aria-label={longLabel(d)} aria-selected={selected} aria-current={isToday ? 'date' : undefined}
                  onClick={() => pick(d)}
                  className={`h-9 rounded-xl tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                    selected ? 'bg-slate-800 font-semibold text-white'
                      : `hover:bg-slate-100 ${inMonth ? 'text-slate-700' : 'text-slate-400'} ${isToday ? 'font-semibold ring-1 ring-slate-300 ring-inset' : ''}`
                  }`}>
                  {Number(d.slice(8))}
                </button>
              )
            })}
          </div>

          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <button type="button" className={footBtn} onClick={() => pick(today)}>Hoy</button>
            {clearable && <button type="button" className={footBtn} onClick={() => pick('')}>Borrar</button>}
          </div>
        </div>
      )}
    </div>
  )
}
