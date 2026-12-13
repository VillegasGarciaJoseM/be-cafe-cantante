import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import type { Catalog } from '../../src/catalog/types.js';

const page = <T>(items: T[]) => ({ items, total: items.length });

function stubCatalog(): { [K in keyof Catalog]: ReturnType<typeof vi.fn> } {
  return {
    listLyrics: vi.fn().mockResolvedValue(page([{ id: 'a_1-x', title: 'X' }])),
    getLyric: vi.fn().mockResolvedValue({ id: 'a_1-x', title: 'X', stanzas: [['uno']] }),
    listArtists: vi.fn().mockResolvedValue(page([{ slug: 'camaron', name: 'Camarón', songCount: 3 }])),
    getArtist: vi.fn().mockResolvedValue({ slug: 'camaron', name: 'Camarón', songCount: 3, albums: [] }),
    listAlbums: vi.fn().mockResolvedValue(page([{ slug: 'al', title: 'Al' }])),
    getAlbum: vi.fn().mockResolvedValue({ slug: 'al', title: 'Al', lyrics: [] }),
    listPalos: vi.fn().mockResolvedValue([{ slug: 'solea', name: 'Soleá', songCount: 10 }]),
    getPalo: vi.fn().mockResolvedValue({ slug: 'solea', name: 'Soleá', songCount: 10 }),
    pickLyric: vi.fn().mockResolvedValue({ id: 'a_1-x', title: 'X', stanzas: [['uno']] }),
    search: vi.fn().mockResolvedValue({ lyrics: [], artists: [], palos: [] }),
    stats: vi.fn().mockResolvedValue({ artists: 1, albums: 1, palos: 1, songs: 1, lyrics: 1, words: 5, topPalos: [] }),
  };
}

let catalog: ReturnType<typeof stubCatalog>;
let app: ReturnType<typeof createApp>;
beforeEach(() => {
  catalog = stubCatalog();
  app = createApp({ catalog: catalog as unknown as Catalog, now: () => new Date('2026-03-05T23:30:00Z') });
});

describe('infra', () => {
  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
  it('sirve la documentación OpenAPI', async () => {
    const res = await request(app).get('/api-docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(Object.keys(res.body.paths)).toEqual(expect.arrayContaining(['/api/lyrics', '/api/artists', '/api/albums', '/api/palos']));
  });
  it('ruta desconocida -> 404 JSON', async () => {
    const res = await request(app).get('/api/nada');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
  it('error inesperado -> 500 sin filtrar detalles', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    catalog.listPalos.mockRejectedValue(new Error('secreto interno'));
    const res = await request(app).get('/api/palos');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secreto');
    spy.mockRestore();
  });
});

describe('GET /api/lyrics', () => {
  it('aplica paginación por defecto y devuelve meta', async () => {
    catalog.listLyrics.mockResolvedValue({ items: [{ id: 'a' }], total: 45 });
    const res = await request(app).get('/api/lyrics');
    expect(res.status).toBe(200);
    expect(catalog.listLyrics).toHaveBeenCalledWith({ page: 1, limit: 20 });
    expect(res.body).toEqual({ data: [{ id: 'a' }], meta: { total: 45, page: 1, limit: 20, totalPages: 3 } });
  });
  it('propaga filtros', async () => {
    await request(app).get('/api/lyrics?q=tiro&palo=solea&artist=camaron&album=al&page=2&limit=5');
    expect(catalog.listLyrics).toHaveBeenCalledWith({ q: 'tiro', palo: 'solea', artist: 'camaron', album: 'al', page: 2, limit: 5 });
  });
  it.each(['page=0', 'page=abc', 'limit=0', 'limit=101', 'limit=-1'])('rechaza %s con 400', async qs => {
    const res = await request(app).get(`/api/lyrics?${qs}`);
    expect(res.status).toBe(400);
    expect(catalog.listLyrics).not.toHaveBeenCalled();
  });
  it('totalPages es 0 si no hay resultados', async () => {
    catalog.listLyrics.mockResolvedValue({ items: [], total: 0 });
    const res = await request(app).get('/api/lyrics');
    expect(res.body.meta.totalPages).toBe(0);
  });
});

describe('GET /api/lyrics/:id', () => {
  it('200 con la letra', async () => {
    const res = await request(app).get('/api/lyrics/a_1-x');
    expect(res.status).toBe(200);
    expect(catalog.getLyric).toHaveBeenCalledWith('a_1-x');
    expect(res.body.stanzas).toEqual([['uno']]);
  });
  it('404 si no existe', async () => {
    catalog.getLyric.mockResolvedValue(null);
    const res = await request(app).get('/api/lyrics/nope');
    expect(res.status).toBe(404);
  });
});

describe('artists / albums / palos', () => {
  it('GET /api/artists pagina y filtra por q', async () => {
    const res = await request(app).get('/api/artists?q=cam&limit=50');
    expect(catalog.listArtists).toHaveBeenCalledWith({ q: 'cam', page: 1, limit: 50 });
    expect(res.body.data[0].slug).toBe('camaron');
    expect(res.body.meta.total).toBe(1);
  });
  it('GET /api/artists/:slug 200/404', async () => {
    expect((await request(app).get('/api/artists/camaron')).status).toBe(200);
    catalog.getArtist.mockResolvedValue(null);
    expect((await request(app).get('/api/artists/x')).status).toBe(404);
  });
  it('GET /api/albums admite filtro por artista', async () => {
    await request(app).get('/api/albums?artist=camaron');
    expect(catalog.listAlbums).toHaveBeenCalledWith({ artist: 'camaron', page: 1, limit: 20 });
  });
  it('GET /api/albums/:slug 200/404', async () => {
    expect((await request(app).get('/api/albums/al')).status).toBe(200);
    catalog.getAlbum.mockResolvedValue(null);
    expect((await request(app).get('/api/albums/x')).status).toBe(404);
  });
  it('GET /api/palos devuelve la lista completa (sin paginar)', async () => {
    const res = await request(app).get('/api/palos');
    expect(res.body).toEqual({ data: [{ slug: 'solea', name: 'Soleá', songCount: 10 }] });
  });
  it('GET /api/palos/:slug 200/404', async () => {
    expect((await request(app).get('/api/palos/solea')).status).toBe(200);
    catalog.getPalo.mockResolvedValue(null);
    expect((await request(app).get('/api/palos/x')).status).toBe(404);
  });
  it('GET /api/stats', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.body.lyrics).toBe(1);
  });
});

