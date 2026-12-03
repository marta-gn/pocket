import { describe, expect, it } from 'vitest'
import { formatEUR, formatPercent, parseAmountInput, centsFromNumber, evaluateAmountExpression, isIncompleteExpression } from './money'

const n = (s: string) => s.replace(/ /g, ' ')

describe('formatEUR', () => {
  it('formats cents as es-ES EUR', () => {
    expect(n(formatEUR(140250))).toBe('1.402,50 €')
    expect(n(formatEUR(0))).toBe('0,00 €')
    expect(n(formatEUR(-1200))).toBe('-12,00 €')
    expect(n(formatEUR(123456789))).toBe('1.234.567,89 €')
  })
})

describe('parseAmountInput', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,50 €', 1250],
    ['1.402,50', 140250],
    ['1402.50', 140250],
    ['1.402', 140200],
    ['1.234.567', 123456700],
    ['0,05', 5],
    ['-3,10', -310],
    ['', null],
    ['abc', null],
    ['1,2,3', null],
    ['-', null],
    ['€', null],
  ])('parses %j -> %j', (input, expected) => {
    expect(parseAmountInput(input)).toBe(expected)
  })
})

describe('centsFromNumber', () => {
  it('rounds to cents', () => {
    expect(centsFromNumber(12.5)).toBe(1250)
    expect(centsFromNumber(0.1 + 0.2)).toBe(30)
  })
})

describe('formatPercent', () => {
  it('redondea a entero', () => {
    expect(n(formatPercent(0.57))).toBe('57 %')
    expect(n(formatPercent(-0.126))).toBe('-13 %')
  })
})

describe('evaluateAmountExpression', () => {
  it.each([
    ['+12,50', 1250],
    ['+10+5', 1500],
    ['+20-7,5', 1250],
    ['+3*2,5', 750],
    ['+3x2', 600],
    ['+10/4', 250],
    ['+10÷3', 333],
    ['+10+5*2', 2000],
    ['+10-2*3+1', 500],
    ['+ 1.234,50 + 0,50 €', 123500],
    ['+10*-2', -2000],
    ['+5-5', 0],
  ])('%s → %s', (input, expected) => {
    expect(evaluateAmountExpression(input)).toBe(expected)
  })

  it.each(['12+3', '+', '+10+', '+10/0', '+10++', '+abc', '+10*'])('%s no es válido', (input) => {
    expect(evaluateAmountExpression(input)).toBeNull()
  })

  it('detecta una operación a medio escribir', () => {
    expect(isIncompleteExpression('+10+')).toBe(true)
    expect(isIncompleteExpression('+10+5')).toBe(false)
    expect(isIncompleteExpression('10+')).toBe(false)
  })
})
