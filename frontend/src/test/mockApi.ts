import { vi } from 'vitest'

/** Sustituto de `../api` para tests de componentes: cada método es un vi.fn() que el test configura. */
export function apiModuleMock() {
  class ApiError extends Error {
    status: number
    constructor(message: string, status: number) { super(message); this.status = status }
  }
  const api = {
    listLyrics: vi.fn(), getLyric: vi.fn(), featuredLyric: vi.fn(), randomLyric: vi.fn(), search: vi.fn(),
    listArtists: vi.fn(), getArtist: vi.fn(), listAlbums: vi.fn(), getAlbum: vi.fn(), listPalos: vi.fn(), stats: vi.fn(),
  }
  return { api, ApiError }
}
