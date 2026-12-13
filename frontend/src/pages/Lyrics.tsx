import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useApi, useInfinite } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { plural } from '../lib/format'
import { Empty, ErrorState, Loading, LoadMore } from '../components/States'
import { LyricCard } from '../components/LyricCard'
import { PageHeader } from '../components/PageHeader'
import { SearchBox } from '../components/SearchBox'

const PAGE_SIZE = 20

const humanize = (slug: string) => slug.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase())

export function Lyrics() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const palo = params.get('palo') ?? ''
  useTitle(q ? `“${q}”` : 'Letras')

  const palos = useApi(signal => api.listPalos({ minSongs: 20 }, { signal }), [])
  const list = useInfinite(
    (page, signal) => api.listLyrics({ ...(q && { q }), ...(palo && { palo }), page, limit: PAGE_SIZE }, { signal }),
    [q, palo],
  )

  function update(next: { q?: string; palo?: string }) {
    const sp = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) { if (v) sp.set(k, v); else sp.delete(k) }
    setParams(sp)
  }

  const chips = [...(palos.data ?? [])].sort((a, b) => b.songCount - a.songCount).slice(0, 14)
  if (palo && !chips.some(c => c.slug === palo)) chips.unshift({ slug: palo, name: humanize(palo), songCount: 0 })

  return (
    <>
      <PageHeader kicker="Explorar" title="Letras" tone="clavel">
        <SearchBox value={q} suggest={false} placeholder="Busca por verso o título…" onSearch={v => update({ q: v })} />
        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por palo">
          <button type="button" className="chip" aria-pressed={!palo} onClick={() => update({ palo: '' })}>Todos</button>
          {chips.map(c => (
            <button key={c.slug} type="button" className="chip" aria-pressed={palo === c.slug} onClick={() => update({ palo: palo === c.slug ? '' : c.slug })}>
              {c.name}
            </button>
          ))}
        </div>
      </PageHeader>

      <section className="container-page py-8" aria-live="polite">
        {!list.loading && !list.error && (
          <p className="mb-5 font-semibold text-tinta-soft">
            {plural(list.total, 'letra', 'letras')}{q && <> para «{q}»</>}
          </p>
        )}
        {list.error && list.items.length === 0 && <ErrorState onRetry={list.reload} />}
        {list.loading && list.items.length === 0 && <Loading />}
        {!list.loading && !list.error && list.items.length === 0 && (
          <Empty>No encontramos letras con esa búsqueda. Prueba con otra palabra o quita el filtro de palo.</Empty>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {list.items.map(l => <li key={l.id} className="flex"><div className="w-full"><LyricCard lyric={l} /></div></li>)}
        </ul>
        {list.error && list.items.length > 0 && <ErrorState onRetry={list.reload} />}
        <LoadMore hasMore={list.hasMore} loading={list.loading} onClick={list.loadMore} />
      </section>
    </>
  )
}
