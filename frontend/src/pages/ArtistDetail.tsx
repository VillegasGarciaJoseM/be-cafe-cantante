import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useApi, useInfinite } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { plural } from '../lib/format'
import { Empty, ErrorState, Loading, LoadMore } from '../components/States'
import { LyricCard } from '../components/LyricCard'
import { ArtistAvatar } from '../components/ArtistAvatar'
import { dominantFamily } from '../lib/palo-shapes'
import { PageHeader } from '../components/PageHeader'

export function ArtistDetailPage() {
  const { slug = '' } = useParams()
  const artist = useApi(signal => api.getArtist(slug, { signal }), [slug])
  const lyrics = useInfinite((page, signal) => api.listLyrics({ artist: slug, page, limit: 20 }, { signal }), [slug])
  useTitle(artist.data?.name)

  if (artist.loading && !artist.data) return <Loading />
  if (artist.error) {
    const notFound = (artist.error as { status?: number }).status === 404
    return notFound
      ? <div className="container-page py-16 text-center"><h1 className="text-5xl">Artista no encontrado</h1><Link to="/artistas" className="btn-primary mt-6">Ver artistas</Link></div>
      : <ErrorState onRetry={artist.reload} />
  }
  const a = artist.data
  if (!a) return null
  const top = dominantFamily(a.palos ?? [])
  const mainPalo = top && top.family.key !== 'otros' ? top : null

  return (
    <>
      <PageHeader kicker="Artista" title={a.name} tone="albero">
        <div className="flex items-center gap-4">
          <ArtistAvatar name={a.name} palos={a.palos} size="lg" />
          <div>
            <p className="text-lg font-semibold">{plural(a.songCount, 'letra', 'letras')} · {plural(a.albums.length, 'disco', 'discos')}</p>
            {mainPalo && <p className="text-sm"><span className="font-semibold">Palo principal</span> · <span>{mainPalo.family.label}</span></p>}
          </div>
        </div>
      </PageHeader>

      {a.albums.length > 0 && (
        <section aria-labelledby="h-albums" className="container-page py-8">
          <h2 id="h-albums" className="text-3xl">Discos</h2>
          <ul className="no-scrollbar -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:flex-wrap sm:px-0">
            {a.albums.map(al => (
              <li key={al.slug} className="snap-start">
                <Link to={`/discos/${al.slug}`} className="card card-link block w-60 p-4">
                  <span className="block font-bold leading-tight">{al.title}</span>
                  <span className="mt-1 block text-sm text-tinta-soft">{al.year ? `${al.year} · ` : ''}{plural(al.songCount, 'letra', 'letras')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="h-letras" className="container-page pb-10">
        <h2 id="h-letras" className="text-3xl">Letras</h2>
        {lyrics.error && <ErrorState onRetry={lyrics.reload} />}
        {lyrics.loading && lyrics.items.length === 0 && <Loading />}
        {!lyrics.loading && !lyrics.error && lyrics.items.length === 0 && <Empty>Aún no hay letras de este artista.</Empty>}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lyrics.items.map(l => <li key={l.id} className="flex"><div className="w-full"><LyricCard lyric={l} /></div></li>)}
        </ul>
        <LoadMore hasMore={lyrics.hasMore} loading={lyrics.loading} onClick={lyrics.loadMore} />
      </section>
    </>
  )
}
