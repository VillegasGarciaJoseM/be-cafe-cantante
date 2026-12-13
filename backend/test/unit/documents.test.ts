import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseDataset } from '../../src/domain.js';
import { datasetToDocuments } from '../../src/seed/documents.js';

const raw = JSON.parse(readFileSync(new URL('../fixtures/mini-dataset.json', import.meta.url), 'utf8'));

describe('parseDataset', () => {
  it('acepta un dataset válido', () => {
    expect(parseDataset(raw).songs).toHaveLength(3);
  });
  it('rechaza campos que faltan', () => {
    const bad = structuredClone(raw);
    delete bad.songs[0].title;
    expect(() => parseDataset(bad)).toThrow();
  });
  it('rechaza una versión de esquema desconocida', () => {
    const bad = structuredClone(raw);
    bad.meta.schemaVersion = 99;
    expect(() => parseDataset(bad)).toThrow(/schemaVersion/);
  });
  it('rechaza referencias colgantes (letra sin canción)', () => {
    const bad = structuredClone(raw);
    bad.lyrics[0].songId = 'no-existe';
    expect(() => parseDataset(bad)).toThrow(/no-existe/);
  });
  it('rechaza referencias colgantes (canción con artista inexistente)', () => {
    const bad = structuredClone(raw);
    bad.songs[0].artistSlugs = ['fantasma'];
    expect(() => parseDataset(bad)).toThrow(/fantasma/);
  });
});

describe('datasetToDocuments', () => {
  const docs = datasetToDocuments(parseDataset(raw), new Date('2026-02-02T00:00:00Z'));

  it('usa el slug/id como _id', () => {
    expect(docs.artists.map(a => a._id)).toEqual(['camaron-de-la-isla', 'terremoto']);
    expect(docs.songs[0]._id).toBe('flamenco-vivo-camaron-de-la-isla_1-un-tiro-al-aire');
    expect(docs.albums[0]._id).toBe('flamenco-vivo-camaron-de-la-isla');
    expect(docs.palos[0]._id).toBe('alegrias');
  });

  it('la letra es un documento autocontenido y desnormalizado (apto para análisis)', () => {
    const l = docs.lyrics[0];
    expect(l).toMatchObject({
      _id: docs.songs[0]._id,
      songId: docs.songs[0]._id,
      title: 'Un tiro al aire',
      number: 1,
      albumSlug: 'flamenco-vivo-camaron-de-la-isla',
      artistSlugs: ['camaron-de-la-isla'],
      paloSlug: 'alegrias',
      stanzaCount: 2,
      lineCount: 4,
      wordCount: 19,
    });
    expect(l.text).toContain('Yo pegué un tiro al aire');
    expect(l.stanzas).toHaveLength(2);
  });

  it('marca la procedencia del import', () => {
    expect(docs.meta).toMatchObject({
      _id: 'dataset',
      source: 'https://example.test/letras.htm',
      schemaVersion: 1,
      importedAt: new Date('2026-02-02T00:00:00Z'),
      counts: { artists: 2, albums: 2, palos: 2, songs: 3, lyrics: 3 },
    });
  });
});
