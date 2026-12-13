import { z } from 'zod';

const text = z.string().trim().min(1).optional();

export const pagingSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const lyricQuery = z.object({ q: text, palo: text, artist: text, album: text, ...pagingSchema });
export const artistQuery = z.object({ q: text, sort: z.enum(['name', 'songs']).optional(), ...pagingSchema });
export const paloQuery = z.object({ minSongs: z.coerce.number().int().min(0).optional() });
export const randomQuery = z.object({ palo: text });
export const searchQuery = z.object({ q: z.string().trim().min(2) });
export const albumQuery = z.object({ q: text, artist: text, ...pagingSchema });

/** Quita las claves undefined (los filtros ausentes no deben llegar al catálogo). */
export function defined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}
