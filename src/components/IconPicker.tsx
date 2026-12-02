import { CATEGORY_ICONS, iconLabel, type ItemIconName } from '../domain/icons'
import { Icon } from './Icon'
import { ui } from './ui'

interface Props {
  value: string | null
  onChange: (icon: string | null) => void
  /** Which set to offer: CATEGORY_ICONS or WALLET_ICONS. */
  icons?: readonly (readonly [ItemIconName, string])[]
  label?: string
}

/**
 * Inline, scrollable grid of icons. Inline rather than a popover so it is never clipped by the
 * <dialog> it lives in.
 */
export function IconPicker({ value, onChange, icons = CATEGORY_ICONS, label = 'Icono' }: Props) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span id="icon-picker-label" className={ui.labelText}>
          {label}: <span className="font-medium text-slate-900">{iconLabel(value) ?? 'sin icono'}</span>
        </span>
        <button type="button" onClick={() => onChange(null)} disabled={value == null}
          className="rounded px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-100 disabled:opacity-40">Sin icono</button>
      </div>
      <div role="listbox" aria-labelledby="icon-picker-label"
        className="grid max-h-52 grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1 overflow-y-auto rounded-md border border-slate-300 p-2">
        {icons.map(([name, text]) => (
          <button key={name} type="button" role="option" aria-selected={name === value} aria-label={text} title={text}
            onClick={() => onChange(name)}
            className={`flex aspect-square items-center justify-center rounded-md ${
              name === value ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}>
            <Icon name={name} filled={name === value} className="text-2xl" />
          </button>
        ))}
      </div>
    </div>
  )
}
