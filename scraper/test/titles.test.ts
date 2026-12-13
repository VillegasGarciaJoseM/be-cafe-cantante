import { describe, it, expect } from 'vitest';
import { parseSongTitle, parseSectionHeader, parseSubsectionHeader } from '../src/titles.js';

describe('parseSongTitle', () => {
  it('extrae número, título y palo', () => {
    expect(parseSongTitle('1. Un tiro al aire (alegrías)')).toEqual({
      number: 1, title: 'Un tiro al aire', paloRaw: 'alegrías', artistRaw: null,
    });
  });
  it('usa el último paréntesis como palo', () => {
    expect(parseSongTitle('9. (Mal) fin tenga el que me has dado (soleá)')).toMatchObject({
      number: 9, title: '(Mal) fin tenga el que me has dado', paloRaw: 'soleá',
    });
  });
  it('extrae el artista que sigue al palo (recopilatorios)', () => {
    expect(parseSongTitle('3. Qué bonita está la fuente (alegrías) Pericón de Cádiz')).toMatchObject({
      title: 'Qué bonita está la fuente', paloRaw: 'alegrías', artistRaw: 'Pericón de Cádiz',
    });
  });
  it('admite títulos sin palo', () => {
    expect(parseSongTitle('4. Sin palo alguno')).toMatchObject({
      number: 4, title: 'Sin palo alguno', paloRaw: null, artistRaw: null,
    });
  });
  it('normaliza espacios y saltos de línea', () => {
    expect(parseSongTitle('\n2. Pasando el puente (bulerías)\n')).toMatchObject({
      number: 2, title: 'Pasando el puente', paloRaw: 'bulerías',
    });
  });
  it('admite títulos sin número (number null)', () => {
    expect(parseSongTitle('No caía nunca en cama (soleares) Fernanda de Utrera')).toEqual({
      number: null, title: 'No caía nunca en cama', paloRaw: 'soleares', artistRaw: 'Fernanda de Utrera',
    });
  });
  it('sin palo entre paréntesis: "Título. Artista" separa el artista', () => {
    expect(parseSongTitle('8. Saetas. Pepe el Culata y Mariquilla Heredia')).toEqual({
      number: 8, title: 'Saetas', paloRaw: null, artistRaw: 'Pepe el Culata y Mariquilla Heredia',
    });
  });
  it('no corta "Título. Artista" si lo que sigue parece un número', () => {
    expect(parseSongTitle('1. Obra n. 2')).toMatchObject({ title: 'Obra n. 2', artistRaw: null });
  });
  it('devuelve null si el texto está vacío', () => {
    expect(parseSongTitle('  ')).toBeNull();
  });
});

describe('parseSectionHeader', () => {
  it('separa álbum y artista por el último ". "', () => {
    expect(parseSectionHeader('Flamenco vivo. Camarón de La Isla')).toEqual({
      albumTitle: 'Flamenco vivo', artistsRaw: ['Camarón de La Isla'], collection: false,
    });
  });
  it('no confunde "vol. N" con artista', () => {
    expect(parseSectionHeader('Maestros del cante vol. 2. Tío Gregorio el Borrico')).toMatchObject({
      albumTitle: 'Maestros del cante vol. 2', artistsRaw: ['Tío Gregorio el Borrico'],
    });
    expect(parseSectionHeader('Antología de cantaores flamencos. Vol. 25')).toMatchObject({
      albumTitle: 'Antología de cantaores flamencos. Vol. 25', artistsRaw: [],
    });
  });
  it('sin punto: todo es título del álbum', () => {
    expect(parseSectionHeader('Por bulerías')).toMatchObject({ albumTitle: 'Por bulerías', artistsRaw: [] });
  });
  it('separa varios artistas con " / "', () => {
    expect(parseSectionHeader('Arte flamenco. Pericón de Cádiz / Chato de La Isla').artistsRaw)
      .toEqual(['Pericón de Cádiz', 'Chato de La Isla']);
  });
  it('quita sufijos de edición del artista: "(Quejío) 1"', () => {
    expect(parseSectionHeader('Naturaleza flamenca. Pepe de la Matrona (Quejío) 1').artistsRaw)
      .toEqual(['Pepe de la Matrona']);
  });
  it('limpia puntuación sobrante en el nombre del artista', () => {
    expect(parseSectionHeader('Disco. . Enrique Ortega').artistsRaw).toEqual(['Enrique Ortega']);
  });
  it('un nombre no es artista si lo que sigue al punto es un número de disco', () => {
    expect(parseSectionHeader('Medio siglo de cante flamenco (Ariola) disco 1')).toMatchObject({
      albumTitle: 'Medio siglo de cante flamenco (Ariola) disco 1', artistsRaw: [],
    });
  });
  it('reconoce colecciones "obra completa"', () => {
    expect(parseSectionHeader('Antonio Chacón: obra completa')).toEqual({
      albumTitle: null, artistsRaw: ['Antonio Chacón'], collection: true,
    });
    expect(parseSectionHeader('Manuel Agujetas: obra (casi) completa')).toMatchObject({
      artistsRaw: ['Manuel Agujetas'], collection: true,
    });
  });
});

describe('parseSubsectionHeader', () => {
  it('extrae año y título', () => {
    expect(parseSubsectionHeader('1909 con Juan Gandulla "Habichuela"')).toEqual({
      title: '1909 con Juan Gandulla "Habichuela"', year: 1909,
    });
  });
  it('acepta años inciertos y rangos', () => {
    expect(parseSubsectionHeader('1900? con Miguel Borrull').year).toBe(1900);
    expect(parseSubsectionHeader('1928-29 con Miguel Borrull hijo').year).toBe(1928);
  });
  it('year null si no empieza por año', () => {
    expect(parseSubsectionHeader('Directo en Jerez').year).toBeNull();
  });
});
