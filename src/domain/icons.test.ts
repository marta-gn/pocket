import { CATEGORY_ICONS, WALLET_ICONS, iconFromEmoji, iconLabel, isItemIcon } from './icons'
import { iconFontUrl } from '../components/iconFont'

describe('icons', () => {
  it('traduce los emojis antiguos, ignorando variaciones y tonos de piel', () => {
    expect(iconFromEmoji('🏠')).toBe('home')
    expect(iconFromEmoji('☁️')).toBe('cloud')
    expect(iconFromEmoji('🏋🏻')).toBe('fitness_center')
    expect(iconFromEmoji('👛')).toBe('account_balance_wallet')
    expect(iconFromEmoji('🪙')).toBeNull()
    expect(iconFromEmoji(null)).toBeNull()
  })

  it('solo acepta iconos de las listas de categorías y carteras', () => {
    expect(isItemIcon('home')).toBe(true)
    expect(isItemIcon('currency_bitcoin')).toBe(true)
    expect(isItemIcon('zzz')).toBe(false)
    expect(isItemIcon(null)).toBe(false)
  })

  it('da la etiqueta del icono', () => {
    expect(iconLabel('shopping_cart')).toBe('Supermercado')
    expect(iconLabel('local_atm')).toBe('Cajero')
    expect(iconLabel(null)).toBeNull()
  })

  it('la fuente incluye todos los iconos, sin repetir y en orden alfabético', () => {
    const names = new URL(iconFontUrl()).searchParams.get('icon_names')!.split(',')
    expect(names).toEqual([...new Set(names)].sort())
    for (const [n] of [...CATEGORY_ICONS, ...WALLET_ICONS]) expect(names).toContain(n)
  })
})
