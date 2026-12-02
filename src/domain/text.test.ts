import { describe, expect, it } from 'vitest'
import { normalize, splitEmoji } from './text'

describe('text', () => {
  it('normalize', () => expect(normalize('  Psicóloga ')).toBe('psicologa'))
  it('splitEmoji leading', () =>
    expect(splitEmoji('🍻 Comer fuera / cervezas')).toEqual({ emoji: '🍻', name: 'Comer fuera / cervezas' }))
  it('splitEmoji trailing', () =>
    expect(splitEmoji('Internet y móvil 📱')).toEqual({ emoji: '📱', name: 'Internet y móvil' }))
  it('splitEmoji none', () => expect(splitEmoji('Nómina')).toEqual({ emoji: null, name: 'Nómina' }))
  it('splitEmoji with variation selector', () => expect(splitEmoji('❤️ Regalos').emoji).toBe('❤️'))
})

