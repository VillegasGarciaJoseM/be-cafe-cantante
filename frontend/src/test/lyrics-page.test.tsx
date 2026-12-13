import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAt, page, lyric } from './helpers'
import { Lyrics } from '../pages/Lyrics'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

beforeEach(() => {
  vi.mocked(api.listLyrics).mockReset()
  vi.mocked(api.listLyrics).mockResolvedValue(page([lyric(), lyric({ id: 'b_2-y', title: 'Pasando el puente', palo: null, preview: ['A un anciano le pegué'] })], 45))
  vi.mocked(api.listPalos).mockResolvedValue([
    { slug: 'bulerias', name: 'Bulerías', songCount: 341 },
    { slug: 'solea', name: 'Soleá', songCount: 334 },
  ])
})

describe('Lyrics (explorar)', () => {
  it('lista letras con enlace al detalle, artista y palo', async () => {
    renderAt(<Lyrics />, { route: '/letras' })
    const link = await screen.findByRole('link', { name: /Un tiro al aire/ })
    expect(link).toHaveAttribute('href', '/letras/album_1-un-tiro-al-aire')
    expect(screen.getByText('Dos corazones a un tiempo')).toBeInTheDocument()
    expect(screen.getAllByText('Camarón de La Isla').length).toBeGreaterThan(0)
    expect(screen.getByText(/45 letras/)).toBeInTheDocument()
  })

  it('lee q y palo de la URL y los envía a la API', async () => {
    renderAt(<Lyrics />, { route: '/letras?q=tiro&palo=solea' })
    await screen.findByRole('link', { name: /Un tiro al aire/ })
    expect(api.listLyrics).toHaveBeenCalledWith({ q: 'tiro', palo: 'solea', page: 1, limit: 20 }, expect.anything())
    expect(screen.getByRole('searchbox')).toHaveValue('tiro')
  })

  it('elegir un palo actualiza la URL y vuelve a pedir', async () => {
    renderAt(<Lyrics />, { route: '/letras' })
    await screen.findByRole('link', { name: /Un tiro al aire/ })
    await userEvent.click(await screen.findByRole('button', { name: /Bulerías/ }))
    expect(screen.getByTestId('location')).toHaveTextContent('/letras?palo=bulerias')
    expect(api.listLyrics).toHaveBeenLastCalledWith({ palo: 'bulerias', page: 1, limit: 20 }, expect.anything())
  })

  it('el palo activo se puede quitar con "Todos"', async () => {
    renderAt(<Lyrics />, { route: '/letras?palo=solea' })
    await screen.findByRole('link', { name: /Un tiro al aire/ })
    expect(await screen.findByRole('button', { name: /Soleá/ })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Todos' }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/letras$/)
  })

  it('buscar por texto actualiza q en la URL', async () => {
    renderAt(<Lyrics />, { route: '/letras' })
    await screen.findByRole('link', { name: /Un tiro al aire/ })
    await userEvent.type(screen.getByRole('searchbox'), 'duquelas{Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/letras?q=duquelas')
  })

  it('"Cargar más" añade la página siguiente', async () => {
    vi.mocked(api.listLyrics)
      .mockResolvedValueOnce(page([lyric()], 3, 1, 1))
      .mockResolvedValueOnce(page([lyric({ id: 'c_3-z', title: 'Tercera letra' })], 3, 2, 1))
    renderAt(<Lyrics />, { route: '/letras' })
    await screen.findByRole('link', { name: /Un tiro al aire/ })
    await userEvent.click(screen.getByRole('button', { name: /cargar más/i }))
    expect(await screen.findByRole('link', { name: /Tercera letra/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Un tiro al aire/ })).toBeInTheDocument()
    expect(api.listLyrics).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }), expect.anything())
  })

  it('sin resultados muestra un mensaje', async () => {
    vi.mocked(api.listLyrics).mockResolvedValue(page([], 0))
    renderAt(<Lyrics />, { route: '/letras?q=zzz' })
    expect(await screen.findByText(/no encontramos letras/i)).toBeInTheDocument()
  })

  it('error de red: mensaje y reintento', async () => {
    vi.mocked(api.listLyrics).mockRejectedValueOnce(new Error('x')).mockResolvedValue(page([lyric()]))
    renderAt(<Lyrics />, { route: '/letras' })
    await userEvent.click(await screen.findByRole('button', { name: /reintentar/i }))
    expect(await screen.findByRole('link', { name: /Un tiro al aire/ })).toBeInTheDocument()
  })
})
