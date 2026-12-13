import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import { renderAt, page } from './helpers'
import { Home } from '../pages/Home'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

beforeEach(() => {
  vi.mocked(api.stats).mockResolvedValue({
    artists: 286, albums: 318, palos: 362, songs: 3378, lyrics: 3378, words: 272080,
    topPalos: [{ slug: 'bulerias', name: 'Bulerías', songCount: 341 }],
  })
  vi.mocked(api.listPalos).mockResolvedValue([
    { slug: 'bulerias', name: 'Bulerías', songCount: 341 },
    { slug: 'solea', name: 'Soleá', songCount: 334 },
  ])
  vi.mocked(api.listArtists).mockResolvedValue(
    page([{ slug: 'manuel-agujetas', name: 'Manuel Agujetas', songCount: 230, palos: [{ slug: 'siguiriyas', count: 90 }] }]),
  )
})

describe('Home', () => {
  it('cabecera sobria: título descriptivo y buscador, sin eslóganes', () => {
    renderAt(<Home />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Letras de flamenco')
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
    expect(screen.queryByText(/duende/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/miles de letras/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/letra del día/i)).not.toBeInTheDocument()
    expect(api.featuredLyric).not.toHaveBeenCalled()
  })

  it('lista los palos principales con su forma, enlazando al filtro', async () => {
    renderAt(<Home />)
    const section = await screen.findByRole('region', { name: 'Palos' })
    const link = within(section).getByRole('link', { name: /Bulerías/ })
    expect(link).toHaveAttribute('href', '/letras?palo=bulerias')
    expect(link).toHaveTextContent('341')
    expect(link.querySelector('svg')).toHaveAttribute('data-shape', 'estrella8')
  })

  it('lista artistas destacados con la forma de su palo principal', async () => {
    renderAt(<Home />)
    const section = await screen.findByRole('region', { name: /artistas/i })
    const link = within(section).getByRole('link', { name: /Manuel Agujetas/ })
    expect(link).toHaveAttribute('href', '/artistas/manuel-agujetas')
    expect(link.querySelector('svg')).toHaveAttribute('data-shape', 'rombo')
    expect(within(section).getByRole('img', { name: 'Palo principal: Siguiriyas' })).toBeInTheDocument()
    expect(api.listArtists).toHaveBeenCalledWith({ sort: 'songs', limit: 10 }, expect.anything())
  })

  it('muestra las cifras del catálogo', async () => {
    renderAt(<Home />)
    expect(await screen.findByText('3.378')).toBeInTheDocument()
    expect(screen.getByText('286')).toBeInTheDocument()
  })

  it('enlaza a los discos', async () => {
    renderAt(<Home />)
    expect(await screen.findByRole('link', { name: /ver los discos/i })).toHaveAttribute('href', '/discos')
  })
})
