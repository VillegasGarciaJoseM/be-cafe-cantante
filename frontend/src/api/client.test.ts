import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ApiError, createApi } from './client'

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  fetchMock = vi.fn(() => json({ data: [], meta: {} }))
  vi.stubGlobal('fetch', fetchMock)
})

describe('createApi', () => {
  it('construye la URL con parámetros y omite los vacíos', async () => {
    const api = createApi('')
    await api.listLyrics({ q: 'duende', palo: undefined, page: 2, limit: 10 })
    const url = String(fetchMock.mock.calls[0][0])
    expect(url).toBe('/api/lyrics?q=duende&page=2&limit=10')
  })

  it('usa la base configurada', async () => {
    await createApi('http://api.test').stats()
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://api.test/api/stats')
  })

  it('codifica ids y slugs en la ruta', async () => {
    await createApi('').getLyric('a b_1-x')
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/lyrics/a%20b_1-x')
  })

  it('endpoints: featured, random, search, palos', async () => {
    const api = createApi('')
    await api.featuredLyric()
    await api.randomLyric('solea')
    await api.search('cam')
    await api.listPalos({ minSongs: 5 })
    expect(fetchMock.mock.calls.map(c => String(c[0]))).toEqual([
      '/api/lyrics/featured',
      '/api/lyrics/random?palo=solea',
      '/api/search?q=cam',
      '/api/palos?minSongs=5',
    ])
  })

  it('lanza ApiError con el status y el mensaje del servidor', async () => {
    fetchMock.mockReturnValueOnce(json({ error: 'Lyric not found' }, 404))
    const err = await createApi('').getLyric('x').catch(e => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(404)
    expect(err.message).toBe('Lyric not found')
  })

  it('error de red -> ApiError status 0', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const err = await createApi('').stats().catch(e => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(0)
  })

  it('propaga la señal de cancelación', async () => {
    const ctl = new AbortController()
    await createApi('').stats({ signal: ctl.signal })
    expect(fetchMock.mock.calls[0][1].signal).toBe(ctl.signal)
  })
})
