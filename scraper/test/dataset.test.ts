import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildDataset } from '../src/build-dataset.js';

const html = readFileSync(new URL('./fixtures/sample.htm', import.meta.url), 'utf8');
const opts = { sourceUrl: 'https://example.test/letras.htm', scrapedAt: '2026-01-01T00:00:00.000Z' };
const ds = buildDataset(html, opts);

describe('buildDataset', () => {
  it('genera colecciones normalizadas con conteos en meta', () => {
    expect(ds.meta.counts).toEqual({
      artists: ds.artists.length, albums: ds.albums.length, palos: ds.palos.length,
      songs: ds.songs.length, lyrics: ds.lyrics.length,
    });
    expect(ds.meta.source).toBe(opts.sourceUrl);
    expect(ds.meta.scrapedAt).toBe(opts.scrapedAt);
    expect(ds.meta.schemaVersion).toBe(1);
  });

  it('es determinista (mismo HTML -> mismo dataset)', () => {
    expect(buildDataset(html, opts)).toEqual(ds);
  });

  it('crea artista y álbum a partir de la cabecera', () => {
    const album = ds.albums.find(a => a.title === 'Flamenco vivo')!;
    expect(album.artistSlugs).toEqual(['camaron-de-la-isla']);
    expect(ds.artists.map(a => a.slug)).toContain('camaron-de-la-isla');
  });

  it('canción: palo canónico, palo crudo y orden', () => {
    const song = ds.songs.find(s => s.title === 'Un tiro al aire')!;
    expect(song).toMatchObject({ paloSlug: 'alegrias', paloRaw: 'alegrías', number: 1 });
    expect(song.artistSlugs).toEqual(['camaron-de-la-isla']);
    expect(song.id).toBe(`${song.albumSlug}_1-un-tiro-al-aire`);
  });

  it('recopilatorio: artista por canción, álbum sin artista', () => {
    const album = ds.albums.find(a => a.title.startsWith('Medio siglo'))!;
    expect(album.artistSlugs).toEqual([]);
    const song = ds.songs.find(s => s.title === 'La Virgen va caminando')!;
    expect(song.artistSlugs).toEqual(['joselero']);
  });

  it('obra completa: un álbum por subsección con año y artista de la colección', () => {
    const album = ds.albums.find(a => a.title === '1909 con Juan Gandulla')!;
    expect(album).toMatchObject({ year: 1909, artistSlugs: ['antonio-chacon'] });
    expect(album.collection).toBe('Antonio Chacón: obra completa');
  });

  it('letra: estrofas, texto y métricas para análisis', () => {
    const lyric = ds.lyrics.find(l => l.songId.endsWith("_1-un-tiro-al-aire"))!;
    expect(lyric.stanzas).toHaveLength(2);
    expect(lyric.text.split('\n\n')).toHaveLength(2);
    expect(lyric.lineCount).toBe(6);
    expect(lyric.stanzaCount).toBe(2);
    expect(lyric.wordCount).toBeGreaterThan(10);
  });

  it('palo entre paréntesis que es en realidad un artista conocido se trata como artista', () => {
    const song = ds.songs.find(s => s.title === 'Con artista entre paréntesis')!;
    expect(song.paloSlug).toBeNull();
    expect(song.artistSlugs).toEqual(['camaron-de-la-isla']);
  });

  it('"Título. Artista" sin palo: el título que es un palo conocido lo asigna', () => {
    const song = ds.songs.find(s => s.title === 'Saetas')!;
    expect(song.paloSlug).toBe('saetas');
    expect(song.artistSlugs).toEqual(['pepe-el-culata']);
  });

  it('limpieza de artistas: variantes unificadas y colaboraciones divididas', () => {
    const variant = ds.songs.find(s => s.title === 'Con variante de nombre')!;
    expect(variant.artistSlugs).toEqual(['camaron-de-la-isla']);
    const duo = ds.songs.find(s => s.title === 'Cantada a dúo')!;
    expect(duo.artistSlugs).toEqual(['fernanda-de-utrera', 'bernarda-de-utrera']);
    expect(ds.artists.map(a => a.slug)).not.toContain('camaron');
  });

  it('una persona entre paréntesis es artista, no palo', () => {
    const song = ds.songs.find(s => s.title === 'Con persona entre paréntesis')!;
    expect(song.paloSlug).toBeNull();
    expect(song.artistSlugs).toEqual(['carmen-linares']);
    expect(ds.palos.map(p => p.slug)).not.toContain('carmen-linares');
  });

  it('un "artista" que en realidad es un palo o un título se descarta', () => {
    const song = ds.songs.find(s => s.title === 'Con artista falso')!;
    expect(song.artistSlugs).toEqual([]);
    expect(ds.artists.map(a => a.slug)).not.toContain('fandangos-naturales');
  });

  it('un artista conocido cuyo nombre contiene vocabulario de palo sigue siendo artista', () => {
    const song = ds.songs.find(s => s.title === 'Con Caracol entre paréntesis')!;
    expect(song.paloSlug).toBeNull();
    expect(song.artistSlugs).toEqual(['manolo-caracol']);
  });

  it('"varios" entre paréntesis no crea un palo', () => {
    const song = ds.songs.find(s => s.title === 'Con varios')!;
    expect(song.paloSlug).toBeNull();
    expect(ds.palos.map(p => p.slug)).not.toContain('varios');
  });

  it('no deja artistas ni palos sin ninguna referencia', () => {
    const used = new Set([...ds.songs.flatMap(s => s.artistSlugs), ...ds.albums.flatMap(a => a.artistSlugs)]);
    expect(ds.artists.every(a => used.has(a.slug))).toBe(true);
    const palos = new Set(ds.songs.map(s => s.paloSlug));
    expect(ds.palos.every(p => palos.has(p.slug))).toBe(true);
  });

  it('canción sin número: usa su posición en el álbum', () => {
    const song = ds.songs.find(s => s.title === 'Canción sin número')!;
    expect(song.number).toBe(3);
    expect(song.paloSlug).toBe('tientos');
  });

  it('integridad referencial', () => {
    const artists = new Set(ds.artists.map(a => a.slug));
    const albums = new Set(ds.albums.map(a => a.slug));
    const palos = new Set(ds.palos.map(p => p.slug));
    const songs = new Set(ds.songs.map(s => s.id));
    for (const a of ds.albums) a.artistSlugs.forEach(s => expect(artists.has(s)).toBe(true));
    for (const s of ds.songs) {
      expect(albums.has(s.albumSlug)).toBe(true);
      s.artistSlugs.forEach(x => expect(artists.has(x)).toBe(true));
      if (s.paloSlug) expect(palos.has(s.paloSlug)).toBe(true);
    }
    for (const l of ds.lyrics) expect(songs.has(l.songId)).toBe(true);
  });

  it('no genera álbumes sin canciones', () => {
    const used = new Set(ds.songs.map(s => s.albumSlug));
    expect(ds.albums.every(a => used.has(a.slug))).toBe(true);
  });

  it('ids únicos', () => {
    expect(new Set(ds.songs.map(s => s.id)).size).toBe(ds.songs.length);
    expect(new Set(ds.albums.map(s => s.slug)).size).toBe(ds.albums.length);
  });
});
