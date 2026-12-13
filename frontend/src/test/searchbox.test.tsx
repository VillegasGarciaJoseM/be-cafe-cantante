import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAt, lyric } from './helpers'
import { SearchBox } from '../components/SearchBox'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

beforeEach(() => {
  vi.mocked(api.search).mockReset()
  vi.mocked(api.search).mockResolvedValue({
    lyrics: [lyric({ id: 'a_1-x', title: 'Duquelas negras' })],
    artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla', songCount: 80, palos: [] }],
    palos: [{ slug: 'bulerias', name: 'Bulerías', songCount: 341 }],
  })
})

describe('SearchBox', () => {
  it('no busca con menos de 2 caracteres', async () => {
    renderAt(<SearchBox />)
    await userEvent.type(screen.getByRole('searchbox'), 'c')
    await new Promise(r => setTimeout(r, 400))
    expect(api.search).not.toHaveBeenCalled()
  })

  it('sugiere letras, artistas y palos tras escribir (con debounce)', async () => {
    renderAt(<SearchBox />)
    await userEvent.type(screen.getByRole('searchbox'), 'cam')
    await waitFor(() => expect(api.search).toHaveBeenCalledTimes(1))
    expect(api.search).toHaveBeenCalledWith('cam', expect.anything())
    expect(await screen.findByRole('list', { name: 'Sugerencias' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /^Camarón de La Isla/ })).toHaveAttribute('href', '/artistas/camaron-de-la-isla')
    expect(screen.getByRole('link', { name: /Duquelas negras/ })).toHaveAttribute('href', '/letras/a_1-x')
    expect(screen.getByRole('link', { name: /Bulerías/ })).toHaveAttribute('href', '/letras?palo=bulerias')
  })

  it('Enter lleva a /letras?q=…', async () => {
    renderAt(<SearchBox />)
    await userEvent.type(screen.getByRole('searchbox'), 'duende{Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/letras?q=duende')
  })

  it('Enter con texto vacío no navega', async () => {
    renderAt(<SearchBox />, { route: '/inicio' })
    await userEvent.type(screen.getByRole('searchbox'), '   {Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/inicio')
  })

  it('si la API falla no rompe: sin sugerencias', async () => {
    vi.mocked(api.search).mockRejectedValue(new Error('x'))
    renderAt(<SearchBox />)
    await userEvent.type(screen.getByRole('searchbox'), 'cam')
    await waitFor(() => expect(api.search).toHaveBeenCalled())
    expect(screen.queryByRole('list', { name: 'Sugerencias' })).not.toBeInTheDocument()
  })

  it('el desplegable fija su propio color de texto (no hereda el de una cabecera oscura)', async () => {
    renderAt(<div className="text-cal"><SearchBox tone="dark" /></div>)
    await userEvent.type(screen.getByRole('searchbox'), 'cama')
    const list = await screen.findByRole('list', { name: 'Sugerencias' })
    expect(list.className).toMatch(/\btext-tinta\b/)
  })
})
