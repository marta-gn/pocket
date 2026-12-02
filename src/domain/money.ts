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

const pct = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 0 })

export function formatPercent(ratio: number): string {
  return pct.format(ratio)
}
