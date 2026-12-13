export interface Page<T> { items: T[]; total: number }
export interface Paging { page: number; limit: number }
export interface Ref { slug: string; name: string }

export interface LyricSummary {
  id: string;
  title: string;
  number: number;
  album: { slug: string; title: string } | null;
  artists: Ref[];
  palo: Ref | null;
  /** Primera estrofa, para listados. */
  preview: string[];
  stanzaCount: number;
  wordCount: number;
}
export interface LyricDetail extends LyricSummary {
  stanzas: string[][];
  text: string;
  lineCount: number;
  notes: string[];
}
/** Nº de letras de un artista en un palo (sin normalizar variantes: la agrupación por familia es cosa de la UI). */
export interface PaloCount { slug: string; count: number }
export interface ArtistSummary { slug: string; name: string; songCount: number; palos: PaloCount[] }
export interface AlbumSummary {
  slug: string; title: string; year: number | null; collection: string | null;
  artists: Ref[]; songCount: number;
}
export interface ArtistDetail extends ArtistSummary { albums: AlbumSummary[] }
export interface AlbumDetail extends AlbumSummary { lyrics: LyricSummary[] }
export interface PaloSummary { slug: string; name: string; songCount: number }
export interface Stats {
  artists: number; albums: number; palos: number; songs: number; lyrics: number; words: number;
  topPalos: PaloSummary[];
}

export interface SearchResults { lyrics: LyricSummary[]; artists: ArtistSummary[]; palos: PaloSummary[] }

export interface LyricFilter extends Paging { q?: string; palo?: string; artist?: string; album?: string }
export interface ArtistFilter extends Paging { q?: string; sort?: 'name' | 'songs' }
export interface AlbumFilter extends Paging { q?: string; artist?: string }

/** Puerto de lectura del dominio. La capa HTTP depende de esta interfaz, no de Mongo. */
export interface Catalog {
  listLyrics(f: LyricFilter): Promise<Page<LyricSummary>>;
  getLyric(id: string): Promise<LyricDetail | null>;
  listArtists(f: ArtistFilter): Promise<Page<ArtistSummary>>;
  getArtist(slug: string): Promise<ArtistDetail | null>;
  listAlbums(f: AlbumFilter): Promise<Page<AlbumSummary>>;
  getAlbum(slug: string): Promise<AlbumDetail | null>;
  listPalos(f?: { minSongs?: number }): Promise<PaloSummary[]>;
  getPalo(slug: string): Promise<PaloSummary | null>;
  /** Letra completa elegida: determinista si hay `seed` (letra del día), aleatoria si no. */
  pickLyric(opts: { seed?: string; palo?: string }): Promise<LyricDetail | null>;
  /** Búsqueda unificada para autocompletar: pocos resultados de cada tipo. */
  search(q: string): Promise<SearchResults>;
  stats(): Promise<Stats>;
}
