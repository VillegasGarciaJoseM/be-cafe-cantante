import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PaloShape } from '../components/PaloShape'
import { ArtistAvatar } from '../components/ArtistAvatar'

describe('PaloShape', () => {
  it('dibuja la forma de la familia del palo', () => {
    const { container } = render(<PaloShape slug="soleares-de-alcala" />)
    expect(container.querySelector('svg')).toHaveAttribute('data-shape', 'herradura')
  })
  it('es decorativa salvo que se le dé título', () => {
    const { container, rerender } = render(<PaloShape slug="bulerias" />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    rerender(<PaloShape slug="bulerias" title="Bulerías" />)
    expect(screen.getByRole('img', { name: 'Bulerías' })).toBeInTheDocument()
  })
  it('palos desconocidos usan la forma neutra', () => {
    const { container } = render(<PaloShape slug="asturiana" />)
    expect(container.querySelector('svg')).toHaveAttribute('data-shape', 'circulo')
  })
})

describe('ArtistAvatar', () => {
  it('toma la forma del palo que más canta el artista y lo indica', () => {
    const { container } = render(
      <ArtistAvatar name="Camarón de La Isla" palos={[{ slug: 'siguiriyas', count: 2 }, { slug: 'bulerias', count: 9 }]} />,
    )
    expect(screen.getByRole('img', { name: 'Palo principal: Bulerías' })).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('data-shape', 'estrella8')
    expect(container).toHaveTextContent('CI')
  })
  it('suma las variantes de un mismo palo', () => {
    render(<ArtistAvatar name="Manuel Agujetas" palos={[{ slug: 'siguiriyas', count: 4 }, { slug: 'solea', count: 3 }, { slug: 'soleares-de-jerez', count: 2 }]} />)
    expect(screen.getByRole('img', { name: 'Palo principal: Soleá' })).toBeInTheDocument()
  })
  it('sin palos: forma neutra y solo las iniciales', () => {
    const { container } = render(<ArtistAvatar name="Paco de Lucía" palos={[]} />)
    expect(container.querySelector('svg')).toHaveAttribute('data-shape', 'circulo')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container).toHaveTextContent('PL')
  })
})
