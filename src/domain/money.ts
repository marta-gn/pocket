const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})

const eurCompact = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatEUR(cents: number): string {
  return eur.format(cents / 100)
}

const eurWhole = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
  maximumFractionDigits: 0,
})

/** Rounded to whole euros, for dense tables (the exact amount goes in a tooltip). */
export function formatEURWhole(cents: number): string {
  return eurWhole.format(Math.round(cents / 100))
}

export function formatEURCompact(cents: number): string {
  return eurCompact.format(cents / 100)
}

export function centsFromNumber(n: number): number {
  return Math.round(n * 100)
}

export function parseAmountInput(input: string): number | null {
  let s = input.trim().replace(/[€\s ]/g, '')
  if (s === '') return null

  let negative = false
  if (s.startsWith('-')) {
    negative = true
    s = s.slice(1)
    if (s === '') return null
  }

  let intPart: string
  let fracPart = ''
  if (s.includes(',')) {
    const parts = s.split(',')
    if (parts.length !== 2) return null
    intPart = parts[0].replace(/\./g, '')
    fracPart = parts[1]
  } else {
    const dots = s.split('.')
    if (dots.length === 2 && /^\d{1,2}$/.test(dots[1])) {
      intPart = dots[0]
      fracPart = dots[1]
    } else {
      intPart = dots.join('')
    }
  }

  if (intPart === '') intPart = '0'
  if (!/^\d+$/.test(intPart) || !/^\d{0,2}$/.test(fracPart)) return null

  const cents = Number(intPart) * 100 + Number(fracPart.padEnd(2, '0'))
  return negative ? -cents : cents
}

const OPERATORS: Record<string, '+' | '-' | '*' | '/'> = {
  '+': '+', '-': '-', '*': '*', 'x': '*', 'X': '*', '×': '*', '/': '/', '÷': '/', ':': '/',
}

/** True when the text is a calculation: it starts with "+" (e.g. "+12,50+3*2"). */
export function isAmountExpression(input: string): boolean {
  return input.trim().startsWith('+')
}

/** True when the expression ends in an operator, i.e. the user is still typing it. */
export function isIncompleteExpression(input: string): boolean {
  const s = input.trim().replace(/[€\s ]/g, '')
  return isAmountExpression(s) && s.slice(-1) in OPERATORS
}

/**
 * Evaluates a calculation typed in an amount field, in cents. It must start with "+"; then numbers
 * (written as in parseAmountInput, e.g. "1.234,5") joined by + - * / (also x, ×, ÷ and :), with the
 * usual precedence: "+10+5*2" → 2000. A number may carry a sign ("+10*-2"). The result is rounded to
 * the cent. Returns null when it is not a valid calculation or divides by zero.
 */
export function evaluateAmountExpression(input: string): number | null {
  const s = input.trim().replace(/[€\s ]/g, '')
  if (!isAmountExpression(s)) return null

  // Tokens: numbers (in cents) and operators. The leading "+" is only the trigger.
  const tokens: (number | string)[] = []
  let i = 1
  while (i < s.length) {
    const op = OPERATORS[s[i]]
    if (op) {
      tokens.push(op)
      i++
      continue
    }
    const m = /^[\d.,]+/.exec(s.slice(i))
    if (!m) return null
    const cents = parseAmountInput(m[0])
    if (cents === null) return null
    tokens.push(cents)
    i += m[0].length
  }

  let pos = 0
  const factor = (): number | null => {
    let sign = 1
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      if (tokens[pos] === '-') sign = -sign
      pos++
    }
    const t = tokens[pos++]
    return typeof t === 'number' ? sign * t : null
  }
  const term = (): number | null => {
    let acc = factor()
    while (acc !== null && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++]
      const rhs = factor()
      if (rhs === null) return null
      if (op === '*') acc = (acc * rhs) / 100
      else if (rhs === 0) return null
      else acc = (acc / rhs) * 100
    }
    return acc
  }
  let total = term()
  while (total !== null && (tokens[pos] === '+' || tokens[pos] === '-')) {
    const op = tokens[pos++]
    const rhs = term()
    if (rhs === null) return null
    total = op === '+' ? total + rhs : total - rhs
  }
  if (total === null || pos !== tokens.length || !Number.isFinite(total)) return null
  return Math.round(total) || 0
}

const pct = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 0 })

export function formatPercent(ratio: number): string {
  return pct.format(ratio)
}