describe('letra del día y aleatoria', () => {
  it('GET /api/lyrics/featured usa la fecha (UTC) como semilla', async () => {
    const res = await request(app).get('/api/lyrics/featured');
    expect(res.status).toBe(200);
    expect(catalog.pickLyric).toHaveBeenCalledWith({ seed: '2026-03-05' });
    expect(res.body.title).toBe('X');
  });
  it('featured no se confunde con un id', async () => {
    await request(app).get('/api/lyrics/featured');
    expect(catalog.getLyric).not.toHaveBeenCalled();
  });
  it('GET /api/lyrics/random sin semilla y con filtro de palo', async () => {
    await request(app).get('/api/lyrics/random?palo=solea');
    expect(catalog.pickLyric).toHaveBeenCalledWith({ palo: 'solea' });
  });
  it('404 si no hay letras', async () => {
    catalog.pickLyric.mockResolvedValue(null);
    expect((await request(app).get('/api/lyrics/random')).status).toBe(404);
  });
});

describe('GET /api/search', () => {
  it('devuelve letras, artistas y palos', async () => {
    catalog.search.mockResolvedValue({ lyrics: [{ id: 'a' }], artists: [], palos: [{ slug: 'solea' }] });
    const res = await request(app).get('/api/search?q=sole');
    expect(catalog.search).toHaveBeenCalledWith('sole');
    expect(res.body.palos).toEqual([{ slug: 'solea' }]);
  });
  it.each(['', '?q=', '?q=a'])('400 si q falta o tiene menos de 2 caracteres (%s)', async qs => {
    const res = await request(app).get(`/api/search${qs}`);
    expect(res.status).toBe(400);
  });
});

describe('ordenación y filtros extra', () => {
  it('artistas: sort=songs', async () => {
    await request(app).get('/api/artists?sort=songs&limit=8');
    expect(catalog.listArtists).toHaveBeenCalledWith({ sort: 'songs', page: 1, limit: 8 });
  });
  it('artistas: sort inválido -> 400', async () => {
    expect((await request(app).get('/api/artists?sort=raro')).status).toBe(400);
  });
  it('palos: minSongs', async () => {
    await request(app).get('/api/palos?minSongs=5');
    expect(catalog.listPalos).toHaveBeenCalledWith({ minSongs: 5 });
  });
  it('palos: sin parámetros', async () => {
    await request(app).get('/api/palos');
    expect(catalog.listPalos).toHaveBeenCalledWith({});
  });
  it('palos: minSongs inválido -> 400', async () => {
    expect((await request(app).get('/api/palos?minSongs=-1')).status).toBe(400);
  });
});
