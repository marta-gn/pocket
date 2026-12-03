import { Icon } from '../components/Icon'
import { setTheme, useIsDark } from './theme'

/** On/off switch for dark mode. Until it's first used, the app follows the OS setting. */
export function ThemeToggle() {
  const dark = useIsDark()
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
      <span className="flex items-center gap-2">
        <Icon name={dark ? 'dark_mode' : 'light_mode'} className="text-xl" />
        Modo oscuro
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={dark}
        aria-label="Modo oscuro"
        onClick={() => setTheme(dark ? 'light' : 'dark')}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 ${
          dark ? 'bg-slate-800' : 'bg-slate-300'
        }`}
      >
        <span
          aria-hidden
          className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform ${
            dark ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  )
}

/** The same switch as a round icon button, for the collapsed sidebar. */
export function ThemeButton() {
  const dark = useIsDark()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Modo oscuro"
      title={dark ? 'Pasar a modo claro' : 'Pasar a modo oscuro'}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
    >
      <Icon name={dark ? 'dark_mode' : 'light_mode'} className="text-xl" />
    </button>
  )
}
