import { useState } from 'react'
import { api } from '../api'
import { useApi } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { ErrorState, Loading } from '../components/States'
import { PageHeader } from '../components/PageHeader'
import { PaloTile } from '../components/PaloTile'

export function Palos() {
  useTitle('Palos')
  const [all, setAll] = useState(false)
  const { data, error, loading, reload } = useApi(
    signal => api.listPalos(all ? {} : { minSongs: 5 }, { signal }),
    [all],
  )
  const palos = [...(data ?? [])].sort((a, b) => b.songCount - a.songCount || a.name.localeCompare(b.name, 'es'))

  return (
    <>
      <PageHeader kicker="Los estilos" title="Palos" tone="nazareno">
        <p className="max-w-xl text-cal/90">Cada palo tiene su forma. Elige uno para ver sus letras.</p>
      </PageHeader>
      <section className="container-page py-8">
        {error && <ErrorState onRetry={reload} />}
        {loading && palos.length === 0 && <Loading />}
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {palos.map(p => (
            <li key={p.slug}>
              <PaloTile slug={p.slug} name={p.name} songCount={p.songCount} />
            </li>
          ))}
        </ul>
        <div className="mt-8 flex justify-center">
          <button type="button" className="btn-light" onClick={() => setAll(v => !v)}>
            {all ? 'Ver solo los principales' : 'Ver todas las variantes'}
          </button>
        </div>
      </section>
    </>
  )
}
