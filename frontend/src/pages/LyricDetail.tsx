import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy, Share2 } from 'lucide-react'
import { api } from '../api'
import { useApi } from '../hooks/useApi'
import { useTitle } from '../hooks/useTitle'
import { ErrorState, Loading } from '../components/States'
import { LyricCard } from '../components/LyricCard'
import { PaloBadge } from '../components/PaloBadge'

const SIZES = ['sm', 'md', 'lg', 'xl'] as const
const SIZE_CLASS = { sm: 'text-lg', md: 'text-xl', lg: 'text-2xl', xl: 'text-3xl' } as const

export function LyricDetailPage() {
  const { id = '' } = useParams()
  const { data: lyric, error, loading, reload } = useApi(signal => api.getLyric(id, { signal }), [id])
  const firstArtist = lyric?.artists[0]?.slug
  const related = useApi(
    signal => (firstArtist ? api.listLyrics({ artist: firstArtist, limit: 6 }, { signal }) : Promise.resolve(null)),
    [firstArtist, id],
  )
  useTitle(lyric?.title)

  const [size, setSize] = useState<(typeof SIZES)[number]>('md')
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  if (loading && !lyric) return <Loading label="Cargando letra…" />
  if (error) {
    const notFound = (error as { status?: number }).status === 404
    return notFound ? (
      <div className="container-page py-16 text-center">
        <h1 className="text-5xl">Esa letra no existe.</h1>
        <p className="mt-3 text-tinta-soft">Puede que el enlace esté mal o que la letra haya cambiado de sitio.</p>
        <Link to="/letras" className="btn-primary mt-6">Explorar letras</Link>
      </div>
    ) : <ErrorState onRetry={reload} />
  }
  if (!lyric) return null

  const fullText = `${lyric.title}${lyric.artists.length ? ` — ${lyric.artists.map(a => a.name).join(', ')}` : ''}\n\n${lyric.text}\n\n(Café Cantante)`
  async function copy() {
    try {
      await navigator.clipboard.writeText(fullText)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2200)
    } catch { /* sin permiso de portapapeles: no hacemos nada */ }
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  const idx = SIZES.indexOf(size)
  const others = (related.data?.data ?? []).filter(l => l.id !== lyric.id).slice(0, 5)

  return (
    <article>
      <header className="border-b-2 border-tinta bg-nazareno text-cal">
        <div className="container-page max-w-3xl py-8 sm:py-12">
          <Link to="/letras" className="inline-flex items-center gap-1.5 text-sm font-bold text-albero-light hover:text-albero">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Todas las letras
          </Link>
          <h1 className="mt-3 text-4xl leading-tight sm:text-6xl">{lyric.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {lyric.palo && (
              <Link to={`/letras?palo=${lyric.palo.slug}`} aria-label={lyric.palo.name}><PaloBadge slug={lyric.palo.slug} name={lyric.palo.name} /></Link>
            )}
            {lyric.artists.map(a => (
              <Link key={a.slug} to={`/artistas/${a.slug}`} className="font-semibold underline decoration-albero decoration-2 underline-offset-4">{a.name}</Link>
            ))}
            {lyric.album && (
              <span className="text-cal/80">en <Link to={`/discos/${lyric.album.slug}`} className="font-semibold text-cal underline underline-offset-4">{lyric.album.title}</Link></span>
            )}
          </div>
        </div>
      </header>

      <div className="container-page max-w-3xl py-8">
        <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-wrap items-center gap-2 border-b-2 border-tinta/10 bg-cal/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-full sm:border-2 sm:border-tinta sm:px-3">
          <button type="button" onClick={copy} className="btn-ghost !min-h-[40px]">
            {copied ? <Check className="h-4 w-4 text-oliva" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? '¡Letra copiada!' : 'Copiar letra'}
          </button>
          {canShare && (
            <button type="button" className="btn-ghost !min-h-[40px]" onClick={() => navigator.share({ title: lyric.title, text: fullText, url: window.location.href }).catch(() => {})}>
              <Share2 className="h-4 w-4" aria-hidden />Compartir
            </button>
          )}
          <span className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Reducir tamaño del texto" disabled={idx === 0} onClick={() => setSize(SIZES[idx - 1])} className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold hover:bg-tinta/10 disabled:opacity-30">A−</button>
            <button type="button" aria-label="Aumentar tamaño del texto" disabled={idx === SIZES.length - 1} onClick={() => setSize(SIZES[idx + 1])} className="grid h-10 w-10 place-items-center rounded-full text-lg font-bold hover:bg-tinta/10 disabled:opacity-30">A+</button>
          </span>
        </div>

        <div data-testid="lyric-body" data-size={size} className={`space-y-8 font-lyric leading-[1.6] ${SIZE_CLASS[size]}`}>
          {lyric.stanzas.map((stanza, i) => (
            <p key={i} data-testid="stanza" className="border-l-4 border-albero pl-4">
              {stanza.map((line, j) => <span key={j} className="block">{line}</span>)}
            </p>
          ))}
        </div>

        {lyric.notes.length > 0 && (
          <aside className="mt-8 rounded-2xl border-2 border-tinta bg-albero-light p-4 text-sm">
            {lyric.notes.map((n, i) => <p key={i}>{n}</p>)}
          </aside>
        )}
      </div>

      {others.length > 0 && (
        <section aria-labelledby="h-mas" className="border-t-2 border-tinta bg-cal-dark py-10">
          <div className="container-page">
            <h2 id="h-mas" className="text-3xl">Más de {lyric.artists[0].name}</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {others.map(l => <li key={l.id} className="flex"><div className="w-full"><LyricCard lyric={l} /></div></li>)}
            </ul>
            <Link to={`/artistas/${lyric.artists[0].slug}`} className="btn-light mt-6">Ver todas sus letras</Link>
          </div>
        </section>
      )}
    </article>
  )
}
