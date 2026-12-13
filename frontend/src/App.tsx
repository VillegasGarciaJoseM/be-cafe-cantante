import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Lyrics } from './pages/Lyrics'
import { LyricDetailPage } from './pages/LyricDetail'
import { Artists } from './pages/Artists'
import { ArtistDetailPage } from './pages/ArtistDetail'
import { AlbumDetailPage } from './pages/AlbumDetail'
import { Albums } from './pages/Albums'
import { Palos } from './pages/Palos'
import { NotFound } from './pages/NotFound'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="letras" element={<Lyrics />} />
        <Route path="letras/:id" element={<LyricDetailPage />} />
        <Route path="artistas" element={<Artists />} />
        <Route path="artistas/:slug" element={<ArtistDetailPage />} />
        <Route path="discos" element={<Albums />} />
        <Route path="discos/:slug" element={<AlbumDetailPage />} />
        <Route path="palos" element={<Palos />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
