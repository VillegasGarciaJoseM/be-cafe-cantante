import type {
  AlbumDetail, AlbumQuery, AlbumSummary, ArtistDetail, ArtistQuery, ArtistSummary, LyricDetail, LyricQuery,
  LyricSummary, Page, PaloSummary, SearchResults, Stats,
} from './types'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type Params = Record<string, string | number | undefined>
export interface RequestOptions { signal?: AbortSignal }

function qs(params?: Params): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== '') sp.set(k, String(v))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

/** Cliente tipado de la API REST. `base` vacío = mismo origen (en desarrollo, Vite hace de proxy). */
export function createApi(base = '') {
  async function get<T>(path: string, params?: Params, opts?: RequestOptions): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${base}${path}${qs(params)}`, { signal: opts?.signal, headers: { Accept: 'application/json' } })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e
      throw new ApiError('No se pudo conectar con el servidor', 0)
    }
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new ApiError(body?.error ?? `Error ${res.status}`, res.status)
    }
    return res.json() as Promise<T>
  }
  const enc = encodeURIComponent

  return {
    listLyrics: (q: LyricQuery = {}, o?: RequestOptions) => get<Page<LyricSummary>>('/api/lyrics', { ...q }, o),
    getLyric: (id: string, o?: RequestOptions) => get<LyricDetail>(`/api/lyrics/${enc(id)}`, undefined, o),
    featuredLyric: (o?: RequestOptions) => get<LyricDetail>('/api/lyrics/featured', undefined, o),
    randomLyric: (palo?: string, o?: RequestOptions) => get<LyricDetail>('/api/lyrics/random', { palo }, o),
    search: (q: string, o?: RequestOptions) => get<SearchResults>('/api/search', { q }, o),
    listArtists: (q: ArtistQuery = {}, o?: RequestOptions) => get<Page<ArtistSummary>>('/api/artists', { ...q }, o),
    getArtist: (slug: string, o?: RequestOptions) => get<ArtistDetail>(`/api/artists/${enc(slug)}`, undefined, o),
    listAlbums: (q: AlbumQuery = {}, o?: RequestOptions) => get<Page<AlbumSummary>>('/api/albums', { ...q }, o),
    getAlbum: (slug: string, o?: RequestOptions) => get<AlbumDetail>(`/api/albums/${enc(slug)}`, undefined, o),
    listPalos: (f: { minSongs?: number } = {}, o?: RequestOptions) =>
      get<{ data: PaloSummary[] }>('/api/palos', { ...f }, o).then(r => r.data),
    stats: (o?: RequestOptions) => get<Stats>('/api/stats', undefined, o),
  }
}

export type Api = ReturnType<typeof createApi>
