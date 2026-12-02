import { describe, expect, it } from 'vitest'
import { moveItem } from './order'

describe('moveItem', () => {
  it('sube un elemento', () => expect(moveItem(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']))
  it('baja un elemento', () => expect(moveItem(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']))
  it('no se sale por arriba', () => expect(moveItem(['a', 'b'], 'a', -1)).toBeNull())
  it('no se sale por abajo', () => expect(moveItem(['a', 'b'], 'b', 1)).toBeNull())
  it('id inexistente', () => expect(moveItem(['a'], 'z', 1)).toBeNull())
})
