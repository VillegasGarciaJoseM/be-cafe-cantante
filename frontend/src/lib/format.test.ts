import { describe, it, expect } from 'vitest'
import { formatNumber, plural, initials } from './format'

describe('format', () => {
  it('formatNumber usa separador de miles español', () => {
    expect(formatNumber(3378)).toBe('3.378')
    expect(formatNumber(12)).toBe('12')
  })
  it('plural', () => {
    expect(plural(1, 'letra', 'letras')).toBe('1 letra')
    expect(plural(0, 'letra', 'letras')).toBe('0 letras')
    expect(plural(1250, 'letra', 'letras')).toBe('1.250 letras')
  })
  it('initials: primera y última palabra', () => {
    expect(initials('Camarón de La Isla')).toBe('CI')
    expect(initials('Terremoto')).toBe('T')
    expect(initials('El Chocolate')).toBe('EC')
    expect(initials('')).toBe('')
  })
})
