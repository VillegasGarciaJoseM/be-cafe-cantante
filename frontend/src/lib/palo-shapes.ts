/**
 * Cada palo se reconoce por una forma. Hay una forma por *familia* de palos (soleá y sus variantes comparten forma,
 * por ejemplo), para que 362 palos distintos se vean a simple vista como ~18 formas. La jerarquía real palo → subpalo
 * llegará después; esto es solo la capa visual y se resuelve por el slug.
 */

export type ShapeKey =
  | 'herradura' | 'estrella8' | 'rombo' | 'flor' | 'cuadrado' | 'hexagono' | 'sol' | 'gota' | 'escudo'
  | 'triangulo' | 'octogono' | 'cruz' | 'luna' | 'trebol' | 'pentagono' | 'estrella6' | 'pastilla' | 'circulo'

const C = 32
const f = (n: number) => Number(n.toFixed(1))
const pt = (r: number, deg: number): [number, number] => [f(C + r * Math.cos((deg * Math.PI) / 180)), f(C + r * Math.sin((deg * Math.PI) / 180))]

/** Polígono regular de n lados con un vértice arriba. */
function polygon(n: number, r: number): string {
  const pts = Array.from({ length: n }, (_, i) => pt(r, -90 + (360 / n) * i))
  return `M${pts.map(p => p.join(' ')).join('L')}Z`
}
/** Estrella de n puntas (radio exterior R, interior r). */
function star(n: number, R: number, r: number): string {
  const pts = Array.from({ length: n * 2 }, (_, i) => pt(i % 2 ? r : R, -90 + (180 / n) * i))
  return `M${pts.map(p => p.join(' ')).join('L')}Z`
}
/** Contorno festoneado: n lóbulos de radio `bump` sobre un círculo de radio R. */
function scallop(n: number, R: number, bump: number): string {
  const pts = Array.from({ length: n }, (_, i) => pt(R, -90 + (360 / n) * i))
  return `M${pts[0].join(' ')}${pts.map((_, i) => `A${bump} ${bump} 0 0 1 ${pts[(i + 1) % n].join(' ')}`).join('')}Z`
}

export const SHAPES: Record<ShapeKey, string> = {
  herradura: 'M13 59C13 47 5 43 5 30A27 27 0 0 1 59 30C59 43 51 47 51 59Z',
  estrella8: star(8, 30, 20),
  rombo: 'M32 3L61 32L32 61L3 32Z',
  flor: scallop(8, 22, 8.8),
  cuadrado: 'M12 5H52Q59 5 59 12V52Q59 59 52 59H12Q5 59 5 52V12Q5 5 12 5Z',
  hexagono: polygon(6, 29),
  sol: star(14, 30, 25),
  gota: 'M32 3C32 3 55 27 55 41A23 23 0 0 1 9 41C9 27 32 3 32 3Z',
  escudo: 'M8 7H56V33C56 47 44 56 32 61C20 56 8 47 8 33Z',
  triangulo: 'M32 5L60 55H4Z',
  octogono: polygon(8, 30).replace(/^M/, 'M'),
  cruz: 'M22 4H42V22H60V42H42V60H22V42H4V22H22Z',
  luna: 'M45 6A28 28 0 1 0 45 58A21 21 0 1 1 45 6Z',
  trebol: scallop(4, 20, 14.5),
  pentagono: polygon(5, 30),
  estrella6: star(6, 30, 17),
  pastilla: 'M20 14H44A18 18 0 0 1 44 50H20A18 18 0 0 1 20 14Z',
  circulo: 'M32 4A28 28 0 1 1 31.9 4Z',
}

export interface Family {
  key: string
  /** Nombre del palo principal de la familia. */
  label: string
  shape: ShapeKey
  /** Prefijos de palabra del slug; con `$` al final, coincidencia exacta. */
  stems: string[]
}

export const FAMILIES: Family[] = [
  { key: 'solea', label: 'Soleá', shape: 'herradura', stems: ['solea', 'solear', 'apola'] },
  { key: 'bulerias', label: 'Bulerías', shape: 'estrella8', stems: ['buleri', 'fiesta'] },
  { key: 'siguiriyas', label: 'Siguiriyas', shape: 'rombo', stems: ['siguiriy', 'seguiriy', 'seguirill', 'seguidill', 'cabal', 'cana$', 'canas$', 'polo$', 'polos$', 'serrana', 'liviana', 'cambio'] },
  { key: 'fandangos', label: 'Fandangos', shape: 'flor', stems: ['fandang', 'verdial'] },
  { key: 'tientos', label: 'Tientos', shape: 'cuadrado', stems: ['tiento'] },
  { key: 'tangos', label: 'Tangos', shape: 'hexagono', stems: ['tango', 'tanguill'] },
  { key: 'alegrias', label: 'Alegrías', shape: 'sol', stems: ['alegri', 'cantin', 'romera', 'mirabr', 'caracol'] },
  { key: 'malaguenas', label: 'Malagueñas', shape: 'gota', stems: ['malaguen', 'ronden', 'jabera', 'javera'] },
  { key: 'cartageneras', label: 'Cartageneras', shape: 'escudo', stems: ['cartagener', 'miner', 'levantic', 'murcian'] },
  { key: 'tarantos', label: 'Tarantos', shape: 'triangulo', stems: ['taranto', 'taranta'] },
  { key: 'martinetes', label: 'Martinetes', shape: 'octogono', stems: ['martinet', 'tona$', 'tonas$', 'carcel', 'debla', 'trilla'] },
  { key: 'saetas', label: 'Saetas', shape: 'cruz', stems: ['saeta'] },
  { key: 'peteneras', label: 'Peteneras', shape: 'luna', stems: ['petener'] },
  { key: 'granainas', label: 'Granaínas', shape: 'trebol', stems: ['granain', 'media$'] },
  { key: 'farrucas', label: 'Farrucas', shape: 'pentagono', stems: ['farruca', 'garrotin'] },
  { key: 'sevillanas', label: 'Sevillanas', shape: 'estrella6', stems: ['sevillan', 'bamber'] },
  { key: 'rumbas', label: 'Rumbas', shape: 'pastilla', stems: ['rumba', 'guajira', 'colombian', 'milonga', 'zambra', 'vidalita', 'cubana'] },
]

export const OTROS: Family = { key: 'otros', label: 'Otros', shape: 'circulo', stems: [] }

const matches = (token: string, stem: string) => (stem.endsWith('$') ? token === stem.slice(0, -1) : token.startsWith(stem))

/** Familia (y por tanto forma) de un palo, a partir de su slug. Gana la primera palabra reconocible. */
export function paloFamily(slug: string): Family {
  for (const token of slug.split('-')) {
    const fam = FAMILIES.find(fm => fm.stems.some(s => matches(token, s)))
    if (fam) return fam
  }
  return OTROS
}

/** Familia en la que más canta un artista (suma las variantes). «Otros» solo gana si no hay nada más. */
export function dominantFamily(palos: { slug: string; count: number }[]): { family: Family; count: number } | null {
  const totals = new Map<string, { family: Family; count: number }>()
  for (const p of palos) {
    const family = paloFamily(p.slug)
    const cur = totals.get(family.key) ?? { family, count: 0 }
    cur.count += p.count
    totals.set(family.key, cur)
  }
  const all = [...totals.values()]
  const pick = (list: typeof all) => list.sort((a, b) => b.count - a.count || a.family.key.localeCompare(b.family.key))[0] ?? null
  return pick(all.filter(t => t.family.key !== 'otros')) ?? pick(all)
}
