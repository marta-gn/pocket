export const MONTHS_ES: readonly string[] = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const pad = (n: number) => String(n).padStart(2, '0')

export function todayMadrid(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
}

export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function firstOfMonth(year: number, month0: number): string {
  return `${year}-${pad(month0 + 1)}-01`
}

export function monthRange(year: number, month0: number): { from: string; to: string } {
  const lastDay = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate()
  return { from: firstOfMonth(year, month0), to: `${year}-${pad(month0 + 1)}-${pad(lastDay)}` }
}

export function yearRange(year: number): { from: string; to: string } {
  return { from: `${year}-01-01`, to: `${year}-12-31` }
}

/** '2026-03-05' -> '05/03/2026' (string-only, no timezone conversion). */
export function formatDateES(date: string): string {
  const [y, m, d] = date.split('-')
  return `${d}/${m}/${y}`
}

/** Months of `year` already started at `today` (for averages): 12 for past years, 0 for future ones. */
export function monthsElapsed(year: number, today: string): number {
  const ty = Number(today.slice(0, 4))
  if (year < ty) return 12
  if (year > ty) return 0
  return Number(today.slice(5, 7))
}

/** 'YYYY-MM' moved by `delta` months. */
export function shiftMonth(month: string, delta: number): string {
  const idx = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + delta
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`
}

/** '2026-03-05' -> 'Jueves 5 de marzo'. */
export function formatLongDayES(date: string): string {
  const wd = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${Number(date.slice(8, 10))} de ${MONTHS_ES[Number(date.slice(5, 7)) - 1].toLowerCase()}`
}
