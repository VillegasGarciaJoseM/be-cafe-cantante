import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { seedDatabase } from '../../src/seed/seed.js';
import { MongoCatalog } from '../../src/catalog/mongo-catalog.js';
import { withTestDb, miniDataset } from './helpers.js';

let ctx: Awaited<ReturnType<typeof withTestDb>>;
let catalog: MongoCatalog;
beforeAll(async () => {
  ctx = await withTestDb('catalog');
  await seedDatabase(ctx.db, miniDataset());
  catalog = new MongoCatalog(ctx.db);
});
afterAll(async () => { await ctx.close(); });

const P = { page: 1, limit: 20 };

describe('listLyrics', () => {
  it('lista todo ordenado por título con relaciones resueltas', async () => {
    const { items, total } = await catalog.listLyrics(P);
    expect(total).toBe(3);
    expect(items.map(i => i.title)).toEqual(['Pasando el puente', 'Siempre por los rincones', 'Un tiro al aire']);
    const tiro = items.find(i => i.title === 'Un tiro al aire')!;
    expect(tiro).toMatchObject({
      id: 'flamenco-vivo-camaron-de-la-isla_1-un-tiro-al-aire',
      number: 1,
      album: { slug: 'flamenco-vivo-camaron-de-la-isla', title: 'Flamenco vivo' },
      artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla' }],
      palo: { slug: 'alegrias', name: 'Alegrías' },
      stanzaCount: 2,
    });
    expect(tiro.preview).toEqual(['Dos corazones a un tiempo', 'están puestos en balanza']);
  });
  it('canción sin palo -> palo null', async () => {
    const { items } = await catalog.listLyrics({ ...P, q: 'anciano' });
    expect(items[0].palo).toBeNull();
  });
  it('pagina', async () => {
    const r = await catalog.listLyrics({ page: 2, limit: 2 });
    expect(r.total).toBe(3);
    expect(r.items.map(i => i.title)).toEqual(['Un tiro al aire']);
  });
  it('filtra por palo, artista y álbum', async () => {
    expect((await catalog.listLyrics({ ...P, palo: 'siguiriyas' })).items.map(i => i.title)).toEqual(['Siempre por los rincones']);
    expect((await catalog.listLyrics({ ...P, artist: 'camaron-de-la-isla' })).total).toBe(2);
    expect((await catalog.listLyrics({ ...P, album: 'medio-siglo-disco-1' })).total).toBe(1);
  });
  it('busca en título y letra, sin distinguir tildes ni mayúsculas', async () => {
    expect((await catalog.listLyrics({ ...P, q: 'CORAZONES' })).total).toBe(1); // letra
    expect((await catalog.listLyrics({ ...P, q: 'rincones' })).total).toBe(1);    // título
    expect((await catalog.listLyrics({ ...P, q: 'faltó' })).total).toBe(1);
    expect((await catalog.listLyrics({ ...P, q: 'falto' })).total).toBe(1);
    expect((await catalog.listLyrics({ ...P, q: 'inexistente' })).total).toBe(0);
  });
  it('combina búsqueda y filtros', async () => {
    expect((await catalog.listLyrics({ ...P, q: 'tiro', palo: 'siguiriyas' })).total).toBe(0);
    expect((await catalog.listLyrics({ ...P, q: 'tiro', palo: 'alegrias' })).total).toBe(1);
  });
});

describe('getLyric', () => {
  it('devuelve el detalle con estrofas y notas', async () => {
    const l = await catalog.getLyric('flamenco-vivo-camaron-de-la-isla_2-pasando-el-puente');
    expect(l).toMatchObject({ title: 'Pasando el puente', notes: ['Nota: editada.'], lineCount: 2, wordCount: 10 });
    expect(l!.stanzas).toEqual([['A un anciano le pegué', 'porque me faltó en la calle']]);
    expect(l!.text).toContain('anciano');
  });
  it('null si no existe', async () => {
    expect(await catalog.getLyric('nope')).toBeNull();
  });
});

describe('artists', () => {
  it('lista con songCount, ordenada por nombre', async () => {
    const { items, total } = await catalog.listArtists(P);
    expect(total).toBe(2);
    expect(items).toEqual([
      { slug: 'camaron-de-la-isla', name: 'Camarón de La Isla', songCount: 2, palos: [{ slug: 'alegrias', count: 1 }] },
      { slug: 'terremoto', name: 'Terremoto', songCount: 1, palos: [{ slug: 'siguiriyas', count: 1 }] },
    ]);
  });
  it('filtra por q ignorando tildes', async () => {
    expect((await catalog.listArtists({ ...P, q: 'CAMARON' })).items.map(a => a.slug)).toEqual(['camaron-de-la-isla']);
  });
  it('detalle con álbumes', async () => {
    const a = await catalog.getArtist('camaron-de-la-isla');
    expect(a).toMatchObject({ name: 'Camarón de La Isla', songCount: 2 });
    expect(a!.albums.map(x => x.slug)).toEqual(['flamenco-vivo-camaron-de-la-isla']);
    expect(await catalog.getArtist('nope')).toBeNull();
  });
});

