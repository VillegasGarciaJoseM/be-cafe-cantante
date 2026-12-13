import { clean } from './text.js';

export interface SongTitle {
  /** null si la cabecera no está numerada. */
  number: number | null;
  title: string;
  paloRaw: string | null;
  /** Artista que sigue al palo en recopilatorios: "1. Título (tangos) Joselero". */
  artistRaw: string | null;
}

/** "1. Un tiro al aire (alegrías)" -> {number, title, paloRaw, artistRaw}. null si está vacío. */
export function parseSongTitle(line: string): SongTitle | null {
  const text = clean(line);
  if (!text) return null;
  const m = text.match(/^(\d+)\.\s*(.+)$/);
  const number = m ? Number(m[1]) : null;
  const rest = m ? m[2] : text;
  // El último "(...)" es el palo; lo que queda detrás es el artista.
  const p = rest.match(/^(.+)\(([^()]*)\)\s*(.*)$/);
  if (!p) return splitTrailingArtist(number, rest);
  const title = p[1].trim();
  if (!title) return { number, title: rest, paloRaw: null, artistRaw: null };
  return { number, title, paloRaw: p[2].trim() || null, artistRaw: p[3].trim() || null };
}

/** Sin palo entre paréntesis, los recopilatorios usan "Título. Artista". */
function splitTrailingArtist(number: number | null, rest: string): SongTitle {
  const idx = rest.lastIndexOf('. ');
  if (idx > 0) {
    const artist = rest.slice(idx + 2).trim();
    if (artist && /^\p{Lu}/u.test(artist) && !NOT_AN_ARTIST_RE.test(artist) && !/^\d/.test(artist) && artist.length >= 3) {
      return { number, title: rest.slice(0, idx).trim(), paloRaw: null, artistRaw: artist };
    }
  }
  return { number, title: rest, paloRaw: null, artistRaw: null };
}

export interface SectionHeader {
  /** null en colecciones "obra completa" (el álbum lo dan las subsecciones). */
  albumTitle: string | null;
  artistsRaw: string[];
  collection: boolean;
}

export const COLLECTION_HEADER_RE = /^(.+?):\s*obra\s*(?:\(casi\)\s*)?completa\s*$/i;
const NOT_AN_ARTIST_RE = /^(?:vol|v|n[ºo°]?|disco|cd)\.?\s*\d+/i;

export function splitArtists(raw: string): string[] {
  return raw
    .replace(/\s*\([^)]*\)\s*\d*\s*$/, '') // "(Quejío) 1"
    .split(/\s+\/\s+/)
    .map(a => clean(a).replace(/^[.,;:\s]+|[,;:\s]+$/g, ''))
    .filter(Boolean);
}

/** "Flamenco vivo. Camarón de La Isla" -> álbum + artista. */
export function parseSectionHeader(header: string): SectionHeader {
  const h = clean(header);
  const col = h.match(COLLECTION_HEADER_RE);
  if (col) return { albumTitle: null, artistsRaw: splitArtists(col[1]), collection: true };

  const idx = h.lastIndexOf('. ');
  if (idx > 0) {
    const candidate = h.slice(idx + 2).trim();
    if (candidate && !NOT_AN_ARTIST_RE.test(candidate) && !/^\d/.test(candidate)) {
      return { albumTitle: h.slice(0, idx).trim(), artistsRaw: splitArtists(candidate), collection: false };
    }
  }
  return { albumTitle: h, artistsRaw: [], collection: false };
}

/** "1909 con Juan Gandulla" -> título y año (null si no empieza por año). */
export function parseSubsectionHeader(header: string): { title: string; year: number | null } {
  const title = clean(header);
  const m = title.match(/^(\d{4})/);
  return { title, year: m ? Number(m[1]) : null };
}
