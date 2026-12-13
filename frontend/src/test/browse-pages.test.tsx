import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAt, page, lyric } from './helpers'
import { Artists } from '../pages/Artists'
import { ArtistDetailPage } from '../pages/ArtistDetail'
import { AlbumDetailPage } from '../pages/AlbumDetail'
import { Palos } from '../pages/Palos'
import { AppRoutes } from '../App'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

const artists = page([
  { slug: 'camaron-de-la-isla', name: 'Camarón de La Isla', songCount: 80, palos: [{ slug: 'bulerias', count: 40 }, { slug: 'solea', count: 10 }] },
  { slug: 'terremoto', name: 'Terremoto', songCount: 1, palos: [] },
])

beforeEach(() => {
  vi.mocked(api.listArtists).mockReset()
  vi.mocked(api.listArtists).mockResolvedValue(artists)
  vi.mocked(api.listPalos).mockReset()
  vi.mocked(api.listPalos).mockResolvedValue([
    { slug: 'bulerias', name: 'Bulerías', songCount: 341 },
    { slug: 'tangos', name: 'Tangos', songCount: 1 },
  ])
  vi.mocked(api.listLyrics).mockResolvedValue(page([lyric()]))
})

describe('Artists', () => {
  it('lista artistas con nº de letras y enlace', async () => {
    renderAt(<Artists />, { route: '/artistas' })
    const link = await screen.findByRole('link', { name: /Camarón de La Isla/ })
    expect(link).toHaveAttribute('href', '/artistas/camaron-de-la-isla')
    expect(link).toHaveTextContent('80')
    expect(screen.getByRole('link', { name: /Terremoto/ })).toHaveTextContent('1 letra')
  })
  it('el avatar toma la forma del palo que más canta', async () => {
    renderAt(<Artists />, { route: '/artistas' })
    const link = await screen.findByRole('link', { name: /Camarón de La Isla/ })
    expect(link.querySelector('svg')).toHaveAttribute('data-shape', 'estrella8')
    expect(screen.getByRole('img', { name: 'Palo principal: Bulerías' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Terremoto/ }).querySelector('svg')).toHaveAttribute('data-shape', 'circulo')
  })
  it('por defecto orden alfabético; "Más letras" pide sort=songs', async () => {
    renderAt(<Artists />, { route: '/artistas' })
    await screen.findByRole('link', { name: /Terremoto/ })
    expect(api.listArtists).toHaveBeenLastCalledWith({ page: 1, limit: 30 }, expect.anything())
    await userEvent.click(screen.getByRole('button', { name: /más letras/i }))
    expect(api.listArtists).toHaveBeenLastCalledWith({ sort: 'songs', page: 1, limit: 30 }, expect.anything())
    expect(screen.getByTestId('location')).toHaveTextContent('/artistas?sort=songs')
  })
  it('filtra por nombre', async () => {
    renderAt(<Artists />, { route: '/artistas' })
    await screen.findByRole('link', { name: /Terremoto/ })
    await userEvent.type(screen.getByRole('searchbox'), 'terre{Enter}')
    expect(api.listArtists).toHaveBeenLastCalledWith({ q: 'terre', page: 1, limit: 30 }, expect.anything())
  })
})

describe('ArtistDetailPage', () => {
  it('cabecera, álbumes y letras del artista', async () => {
    vi.mocked(api.getArtist).mockResolvedValue({
      slug: 'camaron-de-la-isla', name: 'Camarón de La Isla', songCount: 80,
      palos: [{ slug: 'siguiriyas', count: 12 }, { slug: 'bulerias', count: 5 }],
      albums: [{ slug: 'flamenco-vivo', title: 'Flamenco vivo', year: null, collection: null, artists: [], songCount: 6 }],
    })
    renderAt(<ArtistDetailPage />, { route: '/artistas/camaron-de-la-isla', path: '/artistas/:slug' })
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Camarón de La Isla')
    expect(screen.getByRole('link', { name: /Flamenco vivo/ })).toHaveAttribute('href', '/discos/flamenco-vivo')
    expect(screen.getByText('Palo principal')).toBeInTheDocument()
    expect(screen.getByText('Siguiriyas')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /Un tiro al aire/ })).toBeInTheDocument()
    expect(api.listLyrics).toHaveBeenCalledWith(expect.objectContaining({ artist: 'camaron-de-la-isla' }), expect.anything())
  })
})

describe('AlbumDetailPage', () => {
  it('cabecera y lista de pistas ordenada', async () => {
    vi.mocked(api.getAlbum).mockResolvedValue({
      slug: 'flamenco-vivo', title: 'Flamenco vivo', year: 1979, collection: null, songCount: 1,
      artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla' }],
      lyrics: [lyric()],
    })
    renderAt(<AlbumDetailPage />, { route: '/discos/flamenco-vivo', path: '/discos/:slug' })
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Flamenco vivo')
    expect(screen.getByText('1979')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Camarón de La Isla' })).toHaveAttribute('href', '/artistas/camaron-de-la-isla')
    expect(screen.getByRole('link', { name: /Un tiro al aire/ })).toHaveAttribute('href', '/letras/album_1-un-tiro-al-aire')
  })
})

describe('Palos', () => {
  it('muestra los palos principales y permite ver todas las variantes', async () => {
    renderAt(<Palos />, { route: '/palos' })
    const tile = await screen.findByRole('link', { name: /Bulerías/ })
    expect(tile).toHaveAttribute('href', '/letras?palo=bulerias')
    expect(tile.querySelector('svg')).toHaveAttribute('data-shape', 'estrella8')
    expect(api.listPalos).toHaveBeenLastCalledWith({ minSongs: 5 }, expect.anything())
    await userEvent.click(screen.getByRole('button', { name: /ver todas las variantes/i }))
    expect(api.listPalos).toHaveBeenLastCalledWith({}, expect.anything())
    expect(await screen.findByRole('link', { name: /Tangos/ })).toBeInTheDocument()
  })
})

describe('AppRoutes', () => {
  it('ruta desconocida -> página no encontrada con salida a inicio', async () => {
    renderAt(<AppRoutes />, { route: '/nada-por-aqui' })
    expect(await screen.findByText(/página no encontrada/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /volver al inicio/i })).toHaveAttribute('href', '/')
  })
})
