import { describe, it, expect } from 'vitest';
import { slugify } from '../src/slug.js';

describe('slugify', () => {
  it('pasa a minúsculas y une con guiones', () => {
    expect(slugify('Camarón de La Isla')).toBe('camaron-de-la-isla');
  });
  it('elimina diacríticos en lugar de borrar la letra', () => {
    expect(slugify('Bulerías')).toBe('bulerias');
    expect(slugify('Soleá')).toBe('solea');
    expect(slugify('Niño de Ñ')).toBe('nino-de-n');
  });
  it('elimina puntuación y comillas', () => {
    expect(slugify('Juan Gandulla "Habichuela"')).toBe('juan-gandulla-habichuela');
    expect(slugify('¿De dónde estas voces?')).toBe('de-donde-estas-voces');
  });
  it('colapsa guiones y recorta extremos', () => {
    expect(slugify('  --Hola   mundo--  ')).toBe('hola-mundo');
  });
  it('devuelve cadena vacía si no queda nada', () => {
    expect(slugify('¿?')).toBe('');
  });
});
