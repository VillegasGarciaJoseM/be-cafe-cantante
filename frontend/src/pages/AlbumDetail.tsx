import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useApi } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { plural } from '../lib/format'
import { ErrorState, Loading } from '../components/States'
import { LyricCard } from '../components/LyricCard'
import { PageHeader } from '../components/PageHeader'

export function AlbumDetailPage() {
  const { slug = '' } = useParams()
  const { data: album, error, loading, reload } = useApi(signal => api.getAlbum(slug, { signal }), [slug])
  useTitle(album?.title)

  if (loading && !album) return <Loading />
  if (error) {
    const notFound = (error as { status?: number }).status === 404
    return notFound
      ? <div className="container-page py-16 text-center"><h1 className="text-5xl">Álbum no encontrado</h1><Link to="/letras" className="btn-primary mt-6">Explorar letras</Link></div>
      : <ErrorState onRetry={reload} />
  }
  if (!album) return null

  return (
    <>
      <PageHeader kicker={album.collection ? 'Colección' : 'Álbum'} title={album.title} tone="nazareno">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold text-cal">
          {album.year && <span>{album.year}</span>}
          {album.artists.map(a => (
            <Link key={a.slug} to={`/artistas/${a.slug}`} className="underline decoration-albero decoration-2 underline-offset-4">{a.name}</Link>
          ))}
          <span className="text-cal/80">{plural(album.songCount, 'letra', 'letras')}</span>
        </div>
      </PageHeader>
      <section className="container-page py-8">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {album.lyrics.map(l => <li key={l.id} className="flex"><div className="w-full"><LyricCard lyric={l} showNumber /></div></li>)}
        </ol>
      </section>
    </>
  )
}
