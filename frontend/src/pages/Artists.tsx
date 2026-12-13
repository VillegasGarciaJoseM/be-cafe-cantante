import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useInfinite } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { plural } from '../lib/format'
import { Empty, ErrorState, Loading, LoadMore } from '../components/States'
import { ArtistAvatar } from '../components/ArtistAvatar'
import { PageHeader } from '../components/PageHeader'
import { SearchBox } from '../components/SearchBox'

const PAGE_SIZE = 30

export function Artists() {
  useTitle('Artistas')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const sort = params.get('sort') === 'songs' ? 'songs' : 'name'

  const list = useInfinite(
    (page, signal) => api.listArtists({ ...(q && { q }), ...(sort === 'songs' && { sort }), page, limit: PAGE_SIZE }, { signal }),
    [q, sort],
  )

  function update(next: { q?: string; sort?: string }) {
    const sp = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) { if (v) sp.set(k, v); else sp.delete(k) }
    setParams(sp)
  }

  return (
    <>
      <PageHeader kicker="Las voces" title="Artistas" tone="azulejo">
        <SearchBox value={q} suggest={false} placeholder="Busca un artista…" onSearch={v => update({ q: v })} />
        <div className="mt-4 flex gap-2" role="group" aria-label="Ordenar">
          <button type="button" className="chip" aria-pressed={sort === 'name'} onClick={() => update({ sort: '' })}>A–Z</button>
          <button type="button" className="chip" aria-pressed={sort === 'songs'} onClick={() => update({ sort: 'songs' })}>Más letras</button>
        </div>
      </PageHeader>

      <section className="container-page py-8" aria-live="polite">
        {!list.loading && !list.error && <p className="mb-5 font-semibold text-tinta-soft">{plural(list.total, 'artista', 'artistas')}</p>}
        {list.error && <ErrorState onRetry={list.reload} />}
        {list.loading && list.items.length === 0 && <Loading />}
        {!list.loading && !list.error && list.items.length === 0 && <Empty>No hay artistas con ese nombre.</Empty>}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.items.map(a => (
            <li key={a.slug}>
              <Link to={`/artistas/${a.slug}`} className="card card-link flex items-center gap-4 p-3">
                <ArtistAvatar name={a.name} palos={a.palos} />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{a.name}</span>
                  <span className="text-sm text-tinta-soft">{plural(a.songCount, 'letra', 'letras')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
      </section>
    </>
  )
}
