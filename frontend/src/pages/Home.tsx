import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { api } from '../api'
import { useApi } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { formatNumber, plural } from '../lib/format'
import { SearchBox } from '../components/SearchBox'
import { HeroArch } from '../components/HeroArch'
import { Ticker } from '../components/Ticker'
import { PaloTile } from '../components/PaloTile'
import { ArtistAvatar } from '../components/ArtistAvatar'

export function Home() {
  useTitle()
  const palos = useApi(signal => api.listPalos({ minSongs: 20 }, { signal }), [])
  const artists = useApi(signal => api.listArtists({ sort: 'songs', limit: 10 }, { signal }), [])
  const stats = useApi(signal => api.stats({ signal }), [])

  const topPalos = [...(palos.data ?? [])].sort((a, b) => b.songCount - a.songCount).slice(0, 8)

  return (
    <>
      {/* Cabecera: buscador a la izquierda, arco con el icono a la derecha. */}
      <section className="relative z-20 border-b-4 border-albero bg-tinta text-cal">
        <div className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-8 py-6 sm:py-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div className="order-2 min-w-0 md:order-1">
            <h1 className="max-w-3xl text-[3rem] leading-[0.95] sm:text-7xl">Letras de flamenco</h1>
            <div className="mt-6 max-w-2xl">
              <SearchBox large tone="dark" />
            </div>
            {topPalos.length > 0 && (
              <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                {topPalos.slice(0, 6).map(p => (
                  <Link key={p.slug} to={`/letras?palo=${p.slug}`} className="chip border-cal text-tinta">{p.name}</Link>
                ))}
              </div>
            )}
          </div>
          <HeroArch className="order-1 h-36 w-auto justify-self-start sm:h-40 md:order-2 md:h-64 lg:h-72" />
        </div>
      </section>

      <Ticker palos={topPalos} />

      {/* Palos */}
      <section aria-labelledby="h-palos" className="container-page py-12 sm:py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="h-palos" className="text-4xl sm:text-5xl">Palos</h2>
          </div>
          <Link to="/palos" className="btn-ghost shrink-0">Ver todos <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {topPalos.map((p, i2) => (
            <li key={p.slug}>
              <PaloTile slug={p.slug} name={p.name} songCount={p.songCount} tilt={i2 % 2 ? 'sm:rotate-1' : 'sm:-rotate-1'} />
            </li>
          ))}
        </ul>
      </section>

      {/* Artistas */}
      <section aria-labelledby="h-art" className="border-y-2 border-tinta bg-cal-dark py-12 sm:py-16">
        <div className="container-page">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="h-art" className="text-4xl sm:text-5xl">Artistas con más letras</h2>
            </div>
            <Link to="/artistas" className="btn-ghost shrink-0">Ver todos <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <ul className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
            {(artists.data?.data ?? []).map(a => (
              <li key={a.slug} className="snap-start">
                <Link to={`/artistas/${a.slug}`} className="card card-link flex w-44 flex-col items-center gap-3 p-4 text-center sm:w-52">
                  <ArtistAvatar name={a.name} palos={a.palos} size="lg" />
                  <span className="font-bold leading-tight">{a.name}</span>
                  <span className="text-sm text-tinta-soft">{plural(a.songCount, 'letra', 'letras')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="container-page py-8 text-center">
        <Link to="/discos" className="btn-light">Ver los discos <ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>

      {/* Cifras */}
      {stats.data && (
        <section aria-label="Cifras del catálogo" className="bg-laceria py-12 text-cal sm:py-16">
          <dl className="container-page grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {[
              [stats.data.lyrics, 'letras'],
              [stats.data.artists, 'artistas'],
              [stats.data.albums, 'discos'],
              [stats.data.words, 'palabras de cante'],
            ].map(([n, label]) => (
              <div key={label as string} className="flex flex-col-reverse gap-1">
                <dt className="kicker">{label}</dt>
                <dd className="font-display text-4xl text-albero sm:text-6xl">{formatNumber(n as number)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}
