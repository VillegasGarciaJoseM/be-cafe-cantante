import { describe, it, expect } from 'vitest'
import { paloFamily, dominantFamily, FAMILIES, SHAPES } from './palo-shapes'

describe('paloFamily', () => {
  it.each([
    ['solea', 'solea'], ['soleares-de-alcala', 'solea'], ['solea-por-bulerias', 'solea'],
    ['bulerias', 'bulerias'], ['bulerias-por-solea', 'bulerias'], ['fiesta-por-bulerias', 'bulerias'],
    ['siguiriyas', 'siguiriyas'], ['seguirillas-viejas-de-jerez', 'siguiriyas'], ['cana', 'siguiriyas'], ['polos', 'siguiriyas'],
    ['fandangos', 'fandangos'], ['fandangos-de-huelva', 'fandangos'], ['verdiales', 'fandangos'],
    ['cartageneras', 'cartageneras'], ['cartagenera-y-fandango-de-lucena', 'cartageneras'], ['mineras', 'cartageneras'],
    ['granainas', 'granainas'], ['media-granaina', 'granainas'],
    ['malaguenas', 'malaguenas'], ['malaguena-del-mellizo', 'malaguenas'], ['rondenas', 'malaguenas'],
    ['tangos', 'tangos'], ['tangos-del-piyayo', 'tangos'], ['tanguillos', 'tangos'],
    ['tientos', 'tientos'], ['tientos-de-morente', 'tientos'],
    ['tarantos', 'tarantos'], ['taranta-clasica', 'tarantos'],
    ['martinetes', 'martinetes'], ['martinete-carcelera', 'martinetes'], ['tonas', 'martinetes'], ['debla', 'martinetes'],
    ['saetas', 'saetas'], ['saeta-vieja', 'saetas'],
    ['peteneras', 'peteneras'], ['peteneras-de-medina', 'peteneras'],
    ['alegrias', 'alegrias'], ['cantinas-de-cadiz', 'alegrias'], ['mirabras-rosas', 'alegrias'], ['romeras', 'alegrias'], ['caracoles', 'alegrias'],
    ['farrucas', 'farrucas'], ['garrotin', 'farrucas'],
    ['sevillanas', 'sevillanas'], ['bamberas', 'sevillanas'],
    ['rumba-gitana', 'rumbas'], ['colombianas', 'rumbas'], ['milongas', 'rumbas'], ['zambras', 'rumbas'],
    ['asturiana', 'otros'], ['villancicos', 'otros'], ['canciones', 'otros'],
  ])('%s -> %s', (slug, key) => {
    expect(paloFamily(slug).key).toBe(key)
  })

  it('un palo compuesto toma la familia de su primera palabra reconocible', () => {
    expect(paloFamily('caña-y-polo').key).toBe('siguiriyas')
    expect(paloFamily('recitado-y-siguiriya').key).toBe('siguiriyas')
  })

  it('cada familia tiene una forma distinta y todas existen', () => {
    const shapes = FAMILIES.map(f => f.shape)
    expect(new Set(shapes).size).toBe(FAMILIES.length)
    for (const s of shapes) expect(SHAPES[s]).toMatch(/^M/)
  })

  it('cada familia tiene etiqueta legible', () => {
    expect(paloFamily('solea').label).toBe('Soleá')
    expect(paloFamily('siguiriyas').label).toBe('Siguiriyas')
    expect(paloFamily('asturiana').label).toBe('Otros')
  })
})

describe('dominantFamily', () => {
  it('agrupa las variantes por familia antes de elegir', () => {
    const r = dominantFamily([
      { slug: 'siguiriyas', count: 4 },
      { slug: 'solea', count: 3 },
      { slug: 'soleares-de-alcala', count: 2 },
    ])
    expect(r?.family.key).toBe('solea')
    expect(r?.count).toBe(5)
  })
  it('sin palos -> null', () => {
    expect(dominantFamily([])).toBeNull()
  })
  it('"otros" no gana si hay una familia concreta', () => {
    expect(dominantFamily([{ slug: 'asturiana', count: 9 }, { slug: 'solea', count: 2 }])?.family.key).toBe('solea')
  })
  it('si solo hay "otros", se devuelve', () => {
    expect(dominantFamily([{ slug: 'asturiana', count: 2 }])?.family.key).toBe('otros')
  })
  it('desempata por orden estable (alfabético por clave)', () => {
    expect(dominantFamily([{ slug: 'tangos', count: 2 }, { slug: 'bulerias', count: 2 }])?.family.key).toBe('bulerias')
  })
})
