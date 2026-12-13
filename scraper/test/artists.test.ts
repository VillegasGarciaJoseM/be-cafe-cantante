import { describe, it, expect } from 'vitest';
import { resolveArtists, cleanArtistName } from '../src/artists.js';

describe('cleanArtistName', () => {
  it('quita puntuación sobrante y espacios', () => {
    expect(cleanArtistName('. Enrique Ortega')).toBe('Enrique Ortega');
    expect(cleanArtistName('  Chano Lobato, ')).toBe('Chano Lobato');
  });
});

describe('resolveArtists', () => {
  it('unifica los errores tipográficos de la fuente', () => {
    expect(resolveArtists('Miguel Funi')).toEqual(['Miguel el Funi']);
    expect(resolveArtists('Juan Romero Pantojo "el Guapo"')).toEqual(['Juan Romero Pantoja "el Guapo"']);
    expect(resolveArtists('José el Negro')).toEqual(['José de los Reyes "el Negro"']);
    expect(resolveArtists('Manuel Agujetas y tío Borrico')).toEqual(['Manuel Agujetas', 'Tío Gregorio el Borrico']);
  });

  it('unifica variantes de nombre en una forma canónica', () => {
    for (const v of ['Camarón', 'el Camarón', 'El Camarón de La Isla', 'Camarón de La Isla']) {
      expect(resolveArtists(v)).toEqual(['Camarón de La Isla']);
    }
    expect(resolveArtists('Agujeta')).toEqual(['Agujetas el Viejo']);
    expect(resolveArtists('Agujetas Viejo')).toEqual(['Agujetas el Viejo']);
    expect(resolveArtists('Núñez "Chocolate"')).toEqual(['Antonio Núñez el Chocolate']);
    expect(resolveArtists('tía Anica la Periñaca')).toEqual(['Tía Anica la Periñaca']);
    expect(resolveArtists('La Periñaca de Jerez')).toEqual(['Tía Anica la Periñaca']);
  });

  it('es insensible a mayúsculas y tildes al buscar el alias', () => {
    expect(resolveArtists('PERICON')).toEqual(['Pericón de Cádiz']);
  });

  it('unifica las tres formas de Terremoto (es la misma persona)', () => {
    for (const v of ['Terremoto', 'Terremoto de Jerez', 'Fernando Terremoto']) {
      expect(resolveArtists(v)).toEqual(['Terremoto de Jerez']);
    }
  });

  it('distingue personas distintas con nombre parecido', () => {
    expect(resolveArtists('Chocolate de Granada')).toEqual(['Chocolate de Granada']);
    expect(resolveArtists('Manuel Agujetas')).toEqual(['Manuel Agujetas']);
  });

  it('divide colaboraciones y dúos en sus miembros', () => {
    expect(resolveArtists('Fernanda y Bernarda de Utrera')).toEqual(['Fernanda de Utrera', 'Bernarda de Utrera']);
    expect(resolveArtists('Camarón de La Isla con el Turronero')).toEqual(['Camarón de La Isla', 'Turronero']);
    expect(resolveArtists('Pepe el Culata y Mariquilla Heredia')).toEqual(['Pepe el Culata', 'Mariquilla Heredia']);
    expect(resolveArtists('Rafael Romero, Juan Varea, Perico el del Lunar')).toEqual(['Rafael Romero', 'Juan Varea', 'Perico el del Lunar']);
  });

  it('descarta lo que no es un artista (títulos, palos, lugares, discos)', () => {
    for (const n of ['Tangos', 'Soleá', 'Fandangos naturales', 'De Granada a La Unión', 'Evolución del cante', 'Fin de fiesta', 'cantan varios', 'Lorca y el flamenco']) {
      expect(resolveArtists(n)).toEqual([]);
    }
  });

  it('"El cante de X" es un disco de X', () => {
    expect(resolveArtists('El cante de Pansequito del Puerto')).toEqual(['Pansequito']);
  });

  it('un nombre desconocido se conserva limpio', () => {
    expect(resolveArtists('Paco de Lucía')).toEqual(['Paco de Lucía']);
    expect(resolveArtists('. Enrique Ortega')).toEqual(['Enrique Ortega']);
  });

  it('cadena vacía -> []', () => {
    expect(resolveArtists('  ')).toEqual([]);
  });
});
