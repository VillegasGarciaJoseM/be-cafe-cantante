import { Link, useSearchParams } from 'react-router-dom'
import { Disc3 } from 'lucide-react'
import { api } from '../api'
import { useInfinite } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { plural } from '../lib/format'
import { Empty, ErrorState, Loading, LoadMore } from '../components/States'
import { PageHeader } from '../components/PageHeader'
import { SearchBox } from '../components/SearchBox'

const PAGE_SIZE = 30

export function Albums() {
  useTitle('Discos')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''

  const list = useInfinite(
    (page, signal) => api.listAlbums({ ...(q && { q }), page, limit: PAGE_SIZE }, { signal }),
    [q],
  )

  function search(v: string) {
    const sp = new URLSearchParams(params)
    if (v) sp.set('q', v); else sp.delete('q')
    setParams(sp)
  }

  return (
    <>
      <PageHeader kicker="Colección" title="Discos" tone="azulejo">
        <SearchBox value={q} suggest={false} placeholder="Busca un disco…" onSearch={search} />
      </PageHeader>

      <section className="container-page py-8" aria-live="polite">
        {!list.loading && !list.error && <p className="mb-5 font-semibold text-tinta-soft">{plural(list.total, 'disco', 'discos')}</p>}
        {list.error && <ErrorState onRetry={list.reload} />}
        {list.loading && list.items.length === 0 && <Loading />}
        {!list.loading && !list.error && list.items.length === 0 && <Empty>No hay discos con ese título.</Empty>}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.items.map(al => (
            <li key={al.slug}>
              <Link to={`/discos/${al.slug}`} className="card card-link flex h-full items-start gap-3 p-4">
                <Disc3 className="mt-0.5 h-6 w-6 shrink-0 text-oliva" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-bold leading-tight">{al.title}</span>
                  <span className="mt-1 block text-sm text-tinta-soft">
                    {al.artists.length ? al.artists.map(a => a.name).join(', ') : 'varios artistas'}
                  </span>
                  <span className="mt-1 block text-sm text-tinta-soft">
                    {al.year ? `${al.year} · ` : ''}{plural(al.songCount, 'letra', 'letras')}
                  </span>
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
