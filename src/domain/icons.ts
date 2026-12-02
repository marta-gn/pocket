/**
 * Material Symbols (https://fonts.google.com/icons) offered for categories and wallets. The icon
 * font is subset to exactly these names plus the UI ones (see components/iconFont.ts), so an item
 * can only use an icon from these lists. Labels are what the picker announces.
 */
type IconList = readonly (readonly [string, string])[]

export const CATEGORY_ICONS = [
  // Dinero e ingresos
  ['work', 'Trabajo'], ['payments', 'Dinero'], ['euro', 'Euro'], ['attach_money', 'Pago'],
  ['account_balance', 'Banco'], ['account_balance_wallet', 'Cartera'], ['credit_card', 'Tarjeta'],
  ['savings', 'Ahorro'], ['trending_up', 'Inversión'], ['send_to_mobile', 'Bizum'], ['receipt', 'Recibo'],
  ['gavel', 'Impuestos'], ['shield', 'Seguro'],
  // Casa y suministros
  ['home', 'Casa'], ['chair', 'Muebles'], ['lightbulb', 'Luz'], ['bolt', 'Electricidad'],
  ['local_fire_department', 'Gas'], ['water_drop', 'Agua'], ['wifi', 'Internet'], ['router', 'Router'],
  ['smartphone', 'Móvil'], ['phone_iphone', 'Teléfono'], ['construction', 'Reforma'], ['build', 'Reparaciones'],
  ['cleaning_services', 'Limpieza'], ['local_laundry_service', 'Lavandería'],
  // Comida
  ['shopping_cart', 'Supermercado'], ['local_grocery_store', 'Tienda'], ['restaurant', 'Restaurante'],
  ['fastfood', 'Comida rápida'], ['local_pizza', 'Pizza'], ['delivery_dining', 'A domicilio'],
  ['local_cafe', 'Café'], ['local_bar', 'Copas'], ['sports_bar', 'Cervezas'], ['icecream', 'Helado'],
  // Transporte
  ['subway', 'Metro'], ['train', 'Tren'], ['directions_bus', 'Autobús'], ['directions_car', 'Coche'],
  ['local_gas_station', 'Gasolina'], ['local_parking', 'Parking'], ['local_taxi', 'Taxi'],
  ['directions_bike', 'Bici'], ['flight', 'Avión'],
  // Salud y cuidado
  ['local_hospital', 'Hospital'], ['local_pharmacy', 'Farmacia'], ['medication', 'Medicinas'],
  ['psychology', 'Psicología'], ['fitness_center', 'Gimnasio'], ['spa', 'Spa'], ['content_cut', 'Peluquería'],
  ['face', 'Cuidado personal'],
  // Compras
  ['shopping_bag', 'Compras'], ['checkroom', 'Ropa'], ['computer', 'Ordenador'], ['laptop', 'Portátil'],
  ['headphones', 'Auriculares'], ['redeem', 'Regalos'], ['card_giftcard', 'Tarjeta regalo'],
  // Ocio
  ['celebration', 'Fiesta'], ['mic', 'Conciertos'], ['music_note', 'Música'], ['movie', 'Cine'],
  ['theater_comedy', 'Teatro'], ['tv', 'Series'], ['subscriptions', 'Suscripciones'], ['cloud', 'Nube'],
  ['sports_esports', 'Videojuegos'], ['sports_soccer', 'Deporte'], ['menu_book', 'Libros'], ['book', 'Lectura'],
  ['palette', 'Arte'], ['hotel', 'Hotel'], ['beach_access', 'Vacaciones'], ['park', 'Naturaleza'],
  ['smoking_rooms', 'Tabaco'],
  // Personas y otros
  ['pets', 'Mascotas'], ['child_care', 'Niños'], ['family_restroom', 'Familia'], ['school', 'Educación'],
  ['favorite', 'Pareja'], ['volunteer_activism', 'Donaciones'], ['category', 'Otros'],
] as const satisfies IconList

