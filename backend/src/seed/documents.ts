import type { AlbumDoc, ArtistDoc, Dataset, LyricDoc, MetaDoc, PaloDoc, SongDoc } from '../domain.js';

export interface Documents {
  artists: ArtistDoc[];
  albums: AlbumDoc[];
  palos: PaloDoc[];
  songs: SongDoc[];
  lyrics: LyricDoc[];
  meta: MetaDoc;
}

/** Dataset normalizado -> documentos Mongo (con _id = slug/id para que el seed sea idempotente). Función pura. */
export function datasetToDocuments(ds: Dataset, importedAt: Date = new Date()): Documents {
  const songById = new Map(ds.songs.map(s => [s.id, s]));
  return {
    artists: ds.artists.map(a => ({ _id: a.slug, ...a })),
    palos: ds.palos.map(p => ({ _id: p.slug, ...p })),
    albums: ds.albums.map(a => ({ _id: a.slug, ...a })),
    songs: ds.songs.map(s => ({
      _id: s.id, number: s.number, title: s.title, albumSlug: s.albumSlug, artistSlugs: s.artistSlugs,
      paloSlug: s.paloSlug, paloRaw: s.paloRaw, notes: s.notes,
    })),
    lyrics: ds.lyrics.map(l => {
      const s = songById.get(l.songId)!; // garantizado por parseDataset
      return {
        _id: l.songId, songId: l.songId, title: s.title, number: s.number,
        albumSlug: s.albumSlug, artistSlugs: s.artistSlugs, paloSlug: s.paloSlug,
        stanzas: l.stanzas, text: l.text, stanzaCount: l.stanzaCount, lineCount: l.lineCount, wordCount: l.wordCount,
      };
    }),
    meta: {
      _id: 'dataset', source: ds.meta.source, scrapedAt: ds.meta.scrapedAt,
      schemaVersion: ds.meta.schemaVersion, importedAt, counts: ds.meta.counts,
    },
  };
}
