import { describe, it, expect } from 'vitest';
import { canonicalPalo, looksLikePalo, isKnownPalo, looksLikePerson, isNotAPalo } from '../src/palos.js';

describe('canonicalPalo', () => {
  it.each([
    ['bulerías', 'Bulerías'], ['bulería', 'Bulerías'], ['Buleria', 'Bulerías'],
    ['soleá', 'Soleá'], ['soleares', 'Soleá'],
    ['siguiriya', 'Siguiriyas'], ['seguiriyas', 'Siguiriyas'],
    ['tango', 'Tangos'], ['tangos', 'Tangos'],
    ['alegría', 'Alegrías'], ['alegrías', 'Alegrías'],
  ])('%s -> %s', (raw, name) => {
    expect(canonicalPalo(raw)?.name).toBe(name);
  });
  it('genera slug estable', () => {
    expect(canonicalPalo('bulerías')?.slug).toBe('bulerias');
  });
  it('conserva los palos desconocidos con capitalización', () => {
    expect(canonicalPalo('romance de Juan de Osuna')?.name).toBe('Romance de Juan de Osuna');
  });
  it('null para vacío', () => {
    expect(canonicalPalo(null)).toBeNull();
    expect(canonicalPalo('  ')).toBeNull();
  });
});

describe('looksLikePalo', () => {
  it.each(['alegrías', 'Bulerías por soleá', 'Aires de Arcos', 'Fandangos de Lucena', 'Cante de las caravanas', 'Fiesta por tangos'])(
    '%s es palo', raw => expect(looksLikePalo(raw)).toBe(true));
  it.each(['Rafael Romero', 'Camarón', 'Chano Lobato', 'Juan Varea', 'Antonio Mairena'])(
    '%s no parece palo', raw => expect(looksLikePalo(raw)).toBe(false));
});

describe('isKnownPalo', () => {
  it('true solo para palos de la tabla canónica', () => {
    expect(isKnownPalo('Peteneras')).toBe(true);
    expect(isKnownPalo('media granaína')).toBe(false);
    expect(isKnownPalo('Camarón')).toBe(false);
  });
});

describe('variantes de escritura de un mismo palo', () => {
  it.each([
    ['bulería por soleá', 'Bulerías por soleá'], ['bulerías por soleá', 'Bulerías por soleá'],
    ['soleá por bulería', 'Soleá por bulerías'], ['soleá por bulerías', 'Soleá por bulerías'],
    ['sevillana', 'Sevillanas'], ['sevillanas', 'Sevillanas'],
    ['fandanguillo', 'Fandanguillos'], ['tanguillos', 'Tanguillos'], ['rondeña', 'Rondeñas'],
  ])('%s -> %s', (raw, name) => expect(canonicalPalo(raw)?.name).toBe(name));
});

describe('looksLikePerson', () => {
  it.each(['el Pájaro', 'la Tomasa', 'tío Mollino', 'los Chorbos', 'Carmen Linares', 'Curro la Gamba', 'Jeroma la del Planchero', 'Antonia Núñez Heredia "la Castaña"', 'José Moreno "Onofre"', 'Ángel el de señá Pura'])(
    '%s es una persona', raw => expect(looksLikePerson(raw)).toBe(true));
  it.each(['Asturiana', 'Murciana', 'Doble del mellizo', 'Aires de Arcos', 'Bulerías de Utrera', 'Soleá de Jerez', 'Cante de las caravanas', 'Fandangos de Lucena'])(
    '%s no lo es', raw => expect(looksLikePerson(raw)).toBe(false));
});

describe('isNotAPalo', () => {
  it('"varios" y similares no son un palo', () => {
    expect(isNotAPalo('varios')).toBe(true);
    expect(isNotAPalo('Varios estilos')).toBe(true);
    expect(isNotAPalo('soleá')).toBe(false);
  });
});
