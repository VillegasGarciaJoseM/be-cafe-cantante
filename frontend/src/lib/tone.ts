import { paloFamily } from './palo-shapes'

export interface Tone { cls: string; fill: string; text: string }

const T = {
  clavel: { cls: 'bg-clavel text-cal', fill: '#D5213A', text: '#FBF4E6' },
  albero: { cls: 'bg-albero text-tinta', fill: '#EDB84A', text: '#17120F' },
  azulejo: { cls: 'bg-azulejo text-cal', fill: '#1E48B8', text: '#FBF4E6' },
  nazareno: { cls: 'bg-nazareno text-cal', fill: '#3A1D4D', text: '#FBF4E6' },
  oliva: { cls: 'bg-oliva text-cal', fill: '#2F7D4F', text: '#FBF4E6' },
  tinta: { cls: 'bg-tinta text-cal', fill: '#17120F', text: '#FBF4E6' },
  neutro: { cls: 'bg-cal-dark text-tinta', fill: '#F1E6CF', text: '#17120F' },
} satisfies Record<string, Tone>

/** Color por familia de palo (fijo, para que cada palo conserve su color en toda la web). */
const BY_FAMILY: Record<string, Tone> = {
  solea: T.nazareno, bulerias: T.clavel, siguiriyas: T.tinta, fandangos: T.albero, tientos: T.oliva, tangos: T.azulejo,
  alegrias: T.albero, malaguenas: T.azulejo, cartageneras: T.oliva, tarantos: T.clavel, martinetes: T.tinta,
  saetas: T.nazareno, peteneras: T.azulejo, granainas: T.oliva, farrucas: T.clavel, sevillanas: T.albero, rumbas: T.nazareno,
  otros: T.neutro,
}

export const toneOf = (familyKey: string): Tone => BY_FAMILY[familyKey] ?? T.neutro
export const toneFor = (paloSlug: string): string => toneOf(paloFamily(paloSlug).key).cls
