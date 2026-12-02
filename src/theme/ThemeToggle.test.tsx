import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeToggle } from './ThemeToggle'

const html = document.documentElement

/** Node ≥ 25 has its own `localStorage` global (undefined without --localstorage-file) that hides jsdom's. */
function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() { return data.size },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    html.classList.remove('dark')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('refleja el tema que se está mostrando', () => {
    html.classList.add('dark')
    render(<ThemeToggle />)
    expect(screen.getByRole('switch', { name: 'Modo oscuro' })).toHaveAttribute('aria-checked', 'true')
  })

  it('activa el modo oscuro y lo recuerda', async () => {
    render(<ThemeToggle />)
    const sw = screen.getByRole('switch', { name: 'Modo oscuro' })
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(sw)
    expect(html).toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(sw).toHaveAttribute('aria-checked', 'true')
  })

  it('al desactivarlo fija el modo claro', async () => {
    render(<ThemeToggle />)
    const sw = screen.getByRole('switch', { name: 'Modo oscuro' })
    await userEvent.click(sw)
    await userEvent.click(sw)
    expect(html).not.toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('pulsar el texto también cambia el switch', async () => {
    render(<ThemeToggle />)
    await userEvent.click(screen.getByText('Modo oscuro'))
    expect(html).toHaveClass('dark')
  })
})
