import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAt, lyricDetail, page, lyric } from './helpers'
import { LyricDetailPage } from '../pages/LyricDetail'
import { api, ApiError } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

const open = () => renderAt(<LyricDetailPage />, { route: '/letras/album_1-un-tiro-al-aire', path: '/letras/:id' })

beforeEach(() => {
  vi.mocked(api.getLyric).mockResolvedValue(lyricDetail())
  vi.mocked(api.listLyrics).mockResolvedValue(page([lyric({ id: 'otra_1', title: 'Otra de Camarón' })]))
})

describe('LyricDetailPage', () => {
  it('muestra título, estrofas y metadatos enlazados', async () => {
    open()
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Un tiro al aire')
    expect(screen.getByText('Yo pegué un tiro al aire')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Camarón de La Isla' })[0]).toHaveAttribute('href', '/artistas/camaron-de-la-isla')
    expect(screen.getAllByRole('link', { name: 'Alegrías' })[0]).toHaveAttribute('href', '/letras?palo=alegrias')
    expect(screen.getByRole('link', { name: 'Flamenco vivo' })).toHaveAttribute('href', '/discos/album')
    expect(api.getLyric).toHaveBeenCalledWith('album_1-un-tiro-al-aire', expect.anything())
  })

  it('cada estrofa es un bloque separado', async () => {
    open()
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByTestId('stanza')).toHaveLength(2)
  })

  it('muestra notas si las hay', async () => {
    vi.mocked(api.getLyric).mockResolvedValue(lyricDetail({ notes: ['Nota: grabación editada.'] }))
    open()
    expect(await screen.findByText('Nota: grabación editada.')).toBeInTheDocument()
  })

  it('copiar letra usa el portapapeles', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    open()
    await userEvent.click(await screen.findByRole('button', { name: /copiar letra/i }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Yo pegué un tiro al aire'))
    expect(await screen.findByText(/copiada/i)).toBeInTheDocument()
  })

  it('permite cambiar el tamaño del texto', async () => {
    open()
    await screen.findByRole('heading', { level: 1 })
    const body = screen.getByTestId('lyric-body')
    expect(body).toHaveAttribute('data-size', 'md')
    await userEvent.click(screen.getByRole('button', { name: /aumentar tamaño/i }))
    expect(body).toHaveAttribute('data-size', 'lg')
    await userEvent.click(screen.getByRole('button', { name: /reducir tamaño/i }))
    await userEvent.click(screen.getByRole('button', { name: /reducir tamaño/i }))
    expect(body).toHaveAttribute('data-size', 'sm')
  })

  it('sugiere más letras del mismo artista, sin repetir la actual', async () => {
    vi.mocked(api.listLyrics).mockResolvedValue(page([lyric(), lyric({ id: 'otra_1', title: 'Otra de Camarón' })]))
    open()
    expect(await screen.findByRole('link', { name: /Otra de Camarón/ })).toHaveAttribute('href', '/letras/otra_1')
    expect(api.listLyrics).toHaveBeenCalledWith({ artist: 'camaron-de-la-isla', limit: 6 }, expect.anything())
    expect(screen.queryAllByRole('link', { name: /^Un tiro al aire/ })).toHaveLength(0)
  })

  it('404: mensaje de letra inexistente', async () => {
    vi.mocked(api.getLyric).mockRejectedValue(new ApiError('Lyric not found', 404))
    open()
    expect(await screen.findByText(/esa letra no existe/i)).toBeInTheDocument()
  })
})
