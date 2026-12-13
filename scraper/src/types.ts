/** Contrato del dataset. Es la fuente de verdad del modelo de datos (ver docs/DATA_MODEL.md). */
export const SCHEMA_VERSION = 1;

export interface ArtistRecord { slug: string; name: string }
export interface PaloRecord { slug: string; name: string }
export interface AlbumRecord {
  slug: string;
  title: string;
  year: number | null;
  /** Artistas del álbum; vacío en recopilatorios (el artista va por canción). */
  artistSlugs: string[];
  /** Cabecera original de la web; también identifica el álbum. */
  sourceHeader: string;
  /** Cabecera de la colección "obra completa" a la que pertenece, si aplica. */
  collection: string | null;
}
export interface SongRecord {
  /** `${albumSlug}_${number}-${titleSlug}` (el "_" no aparece en un slug, así que es separable y apto para URLs) */
  id: string;
  number: number;
  title: string;
  albumSlug: string;
  artistSlugs: string[];
  paloSlug: string | null;
  /** Texto original del palo, antes de normalizar. */
  paloRaw: string | null;
  notes: string[];
}
export interface LyricRecord {
  songId: string;
  stanzas: string[][];
  /** Estrofas separadas por línea en blanco. */
  text: string;
  stanzaCount: number;
  lineCount: number;
  wordCount: number;
}
export interface DatasetMeta {
  source: string;
  scrapedAt: string;
  schemaVersion: number;
  counts: { artists: number; albums: number; palos: number; songs: number; lyrics: number };
  warnings: string[];
}
export interface Dataset {
  meta: DatasetMeta;
  artists: ArtistRecord[];
  albums: AlbumRecord[];
  palos: PaloRecord[];
  songs: SongRecord[];
  lyrics: LyricRecord[];
}
