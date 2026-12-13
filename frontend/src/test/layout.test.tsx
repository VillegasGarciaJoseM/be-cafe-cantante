import { describe, it, expect, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { renderAt } from './helpers'
import { Layout } from '../components/Layout'

vi.mock('../api', async () => (await import('./mockApi')).apiModuleMock())

const renderLayout = (route: string) =>
  renderAt(
    <Routes>
      <Route element={<Layout />}>
        <Route path="*" element={<p>contenido</p>} />
      </Route>
    </Routes>,
    { route },
  )

describe('Layout', () => {
  it('muestra marca, contenido y pie con atribución a la fuente', () => {
    renderLayout('/')
    expect(screen.getAllByText(/Cantante/).length).toBeGreaterThan(0)
    expect(screen.getByText('contenido')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/canteytoque\.es/)
  })

  it('tiene navegación de escritorio y barra inferior móvil con las 5 secciones', () => {
    renderLayout('/')
    const desktop = screen.getByRole('navigation', { name: 'Principal' })
    const mobile = screen.getByRole('navigation', { name: 'Navegación móvil' })
    for (const nav of [desktop, mobile]) {
      for (const label of ['Inicio', 'Letras', 'Artistas', 'Discos', 'Palos']) {
        expect(nav).toHaveTextContent(label)
      }
    }
    expect(mobile.querySelectorAll('a')).toHaveLength(5)
  })

  it('marca la sección activa con aria-current', () => {
    renderLayout('/artistas/camaron')
    const current = screen.getAllByRole('link', { current: 'page' })
    expect(current.length).toBeGreaterThan(0)
    current.forEach(l => expect(l).toHaveTextContent('Artistas'))
  })

  it('Discos enlaza a /discos y se marca activo en su ficha', () => {
    renderLayout('/discos/flamenco-vivo')
    const current = screen.getAllByRole('link', { current: 'page' })
    current.forEach(l => expect(l).toHaveTextContent('Discos'))
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Discos' })).toHaveAttribute('href', '/discos')
  })

  it('incluye un enlace para saltar al contenido', () => {
    renderLayout('/')
    expect(screen.getByRole('link', { name: /saltar al contenido/i })).toHaveAttribute('href', '#contenido')
  })
})
