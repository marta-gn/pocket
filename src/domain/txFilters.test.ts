import { describe, expect, it } from 'vitest'
import { effectiveRange, parseTxFilters, presetRange, sumByType } from './txFilters'

describe('parseTxFilters', () => {
  it('acepta parámetros válidos', () => {
    const p = new URLSearchParams('from=2026-01-01&to=2026-01-31&type=expense&q=pan&category=00000000-0000-0000-0000-00000000000a')
    expect(parseTxFilters(p)).toEqual({
      from: '2026-01-01', to: '2026-01-31', type: 'expense', q: 'pan', category: '00000000-0000-0000-0000-00000000000a',
    })
  })
  it('descarta parámetros inválidos sin romper el resto', () => {
    const p = new URLSearchParams('from=ayer&type=otro&wallet=x,y&q=cafe')
    expect(parseTxFilters(p)).toEqual({ q: 'cafe' })
  })
  it('acepta all=1 para "Todo"', () => {
    expect(parseTxFilters(new URLSearchParams('all=1'))).toEqual({ all: true })
  })
})

describe('effectiveRange', () => {
  it('por defecto el mes actual', () =>
    expect(effectiveRange({}, '2026-02-14')).toEqual({ from: '2026-02-01', to: '2026-02-28' }))
  it('respeta from/to explícitos', () =>
    expect(effectiveRange({ from: '2026-01-05' }, '2026-02-14')).toEqual({ from: '2026-01-05', to: undefined }))
  it('"Todo" sin límites', () =>
    expect(effectiveRange({ all: true }, '2026-02-14')).toEqual({ from: undefined, to: undefined }))
})

describe('presetRange', () => {
  it('este mes', () => expect(presetRange('month', '2026-03-10')).toEqual({ from: '2026-03-01', to: '2026-03-31' }))
  it('mes anterior cruza el año', () => expect(presetRange('prevMonth', '2026-01-10')).toEqual({ from: '2025-12-01', to: '2025-12-31' }))
  it('este año', () => expect(presetRange('year', '2026-03-10')).toEqual({ from: '2026-01-01', to: '2026-12-31' }))
})

describe('sumByType', () => {
  it('suma ingresos y gastos e ignora transferencias', () => {
    expect(sumByType([
      { type: 'income', amount_cents: 1000 },
      { type: 'expense', amount_cents: 300 },
      { type: 'expense', amount_cents: 200 },
      { type: 'transfer', amount_cents: 999 },
    ])).toEqual({ income: 1000, expense: 500, balance: 500 })
  })
})
