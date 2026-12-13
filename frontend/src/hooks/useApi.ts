/* eslint-disable react-hooks/set-state-in-effect -- hook de carga de datos: marcar "cargando" al iniciar una petición es su cometido */
import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import type { Page } from '../api/types'

export interface ApiState<T> {
  data: T | null
  error: Error | null
  loading: boolean
  reload: () => void
}

/** Carga datos al montar y cuando cambian `deps`. Cancela/ignora respuestas obsoletas. */
export function useApi<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: DependencyList): ApiState<T> {
  const [state, setState] = useState<{ data: T | null; error: Error | null; loading: boolean }>({
    data: null, error: null, loading: true,
  })
  const [tick, setTick] = useState(0)
  const fetcherRef = useRef(fetcher)
  useEffect(() => { fetcherRef.current = fetcher })

  useEffect(() => {
    const ctl = new AbortController()
    setState(s => ({ data: s.data, error: null, loading: true }))
    fetcherRef.current(ctl.signal).then(
      data => { if (!ctl.signal.aborted) setState({ data, error: null, loading: false }) },
      error => { if (!ctl.signal.aborted) setState({ data: null, error: error as Error, loading: false }) },
    )
    return () => ctl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { ...state, reload: useCallback(() => setTick(t => t + 1), []) }
}

export interface InfiniteState<T> {
  items: T[]
  total: number
  loading: boolean
  error: Error | null
  hasMore: boolean
  loadMore: () => void
  reload: () => void
}

/** Paginación acumulativa ("Cargar más"). Se reinicia cuando cambia `deps`. */
export function useInfinite<T>(
  fetchPage: (page: number, signal: AbortSignal) => Promise<Page<T>>,
  deps: DependencyList,
): InfiniteState<T> {
  const [items, setItems] = useState<T[]>([])
  const [meta, setMeta] = useState({ total: 0, page: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [target, setTarget] = useState(1)
  const [tick, setTick] = useState(0)
  const fetchRef = useRef(fetchPage)
  useEffect(() => { fetchRef.current = fetchPage })
  const key = JSON.stringify(deps)

  // Cambio de filtros: vuelta a la página 1.
  const lastKey = useRef(key)
  useEffect(() => {
    if (lastKey.current !== key) {
      lastKey.current = key
      setItems([])
      setMeta({ total: 0, page: 0, totalPages: 1 })
      setTarget(1)
    }
  }, [key])

  useEffect(() => {
    const ctl = new AbortController()
    setLoading(true)
    setError(null)
    fetchRef.current(target, ctl.signal).then(
      res => {
        if (ctl.signal.aborted) return
        setItems(prev => (target === 1 ? res.data : [...prev, ...res.data]))
        setMeta({ total: res.meta.total, page: res.meta.page, totalPages: res.meta.totalPages })
        setLoading(false)
      },
      e => { if (!ctl.signal.aborted) { setError(e as Error); setLoading(false) } },
    )
    return () => ctl.abort()
  }, [key, target, tick])

  return {
    items, total: meta.total, loading, error,
    hasMore: meta.page > 0 && meta.page < meta.totalPages,
    loadMore: useCallback(() => setTarget(meta.page + 1), [meta.page]),
    reload: useCallback(() => setTick(t => t + 1), []),
  }
}
