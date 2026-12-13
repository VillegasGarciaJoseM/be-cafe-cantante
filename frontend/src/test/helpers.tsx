import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Page } from '../api/types'

/** Renderiza `ui` bajo un router en memoria. `path` permite probar rutas con parámetros. */
export function renderAt(ui: ReactElement, { route = '/', path = '*' }: { route?: string; path?: string } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path={path} element={ui} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  )
}

import { useLocation } from 'react-router-dom'
function LocationProbe() {
  const l = useLocation()
  return <output data-testid="location">{l.pathname + l.search}</output>
}

export const page = <T,>(data: T[], total = data.length, p = 1, limit = 20): Page<T> => ({
  data,
  meta: { total, page: p, limit, totalPages: Math.ceil(total / limit) },
})

export const lyric = (over: Partial<import('../api/types').LyricSummary> = {}) => ({
  id: 'album_1-un-tiro-al-aire',
  title: 'Un tiro al aire',
  number: 1,
  album: { slug: 'album', title: 'Flamenco vivo' },
  artists: [{ slug: 'camaron-de-la-isla', name: 'Camarón de La Isla' }],
  palo: { slug: 'alegrias', name: 'Alegrías' },
  preview: ['Dos corazones a un tiempo', 'están puestos en balanza'],
  stanzaCount: 2,
  wordCount: 19,
  ...over,
})

export const lyricDetail = (over = {}) => ({
  ...lyric(),
  stanzas: [
    ['Dos corazones a un tiempo', 'están puestos en balanza'],
    ['Yo pegué un tiro al aire', 'cayó en la arena'],
  ],
  text: 'Dos corazones a un tiempo\nestán puestos en balanza\n\nYo pegué un tiro al aire\ncayó en la arena',
  lineCount: 4,
  notes: [],
  ...over,
})
