import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { api, type SearchResults } from '../api'

interface Props {
  /** Valor inicial/controlado desde la URL. */
  value?: string
  placeholder?: string
  /** Muestra sugerencias (letras, artistas, palos) mientras se escribe. */
  suggest?: boolean
  /** Si se omite, Enter navega a /letras?q=… */
  onSearch?: (q: string) => void
  large?: boolean
  /** `dark`: sobre fondo oscuro (sombra en albero en lugar de tinta). */
  tone?: 'light' | 'dark'
}

const DEBOUNCE_MS = 250

export function SearchBox({ value = '', placeholder = 'Verso, artista o palo…', suggest = true, onSearch, large = false, tone = 'light' }: Props) {
  const navigate = useNavigate()
  const [text, setText] = useState(value)
  const [results, setResults] = useState<SearchResults | null>(null)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  // Sincroniza con el valor de la URL (patrón "derived state" recomendado por React, sin efecto).
  const [prevValue, setPrevValue] = useState(value)
  if (value !== prevValue) { setPrevValue(value); setText(value) }

  useEffect(() => {
    const q = text.trim()
    if (!suggest || q.length < 2) return
    const ctl = new AbortController()
    const t = setTimeout(() => {
      api.search(q, { signal: ctl.signal }).then(
        r => { if (!ctl.signal.aborted) { setResults(r); setOpen(true) } },
        () => { if (!ctl.signal.aborted) setResults(null) },
      )
    }, DEBOUNCE_MS)
    return () => { clearTimeout(t); ctl.abort() }
  }, [text, suggest])

  function submit(e: FormEvent) {
    e.preventDefault()
    const q = text.trim()
    setOpen(false)
    if (onSearch) return onSearch(q)
    if (q) navigate(`/letras?q=${encodeURIComponent(q)}`)
  }

  const close = () => setOpen(false)
  const shown = suggest && text.trim().length >= 2 ? results : null
  const has = shown && (shown.lyrics.length || shown.artists.length || shown.palos.length)

  return (
    <div
      ref={wrapRef}
      className="relative w-full"
      onBlur={e => { if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) close() }}
      onKeyDown={e => { if (e.key === 'Escape') close() }}
    >
      <form onSubmit={submit} role="search" className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-tinta-soft" aria-hidden />
        <input
          type="search"
          role="searchbox"
          value={text}
          onChange={e => setText(e.target.value)}
          onFocus={() => shown && setOpen(true)}
          placeholder={placeholder}
          aria-label="Buscar letras, artistas o palos"
          aria-controls={open && has ? listId : undefined}
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          className={`w-full rounded-full border-2 bg-white pl-12 pr-12 text-tinta [&::-webkit-search-cancel-button]:appearance-none placeholder:text-tinta/50 ${tone === 'dark' ? 'border-cal shadow-[4px_4px_0_0_#EDB84A]' : 'border-tinta shadow-sticker'} ${large ? 'h-14 text-lg' : 'h-12'}`}
        />
        {text && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => { setText(''); setResults(null); if (onSearch && value) onSearch('') }}
            className="absolute right-3 top-1/2 grid h-8 w-8 text-tinta -translate-y-1/2 place-items-center rounded-full hover:bg-tinta/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {open && shown && has && (
        <ul id={listId} aria-label="Sugerencias" className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[70vh] text-tinta animate-pop overflow-auto rounded-2xl border-2 border-tinta bg-white p-2 text-left shadow-sticker-lg">
          {shown.artists.map(a => (
            <li key={`a-${a.slug}`}>
              <Link onClick={close} to={`/artistas/${a.slug}`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-albero-light">
                <span className="font-semibold">{a.name}</span><span className="kicker text-clavel">Artista</span>
              </Link>
            </li>
          ))}
          {shown.palos.map(p => (
            <li key={`p-${p.slug}`}>
              <Link onClick={close} to={`/letras?palo=${p.slug}`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-albero-light">
                <span className="font-semibold">{p.name}</span><span className="kicker text-azulejo">Palo</span>
              </Link>
            </li>
          ))}
          {shown.lyrics.map(l => (
            <li key={`l-${l.id}`}>
              <Link onClick={close} to={`/letras/${encodeURIComponent(l.id)}`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-albero-light">
                <span><span className="font-semibold">{l.title}</span>{l.artists[0] && <span className="block text-sm text-tinta-soft">{l.artists[0].name}</span>}</span>
                <span className="kicker text-oliva">Letra</span>
              </Link>
            </li>
          ))}
          <li>
            <Link onClick={close} to={`/letras?q=${encodeURIComponent(text.trim())}`} className="block rounded-xl px-3 py-2.5 text-center text-sm font-bold text-clavel hover:bg-albero-light">
              Ver todos los resultados
            </Link>
          </li>
        </ul>
      )}
    </div>
  )
}
