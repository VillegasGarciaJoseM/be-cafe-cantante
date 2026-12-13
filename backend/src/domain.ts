import { z } from 'zod';

/**
 * Contrato del dataset generado por el scraper (scraper/src/types.ts) y modelo de documentos Mongo.
 * Ver docs/DATA_MODEL.md.
 */
export const SUPPORTED_SCHEMA_VERSION = 1;

const slug = z.string().min(1);
export const ArtistSchema = z.object({ slug, name: z.string().min(1) });
export const PaloSchema = z.object({ slug, name: z.string().min(1) });
export const AlbumSchema = z.object({
  slug,
  title: z.string().min(1),
  year: z.number().int().nullable(),
  artistSlugs: z.array(slug),
  sourceHeader: z.string(),
  collection: z.string().nullable(),
});
export const SongSchema = z.object({
  id: z.string().min(1),
  number: z.number().int(),
  title: z.string().min(1),
  albumSlug: slug,
  artistSlugs: z.array(slug),
  paloSlug: slug.nullable(),
  paloRaw: z.string().nullable(),
  notes: z.array(z.string()),
});
export const LyricSchema = z.object({
  songId: z.string().min(1),
  stanzas: z.array(z.array(z.string())),
  text: z.string(),
  stanzaCount: z.number().int(),
  lineCount: z.number().int(),
  wordCount: z.number().int(),
});
export const DatasetSchema = z.object({
  meta: z.object({
    source: z.string(),
    scrapedAt: z.string(),
    schemaVersion: z.literal(SUPPORTED_SCHEMA_VERSION),
    counts: z.object({ artists: z.number(), albums: z.number(), palos: z.number(), songs: z.number(), lyrics: z.number() }),
    warnings: z.array(z.string()),
  }),
  artists: z.array(ArtistSchema),
  albums: z.array(AlbumSchema),
  palos: z.array(PaloSchema),
  songs: z.array(SongSchema),
  lyrics: z.array(LyricSchema),
});
export type Dataset = z.infer<typeof DatasetSchema>;

/** Valida forma y referencias cruzadas. Lanza con un mensaje que nombra el id problemático. */
export function parseDataset(input: unknown): Dataset {
  const ds = DatasetSchema.parse(input);
  const artists = new Set(ds.artists.map(a => a.slug));
  const albums = new Set(ds.albums.map(a => a.slug));
  const palos = new Set(ds.palos.map(p => p.slug));
  const songs = new Set(ds.songs.map(s => s.id));
  const problems: string[] = [];
  for (const a of ds.albums) for (const s of a.artistSlugs) if (!artists.has(s)) problems.push(`álbum ${a.slug}: artista inexistente ${s}`);
  for (const s of ds.songs) {
    if (!albums.has(s.albumSlug)) problems.push(`canción ${s.id}: álbum inexistente ${s.albumSlug}`);
    for (const a of s.artistSlugs) if (!artists.has(a)) problems.push(`canción ${s.id}: artista inexistente ${a}`);
    if (s.paloSlug && !palos.has(s.paloSlug)) problems.push(`canción ${s.id}: palo inexistente ${s.paloSlug}`);
  }
  for (const l of ds.lyrics) if (!songs.has(l.songId)) problems.push(`letra: canción inexistente ${l.songId}`);
  if (problems.length) throw new Error(`Dataset inconsistente (${problems.length}): ${problems.slice(0, 5).join('; ')}`);
  return ds;
}

// ---- Documentos MongoDB ----------------------------------------------------------------------------
export interface ArtistDoc { _id: string; slug: string; name: string }
export interface PaloDoc { _id: string; slug: string; name: string }
export interface AlbumDoc {
  _id: string; slug: string; title: string; year: number | null;
  artistSlugs: string[]; sourceHeader: string; collection: string | null;
}
export interface SongDoc {
  _id: string; number: number; title: string; albumSlug: string; artistSlugs: string[];
  paloSlug: string | null; paloRaw: string | null; notes: string[];
}
/** Autocontenido y desnormalizado: una letra se puede analizar sin joins. */
export interface LyricDoc {
  _id: string; songId: string; title: string; number: number;
  albumSlug: string; artistSlugs: string[]; paloSlug: string | null;
  stanzas: string[][]; text: string; stanzaCount: number; lineCount: number; wordCount: number;
}
export interface MetaDoc {
  _id: 'dataset'; source: string; scrapedAt: string; schemaVersion: number; importedAt: Date;
  counts: Dataset['meta']['counts'];
}
