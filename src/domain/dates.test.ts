import { describe, expect, it } from 'vitest'
import { firstOfMonth, formatDateES, formatLongDayES, monthKey, monthRange, monthsElapsed, shiftMonth } from './dates'

describe('dates', () => {
  it('monthRange', () => {
    expect(monthRange(2026, 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(monthRange(2024, 1).to).toBe('2024-02-29')
  })
  it('monthKey', () => expect(monthKey('2026-03-15')).toBe('2026-03'))
  it('firstOfMonth', () => expect(firstOfMonth(2026, 11)).toBe('2026-12-01'))
  it('formatDateES', () => expect(formatDateES('2026-03-05')).toBe('05/03/2026'))
})

describe('monthsElapsed', () => {
  it('año pasado: 12', () => expect(monthsElapsed(2025, '2026-03-10')).toBe(12))
  it('año en curso: hasta el mes actual incluido', () => expect(monthsElapsed(2026, '2026-03-10')).toBe(3))
  it('año futuro: 0', () => expect(monthsElapsed(2027, '2026-03-10')).toBe(0))
})

describe('shiftMonth', () => {
  it('mes anterior cruzando año', () => expect(shiftMonth('2026-01', -1)).toBe('2025-12'))
  it('mes siguiente cruzando año', () => expect(shiftMonth('2025-12', 1)).toBe('2026-01'))
  it('varios meses', () => expect(shiftMonth('2026-03', -14)).toBe('2025-01'))
})

describe('formatLongDayES', () => {
  it('día de la semana en mayúscula, día y mes', () => {
    expect(formatLongDayES('2026-03-05')).toBe('Jueves 5 de marzo')
    expect(formatLongDayES('2026-03-01')).toBe('Domingo 1 de marzo')
  })
})