export const WALLET_ICONS = [
  // Bancos y tarjetas
  ['account_balance', 'Banco'], ['smartphone', 'Banco móvil'], ['account_balance_wallet', 'Cartera'],
  ['wallet', 'Monedero'], ['credit_card', 'Tarjeta'], ['contactless', 'Pago sin contacto'],
  ['send_to_mobile', 'Bizum'],
  // Efectivo
  ['payments', 'Efectivo'], ['local_atm', 'Cajero'], ['euro', 'Euro'], ['paid', 'Moneda'], ['toll', 'Monedas'],
  // Ahorro e inversión
  ['savings', 'Ahorro'], ['lock', 'Depósito'], ['shield', 'Fondo de emergencia'], ['trending_up', 'Inversión'],
  ['monitoring', 'Bolsa'], ['show_chart', 'Fondos'], ['currency_bitcoin', 'Cripto'],
  ['currency_exchange', 'Divisas'],
  // Objetivos y otros
  ['work', 'Nómina'], ['store', 'Negocio'], ['home', 'Casa'], ['apartment', 'Inmueble'],
  ['directions_car', 'Coche'], ['flight', 'Viajes'], ['beach_access', 'Vacaciones'], ['redeem', 'Regalos'],
  ['school', 'Educación'], ['family_restroom', 'Familia'], ['pets', 'Mascotas'], ['favorite', 'Pareja'],
  ['diamond', 'Caprichos'], ['category', 'Otros'],
] as const satisfies IconList

export type CategoryIconName = (typeof CATEGORY_ICONS)[number][0]
export type WalletIconName = (typeof WALLET_ICONS)[number][0]
export type ItemIconName = CategoryIconName | WalletIconName

/** Every selectable icon with its label (a name in both lists keeps the category label). */
const LABELS = new Map<string, string>([...WALLET_ICONS, ...CATEGORY_ICONS])

export const ITEM_ICON_NAMES = [...LABELS.keys()] as ItemIconName[]

export function isItemIcon(name: string | null | undefined): name is ItemIconName {
  return name != null && LABELS.has(name)
}

export function iconLabel(name: string | null): string | null {
  return name == null ? null : LABELS.get(name) ?? null
}

/**
 * Emoji the old app (and Excel labels) used → icon. Mirrored in migrations
 * 20261202000000_category_icons.sql and 20261202000100_wallet_icons.sql.
 */
const EMOJI_TO_ICON: Record<string, ItemIconName> = {
  '👛': 'account_balance_wallet', '💵': 'payments',
  '💼': 'work', '📲': 'send_to_mobile', '💰': 'payments', '🏦': 'account_balance', '💶': 'euro',
  '💳': 'credit_card', '🐷': 'savings', '📈': 'trending_up', '🏠': 'home', '💡': 'lightbulb',
  '🔥': 'local_fire_department', '💧': 'water_drop', '📱': 'smartphone', '🛒': 'shopping_cart', '🐱': 'pets',
  '🚇': 'subway', '🧠': 'psychology', '🔨': 'construction', '📺': 'tv', '🎵': 'music_note',
  '☁': 'cloud', '🚬': 'smoking_rooms', '👕': 'checkroom', '💻': 'computer', '🎁': 'redeem',
  '🍻': 'sports_bar', '🛵': 'delivery_dining', '☕': 'local_cafe', '🎉': 'celebration', '🎤': 'mic',
  '🎬': 'movie', '✈': 'flight', '📚': 'menu_book', '🛋': 'chair', '🚗': 'directions_car',
  '⛽': 'local_gas_station', '💊': 'medication', '🏋': 'fitness_center', '✂': 'content_cut', '🎓': 'school',
}

/** Best-effort match for an emoji (variation selectors and skin tones ignored); null if there's no equivalent. */
export function iconFromEmoji(emoji: string | null): ItemIconName | null {
  if (!emoji) return null
  return EMOJI_TO_ICON[emoji.replace(/️|\p{Emoji_Modifier}/gu, '')] ?? null
}
