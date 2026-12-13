import { slugify } from './slug.js';
import { clean } from './text.js';

/**
 * Resolución de entidades de artista: la web escribe el mismo nombre de muchas formas ("Camarón", "el Camarón",
 * "El Camarón de La Isla"), mezcla dúos y colaboraciones en una sola cadena y a veces mete títulos de disco o palos
 * donde va el artista. Aquí se normaliza todo a nombres canónicos. Las tablas son específicas de esta fuente
 * (canteytoque.es) y se amplían revisando `meta`/el dataset; ante la duda NO se fusionan dos personas.
 */

/** [nombre canónico, ...variantes]. Las variantes se comparan por slug. */
const GROUPS: string[][] = [
  ['Camarón de La Isla', 'Camarón', 'el Camarón', 'El Camarón de La Isla'],
  ['Agujetas el Viejo', 'Agujeta', 'Agujetas el viejo', 'Agujetas Viejo'],
  ['Antonio Núñez el Chocolate', 'Antonio Núñez "Chocolate"', 'Núñez "Chocolate"', 'El Chocolate', 'Chocolate'],
  ['Bernarda de Utrera', 'Bernarda'],
  ['Fernanda de Utrera', 'Fernanda'],
  ['Bernardo el de los Lobitos', 'Bernardo de los Lobitos'],
  ['Tío Gregorio el Borrico', 'Borrico', 'el Borrico'],
  ['Tía Anica la Periñaca', 'tía Anica la Periñaca', 'La Periñaca', 'La Periñaca de Jerez'],
  ['Juanito Villar', 'Juan Villar'],
  ['Miguel el Funi', 'Miguel Funi', 'el Funi', 'El Funi'],
  ['El Juanata', 'el Juanata'],
  ['El Garbanzo de Jerez', 'Garbanzo de Jerez', 'el Garbanzo de Jerez'],
  ['Juan Peña el Lebrijano', 'El Lebrijano'],
  ['Niño de Almadén', 'El Niño de Almadén'],
  ['Joselero', 'Joselero de Morón', 'Luis Torres Joselero'],
  ['Juan Talega', 'Juan Talegas'],
  ['El Torta', 'Juan Moneo "el Torta"'],
  ['Manuel Soto Sordera', 'Manuel Sordera', 'Manuel Soto "el Sordera"'],
  ['Vicente Soto Sordera', 'Vicente Soto', 'Vicente Soto "Sordera"'],
  ['Mariquilla Heredia', 'Mariquita Heredia'],
  ['Pepe de la Matrona', 'Pepe el de la Matrona'],
  ['Pericón de Cádiz', 'Pericón'],
  ['La Perla de Cádiz', 'Perla de Cádiz', 'la Perla de Cádiz'],
  ['Perrate de Utrera', 'Perrate'],
  ['La Paquera de Jerez', 'Paquera de Jerez'],
  ['Niño de Medina', 'Niño Medina'],
  ['Niño del Solano', 'Niño de Solano'],
  ['Romerito de Jerez', 'Romerito'],
  ['Sernita de Jerez', 'Sernita'],
  ['Terremoto de Jerez', 'Terremoto', 'Fernando Terremoto'],
  ['Rafael Romero', 'Rafael Romero y el duende gitano'],
  ['Roque Montoya "Jarrito"', 'Jarrito'],
  ['Juan Romero Pantoja "el Guapo"', 'Juan Romero Pantoja', 'Juan Romero Pantojo "el Guapo"'],
  ['José de los Reyes "el Negro"', 'José el Negro'],
  ['María la Perrata', 'La Perrata'],
  ['Cañeta de Málaga', 'La Cañeta'],
  ['Pansequito', 'El cante de Pansequito del Puerto'],
];

