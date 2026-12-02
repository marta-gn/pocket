import { useEffect, useRef, useState } from 'react'
import { ui } from './ui'

const COMMON = [
  '💼', '📲', '💰', '🏦', '💶', '💳', '🐷', '📈',
  '🏠', '💡', '🔥', '💧', '📱', '🛒', '🐱', '🚇',
  '🧠', '🔨', '📺', '🎵', '☁️', '🚬', '👕', '💻',
  '🎁', '🍻', '🛵', '☕', '🎉', '🎤', '🎬', '✈️',
  '📚', '🛋️', '🚗', '⛽', '💊', '🏋️', '✂️', '🎓',
]

interface Props {
  value: string | null
  onChange: (emoji: string | null) => void
  label?: string
}

/** Short text field (paste any emoji) + a popover grid of common ones. */
export function EmojiInput({ value, onChange, label = 'Emoji' }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  return (
    <div ref={box} className="relative inline-flex">
      <input
        aria-label={label}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value.trim() || null)}
        className={`${ui.input} w-14 rounded-r-none text-center`}
      />
      <button type="button" aria-label="Elegir emoji" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="rounded-r-md border border-l-0 border-slate-300 bg-white px-2 text-slate-500 hover:bg-slate-50">▾</button>
      {open && (
        <div role="listbox" aria-label="Emojis" className="absolute top-full left-0 z-20 mt-1 grid w-72 grid-cols-8 gap-1 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
          {COMMON.map((e) => (
            <button key={e} type="button" role="option" aria-selected={e === value}
              onClick={() => { onChange(e); setOpen(false) }}
              className="rounded p-1 text-xl hover:bg-slate-100">{e}</button>
          ))}
          <button type="button" onClick={() => { onChange(null); setOpen(false) }}
            className="col-span-8 mt-1 rounded py-1 text-xs text-slate-500 hover:bg-slate-100">Sin emoji</button>
        </div>
      )}
    </div>
  )
}
