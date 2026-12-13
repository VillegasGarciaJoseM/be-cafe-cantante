import type { Collection, Db } from 'mongodb';
import type { Dataset } from '../domain.js';
import { datasetToDocuments } from './documents.js';

export interface SeedResult { artists: number; albums: number; palos: number; songs: number; lyrics: number }

const CHUNK = 500;

/** Upsert por _id en bloques + borrado de lo que ya no está en el dataset (el fichero es la fuente de verdad). */
async function sync<T extends { _id: string }>(col: Collection<any>, docs: T[]): Promise<void> {
  for (let i = 0; i < docs.length; i += CHUNK) {
    await col.bulkWrite(
      docs.slice(i, i + CHUNK).map(d => ({ replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true } })),
      { ordered: false },
    );
  }
  await col.deleteMany({ _id: { $nin: docs.map(d => d._id) } });
}

export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection('lyrics').createIndexes([
    { key: { title: 'text', text: 'text' }, name: 'lyrics_text', weights: { title: 5, text: 1 }, default_language: 'spanish' },
    { key: { paloSlug: 1 } },
    { key: { artistSlugs: 1 } },
    { key: { albumSlug: 1, number: 1 } , name: 'albumSlug_1' },
  ]);
  await db.collection('songs').createIndexes([{ key: { albumSlug: 1 } }, { key: { artistSlugs: 1 } }, { key: { paloSlug: 1 } }]);
  await db.collection('albums').createIndexes([{ key: { artistSlugs: 1 } }]);
}

export async function seedDatabase(db: Db, dataset: Dataset): Promise<SeedResult> {
  const docs = datasetToDocuments(dataset);
  await sync(db.collection('artists'), docs.artists);
  await sync(db.collection('palos'), docs.palos);
  await sync(db.collection('albums'), docs.albums);
  await sync(db.collection('songs'), docs.songs);
  await sync(db.collection('lyrics'), docs.lyrics);
  await db.collection('meta').replaceOne({ _id: docs.meta._id as any }, docs.meta, { upsert: true });
  await ensureIndexes(db);
  return {
    artists: docs.artists.length, albums: docs.albums.length, palos: docs.palos.length,
    songs: docs.songs.length, lyrics: docs.lyrics.length,
  };
}
