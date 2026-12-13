import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderAt } from './helpers'
import { Logo } from '../components/Logo'
import { Home } from '../pages/Home'
import { api } from '../api'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

describe('imagen de marca', () => {
  it('el logo usa el icono de marca (imagen decorativa) junto al nombre', () => {
    const { container } = renderAt(<Logo />)
    const img = container.querySelector('img[src="/brand/icono.svg"]')
    expect(img).not.toBeNull()
    expect(img).toHaveAttribute('alt', '')
    expect(screen.getByText('Café')).toBeInTheDocument()
    expect(screen.getByText('Cantante')).toBeInTheDocument()
  })

  it('"Café" y "Cantante" van pegados (interlineado compacto)', () => {
    renderAt(<Logo />)
    expect(screen.getByText('Cantante').className).toMatch(/leading-\[0\.\d+\]|leading-none/)
    expect(screen.getByText('Cantante').className).toMatch(/-mt-/)
  })

  it('la portada: buscador a la izquierda y un arco polilobulado con lacería a la derecha', () => {
    vi.mocked(api.stats).mockResolvedValue({ artists: 1, albums: 1, palos: 1, songs: 1, lyrics: 1, words: 1, topPalos: [] })
    vi.mocked(api.listPalos).mockResolvedValue([])
    vi.mocked(api.listArtists).mockResolvedValue({ data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } })
    const { container } = renderAt(<Home />)
    const arco = container.querySelector('svg[data-hero="arco-polilobulado"]')
    expect(arco).not.toBeNull()
    expect(arco).toHaveAttribute('aria-hidden', 'true')
    expect(arco?.querySelector('pattern[data-pattern="laceria"]')).not.toBeNull()
    expect(arco?.querySelector('image')).toBeNull()
    // contorno con lóbulos: muchos arcos SVG (A) en el trazado del vano
    const d = arco?.querySelector('path[data-part="vano"]')?.getAttribute('d') ?? ''
    expect((d.match(/A/g) ?? []).length).toBeGreaterThanOrEqual(10)
    expect(container.querySelector('img[src="/brand/cabecera.svg"]')).toBeNull()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('la cabecera no recorta el desplegable del buscador (sin overflow oculto y por encima del resto)', () => {
    vi.mocked(api.stats).mockResolvedValue({ artists: 1, albums: 1, palos: 1, songs: 1, lyrics: 1, words: 1, topPalos: [] })
    vi.mocked(api.listPalos).mockResolvedValue([])
    vi.mocked(api.listArtists).mockResolvedValue({ data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } })
    const { container } = renderAt(<Home />)
    const hero = screen.getByRole('searchbox').closest('section')
    expect(hero).not.toBeNull()
    expect(hero!.className).not.toMatch(/overflow-hidden|overflow-clip/)
    expect(hero!.className).toMatch(/\bz-20\b/)
    expect(container).toBeTruthy()
  })
})
