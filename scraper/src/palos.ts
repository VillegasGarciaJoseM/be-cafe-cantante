import { slugify } from './slug.js';
import { clean } from './text.js';

export interface Palo {
  slug: string;
  name: string;
}

/** [nombre canónico, ...alias]. Los alias se comparan por slug (sin tildes ni mayúsculas). */
const TABLE: string[][] = [
  ['Bulerías', 'bulería', 'bulerías', 'buleria', 'bulerias'],
  ['Soleá', 'soleá', 'soleares', 'solea', 'soleá', 'soleà'],
  ['Siguiriyas', 'siguiriya', 'siguiriyas', 'seguiriya', 'seguiriyas', 'seguirilla', 'seguidilla gitana'],
  ['Tangos', 'tango', 'tangos'],
  ['Alegrías', 'alegría', 'alegrías', 'alegria', 'alegrias'],
  ['Fandangos', 'fandango', 'fandangos'],
  ['Malagueñas', 'malagueña', 'malagueñas'],
  ['Tientos', 'tiento', 'tientos'],
  ['Tarantos', 'taranto', 'tarantos'],
  ['Tarantas', 'taranta', 'tarantas'],
  ['Cartageneras', 'cartagenera', 'cartageneras'],
  ['Mineras', 'minera', 'mineras'],
  ['Granaínas', 'granaína', 'granaínas'],
  ['Farrucas', 'farruca', 'farrucas'],
  ['Martinetes', 'martinete', 'martinetes'],
  ['Tonás', 'toná', 'tonás', 'tonas'],
  ['Saetas', 'saeta', 'saetas'],
  ['Cañas', 'caña', 'cañas'],
  ['Polos', 'polo', 'polos'],
  ['Caracoles', 'caracol', 'caracoles'],
  ['Mirabrás', 'mirabrás', 'mirabrás'],
  ['Cantiñas', 'cantiña', 'cantiñas'],
  ['Romeras', 'romera', 'romeras'],
  ['Campanilleros', 'campanillero', 'campanilleros'],
  ['Villancicos', 'villancico', 'villancicos'],
  ['Zambras', 'zambra', 'zambras'],
  ['Rumbas', 'rumba', 'rumbas'],
  ['Guajiras', 'guajira', 'guajiras'],
  ['Peteneras', 'petenera', 'peteneras'],
  ['Nanas', 'nana', 'nanas'],
  ['Verdiales', 'verdial', 'verdiales'],
  ['Livianas', 'liviana', 'livianas'],
  ['Serranas', 'serrana', 'serranas'],
  ['Levanticas', 'levantica', 'levanticas'],
  ['Cabales', 'cabal', 'cabales'],
  ['Milongas', 'milonga', 'milongas'],
  ['Colombianas', 'colombiana', 'colombianas'],
  ['Garrotín', 'garrotín', 'garrotin'],
  ['Jaleos', 'jaleo', 'jaleos'],
  ['Canciones', 'canción', 'canciones'],
  ['Romances', 'romance', 'romances'],
  ['Bulerías por soleá', 'bulería por soleá', 'bulerías por soleá', 'bulería por solea'],
  ['Soleá por bulerías', 'soleá por bulería', 'soleá por bulerías', 'solea por bulerias'],
  ['Sevillanas', 'sevillana', 'sevillanas'],
  ['Fandanguillos', 'fandanguillo', 'fandanguillos'],
  ['Tanguillos', 'tanguillo', 'tanguillos'],
  ['Rondeñas', 'rondeña', 'rondeñas'],
  ['Debla', 'debla', 'deblas'],
  ['Alboreás', 'alboreá', 'alboreás', 'alborea'],
  ['Marianas', 'mariana', 'marianas'],
  ['Bamberas', 'bambera', 'bamberas'],
  ['Pregones', 'pregón', 'pregones'],
  ['Corridos', 'corrido', 'corridos', 'corrido gitano'],
];

const ALIASES = new Map<string, Palo>();
for (const [name, ...aliases] of TABLE) {
  const palo = { slug: slugify(name), name };
  ALIASES.set(palo.slug, palo);
  for (const a of aliases) ALIASES.set(slugify(a), palo);
}

/** Palo crudo del HTML -> palo canónico. Los desconocidos se conservan tal cual (capitalizados). */
export function canonicalPalo(raw: string | null): Palo | null {
  if (!raw) return null;
  const text = clean(raw);
  if (!text) return null;
  const slug = slugify(text);
  if (!slug) return null;
  return ALIASES.get(slug) ?? { slug, name: text.charAt(0).toUpperCase() + text.slice(1) };
}

/** Raíces (por prefijo de palabra, sin tildes) que delatan que un texto describe un palo/cante y no a una persona. */
const PALO_STEMS = [
  'buleri', 'solea', 'solear', 'siguiriy', 'seguiriy', 'seguidill', 'fandang', 'tango', 'alegri', 'malaguen',
  'tiento', 'taranto', 'taranta', 'cartagener', 'petener', 'tona', 'saeta', 'martinet', 'granain', 'cana ',
  'polo', 'mirabr', 'cantin', 'romera', 'zambra', 'serrana', 'verdial', 'garrotin', 'rumba', 'guajira', 'nana',
  'liviana', 'levantic', 'cabal', 'milonga', 'colombian', 'jaleo', 'cancion', 'romance', 'debla', 'fiesta',
  'aire', 'cambio', 'cante', 'villancic', 'sevillana', 'bamber', 'rondena', 'jabera', 'javera', 'campanill',
  'tanguill', 'mariana', 'alborea', 'carcelera', 'trilla', 'recitado', 'pregon', 'bolero', 'asturiana',
  'corrido', 'cubana', 'vidalita', 'farruca', 'caracol', 'minera', 'zorongo', 'habanera', 'giliana', 'macho',
  'chuflas', 'canastera', 'calderas',
];
const STEM_RE = new RegExp(`(?:^|-)(?:${PALO_STEMS.map(s => slugify(s)).filter(Boolean).join('|')})`);

/** ¿El texto entre paréntesis parece un palo (y no un artista)? */
export function looksLikePalo(raw: string): boolean {
  return STEM_RE.test(slugify(raw));
}

/** ¿Es exactamente un palo de la tabla canónica (no una variante o un desconocido)? */
export function isKnownPalo(raw: string): boolean {
  return ALIASES.has(slugify(raw));
}

const PERSON_RE = /^\p{Lu}[\p{L}'.]*(?:\s+(?:de|del|la|las|los|el|y|señá|\p{Lu}[\p{L}'.]*|["“«][^"”»]+["”»]))+$/u;

/** ¿El texto entre paréntesis parece el nombre de una persona (2+ palabras con mayúscula, sin vocabulario de palos)? */
export function looksLikePerson(raw: string): boolean {
  const cleaned = clean(raw);
  const text = cleaned.charAt(0).toUpperCase() + cleaned.slice(1); // "el Pájaro", "tío Mollino"...
  return PERSON_RE.test(text) && !looksLikePalo(text) && !isKnownPalo(text);
}

/** Marcadores genéricos que la web pone donde iría el palo ("varios", "varios estilos"). */
export function isNotAPalo(raw: string): boolean {
  return /^varios\b/i.test(clean(raw));
}
