import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { seedDatabase } from '../../src/seed/seed.js';
import { withTestDb, miniDataset } from './helpers.js';

let ctx: Awaited<ReturnType<typeof withTestDb>>;
beforeAll(async () => { ctx = await withTestDb('seed'); });
afterAll(async () => { await ctx.close(); });

describe('seedDatabase', () => {
  it('carga todas las colecciones e índices', async () => {
    const result = await seedDatabase(ctx.db, miniDataset());
    expect(result).toEqual({ artists: 2, albums: 2, palos: 2, songs: 3, lyrics: 3 });
    expect(await ctx.db.collection('lyrics').countDocuments()).toBe(3);

    const indexes = (await ctx.db.collection('lyrics').indexes()).map(i => i.name);
    expect(indexes.some(n => n?.includes('text'))).toBe(true);
    expect(indexes).toEqual(expect.arrayContaining(['paloSlug_1', 'artistSlugs_1', 'albumSlug_1']));
  });

  it('es idempotente: re-ejecutar no duplica', async () => {
    await seedDatabase(ctx.db, miniDataset());
    await seedDatabase(ctx.db, miniDataset());
    for (const c of ['artists', 'albums', 'palos', 'songs', 'lyrics']) {
      expect(await ctx.db.collection(c).countDocuments()).toBe(c === 'artists' || c === 'albums' || c === 'palos' ? 2 : 3);
    }
  });

  it('elimina documentos que ya no están en el dataset', async () => {
    const ds = miniDataset();
    await seedDatabase(ctx.db, ds);
    const smaller = structuredClone(ds);
    smaller.songs = smaller.songs.slice(0, 2);
    smaller.lyrics = smaller.lyrics.slice(0, 2);
    await seedDatabase(ctx.db, smaller);
    expect(await ctx.db.collection('songs').countDocuments()).toBe(2);
    expect(await ctx.db.collection('lyrics').countDocuments()).toBe(2);
  });

  it('guarda la procedencia en la colección meta', async () => {
    await seedDatabase(ctx.db, miniDataset());
    const meta = await ctx.db.collection('meta').findOne({ _id: 'dataset' as any });
    expect(meta?.source).toBe('https://example.test/letras.htm');
    expect(meta?.importedAt).toBeInstanceOf(Date);
  });
});
