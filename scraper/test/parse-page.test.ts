import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parsePage } from '../src/parse-page.js';

const html = readFileSync(new URL('./fixtures/sample.htm', import.meta.url), 'utf8');
const { sections } = parsePage(html);

describe('parsePage', () => {
  it('detecta secciones (álbumes / colecciones) en orden', () => {
    expect(sections.map(s => s.header)).toEqual([
      'Flamenco vivo. Camarón de La Isla',
      'Medio siglo de cante flamenco (Ariola) disco 1',
      'Antonio Chacón: obra completa',
    ]);
  });

  it('extrae canciones con estrofas y descarta el índice y la introducción', () => {
    const songs = sections[0].albums[0].songs;
    expect(songs.map(s => s.titleLine)).toEqual([
      '1. Un tiro al aire (alegrías)',
      '2. Pasando el puente (bulerías)',
    ]);
    expect(songs[0].stanzas).toEqual([
      ['Dos corazones a un tiempo', 'están puestos en balanza', 'uno pidiendo justicia', 'y otro pidiendo venganza'],
      ['Yo pegué un tiro al aire', 'cayó en la arena'],
    ]);
  });

  it('recoge notas en cursiva como notas de la canción, no como letra', () => {
    const song = sections[0].albums[0].songs[1];
    expect(song.notes).toEqual(['Nota: grabación editada.']);
    expect(song.stanzas).toEqual([['A un anciano le pegué', 'porque me faltó en la calle']]);
  });

  it('reconoce títulos con estilo font-weight:bold', () => {
    const songs = sections[1].albums[0].songs;
    expect(songs).toHaveLength(2);
    expect(songs[1].titleLine).toBe('2. Siempre por los rincones (siguiriyas) Terremoto');
  });

  it('en colecciones "obra completa" crea un álbum por subsección y omite el índice', () => {
    const albums = sections[2].albums;
    expect(albums.map(a => a.subheader)).toEqual(['1900? con Miguel Borrull', '1909 con Juan Gandulla']);
    expect(albums.map(a => a.songs.length)).toEqual([1, 12]);
    expect(albums[1].songs[0].stanzas[0][0]).toBe('Al Señor de la Humildad');
  });

  it('reconoce títulos sin número cuando el estilo es el de título', () => {
    const songs = sections[2].albums[1].songs;
    expect(songs[2].titleLine).toBe('Canción sin número (tientos)');
    expect(songs[2].stanzas).toEqual([['Letra sin numerar', 'segunda línea']]);
  });

  it('las secciones normales tienen un único álbum sin subheader', () => {
    expect(sections[0].albums).toHaveLength(1);
    expect(sections[0].albums[0].subheader).toBeNull();
  });
});
