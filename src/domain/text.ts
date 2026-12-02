const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*/gu

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function splitEmoji(label: string): { emoji: string | null; name: string } {
  const matches = label.match(EMOJI_RE)
  return {
    emoji: matches?.[0] ?? null,
    name: label.replace(EMOJI_RE, '').replace(/\s+/g, ' ').trim(),
  }
}

export function displayName(x: { emoji: string | null; name: string }): string {
  return x.emoji ? `${x.emoji} ${x.name}` : x.name
}