/** Colaboraciones/dúos: la cadena original -> sus miembros (a su vez resueltos con GROUPS). */
const SPLITS: Record<string, string[]> = {
  'Fernanda y Bernarda': ['Fernanda de Utrera', 'Bernarda de Utrera'],
  'Fernanda y Bernarda de Utrera': ['Fernanda de Utrera', 'Bernarda de Utrera'],
  'Borrico y Periñaca': ['Tío Gregorio el Borrico', 'Tía Anica la Periñaca'],
  'Camarón de La Isla con el Turronero': ['Camarón de La Isla', 'Turronero'],
  'Chaquetón y Juanito Villar': ['Chaquetón', 'Juanito Villar'],
  'David Moreno y Ramón de Cádiz': ['David Moreno', 'Ramón de Cádiz'],
  'David Moreno, Ramón de Cádiz': ['David Moreno', 'Ramón de Cádiz'],
  'Diego y Domingo de los Santos': ['Diego de los Santos', 'Domingo de los Santos'],
  'El Funi y el Juanata con Pedro Peña': ['Miguel el Funi', 'El Juanata', 'Pedro Peña'],
  'Gaspar y Pepa de Utrera': ['Gaspar de Utrera', 'Pepa de Utrera'],
  'Manolo Vargas y Pastora Imperio': ['Manolo Vargas', 'Pastora Imperio'],
  'Manuel Morao y Gitanos de Jerez': ['Manuel Morao', 'Gitanos de Jerez'],
  'Mari Cela y Mariquilla Heredia': ['Maricela', 'Mariquilla Heredia'],
  'Manuel Agujetas y tío Borrico': ['Manuel Agujetas', 'Tío Gregorio el Borrico'],
  'Mariquilla Heredia y Maricela': ['Mariquilla Heredia', 'Maricela'],
  'Orillo de Chiclana y Diego Vargas': ['Orillo de Chiclana', 'Diego Vargas'],
  'Paco Muriana, Niño del Brillante': ['Paco Muriana', 'Niño del Brillante'],
  'Pepe el Culata y Mariquilla Fernández': ['Pepe el Culata', 'Mariquilla Fernández'],
  'Pepe el Culata y Mariquilla Heredia': ['Pepe el Culata', 'Mariquilla Heredia'],
  'Rafael Romero, Juan Varea, Perico el del Lunar': ['Rafael Romero', 'Juan Varea', 'Perico el del Lunar'],
  'Rosalía de Triana, Pepe Torre, Antonio Mairena': ['Rosalía de Triana', 'Pepe Torre', 'Antonio Mairena'],
};

/** Cadenas que aparecen donde va el artista pero no lo son (palos, títulos de disco, lugares, lemas). */
const NOT_ARTISTS = [
  'aquella Venta de Vargas', 'cantan varios', 'Cante flamenco gitano', 'Cantes flamencos importados',
  'Cantes primitivos sin guitarra', 'Con sus corales blancos', 'Cádiz y los puertos', 'De Despeñaperros para arriba',
  'De Granada a La Unión', 'De Ronda a Málaga', 'De Sanlúcar a La Línea', 'El barrio de Santiago', 'El fandango',
  'El vino y el flamenco', 'Esa mujer ya es casá', 'Evolución del cante', 'Fandangos de Huelva', 'Fandangos naturales',
  'Fiesta gitana por tangos', 'Fin de fiesta', 'La cantaora', 'La casa de los Mairena', 'La llave de oro del cante',
  'La Serranía', 'Las Tonás', 'Lorca y el flamenco', 'Los gitanos de Jerez', 'Málaga y Levante', 'Malagueñas',
  'Paso por tu puerta', 'Romances, tientos y tangos', 'Seguiriyas', 'Soleares', 'Soleá', 'Tangos', 'Tangos 2 Remedios',
  'Tangos Remedios', 'Te lo recompensaré', 'Triana', 'Viejos cantaores', 'XV Potaje gitano de Utrera en directo',
];

const key = (name: string) => slugify(name);
const CANONICAL = new Map<string, string>();
for (const [canon, ...variants] of GROUPS) for (const v of [canon, ...variants]) CANONICAL.set(key(v), canon);
const SPLIT_BY_KEY = new Map(Object.entries(SPLITS).map(([k, v]) => [key(k), v]));
const NOISE = new Set(NOT_ARTISTS.map(key));

/** Quita puntuación y espacios sobrantes de los extremos. */
export function cleanArtistName(raw: string): string {
  return clean(raw).replace(/^[.,;:\s]+|[.,;:\s]+$/g, '');
}

/** Nombre del artista tal y como figura en la web -> nombres canónicos (0 si no es un artista, varios si es un dúo). */
export function resolveArtists(raw: string): string[] {
  const name = cleanArtistName(raw);
  const k = key(name);
  if (!k) return [];
  const split = SPLIT_BY_KEY.get(k);
  if (split) return split.map(m => CANONICAL.get(key(m)) ?? m);
  if (NOISE.has(k)) return [];
  return [CANONICAL.get(k) ?? name];
}