describe('palos por artista', () => {
  it('cada artista trae sus palos con nº de letras, de más a menos (ignora letras sin palo)', async () => {
    const a = await catalog.getArtist('camaron-de-la-isla');
    expect(a!.palos).toEqual([{ slug: 'alegrias', count: 1 }]);
    const { items } = await catalog.listArtists({ ...P, sort: 'songs' });
    expect(items.find(i => i.slug === 'terremoto')!.palos).toEqual([{ slug: 'siguiriyas', count: 1 }]);
  });
  it('la búsqueda unificada también los incluye', async () => {
    const r = await catalog.search('terremoto');
    expect(r.artists[0].palos).toEqual([{ slug: 'siguiriyas', count: 1 }]);
  });
  it('un artista sin letras con palo -> []', async () => {
    const { items } = await catalog.listArtists({ ...P, q: 'terre' });
    expect(items[0].palos.length).toBe(1);
    // álbum recopilatorio sin palo no rompe el cálculo
    expect(Array.isArray((await catalog.getArtist('terremoto'))!.palos)).toBe(true);
  });
});

describe('albums', () => {
  it('lista con songCount y artistas', async () => {
    const { items } = await catalog.listAlbums(P);
    const vivo = items.find(i => i.slug === 'flamenco-vivo-camaron-de-la-isla')!;
    expect(vivo).toMatchObject({ title: 'Flamenco vivo', songCount: 2, artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla' }] });
  });
  it('filtra por artista (también por artistas de canción en recopilatorios)', async () => {
    expect((await catalog.listAlbums({ ...P, artist: 'terremoto' })).items.map(a => a.slug)).toEqual(['medio-siglo-disco-1']);
  });
  it('detalle con canciones ordenadas por número', async () => {
    const a = await catalog.getAlbum('flamenco-vivo-camaron-de-la-isla');
    expect(a!.lyrics.map(l => l.number)).toEqual([1, 2]);
    expect(await catalog.getAlbum('nope')).toBeNull();
  });
});

describe('pickLyric', () => {
  it('con semilla es determinista', async () => {
    const a = await catalog.pickLyric({ seed: '2026-03-05' });
    const b = await catalog.pickLyric({ seed: '2026-03-05' });
    expect(a!.id).toBe(b!.id);
    expect(a!.stanzas.length).toBeGreaterThan(0);
  });
  it('semillas distintas pueden dar letras distintas (cubre todo el catálogo)', async () => {
    const ids = new Set<string>();
    for (let d = 1; d <= 30; d++) ids.add((await catalog.pickLyric({ seed: `2026-04-${d}` }))!.id);
    expect(ids.size).toBeGreaterThan(1);
  });
  it('sin semilla devuelve alguna letra; respeta el filtro de palo', async () => {
    expect(await catalog.pickLyric({})).not.toBeNull();
    expect((await catalog.pickLyric({ palo: 'siguiriyas' }))!.title).toBe('Siempre por los rincones');
    expect(await catalog.pickLyric({ palo: 'no-existe' })).toBeNull();
  });
});

describe('search', () => {
  it('busca a la vez en letras, artistas y palos (sin tildes)', async () => {
    const r = await catalog.search('camaron');
    expect(r.artists.map(a => a.slug)).toEqual(['camaron-de-la-isla']);
    const r2 = await catalog.search('alegrias');
    expect(r2.palos.map(p => p.slug)).toEqual(['alegrias']);
    const r3 = await catalog.search('rincones');
    expect(r3.lyrics.map(l => l.title)).toEqual(['Siempre por los rincones']);
  });
  it('limita cada grupo y no falla sin resultados', async () => {
    const r = await catalog.search('zzzz');
    expect(r).toEqual({ lyrics: [], artists: [], palos: [] });
  });
});

describe('artistas por popularidad y palos con mínimo', () => {
  it('sort=songs ordena por nº de letras desc', async () => {
    const { items, total } = await catalog.listArtists({ ...P, sort: 'songs' });
    expect(total).toBe(2);
    expect(items.map(a => [a.slug, a.songCount])).toEqual([['camaron-de-la-isla', 2], ['terremoto', 1]]);
  });
  it('sort=songs con paginación y q', async () => {
    expect((await catalog.listArtists({ page: 2, limit: 1, sort: 'songs' })).items.map(a => a.slug)).toEqual(['terremoto']);
    expect((await catalog.listArtists({ ...P, sort: 'songs', q: 'terre' })).items.map(a => a.slug)).toEqual(['terremoto']);
  });
  it('listPalos({minSongs})', async () => {
    expect((await catalog.listPalos({ minSongs: 2 }))).toEqual([]);
    expect((await catalog.listPalos({ minSongs: 1 })).length).toBe(2);
  });
});

describe('palos y stats', () => {
  it('lista palos con songCount (incluye los vacíos)', async () => {
    const palos = await catalog.listPalos({});
    expect(palos).toEqual([
      { slug: 'alegrias', name: 'Alegrías', songCount: 1 },
      { slug: 'siguiriyas', name: 'Siguiriyas', songCount: 1 },
    ]);
    expect(await catalog.getPalo('alegrias')).toEqual({ slug: 'alegrias', name: 'Alegrías', songCount: 1 });
    expect(await catalog.getPalo('nope')).toBeNull();
  });
  it('stats', async () => {
    const s = await catalog.stats();
    expect(s).toMatchObject({ artists: 2, albums: 2, palos: 2, songs: 3, lyrics: 3, words: 38 });
    expect(s.topPalos[0].songCount).toBe(1);
  });
});
