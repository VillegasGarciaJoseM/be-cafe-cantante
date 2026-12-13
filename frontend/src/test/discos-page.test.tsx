import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAt, page } from './helpers'
import { Albums } from '../pages/Albums'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

const album = (over = {}) => ({
  slug: 'flamenco-vivo-camaron-de-la-isla', title: 'Flamenco vivo', year: 1979, collection: null,
  artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla' }], songCount: 6, ...over,
})

beforeEach(() => {
  vi.mocked(api.listAlbums).mockReset()
  vi.mocked(api.listAlbums).mockResolvedValue(page([album(), album({ slug: 'otro', title: 'Medio siglo disco 1', year: null, artists: [], songCount: 10 })], 318, 1, 30))
})

describe('Albums (discos)', () => {
  it('lista discos con enlace, año, artistas y nº de letras', async () => {
    renderAt(<Albums />, { route: '/discos' })
    const link = await screen.findByRole('link', { name: /Flamenco vivo/ })
    expect(link).toHaveAttribute('href', '/discos/flamenco-vivo-camaron-de-la-isla')
    expect(link).toHaveTextContent('1979')
    expect(link).toHaveTextContent('Camarón de La Isla')
    expect(link).toHaveTextContent('6 letras')
    expect(screen.getByText(/318 discos/)).toBeInTheDocument()
    expect(api.listAlbums).toHaveBeenCalledWith({ page: 1, limit: 30 }, expect.anything())
  })

  it('un disco sin artista (recopilatorio) se indica', async () => {
    renderAt(<Albums />, { route: '/discos' })
    const link = await screen.findByRole('link', { name: /Medio siglo disco 1/ })
    expect(link).toHaveTextContent(/varios artistas/i)
  })

  it('busca por título y lo refleja en la URL', async () => {
    renderAt(<Albums />, { route: '/discos' })
    await screen.findByRole('link', { name: /Flamenco vivo/ })
    await userEvent.type(screen.getByRole('searchbox'), 'siglo{Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/discos?q=siglo')
    expect(api.listAlbums).toHaveBeenLastCalledWith({ q: 'siglo', page: 1, limit: 30 }, expect.anything())
  })

  it('"Cargar más" añade la página siguiente', async () => {
    vi.mocked(api.listAlbums)
      .mockResolvedValueOnce(page([album()], 2, 1, 1))
      .mockResolvedValueOnce(page([album({ slug: 'b', title: 'Segundo disco' })], 2, 2, 1))
    renderAt(<Albums />, { route: '/discos' })
    await screen.findByRole('link', { name: /Flamenco vivo/ })
    await userEvent.click(screen.getByRole('button', { name: /cargar más/i }))
    expect(await screen.findByRole('link', { name: /Segundo disco/ })).toBeInTheDocument()
  })

  it('sin resultados', async () => {
    vi.mocked(api.listAlbums).mockResolvedValue(page([], 0))
    renderAt(<Albums />, { route: '/discos?q=zzz' })
    expect(await screen.findByText(/no hay discos/i)).toBeInTheDocument()
  })
})
