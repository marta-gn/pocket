import { ITEM_ICON_NAMES, type ItemIconName } from '../domain/icons'

/**
 * Material Symbols Rounded (https://fonts.google.com/icons). The font is subset to UI_ICONS plus
 * the category and wallet icons: to use a new UI icon, add it here.
 */
export const UI_ICONS = [
  'account_balance_wallet', 'add', 'arrow_back', 'arrow_downward', 'arrow_upward', 'calendar_month', 'check',
  'check_circle', 'chevron_left', 'chevron_right', 'close', 'dark_mode', 'dashboard', 'delete', 'description', 'error',
  'light_mode', 'lock', 'logout', 'mail', 'more_horiz', 'move_to_inbox', 'north_east',
  'receipt_long', 'repeat', 'savings', 'search', 'sell', 'swap_horiz', 'undo', 'upload_file', 'visibility', 'visibility_off', 'warning',
] as const

export type IconName = (typeof UI_ICONS)[number] | ItemIconName

/** Google Fonts stylesheet for Material Symbols Rounded, subset to the icons the app can show. */
export function iconFontUrl(): string {
  // Google requires icon_names to be unique and in alphabetical order.
  const names = [...new Set<string>([...UI_ICONS, ...ITEM_ICON_NAMES])].sort()
  return 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0'
    + `&icon_names=${names.join(',')}&display=block`
}

export function loadIconFont() {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = iconFontUrl()
  document.head.appendChild(link)
}
