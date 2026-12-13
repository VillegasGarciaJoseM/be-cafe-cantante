/** Espejo de los tipos de respuesta de la API (backend/src/catalog/types.ts). */
export interface Ref { slug: string; name: string }
export interface Page<T> { data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } }

export interface LyricSummary {
  id: string
  title: string
  number: number
  album: { slug: string; title: string } | null
  artists: Ref[]
  palo: Ref | null
  preview: string[]
  stanzaCount: number
  wordCount: number
}
export interface LyricDetail extends LyricSummary {
  stanzas: string[][]
  text: string
  lineCount: number
  notes: string[]
}
export interface PaloCount { slug: string; count: number }
export interface ArtistSummary { slug: string; name: string; songCount: number; palos: PaloCount[] }
export interface AlbumSummary {
  slug: string; title: string; year: number | null; collection: string | null
  artists: Ref[]; songCount: number
}
export interface ArtistDetail extends ArtistSummary { albums: AlbumSummary[] }
export interface AlbumDetail extends AlbumSummary { lyrics: LyricSummary[] }
export interface PaloSummary { slug: string; name: string; songCount: number }
export interface Stats {
  artists: number; albums: number; palos: number; songs: number; lyrics: number; words: number
  topPalos: PaloSummary[]
}
export interface SearchResults { lyrics: LyricSummary[]; artists: ArtistSummary[]; palos: PaloSummary[] }

export interface Paging { page?: number; limit?: number }
export interface LyricQuery extends Paging { q?: string; palo?: string; artist?: string; album?: string }
export interface ArtistQuery extends Paging { q?: string; sort?: 'name' | 'songs' }
export interface AlbumQuery extends Paging { q?: string; artist?: string }
