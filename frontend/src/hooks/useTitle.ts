import { useEffect } from 'react'

const BASE = 'Café Cantante'

/** Título de pestaña por página: "Soleá · Café Cantante". */
export function useTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} · Letras de flamenco`
  }, [title])
}
